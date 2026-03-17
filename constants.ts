
export const APP_NAME = "Quantum Trade Intelligence";
export const APP_VERSION = "v5.6.2";

// Defaults
export const DEFAULT_SYMBOL = "BTCUSDT";
export const DEFAULT_TIMEFRAME = "1h";

export const SUPPORTED_ASSETS = [
  { symbol: 'BTCUSDT', name: 'Bitcoin' },
  { symbol: 'ETHUSDT', name: 'Ethereum' },
  { symbol: 'SOLUSDT', name: 'Solana' },
  { symbol: 'BNBUSDT', name: 'Binance Coin' },
  { symbol: 'ADAUSDT', name: 'Cardano' },
];

// Signal Thresholds
export const THRESHOLDS = {
  STRONG_BUY: 0.5,
  BUY: 0.25,
  SELL: -0.25,
  STRONG_SELL: -0.5,
};

// MULTI-PROVIDER FAILOVER MATRIX
export const PROVIDER_ENDPOINTS = {
  BINANCE: {
    SPOT: "https://api.binance.com/api/v3",
    FUTURES: "https://fapi.binance.com/fapi/v1",
    WEIGHT: 1200
  },
  BYBIT: {
    SPOT: "https://api.bybit.com/v5/market",
    FUTURES: "https://api.bybit.com/v5/market",
    WEIGHT: 100 // Lower public limit
  },
  GATEIO: {
    SPOT: "https://api.gateio.ws/api/v4",
    FUTURES: "https://api.gateio.ws/api/v4/futures/usdt",
    WEIGHT: 300
  }
};

export const API_ENDPOINTS = {
  BINANCE_KLINES: "https://api.binance.com/api/v3/klines",
  BINANCE_TICKER: "https://api.binance.com/api/v3/ticker/24hr",
  BINANCE_DEPTH: "https://api.binance.com/api/v3/depth",
  
  ALTERNATIVE_ME: "https://api.alternative.me/fng/",
};

export const MOCK_DATA = {
  fearGreed: 45,
  fundingRate: 0.01,
  longShortRatio: 1.15,
};
