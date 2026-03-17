
import { GoogleGenAI, Type } from "@google/genai";
import { AIAnalysisResult, MarketData, SignalResult, AlternativeData, ChatMessage, QuantMetrics, MicrostructureMetrics, NewsIntelligence, JuryVote, SignalAction, GroundingSource, NewsItem } from '../types';
import { saveData, getData } from './storageService';

const GROUNDING_QUOTA_KEY = 'grounding_quota_exceeded';
const NEWS_CACHE_PREFIX = 'news_cache_';
const JURY_CACHE_PREFIX = 'jury_cache_';

const NEWS_TTL = 30 * 60 * 1000; 
const JURY_TTL = 120 * 60 * 1000; 
const ANALYSIS_TTL = 60 * 60 * 1000; 

const isGroundingBlocked = (): boolean => {
  const blockedUntil = localStorage.getItem(GROUNDING_QUOTA_KEY);
  if (!blockedUntil) return false;
  if (Date.now() > parseInt(blockedUntil)) {
    localStorage.removeItem(GROUNDING_QUOTA_KEY);
    return false;
  }
  return true;
};

const setGroundingBlocked = () => {
  const oneHour = 60 * 60 * 1000;
  localStorage.setItem(GROUNDING_QUOTA_KEY, (Date.now() + oneHour).toString());
};

