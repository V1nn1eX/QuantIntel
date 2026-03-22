import { SignalAction } from '../types.ts';
import type { SignalResult, AlternativeData, Candle, MicrostructureMetrics, Timeframe, MTFResult, QuantMetrics, PivotPoints, SessionMetrics, MacroMetrics, CandlePattern, WhaleTrade, WhaleMetrics, VolatilityProfile, SignalHorizon, RiskMetrics, PerformanceMetrics, NewsIntelligence, ExchangeTicker, DerivativesMetrics, CVDPoint, LiquidationMetrics, HeatmapLevel, KalmanState, PriceProjection, FootprintData, FootprintBucket, HMMState, OrderBook } from '../types.ts';
import { THRESHOLDS } from '../constants.ts';

export const getStandardDeviation = (data: number[]): number => {
  const n = data.length;
  if (n === 0) return 0;
  let sum = 0;
  for (let i = 0; i < n; i++) sum += data[i];
  const mean = sum / n;
  let variance = 0;
  for (let i = 0; i < n; i++) variance += Math.pow(data[i] - mean, 2);
  variance = variance / n;
  return Math.sqrt(variance);
};

// Calculate Kurtosis for Kelly Penalty [EVIDENCE: Excess Kurtosis increases ruin risk]
const calculateKurtosis = (returns: number[]): number => {
  const n = returns.length;
  if (n < 4) return 0;
  const mean = returns.reduce((a, b) => a + b, 0) / n;
  const std = getStandardDeviation(returns);
  if (std === 0) return 0;
  const fourthMoment = returns.reduce((a, b) => a + Math.pow(b - mean, 4), 0) / n;
  return (fourthMoment / Math.pow(std, 4)) - 3;
};

export const calculatePearsonCorrelation = (x: number[], y: number[]): number => {
  const n = Math.min(x.length, y.length);
  if (n < 2) return 0;
  let sumX = 0, sumY = 0;
  for (let i = 0; i < n; i++) { sumX += x[i]; sumY += y[i]; }
  const muX = sumX / n, muY = sumY / n;
  let num = 0, denX = 0, denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = x[i] - muX, dy = y[i] - muY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  return num / (Math.sqrt(denX * denY) || 1);
};

export const calculateZScore = (value: number, history: number[]): number => {
  if (history.length < 5) return 0;
  let sum = 0;
  for (let i = 0; i < history.length; i++) sum += history[i];
  const mean = sum / history.length;
  const std = getStandardDeviation(history);
  return std < 0.000001 ? 0 : (value - mean) / std;
};

export const calculateRSI = (candles: Candle[], period: number = 14): number => {
  if (candles.length < period + 1) return 50;
  let gains = 0, losses = 0;
  for (let i = candles.length - period; i < candles.length; i++) {
    const diff = candles[i].close - candles[i - 1].close;
    if (diff >= 0) gains += diff; else losses -= diff;
  }
  if (losses === 0) return 100;
  const rs = gains / losses;
  return 100 - (100 / (1 + rs));
};

export const detectCandlePatterns = (candles: Candle[]): CandlePattern[] => {
  if (candles.length < 3) return [];
  const patterns: CandlePattern[] = [];
  const last = candles[candles.length - 1];
  const prev = candles[candles.length - 2];
  
  if (prev.close < prev.open && last.close > last.open && last.close > prev.open && last.open < prev.close) {
    patterns.push({ name: 'Bullish Engulfing', type: 'BULLISH', significance: 'HIGH' });
  }
  if (prev.close > prev.open && last.close < last.open && last.close < prev.open && last.open > prev.close) {
    patterns.push({ name: 'Bearish Engulfing', type: 'BEARISH', significance: 'HIGH' });
  }
  return patterns;
};

export const calculatePriceProjections = (price: number, hurst: number, vol: number, time: number): PriceProjection[] => {
  const projections: PriceProjection[] = [];
  const drift = (hurst - 0.5) * 0.05;
  for (let i = 1; i <= 10; i++) {
    const stepTime = time + i * 3600000;
    const expectedChange = price * drift * (i / 10);
    const volBand = price * vol * Math.sqrt(i) * 2;
    projections.push({
      time: stepTime,
      mean: price + expectedChange,
      upper: price + expectedChange + volBand,
      lower: price + expectedChange - volBand
    });
  }
  return projections;
};

