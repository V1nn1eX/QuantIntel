

export const SignalAction = {
  STRONG_BUY: 'STRONG_BUY',
  BUY: 'BUY',
  HOLD: 'HOLD',
  SELL: 'SELL',
  STRONG_SELL: 'STRONG_SELL',
} as const;

export type SignalAction = typeof SignalAction[keyof typeof SignalAction];

export type SignalHorizon = 'TACTICAL' | 'STRATEGIC';

export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  takerBuyBaseAssetVolume?: number;
}

export interface MarketData {
  price: number;
  change24h: number;
  candles: Candle[];
  ticker: string;
}

export interface OrderBookEntry {
  price: number;
  quantity: number;
}

export interface OrderBook {
  bids: OrderBookEntry[];
  asks: OrderBookEntry[];
  lastUpdateId: number;
}

export interface WhaleTrade {
  id: number;
  price: number;
  quantity: number;
  value: number;
  timestamp: number;
  isBuyerMaker: boolean;
}

export interface CVDPoint {
  time: number;
  cvd: number;
  price: number;
}

export interface WhaleMetrics {
  netFlow: number;
  buyVolume: number;
  sellVolume: number;
  largeTxCount: number;
  cvdHistory: CVDPoint[];
  recentTrades: WhaleTrade[];
}

export interface VolatilityProfile {
  rvShort: number;
  rvMedium: number;
  rvLong: number;
  garchVol: number; 
  dvol?: number; 
  skew?: number; 
  volArb?: 'OVERVALUED' | 'UNDERVALUED' | 'FAIR'; 
  structure: 'EXPANSION' | 'COMPRESSION' | 'INVERSION' | 'NEUTRAL';
}

export interface FootprintBucket {
  price: number;
  buyVol: number;
  sellVol: number;
  totalVol: number;
}

export interface FootprintData {
  buckets: FootprintBucket[];
  pocPrice: number;
  highVolumeNode: number;
  timestamp: number;
}

export interface MicrostructureMetrics {
  obi: number;
  obiZScore: number;
  vpin: number; 
  pressureTrend: number;
  toxicity: number;
  bidWallVolume: number;
  askWallVolume: number;
  wallBidPrice: number;
  wallAskPrice: number;
  wallBidStrength: number;
  wallAskStrength: number;
  spread: number;
  footprint?: FootprintData;
}

export interface DerivativeSnapshot {
    time: number;
    openInterest: number; 
    longShortRatio: number;
}

export interface DerivativesMetrics {
    openInterest: number; 
    openInterestValue: number; 
    openInterestTrend: 'RISING' | 'FALLING' | 'FLAT';
    openInterestChange24h: number; 
    fundingRate: number; 
    fundingZScore: number;
    longShortRatio: number; 
    topTraderLongShortRatio: number; 
    predictedSqueeze: 'LONG_SQUEEZE' | 'SHORT_SQUEEZE' | 'NONE';
    history: DerivativeSnapshot[]; 
}

export interface HeatmapLevel {
    price: number;
    intensity: number; 
    leverageTier: '100x' | '50x' | '25x' | '10x';
    side: 'LONG_LIQ' | 'SHORT_LIQ'; 
    distancePct: number;
}

export interface LiquidationMetrics {
    clusters: HeatmapLevel[];
    totalLongLiquidationRisk: number; 
    totalShortLiquidationRisk: number; 
    nearestClusterPrice: number;
    riskSkew: 'LONG_HEAVY' | 'SHORT_HEAVY' | 'NEUTRAL'; 
}

export interface AlternativeData {
  fearGreedIndex: number; 
  fundingRate: number | null; 
  longShortRatio: number | null; 
  hashRateTrend: 'UP' | 'DOWN' | 'FLAT';
}

export interface RiskMetrics {
  volatility: number; 
  winProbability: number; 
  kellyPercentage: number; 
  riskAdjustedSize: number; 
  stopLoss: number; 
  takeProfit: number; 
  riskRewardRatio: number;
}

export interface PivotPoints {
  r3: number;
  r2: number;
  r1: number;
  p: number;
  s1: number;
  s2: number;
  s3: number;
}

export interface SessionMetrics {
  currentSession: 'ASIA' | 'LONDON' | 'NY' | 'OVERLAP' | 'OFF_HOURS';
  dominantSession: 'ASIA' | 'LONDON' | 'NY';
  sessionVolumes: {
    asia: number;
    london: number;
    ny: number;
  };
}

export interface MacroMetrics {
  goldCorrelation: number; 
  goldTrend: number; 
  dxyCorrelation: number; 
  dxyTrend: number; 
  riskSentiment: number; 
}

export interface CandlePattern {
  name: string;
  type: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
  significance: 'HIGH' | 'MEDIUM' | 'LOW';
}

export interface CorrelationMatrix {
  [symbol: string]: number; 
}

