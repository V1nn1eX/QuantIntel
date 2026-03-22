
import { OrderBook, WhaleTrade } from '../types';

type DepthCallback = (depth: OrderBook) => void;
type TradeCallback = (trade: WhaleTrade) => void;

/**
 * Validates the structure of incoming Binance WebSocket messages.
 */
export class MessageValidator {
  static isDepthMessage(data: any): boolean {
    return (
      data &&
      Array.isArray(data.bids) &&
      Array.isArray(data.asks) &&
      typeof data.lastUpdateId === 'number'
    );
  }

  static isTradeMessage(data: any): boolean {
    return (
      data &&
      typeof data.a === 'number' && // Aggregate trade ID
      typeof data.p === 'string' && // Price
      typeof data.q === 'string' && // Quantity
      typeof data.T === 'number' && // Trade time
      typeof data.m === 'boolean'   // Is buyer maker
    );
  }

  static isValidEnvelope(message: any): boolean {
    return (
      message &&
      typeof message.stream === 'string' &&
      message.data !== undefined
    );
  }
}

export class BinanceWebSocket {
  private ws: WebSocket | null = null;
  private symbol: string = '';
  private depthCallback: DepthCallback | null = null;
  private tradeCallback: TradeCallback | null = null;
  private pingInterval: any = null;

  constructor() {}

  connect(symbol: string, onDepth: DepthCallback, onTrade: TradeCallback) {
    if (this.ws) {
      this.disconnect();
    }

    this.symbol = symbol.toLowerCase();
    this.depthCallback = onDepth;
    this.tradeCallback = onTrade;

    // Subscribe to Depth (Top 20 updates 100ms) and Aggregated Trades
    const streams = `${this.symbol}@depth20@100ms/${this.symbol}@aggTrade`;
    this.ws = new WebSocket(`wss://stream.binance.com:9443/stream?streams=${streams}`);

    this.ws.onopen = () => {
      console.log(`WS Connected: ${this.symbol}`);
    };

    this.ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);

        if (!MessageValidator.isValidEnvelope(message)) {
          console.warn('Invalid WS message envelope received');
          return;
        }

        const stream = message.stream;
        const data = message.data;

        if (stream.includes('depth20')) {
          if (MessageValidator.isDepthMessage(data)) {
            this.handleDepth(data);
          } else {
            console.warn('Invalid Depth message data received');
          }
        } else if (stream.includes('aggTrade')) {
          if (MessageValidator.isTradeMessage(data)) {
            this.handleTrade(data);
          } else {
            console.warn('Invalid Trade message data received');
          }
        }
      } catch (e) {
        // Silent fail on parse error
      }
    };

    this.ws.onerror = (err) => {
      console.warn("WS Error", err);
    };

    this.ws.onclose = () => {
      console.log("WS Closed");
    };
  }

  private handleDepth(data: any) {
    if (!this.depthCallback) return;
    
    // Map Binance WS Depth format to our OrderBook interface
    const ob: OrderBook = {
      bids: data.bids.map((b: any[]) => ({ price: parseFloat(b[0]), quantity: parseFloat(b[1]) })),
      asks: data.asks.map((a: any[]) => ({ price: parseFloat(a[0]), quantity: parseFloat(a[1]) })),
      lastUpdateId: data.lastUpdateId
    };
    
    this.depthCallback(ob);
  }

  private handleTrade(data: any) {
    if (!this.tradeCallback) return;

    const trade: WhaleTrade = {
      id: data.a,
      price: parseFloat(data.p),
      quantity: parseFloat(data.q),
      value: parseFloat(data.p) * parseFloat(data.q),
      timestamp: data.T,
      isBuyerMaker: data.m 
    };

    this.tradeCallback(trade);
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
    }
  }
}

export const webSocketService = new BinanceWebSocket();