export const calculateSignal = (
  altData: AlternativeData,
  candles: Candle[],
  quantMetrics: QuantMetrics,
  micro: MicrostructureMetrics | null,
  currentRegime: SignalAction,
  duration: number,
  whales: WhaleMetrics | null,
  mtf: any,
  horizon: SignalHorizon,
  perf: PerformanceMetrics,
  news: NewsIntelligence | null,
  tf: Timeframe,
  derivatives: DerivativesMetrics | null,
  leaderScore: number,
  kalman: KalmanState,
  liq: LiquidationMetrics | null,
  symbol: string
): SignalResult => {
  const anomalies: string[] = [];
  if (!candles.length || !quantMetrics?.volatilityProfile) {
    return {
      score: 0, action: SignalAction.HOLD, confidence: 0, horizon,
      breakdown: { technical: 0, flow: 0, sentiment: 0, volatility: 0 },
      riskMetrics: { volatility: 0, winProbability: 0, kellyPercentage: 0, riskAdjustedSize: 0, stopLoss: 0, takeProfit: 0, riskRewardRatio: 0 },
      quantMetrics: quantMetrics || {} as any, anomalies: ["Data_Gap"]
    };
  }

  const pLatest = candles[candles.length - 1].close;
  const returns = candles.slice(-50).map((c, i, arr) => i > 0 ? (c.close - arr[i-1].close) / arr[i-1].close : 0);
  const rsi = calculateRSI(candles, 14);
  const { hurst, spectral } = quantMetrics;

  // DYNAMIC WEIGHTING ENGINE (Based on Spectral SNR)
  const snr = spectral?.signalToNoiseRatio || 0;
  const isTrending = hurst > 0.55;
  const garch = quantMetrics.volatilityProfile.garchVol;
  
  // Weights adapt based on market state
  let techWeight = 0.3, flowWeight = 0.4, sentimentWeight = 0.2, spectralWeight = 0.1;
  
  if (snr > 3.0) {
    spectralWeight = 0.35; // Trust the periodicity
    techWeight = 0.2;
  }
  if (isTrending) {
    techWeight = 0.5; // Trust the momentum
    flowWeight = 0.2;
  }
  if (garch > 0.04) {
    flowWeight = 0.55; // Order flow dominates in high vol
    techWeight = 0.15;
  }

  const alphaScore = (rsi - 50) / 50;
  const betaScore = micro ? (micro.obi * 0.4 + (micro.vpin - 0.5) * 0.6) : 0;
  const sentimentScore = (altData.fearGreedIndex - 50) / 50;
  const cycleScore = spectral?.isCyclic ? (alphaScore > 0 ? 1 : -1) * (snr / 10) : 0;

  const rawComposite = (alphaScore * techWeight) + 
                       (betaScore * flowWeight) + 
                       (sentimentScore * sentimentWeight) + 
                       (cycleScore * spectralWeight);

  // VOLATILITY-ADJUSTED DYNAMIC THRESHOLDS
  let action = SignalAction.HOLD;
  const thresholdFactor = 1 + (garch * 12); // Higher vol = higher conviction needed
  const buyThreshold = THRESHOLDS.BUY * thresholdFactor;
  const sellThreshold = THRESHOLDS.SELL * thresholdFactor;

  if (rawComposite > buyThreshold * 1.6) action = SignalAction.STRONG_BUY;
  else if (rawComposite > buyThreshold) action = SignalAction.BUY;
  else if (rawComposite < sellThreshold * 1.6) action = SignalAction.STRONG_SELL;
  else if (rawComposite < sellThreshold) action = SignalAction.SELL;

  // FRACTIONAL KELLY WITH KURTOSIS PENALTY
  const kurtosis = calculateKurtosis(returns);
  const winProb = isTrending ? 0.61 : 0.53;
  const rr = 1.8;
  const rawKelly = (winProb * rr - (1 - winProb)) / rr;
  
  // Penalty for "Fat Tails": SafetyFactor = 0.25 * (1 / (1 + Kurtosis/3))
  const safetyFactor = 0.25 * (1 / (1 + Math.max(0, kurtosis) / 3));
  const kellyAdjusted = Math.max(0, Math.min(rawKelly * safetyFactor, 0.05));

  const atr = getStandardDeviation(candles.slice(-20).map(c => c.high - c.low));
  const isShort = action.includes('SELL');
  const sl = pLatest + (isShort ? 1 : -1) * (atr * 2.2);
  const tp = pLatest + (isShort ? -1 : 1) * (atr * 3.8);

  return {
    score: parseFloat(rawComposite.toFixed(3)),
    action,
    confidence: Math.min(96, 45 + (snr * 6) + (Math.abs(hurst - 0.5) * 110)),
    horizon,
    breakdown: { technical: alphaScore, flow: betaScore, sentiment: sentimentScore, volatility: garch, vpin: micro?.vpin },
    riskMetrics: {
      volatility: garch, winProbability: winProb, kellyPercentage: kellyAdjusted, 
      riskAdjustedSize: kellyAdjusted, stopLoss: sl, takeProfit: tp, riskRewardRatio: rr
    },
    quantMetrics, anomalies
  };
};

