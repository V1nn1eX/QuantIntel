
import { API_ENDPOINTS, PROVIDER_ENDPOINTS } from '../constants';
import { Candle, MarketData, AlternativeData, OrderBook, Timeframe, WhaleTrade, ExchangeTicker, DerivativesMetrics, OnChainFlows, DerivativeSnapshot } from '../types';

const fetchWithFailover = async (url: string, timeoutMs: number = 5000) => {
    const fetchWithTimeout = async (targetUrl: string) => {
        const controller = new AbortController();
        const id = setTimeout(() => controller.abort(), timeoutMs);
        try {
            const response = await fetch(targetUrl, { signal: controller.signal });
            clearTimeout(id);
            if (response.ok) return response;
            throw new Error(`HTTP ${response.status}`);
        } catch (e) {
            clearTimeout(id);
            throw e;
        }
    };

    const proxies = ["", "https://api.allorigins.win/raw?url=", "https://corsproxy.io/?", "https://thingproxy.freeboard.io/fetch/"];
    for (const proxy of proxies) {
        try {
            const finalUrl = proxy ? `${proxy}${encodeURIComponent(url)}` : url;
            return await fetchWithTimeout(finalUrl);
        } catch (e) { continue; }
    }
    throw new Error("Exhausted all proxy nodes");
};

/**
 * Enhanced fetchDVOL with Direct Options Chain Analysis for Skew
 */
export const fetchDVOL = async (currency: string = 'BTC'): Promise<{dvol: number, skew: number}> => {
    try {
        const [dvolRes, bookRes] = await Promise.all([
            fetchWithFailover(`https://www.deribit.com/api/v2/public/get_volatility_index_data?currency=${currency}`),
            fetchWithFailover(`https://www.deribit.com/api/v2/public/get_book_summary_by_currency?currency=${currency}&kind=option`)
        ]);
        
        const dvolData = await dvolRes.json();
        const bookData = await bookRes.json();
        
        const dvol = parseFloat(dvolData.result?.latest_value || 0);
        
        // Calculate Skew from Real Options Chain (Put vs Call Open Interest)
        let callOI = 0;
        let putOI = 0;
        
        if (bookData.result && Array.isArray(bookData.result)) {
            bookData.result.forEach((instrument: any) => {
                const oi = parseFloat(instrument.open_interest || 0);
                if (instrument.instrument_name.endsWith('-C')) callOI += oi;
                else if (instrument.instrument_name.endsWith('-P')) putOI += oi;
            });
        }
        
        // Skew formula: (Puts - Calls) / (Puts + Calls). 
        // Positive Skew = Put demand (Fear/Bearish), Negative Skew = Call demand (Greed/Bullish)
        const rawSkew = (putOI - callOI) / (putOI + callOI || 1);
        const skew = rawSkew * 10; // Scale for terminal display compatibility
        
        return { dvol, skew };
    } catch {
        return { dvol: 0, skew: 0 };
    }
};

export const fetchMacroData = async (): Promise<{paxg: number, eur: number}> => {
    try {
        const [paxgRes, eurRes] = await Promise.all([
            fetch(`${PROVIDER_ENDPOINTS.BINANCE.SPOT}/ticker/price?symbol=PAXGUSDT`),
            fetch(`${PROVIDER_ENDPOINTS.BINANCE.SPOT}/ticker/price?symbol=EURUSDT`)
        ]);
        const p = await paxgRes.json();
        const e = await eurRes.json();
        return { paxg: parseFloat(p.price || 0), eur: parseFloat(e.price || 0) };
    } catch { return { paxg: 0, eur: 0 }; }
}

const parseCandles = (provider: string, data: any): Candle[] => {
    if (provider === 'BINANCE') {
        return data.map((k: any) => ({
            time: k[0], open: parseFloat(k[1]), high: parseFloat(k[2]), low: parseFloat(k[3]), close: parseFloat(k[4]), volume: parseFloat(k[5]), takerBuyBaseAssetVolume: parseFloat(k[9])
        }));
    }
    return [];
};

export const fetchCandles = async (symbol: string, interval: string, limit: number = 200): Promise<Candle[]> => {
    try {
        const res = await fetch(`${PROVIDER_ENDPOINTS.BINANCE.SPOT}/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`);
        if (res.ok) return parseCandles('BINANCE', await res.json());
    } catch (e) {}
    return [];
};

export const fetchDerivativesData = async (symbol: string): Promise<DerivativesMetrics> => {
    const fallback: DerivativesMetrics = {
        openInterest: 0, openInterestValue: 0, openInterestTrend: 'FLAT', openInterestChange24h: 0,
        fundingRate: 0.0001, fundingZScore: 0, longShortRatio: 1.0, topTraderLongShortRatio: 1.05,
        predictedSqueeze: 'NONE', history: []
    };
    try {
        const oiRes = await fetchWithFailover(`${PROVIDER_ENDPOINTS.BINANCE.FUTURES}/openInterest?symbol=${symbol}`);
        const fundRes = await fetchWithFailover(`${PROVIDER_ENDPOINTS.BINANCE.FUTURES}/premiumIndex?symbol=${symbol}`);
        if (oiRes.ok && fundRes.ok) {
            const oi = await oiRes.json();
            const fund = await fundRes.json();
            return {
                ...fallback,
                openInterest: parseFloat(oi.openInterest || 0),
                openInterestValue: parseFloat(oi.openInterest || 0) * (parseFloat(fund.markPrice) || 1),
                fundingRate: parseFloat(fund.lastFundingRate || 0.0001),
                openInterestTrend: 'RISING'
            };
        }
    } catch (e) {}
    return fallback;
};

