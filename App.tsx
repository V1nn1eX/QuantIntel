
import React, { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import { fetchMarketData, fetchAlternativeData, fetchOrderBook, fetchMTFData, fetchGlobalWhaleTrades, fetchCrossExchangeTickers, fetchDerivativesData, fetchOnChainFlows, fetchDVOL, fetchMacroData } from './services/marketService';
import { calculateSignal, calculateMicrostructure, calculateMTFSignal, calculatePivotPoints, calculateSessionMetrics, detectCandlePatterns, calculateVolatilityProfile, calculatePriceProjections, analyzeWhaleFlow, calculateLiquidationHeatmap, calculatePearsonCorrelation } from './services/analysisService';
import { analyzeMarket, fetchNewsIntelligence } from './services/geminiService';
import { MarketData, SignalResult, AIAnalysisResult, RegimeBlock, MicrostructureMetrics, SignalAction, MTFResult, QuantMetrics, WhaleMetrics, NewsIntelligence, PaperTradingState, DerivativesMetrics, KalmanState, ExchangeTicker, RegimeHistoryEntry, LiquidationMetrics, AlternativeData, OrderBook, WhaleTrade, AssetCorrelationMatrix, Candle } from './types';
import { DEFAULT_SYMBOL, SUPPORTED_ASSETS } from './constants';
import { initPaperTrading } from './services/paperTradingService';
import { getFootprintHistory } from './services/storageService';

import MarketChart from './components/Charts';
import SignalGauge from './components/SignalGauge';
import MetricCard from './components/MetricCard';
import AIInsights from './components/AIInsights';
import ChatWidget from './components/ChatWidget';
import AssetSidebar from './components/AssetSidebar';
import MicrostructurePanel from './components/MicrostructurePanel';
import MTFMatrix from './components/MTFMatrix';
import QuantStatsPanel from './components/QuantStatsPanel';
import WhalePanel from './components/WhalePanel';
import NewsPanel from './components/NewsPanel';
import LiquidationPanel from './components/LiquidationPanel'; 
import PortfolioPanel from './components/PortfolioPanel';
import DerivativesPanel from './components/DerivativesPanel';
import RegimePanel from './components/RegimePanel';
import ArbitragePanel from './components/ArbitragePanel';
import SocialSentimentPanel from './components/SocialSentimentPanel';
import VolatilityArbPanel from './components/VolatilityArbPanel';
import FootprintPanel from './components/FootprintPanel';
import TradePerformancePanel from './components/TradePerformancePanel';
import CorrelationHeatmap from './components/CorrelationHeatmap';

interface TokenState {
  marketData: MarketData | null;
  realtimePrice: number;
  strategicSignal: SignalResult | null;
  tacticalSignal: SignalResult | null;
  microstructure: MicrostructureMetrics | null;
  whaleMetrics: WhaleMetrics | null;
  newsData: NewsIntelligence | null;
  derivativesData: DerivativesMetrics | null;
  liquidationData: LiquidationMetrics | null;
  mtfResult: MTFResult | null;
  tickers: ExchangeTicker[];
  regimeBlocks: RegimeBlock[];
}

const App: React.FC = () => {
  const [currentSymbol, setCurrentSymbol] = useState<string>(DEFAULT_SYMBOL);
  const [globalState, setGlobalState] = useState<Record<string, TokenState>>({});
  const [signalHistory, setSignalHistory] = useState<RegimeHistoryEntry[]>([]);
  const [paperState, setPaperState] = useState<PaperTradingState | null>(null);
  const [aiAnalysisMap, setAiAnalysisMap] = useState<Record<string, AIAnalysisResult>>({});
  const [aiLoading, setAiLoading] = useState(false);
  const [globalLoading, setGlobalLoading] = useState(true);
  const [fullCorrelationMatrix, setFullCorrelationMatrix] = useState<AssetCorrelationMatrix | null>(null);

  const globalMacroRef = useRef<{paxg: number, eur: number} | null>(null);
  const globalAltRef = useRef<AlternativeData | null>(null);
  const strategicKalmanRef = useRef<Record<string, KalmanState>>({});
  const tacticalKalmanRef = useRef<Record<string, KalmanState>>({});
  const pollersRef = useRef<Record<string, any>>({});
  const workerRef = useRef<Worker | null>(null);
  const matrixRef = useRef<AssetCorrelationMatrix | null>(null);

  useEffect(() => {
    try {
      // Use relative path for maximum compatibility in this environment
      const worker = new Worker(new URL('./services/quantWorker.ts', import.meta.url), { type: 'module' });
      
      worker.onmessage = (e) => {
          const { type, payload } = e.data;
          if (type === 'CORRELATION_MATRIX_RESULT') {
              setFullCorrelationMatrix(payload.matrix);
              matrixRef.current = payload.matrix;
          }
      };
      
      worker.onerror = (e) => {
        console.warn("Quant Worker failed to initialize. Falling back to main-thread defaults.", e);
      };
      
      workerRef.current = worker;
    } catch (e) {
      console.error("Failed to spawn Worker thread:", e);
    }
    
    return () => workerRef.current?.terminate();
  }, []);

  const runWorkerTask = useCallback((type: string, payload: any): Promise<any> => {
      return new Promise((resolve) => {
          // If no worker, resolve immediately with safe defaults
          if (!workerRef.current) {
            if (type === 'CALCULATE_REGIME') return resolve({ hurst: 0.5, garchVol: 0.02, spectral: { isCyclic: false, signalToNoiseRatio: 0 } });
            return resolve({});
          }

          const id = Math.random().toString(36).substr(2, 9);
          
          // Safety Timeout: 2000ms limit to prevent UI hang
          const timeout = setTimeout(() => {
              workerRef.current?.removeEventListener('message', listener);
              console.warn(`Worker task ${type} (${id}) timed out. Resolving with fallback.`);
              if (type === 'CALCULATE_REGIME') resolve({ hurst: 0.5, garchVol: 0.02, spectral: { isCyclic: false, signalToNoiseRatio: 0 } });
              else resolve({});
          }, 2000);

          const listener = (e: MessageEvent) => {
              if (e.data.id === id) {
                  clearTimeout(timeout);
                  workerRef.current?.removeEventListener('message', listener);
                  resolve(e.data.payload);
              }
          };

          workerRef.current.addEventListener('message', listener);
          workerRef.current.postMessage({ type, payload, id });
      });
  }, []);

  const refreshSymbolData = useCallback(async (symbol: string, isInitial: boolean = false) => {
    try {
      const currency = symbol.startsWith('BTC') ? 'BTC' : 'ETH';
      if (!strategicKalmanRef.current[symbol]) strategicKalmanRef.current[symbol] = { x: 0, p: 1.0 };
      if (!tacticalKalmanRef.current[symbol]) tacticalKalmanRef.current[symbol] = { x: 0, p: 1.0 };
      const needsGlobalRefresh = !globalMacroRef.current || !globalAltRef.current;
      
      const results = await Promise.all([
          fetchMarketData(symbol, '4h'),
          fetchMarketData(symbol, '15m'),
          needsGlobalRefresh ? fetchAlternativeData() : Promise.resolve(globalAltRef.current),
          fetchOrderBook(symbol),
          fetchMTFData(symbol),
          fetchGlobalWhaleTrades(symbol),
          fetchDerivativesData(symbol),
          fetchCrossExchangeTickers(symbol),
          fetchDVOL(currency),
          needsGlobalRefresh ? fetchMacroData() : Promise.resolve(globalMacroRef.current),
          getFootprintHistory(symbol)
      ]);

      const mStrategic = results[0] as MarketData;
      const mTactical = results[1] as MarketData;
      const alt = results[2] as AlternativeData | null;
      const ob = results[3] as OrderBook | null;
      const mtfData = results[4] as any;
      const trades = results[5] as WhaleTrade[];
      const deriv = results[6] as DerivativesMetrics;
      const xTickers = results[7] as ExchangeTicker[];
      const dvolInfo = results[8] as {dvol: number, skew: number};
      const macro = results[9] as {paxg: number, eur: number} | null;
      const histFoot = results[10] as any[];
      
      if (needsGlobalRefresh && macro && alt) {
        globalMacroRef.current = macro;
        globalAltRef.current = alt;
      }
      
      if (!mStrategic || mStrategic.price <= 0 || !macro || !alt) return;

      const macroData = macro as { paxg: number; eur: number };
      
      const regimeResult = (await runWorkerTask('CALCULATE_REGIME', { symbol, candles: mStrategic.candles })) as { hurst: number, garchVol: number, spectral: any };
      const { hurst = 0.5, garchVol = 0.02, spectral = {} } = regimeResult;
      
      const regimeType = hurst > 0.55 ? 'TRENDING' : hurst < 0.45 ? 'MEAN_REVERSION' : 'RANDOM_WALK';
      const hmmState = hurst > 0.6 ? 'MARK_UP' : hurst < 0.4 ? 'ACCUMULATION' : 'EQUILIBRIUM';

      const volProfile = calculateVolatilityProfile(mStrategic.candles, dvolInfo.dvol, dvolInfo.skew);
      volProfile.garchVol = garchVol;

      const projections = calculatePriceProjections(mStrategic.price, hurst, volProfile.garchVol, Date.now());
      const news = isInitial ? null : await fetchNewsIntelligence(symbol);
      
      const paxgValue: number = Number(macroData.paxg);
      const eurValue: number = Number(macroData.eur);
      
      const priceSeries = mStrategic.candles.map(c => c.close as number);
      const paxgSeries = mStrategic.candles.map(() => paxgValue as number);
      const dxySeries = mStrategic.candles.map(() => (eurValue !== 0 ? 1 / eurValue : 0) as number);

      const goldCorr: number = calculatePearsonCorrelation(priceSeries, paxgSeries);
      const dxyCorr: number = calculatePearsonCorrelation(priceSeries, dxySeries);

      const quantMetrics: QuantMetrics = {
          hurst, regimeType, hmmState, pivots: calculatePivotPoints(mStrategic.candles, mStrategic.price).pivots,
          nearestLevel: { name: 'Pivot', price: mStrategic.price, distance: 0 },
          sessionMetrics: calculateSessionMetrics(mStrategic.candles),
          macroMetrics: { goldCorrelation: goldCorr, goldTrend: 0.1, dxyCorrelation: dxyCorr, dxyTrend: -0.05, riskSentiment: 0.5 },
          activePatterns: detectCandlePatterns(mStrategic.candles),
          volatilityProfile: volProfile,
          projections, onChain: await fetchOnChainFlows(symbol, trades),
          assetCorrelationMap: matrixRef.current || undefined,
          spectral
      };

      const micro = ob ? calculateMicrostructure(ob, mTactical.candles, trades, histFoot) : null;
      const whales = analyzeWhaleFlow(trades);
      const liq = calculateLiquidationHeatmap(mStrategic.candles, mStrategic.price);
      
      const sSig = calculateSignal(alt, mStrategic.candles, quantMetrics, micro, SignalAction.HOLD, 0, whales, mtfData, 'STRATEGIC', {accuracy:0, winRate:0, totalSignals:0, lastOutcome:''}, news, '4h', deriv, 0, strategicKalmanRef.current[symbol] || { x: 0, p: 1.0 }, liq, symbol);
      const tSig = calculateSignal(alt, mTactical.candles, quantMetrics, micro, SignalAction.HOLD, 0, whales, mtfData, 'TACTICAL', {accuracy:0, winRate:0, totalSignals:0, lastOutcome:''}, news, '15m', deriv, 0, tacticalKalmanRef.current[symbol] || { x: 0, p: 1.0 }, liq, symbol);

      setGlobalState(prev => ({
        ...prev,
        [symbol]: {
          marketData: mStrategic,
          realtimePrice: mStrategic.price,
          strategicSignal: sSig,
          tacticalSignal: tSig,
          microstructure: micro,
          whaleMetrics: whales,
          newsData: news || (prev[symbol]?.newsData || null),
          derivativesData: deriv,
          liquidationData: liq,
          mtfResult: calculateMTFSignal(alt, mtfData, quantMetrics.macroMetrics, SignalAction.HOLD, 0, news as any, 0, quantMetrics, liq),
          tickers: xTickers,
          regimeBlocks: []
        }
      }));

      if (isInitial) {
         fetchNewsIntelligence(symbol).then(n => {
            setGlobalState(prev => prev[symbol] ? ({ ...prev, [symbol]: { ...prev[symbol], newsData: n } }) : prev);
         }).catch(() => {});
      }

      setSignalHistory(prev => {
          const latestForSymbol = prev.find(h => h.symbol === symbol);
          const shouldAdd = !latestForSymbol || 
                           latestForSymbol.action !== sSig.action || 
                           Math.abs(latestForSymbol.priceAtSignal - mStrategic.price) / latestForSymbol.priceAtSignal > 0.001;
          if (shouldAdd && sSig.action !== SignalAction.HOLD) {
            const newEntry: RegimeHistoryEntry = { 
              timestamp: Date.now(), symbol: symbol, action: sSig.action, score: sSig.score, priceAtSignal: mStrategic.price, horizon: 'STRATEGIC',
              tp: sSig.riskMetrics.takeProfit, sl: sSig.riskMetrics.stopLoss,
              side: sSig.action.includes('BUY') ? 'LONG' : sSig.action.includes('SELL') ? 'SHORT' : 'FLAT'
            };
            return [newEntry, ...prev].slice(0, 500); 
          }
          return prev;
      });
    } catch (e) {
      console.error(`Institutional Orchestration failure for ${symbol}:`, e);
    }
  }, [runWorkerTask]);

  useEffect(() => {
    const assets = SUPPORTED_ASSETS.map(a => a.symbol);
    const ready = assets.every(sym => globalState[sym]?.marketData?.candles.length);
    if (ready && workerRef.current) {
        const history: Record<string, number[]> = {};
        assets.forEach(sym => {
            history[sym] = globalState[sym].marketData!.candles.map(c => c.close);
        });
        workerRef.current.postMessage({ type: 'CALCULATE_CORRELATION_MATRIX', payload: { assetHistory: history }, id: 'global_matrix' });
    }
  }, [globalState]);

  useEffect(() => {
    let isMounted = true;
    const startOrchestration = async () => {
      try {
        const pap = await initPaperTrading();
        if (isMounted) setPaperState(pap);
        
        // Refresh primary symbol - this is the main blocker
        await refreshSymbolData(DEFAULT_SYMBOL, true);
        
        if (isMounted) setGlobalLoading(false);
        
        // Background load others
        const otherAssets = SUPPORTED_ASSETS.filter(a => a.symbol !== DEFAULT_SYMBOL);
        for (const asset of otherAssets) {
            if (!isMounted) break;
            refreshSymbolData(asset.symbol, true).catch(e => console.error(`BG Load failed for ${asset.symbol}`, e));
            await new Promise(r => setTimeout(r, 200));
        }
        
        SUPPORTED_ASSETS.forEach(asset => {
          pollersRef.current[asset.symbol] = window.setInterval(() => {
            refreshSymbolData(asset.symbol);
          }, 15000 + (Math.random() * 5000));
        });
      } catch (e) {
        console.error("Critical engine initialization failure:", e);
        if (isMounted) setGlobalLoading(false);
      }
    };
    startOrchestration();
    return () => {
      isMounted = false;
      Object.values(pollersRef.current).forEach(id => clearInterval(id));
    };
  }, [refreshSymbolData]);

  const activeToken = useMemo(() => globalState[currentSymbol] || null, [globalState, currentSymbol]);

  const handleAIAnalysis = async () => {
    if (!activeToken?.marketData || !activeToken?.strategicSignal) return;
    setAiLoading(true);
    try { 
      const analysis = await analyzeMarket(activeToken.marketData, activeToken.strategicSignal, activeToken.strategicSignal.quantMetrics, activeToken.microstructure, activeToken.whaleMetrics, activeToken.liquidationData);
      setAiAnalysisMap(prev => ({ ...prev, [currentSymbol]: analysis }));
    } catch (e) { console.error("AI Analysis failed:", e); } finally { setAiLoading(false); }
  };

  if (globalLoading) return (
      <div className="min-h-screen bg-quantum-900 flex flex-col items-center justify-center text-quantum-accent font-mono tracking-widest">
        <div className="w-16 h-16 border-4 border-quantum-purple border-t-quantum-accent rounded-full animate-spin mb-4 shadow-[0_0_20px_rgba(0,242,234,0.3)]"></div>
        ORCHESTRATING INSTITUTIONAL QUANT CORE...
      </div>
  );

  return (
    <div className="min-h-screen bg-quantum-900 text-gray-200 font-sans relative flex">
      <AssetSidebar selectedSymbol={currentSymbol} onSelect={setCurrentSymbol} />
      <div className="flex-1 md:ml-20 p-4 md:p-8 overflow-x-hidden">
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 border-b border-quantum-800 pb-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tighter text-white">QUANTUM <span className="text-quantum-accent">INTELLIGENCE V5.6.3</span></h1>
            <p className="text-gray-500 text-[10px] font-mono mt-1 uppercase tracking-widest">
                {currentSymbol} // INSTITUTIONAL DFA ENGINE // GARCH VOL ADAPTIVE
            </p>
          </div>
          <div className="mt-4 md:mt-0 flex gap-4">
             <MetricCard label="Live Spot" value={activeToken?.realtimePrice ? `$${activeToken.realtimePrice.toLocaleString()}` : '...'} color="text-white" />
             {/* Fix App.tsx line 294: Ensure optional chaining is used for property access and properly handle possible undefined */}
             <MetricCard label="Funding" value={activeToken?.derivativesData?.fundingRate !== undefined ? `${(activeToken.derivativesData.fundingRate * 100).toFixed(4)}%` : '...'} color="text-quantum-accent" />
          </div>
        </header>
        <main className="flex flex-col gap-6 pb-20">
          <section className="grid grid-cols-1 md:grid-cols-12 gap-6">
             <div className="md:col-span-8"><MarketChart data={activeToken?.marketData?.candles || []} projections={activeToken?.strategicSignal?.quantMetrics.projections} /></div>
             <div className="md:col-span-4 flex flex-col gap-4"><SignalGauge signal={activeToken?.strategicSignal || null} tacticalSignal={activeToken?.tacticalSignal || null} strategicSignal={activeToken?.strategicSignal || null} /><MicrostructurePanel metrics={activeToken?.microstructure || null} /></div>
          </section>
          <section className="grid grid-cols-1">
             <CorrelationHeatmap matrix={fullCorrelationMatrix} />
          </section>
          <section className="grid grid-cols-1"><MTFMatrix mtfResult={activeToken?.mtfResult || null} /></section>
          <section className="grid grid-cols-1 md:grid-cols-12 gap-6">
              <div className="md:col-span-4 h-[350px]"><FootprintPanel data={activeToken?.microstructure?.footprint} /></div>
              <div className="md:col-span-4 h-[350px]"><VolatilityArbPanel vol={activeToken?.strategicSignal?.quantMetrics.volatilityProfile} /></div>
              <div className="md:col-span-4 h-[350px]"><WhalePanel metrics={activeToken?.whaleMetrics || null} /></div>
          </section>
          <section className="grid grid-cols-1 md:grid-cols-12 gap-6">
              <div className="md:col-span-6 h-[350px]"><LiquidationPanel metrics={activeToken?.liquidationData || null} currentPrice={activeToken?.realtimePrice ?? 0} /></div>
              <div className="md:col-span-6 h-[350px]"><DerivativesPanel metrics={activeToken?.derivativesData || null} /></div>
          </section>
          <section className="grid grid-cols-1 md:grid-cols-12 gap-6">
              <div className="md:col-span-4 h-[380px]"><QuantStatsPanel metrics={activeToken?.strategicSignal?.quantMetrics} /></div>
              <div className="md:col-span-4 h-[380px]"><RegimePanel blocks={activeToken?.regimeBlocks || []} /></div>
              <div className="md:col-span-4 h-[380px]"><PortfolioPanel signal={activeToken?.strategicSignal || null} currentPrice={activeToken?.realtimePrice ?? 0} entryPrice={activeToken?.realtimePrice ?? 0} paperState={paperState} symbol={currentSymbol} history={signalHistory} /></div>
          </section>
          <section className="grid grid-cols-1 md:grid-cols-12 gap-6">
              <div className="md:col-span-4 h-[320px]"><SocialSentimentPanel news={activeToken?.newsData || null} /></div>
              <div className="md:col-span-4 h-[320px]"><NewsPanel news={activeToken?.newsData || null} loading={false} /></div>
              <div className="md:col-span-4 h-[320px]"><ArbitragePanel tickers={activeToken?.tickers || []} opportunity={null} /></div>
          </section>
          <section className="grid grid-cols-1"><AIInsights analysis={aiAnalysisMap[currentSymbol] || null} loading={aiLoading} onGenerate={handleAIAnalysis} /></section>
          {/* Fix App.tsx line 311: Use nullish coalescing and ensure number type is passed by removing redundant Number() wrapper */}
          <section className="grid grid-cols-1"><TradePerformancePanel history={signalHistory} currentPrice={activeToken?.realtimePrice ?? 0} symbol={currentSymbol} /></section>
        </main>
      </div>
      <ChatWidget marketData={activeToken?.marketData || null} signal={activeToken?.strategicSignal || null} altData={null} quantMetrics={activeToken?.strategicSignal?.quantMetrics} microstructure={activeToken?.microstructure || null} whaleMetrics={activeToken?.whaleMetrics || null} />
    </div>
  );
};

export default App;