export const fetchNewsIntelligence = async (symbol: string): Promise<NewsIntelligence> => {
  if (!process.env.API_KEY) return { breaking: [], trending: [], context: [], summary: "API Key missing.", timestamp: Date.now() };

  const cacheKey = `${NEWS_CACHE_PREFIX}${symbol}`;
  const cached = await getData<NewsIntelligence>(cacheKey);
  
  if (cached && (Date.now() - cached.timestamp < NEWS_TTL)) {
    return cached;
  }

  if (isGroundingBlocked()) {
    return cached || { breaking: [], trending: [], context: [], summary: "Grounding quota protected. Using legacy data.", timestamp: Date.now() };
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const prompt = `Perform an institutional-grade search for ${symbol} market news, regulatory updates, and social sentiment on Twitter/Reddit. Return a JSON object with: 
    1. summary (string: a 20-word executive summary)
    2. items (array of objects: {headline, source, sentiment: 'BULLISH'|'BEARISH'|'NEUTRAL', timeframe: '1H'|'4H'|'24H', url})
    3. socialMetrics (object: { socialScore: number(0-100), socialVolume: 'HIGH'|'MEDIUM'|'LOW', dominance: number(percentage) }). 
    Only return valid JSON.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: { 
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json" 
      },
    });

    const parsed = JSON.parse(response.text || "{}");
    const newsItems: NewsItem[] = parsed.items || [];

    // The context property is now correctly typed as NewsItem[] in types.ts
    const result: NewsIntelligence = {
      breaking: newsItems.filter(i => i.timeframe === '1H'),
      trending: newsItems.filter(i => i.timeframe === '4H'),
      context: newsItems.filter(i => i.timeframe === '24H'),
      summary: parsed.summary || "No major events detected.",
      socialMetrics: parsed.socialMetrics || { socialScore: 50, socialVolume: 'MEDIUM', dominance: 0 },
      timestamp: Date.now()
    };

    await saveData(cacheKey, result);
    return result;
  } catch (error: any) {
    if (error?.message?.includes('429')) setGroundingBlocked();
    return cached || { breaking: [], trending: [], context: [], summary: "News service temporarily restricted.", timestamp: Date.now() };
  }
};

export const runConsensusAnalysis = async (
    market: MarketData, 
    signal: SignalResult
): Promise<JuryVote[]> => {
    if (!process.env.API_KEY) return [];

    const cacheKey = `${JURY_CACHE_PREFIX}${market.ticker}`;
    const cached = await getData<JuryVote[]>(cacheKey);
    
    if (cached && Array.isArray(cached) && cached.length > 0) {
        return cached;
    }

    if (isGroundingBlocked()) return [];

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const prompt = `Act as a Head of Research at a crypto fund. Audit the current quantitative signals for ${market.ticker}. 
    Quant Score: ${signal.score}. Verdict: ${signal.action}. Confidence: ${signal.confidence}%.
    Use Google Search to cross-reference these signals with current macroeconomic factors or crypto-specific catalysts. 
    Return JSON: {verdict: SignalAction, confidence: number, rationale: string}.`;

    const votes: JuryVote[] = [];
    try {
        const resp = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: prompt,
            config: { 
              tools: [{ googleSearch: {} }],
              responseMimeType: "application/json" 
            }
        });
        const data = JSON.parse(resp.text || "{}");
        votes.push({
            model: 'Quant Engine Auditor',
            verdict: data.verdict as SignalAction,
            confidence: data.confidence,
            rationale: data.rationale
        });
    } catch (e: any) { 
      if (e?.message?.includes('429')) setGroundingBlocked();
    }

    if (votes.length > 0) await saveData(cacheKey, votes);
    return votes;
};

export const analyzeMarket = async (
  market: MarketData,
  signal: SignalResult,
  quant: QuantMetrics | undefined,
  microstructure: MicrostructureMetrics | null,
  whaleMetrics?: any,
  liquidationData?: any
): Promise<AIAnalysisResult> => {
  if (!process.env.API_KEY) return { text: "API Key missing.", sources: [], timestamp: Date.now() };

  const cacheKey = `analysis_${market.ticker}`;
  const cached = await getData<AIAnalysisResult>(cacheKey);
  if (cached && (Date.now() - cached.timestamp < ANALYSIS_TTL)) return cached;

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const useGrounding = !isGroundingBlocked();
    
    const btcCorr = quant?.assetCorrelationMap?.[market.ticker]?.['BTCUSDT'] || 'N/A';
    
    const prompt = `Perform a high-density audit of ${market.ticker}. 
    SPOT PRICE: $${market.price.toLocaleString()}. 
    QUANT REGIME: ${quant?.regimeType} (Hurst: ${quant?.hurst.toFixed(3)}).
    CORRELATION PROFILE: Correlation vs BTC is ${btcCorr}. 
    HMM STATE: ${quant?.hmmState}.
    VOL ARBITRAGE: ${quant?.volatilityProfile.volArb}. RV: ${(quant?.volatilityProfile.garchVol * 100).toFixed(2)}% vs DVOL: ${quant?.volatilityProfile.dvol}%. Skew: ${quant?.volatilityProfile.skew}.
    MICROSTRUCTURE: OBI ${microstructure?.obi.toFixed(2)}, VPIN ${microstructure?.vpin.toFixed(2)}. 
    FOOTPRINT POC: $${microstructure?.footprint?.pocPrice.toLocaleString()}.
    WHALE FLOW: Net Flow $${(whaleMetrics?.netFlow || 0).toLocaleString()}.
    LIQUIDATION RISK: Total Risk $${(liquidationData?.totalLongLiquidationRisk || 0).toLocaleString()} (Long) / $${(liquidationData?.totalShortLiquidationRisk || 0).toLocaleString()} (Short).
    
    Synthesize these data points into a strategic outlook. Use Google Search to identify news explanations for volume nodes or volatility shifts. 
    Pay special attention to the Correlation Profile: is this asset decoupling or moving in lockstep with the macro trend?
    Provide a professional institutional review.`;

    const config: any = {};
    if (useGrounding) config.tools = [{ googleSearch: {} }];

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: config,
    });

    const sources: GroundingSource[] = [];
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    if (chunks) {
        chunks.forEach((chunk: any) => {
            if (chunk.web) sources.push({ title: chunk.web.title || 'Source', uri: chunk.web.uri });
        });
    }

    const result = { text: response.text || "Analysis complete.", sources, timestamp: Date.now() };
    await saveData(cacheKey, result);
    return result;
  } catch (error: any) {
    if (error?.message?.includes('429')) setGroundingBlocked();
    return { text: "Technical analysis restricted due to rate limits. Current market regime: " + (quant?.hmmState || "Normal") + ".", sources: [], timestamp: Date.now() };
  }
};

export const sendChatMessage = async (userInput: string, history: any[], context: any) => {
    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const btcCorr = context.quant?.assetCorrelationMap?.[context.market?.ticker]?.['BTCUSDT'] || 'N/A';
        
        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: `Question: ${userInput}. 
            Current Terminal State: 
            Ticker: ${context.market?.ticker} at $${context.market?.price}. 
            Vol Arb: ${context.quant?.volatilityProfile?.volArb}. 
            Correlation vs BTC: ${btcCorr}.
            Footprint POC: $${context.microstructure?.footprint?.pocPrice}.
            Whale Net Flow: $${context.whaleMetrics?.netFlow}.
            Hurst: ${context.quant?.hurst.toFixed(3)}.`,
        });
        return response.text || "I'm processing your request...";
    } catch { return "Service temporarily unavailable."; }
};