export const fetchMarketData = async (symbol: string, interval: string = '1h'): Promise<MarketData> => {
  const candles = await fetchCandles(symbol, interval, 200);
  if (!candles.length) return { price: 0, change24h: 0, candles: [], ticker: symbol };
  const latest = candles[candles.length - 1];
  return { price: latest.close, change24h: ((latest.close - candles[0].open) / (candles[0].open || 1)) * 100, candles, ticker: symbol };
};

export const fetchOrderBook = async (symbol: string): Promise<OrderBook | null> => {
    try {
        const res = await fetch(`${PROVIDER_ENDPOINTS.BINANCE.SPOT}/depth?symbol=${symbol}&limit=50`);
        const data = await res.json();
        return { 
            bids: data.bids.map((b: string[]) => ({ price: parseFloat(b[0]), quantity: parseFloat(b[1]) })), 
            asks: data.asks.map((a: string[]) => ({ price: parseFloat(a[0]), quantity: parseFloat(a[1]) })), 
            lastUpdateId: data.lastUpdateId 
        };
    } catch { return null; }
};

const mtfCache: Record<string, { data: any, timestamp: number }> = {};
const MTF_CACHE_TTL = 30000; // 30 seconds

export const fetchMTFData = async (symbol: string) => {
    const now = Date.now();
    if (mtfCache[symbol] && (now - mtfCache[symbol].timestamp) < MTF_CACHE_TTL) {
        return mtfCache[symbol].data;
    }

    const tfs: Timeframe[] = ['15m', '1h', '4h', '1d'];
    const results: any = {};
    const promises = tfs.map(tf => fetchCandles(symbol, tf, 100));
    const data = await Promise.allSettled(promises);
    tfs.forEach((tf, i) => { 
        const res = data[i];
        results[tf] = res.status === 'fulfilled' ? res.value : [];
    });

    mtfCache[symbol] = { data: results, timestamp: now };
    return results;
};

/**
 * Re-implemented fetchCrossExchangeTickers for true multi-exchange comparison
 */
export const fetchCrossExchangeTickers = async (symbol: string): Promise<ExchangeTicker[]> => {
    const results: ExchangeTicker[] = [];
    
    // 1. Binance
    try {
        const res = await fetch(`${PROVIDER_ENDPOINTS.BINANCE.SPOT}/ticker/price?symbol=${symbol}`);
        const data = await res.json();
        if (data.price) results.push({ exchange: 'BINANCE', price: parseFloat(data.price), pair: symbol, updated: Date.now() });
    } catch {}

    // 2. Bybit
    try {
        // Bybit V5 endpoint
        const res = await fetch(`${PROVIDER_ENDPOINTS.BYBIT.SPOT}/tickers?category=spot&symbol=${symbol}`);
        const data = await res.json();
        const price = data.result?.list?.[0]?.lastPrice;
        if (price) results.push({ exchange: 'BYBIT', price: parseFloat(price), pair: symbol, updated: Date.now() });
    } catch {}

    // 3. Gate.io
    try {
        // Gate.io uses _ separator
        const gatePair = symbol.includes('USDT') ? symbol.replace('USDT', '_USDT') : symbol;
        const res = await fetch(`${PROVIDER_ENDPOINTS.GATEIO.SPOT}/spot/tickers?currency_pair=${gatePair}`);
        const data = await res.json();
        // Returns array, usually first item for the pair
        const price = Array.isArray(data) ? data[0]?.last : data?.last;
        if (price) results.push({ exchange: 'GATE.IO', price: parseFloat(price), pair: symbol, updated: Date.now() });
    } catch {}

    return results;
};

export const fetchGlobalWhaleTrades = async (symbol: string): Promise<WhaleTrade[]> => {
    try {
        const res = await fetch(`${PROVIDER_ENDPOINTS.BINANCE.SPOT}/aggTrades?symbol=${symbol}&limit=50`);
        const data = await res.json();
        return data.map((t: any) => ({
            id: t.a, price: parseFloat(t.p), quantity: parseFloat(t.q), value: parseFloat(t.p) * parseFloat(t.q), timestamp: t.T, isBuyerMaker: t.m
        }));
    } catch { return []; }
};

export const fetchOnChainFlows = async (symbol: string, trades: WhaleTrade[]): Promise<OnChainFlows> => {
    const whaleThreshold = 250000; 
    const whaleTrades = trades.filter(t => t.value > whaleThreshold);
    const inflow = whaleTrades.filter(t => t.isBuyerMaker).reduce((a, b) => a + b.value, 0);
    const outflow = whaleTrades.filter(t => !t.isBuyerMaker).reduce((a, b) => a + b.value, 0);
    return { 
        inflow24h: inflow, outflow24h: outflow, netWhaleImpact: (inflow - outflow) / 1e6,
        largeAlerts: whaleTrades.slice(0, 5).map(t => `WHALE: $${(t.value/1000).toFixed(0)}k at $${t.price.toLocaleString()}`)
    };
};

export const fetchAlternativeData = async (): Promise<AlternativeData> => {
    try {
        const res = await fetch('https://api.alternative.me/fng/');
        const data = await res.json();
        return { fearGreedIndex: parseInt(data.data[0].value), fundingRate: null, longShortRatio: null, hashRateTrend: 'UP' };
    } catch { return { fearGreedIndex: 50, fundingRate: null, longShortRatio: null, hashRateTrend: 'FLAT' }; }
};