export const calculateMTFSignal = (alt: AlternativeData, mtfData: any, macro: MacroMetrics, currentAction: SignalAction, duration: number, news: NewsIntelligence, leader: number, baseQuant: QuantMetrics, liq: LiquidationMetrics | null): MTFResult => {
  const signals: Record<Timeframe, SignalResult> = {} as any;
  const tfs: Timeframe[] = ['15m', '1h', '4h', '1d'];
  tfs.forEach(tf => {
    const candles = mtfData[tf] || [];
    signals[tf] = calculateSignal(alt, candles, baseQuant, null, currentAction, duration, null, null, 'TACTICAL', { accuracy: 0, winRate: 0, totalSignals: 0, lastOutcome: '' }, news, tf, null, leader, { x: 0, p: 1 }, liq, 'MTF');
  });
  const scores = (Object.values(signals) as SignalResult[]).map(s => s.score);
  const compositeScore = scores.reduce((a, b) => a + b, 0) / (scores.length || 1);
  return { signals, compositeScore, compositeAction: compositeScore > 0.25 ? SignalAction.BUY : compositeScore < -0.25 ? SignalAction.SELL : SignalAction.HOLD };
};

export const calculateMicrostructure = (ob: OrderBook, candles: Candle[], trades: WhaleTrade[] = [], history: FootprintData[] = []): MicrostructureMetrics => {
  let tb = 0, ta = 0;
  for (let i = 0; i < ob.bids.length; i++) tb += ob.bids[i].quantity;
  for (let i = 0; i < ob.asks.length; i++) ta += ob.asks[i].quantity;
  const obi = (tb - ta) / (tb + ta || 1);
  
  // Re-calculating VPIN toxicity
  const vpin = calculateVPIN(candles);

  return {
    obi, obiZScore: 0, vpin, pressureTrend: 0, toxicity: vpin * 100,
    bidWallVolume: tb, askWallVolume: ta, wallBidPrice: ob.bids[0].price, wallAskPrice: ob.asks[0].price,
    wallBidStrength: 1.0, wallAskStrength: 1.0, spread: ob.asks[0].price - ob.bids[0].price,
    footprint: { buckets: [], pocPrice: 0, highVolumeNode: 0, timestamp: Date.now() }
  };
};

const calculateVPIN = (candles: Candle[]): number => {
  if (candles.length < 10) return 0.5;
  const slices = candles.slice(-20);
  let vpinSum = 0;
  slices.forEach(c => {
    const buyVol = c.takerBuyBaseAssetVolume || (c.volume * 0.5);
    const sellVol = c.volume - buyVol;
    vpinSum += Math.abs(buyVol - sellVol) / (buyVol + sellVol || 1);
  });
  return vpinSum / slices.length;
};

export const calculateVolatilityProfile = (c: Candle[], dvol: number, skew: number): VolatilityProfile => {
  const returns = c.slice(-30).map((cand, i, arr) => i > 0 ? (cand.close - arr[i - 1].close) / arr[i - 1].close : 0);
  const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
  const variance = returns.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / returns.length;
  return { rvShort: 0.4, rvMedium: 0.35, rvLong: 0.3, garchVol: Math.sqrt(variance), dvol, skew, volArb: 'FAIR', structure: 'NEUTRAL' };
};

export const calculatePivotPoints = (candles: Candle[], currentPrice: number): { pivots: PivotPoints, nearestLevel: { name: string, price: number, distance: number } } => {
  const h = Math.max(...candles.map(c => c.high)), l = Math.min(...candles.map(c => c.low)), cl = candles[candles.length-1].close;
  const p = (h + l + cl) / 3;
  return { pivots: { p, r1: 2*p-l, r2: p+(h-l), r3: h+2*(p-l), s1: 2*p-h, s2: p-(h-l), s3: l-2*(h-p) }, nearestLevel: { name: 'Pivot', price: p, distance: 0 } };
};

export const calculateSessionMetrics = (c: Candle[]) => ({ currentSession: 'NY', dominantSession: 'NY', sessionVolumes: { asia: 100, london: 200, ny: 300 } } as SessionMetrics);

export const calculateLiquidationHeatmap = (c: Candle[], p: number): LiquidationMetrics => {
  return { clusters: [], totalLongLiquidationRisk: 0, totalShortLiquidationRisk: 0, nearestClusterPrice: p, riskSkew: 'NEUTRAL' };
};

export const analyzeWhaleFlow = (t: WhaleTrade[]) => {
  const buyV = t.filter(x => !x.isBuyerMaker).reduce((a, b) => a + b.value, 0);
  const sellV = t.filter(x => x.isBuyerMaker).reduce((a, b) => a + b.value, 0);
  return { netFlow: buyV - sellV, buyVolume: buyV, sellVolume: sellV, largeTxCount: t.length, cvdHistory: [], recentTrades: t };
};