export interface AssetCorrelationMatrix {
    [baseSymbol: string]: {
        [targetSymbol: string]: number;
    };
}

export interface PriceProjection {
  time: number;
  upper: number;
  lower: number;
  mean: number;
}

export interface OnChainFlows {
  inflow24h: number;
  outflow24h: number;
  netWhaleImpact: number;
  largeAlerts: string[];
}

export type HMMState = 'ACCUMULATION' | 'MARK_UP' | 'DISTRIBUTION' | 'MARK_DOWN' | 'EQUILIBRIUM';

export interface QuantMetrics {
  hurst: number; 
  regimeType: 'MEAN_REVERSION' | 'RANDOM_WALK' | 'TRENDING';
  hmmState: HMMState; 
  pivots: PivotPoints;
  nearestLevel: { name: string; price: number; distance: number };
  sessionMetrics: SessionMetrics;
  macroMetrics: MacroMetrics;
  activePatterns: CandlePattern[];
  volatilityProfile: VolatilityProfile;
  correlationMatrix?: CorrelationMatrix; 
  assetCorrelationMap?: AssetCorrelationMatrix; 
  projections?: PriceProjection[]; 
  onChain?: OnChainFlows; 
  // Added spectral property to QuantMetrics interface
  spectral?: any;
}

export interface JuryVote {
  model: string;
  verdict: SignalAction;
  confidence: number;
  rationale: string;
}

export interface SignalResult {
  score: number; 
  action: SignalAction;
  confidence: number; 
  horizon: SignalHorizon;
  isVerified?: boolean;
  verificationReason?: string;
  breakdown: {
    technical: number; 
    flow: number;     
    sentiment: number; 
    volatility: number; 
    correlation?: number;
    derivatives?: number; 
    leader?: number;
    onChain?: number;
    vpin?: number; 
  };
  riskMetrics: RiskMetrics;
  quantMetrics: QuantMetrics; 
  anomalies: string[];
  newsImpact?: 'HIGH' | 'MEDIUM' | 'LOW' | 'NONE'; 
  jury?: JuryVote[];
}

// Fix invalid type definition
export type Timeframe = '15m' | '1h' | '4h' | '1d';

export type TimeframeKey = '15m' | '1h' | '4h' | '1d';

export interface MTFResult {
  signals: Record<TimeframeKey, SignalResult>;
  compositeScore: number;
  compositeAction: SignalAction;
}

export interface RegimeHistoryEntry {
  timestamp: number;
  symbol: string; 
  action: SignalAction;
  score: number;
  priceAtSignal: number;
  outcome?: number; 
  horizon: SignalHorizon;
  tp?: number;
  sl?: number;
  side?: 'LONG' | 'SHORT' | 'FLAT';
}

export interface PerformanceMetrics {
    accuracy: number; 
    winRate: number; 
    totalSignals: number;
    lastOutcome: string; 
}

export interface RegimeBlock {
  action: SignalAction;
  startTime: number;
  endTime: number;
  startScore: number;
  endScore: number;
  startPrice: number; 
  duration: number; 
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface AIAnalysisResult {
  text: string;
  sources: GroundingSource[];
  timestamp: number;
  consensus?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

export interface NewsItem {
  headline: string;
  source: string;
  sentiment: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
  timeframe: '1H' | '4H' | '24H';
  url?: string;
}

export interface SocialMetrics {
    socialScore: number; 
    socialVolume: 'HIGH' | 'MEDIUM' | 'LOW';
    dominance: number; 
}

// Fix NewsIntelligence definition to correctly use NewsItem[] for the context property
export interface NewsIntelligence {
  breaking: NewsItem[]; 
  trending: NewsItem[]; 
  context: NewsItem[];  
  summary: string;
  socialMetrics?: SocialMetrics;
  timestamp: number;
}

export interface ExchangeTicker {
  exchange: string; 
  price: number;
  pair: string;
  updated: number;
}

export interface ArbitrageOpportunity {
  buyExchange: string;
  sellExchange: string;
  buyPrice: number;
  sellPrice: number;
  spread: number; 
  spreadPct: number; 
  timestamp: number;
}

export interface Trade {
  id: string;
  symbol: string;
  side: 'LONG' | 'SHORT';
  entryPrice: number;
  exitPrice?: number;
  exitTime?: number;
  size: number;
  entryTime: number;
  status: 'OPEN' | 'CLOSED';
  pnl?: number;
  pnlPct?: number;
}

export interface EquityPoint {
  time: number;
  value: number;
}

export interface WebhookConfig {
    url: string;
    secret: string;
    enabled: boolean;
}

export interface PaperTradingState {
  trades: Trade[];
  balance: number;
  equity: number;
  equityCurve: EquityPoint[];
  openPositions: Trade[];
  webhooks?: WebhookConfig;
}

export interface KalmanState {
    x: number; 
    p: number; 
}
