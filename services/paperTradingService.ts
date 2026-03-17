
import { SignalResult, SignalAction, Trade, PaperTradingState, EquityPoint } from '../types';
import { saveData, getData } from './storageService';

const STORE_KEY = 'paper_trading_state';
const INITIAL_BALANCE = 10000;

export const initPaperTrading = async (): Promise<PaperTradingState> => {
    const saved = await getData<PaperTradingState>(STORE_KEY);
    if (saved) return saved;

    const initial: PaperTradingState = {
        trades: [],
        balance: INITIAL_BALANCE,
        equity: INITIAL_BALANCE,
        equityCurve: [{ time: Date.now(), value: INITIAL_BALANCE }],
        openPositions: []
    };
    await saveData(STORE_KEY, initial);
    return initial;
};

// NEW: Helper for Background Execution that loads/saves independently
export const executeBackgroundTrade = async (
    symbol: string,
    currentPrice: number,
    signal: SignalResult
): Promise<void> => {
    // 1. Load latest state from DB
    const state = await initPaperTrading();
    
    // 2. Process logic
    const updatedState = await processPaperTradeLogic(state, signal, currentPrice, symbol);
    
    // 3. Save back to DB
    await saveData(STORE_KEY, updatedState);
};

export const processPaperTrade = async (
    currentState: PaperTradingState,
    signal: SignalResult,
    currentPrice: number,
    symbol: string
): Promise<PaperTradingState> => {
    const newState = await processPaperTradeLogic(currentState, signal, currentPrice, symbol);
    await saveData(STORE_KEY, newState);
    return newState;
};

// Refactored logic to be pure for reuse
const processPaperTradeLogic = async (
    currentState: PaperTradingState,
    signal: SignalResult,
    currentPrice: number,
    symbol: string
): Promise<PaperTradingState> => {
    const newState = { ...currentState };
    const now = Date.now();
    
    // Check for Exits
    const openLong = newState.openPositions.find(p => p.symbol === symbol && p.side === 'LONG');
    
    if (openLong) {
        const shouldClose = signal.action === SignalAction.HOLD || signal.action === SignalAction.SELL || signal.action === SignalAction.STRONG_SELL;
        if (shouldClose) {
            const pnl = (currentPrice - openLong.entryPrice) * openLong.size;
            openLong.exitPrice = currentPrice;
            // Fix: exitTime is now defined in the Trade interface
            openLong.exitTime = now;
            openLong.status = 'CLOSED';
            // Fix: pnl and pnlPct are now defined in the Trade interface
            openLong.pnl = pnl;
            openLong.pnlPct = ((currentPrice - openLong.entryPrice) / openLong.entryPrice) * 100;

            newState.balance += (openLong.entryPrice * openLong.size) + pnl;
            newState.trades.unshift(openLong);
            newState.openPositions = newState.openPositions.filter(p => p.id !== openLong.id);
        }
    }

    // Check for Entries
    if (!openLong) {
        const shouldBuy = signal.action === SignalAction.STRONG_BUY || signal.action === SignalAction.BUY;
        if (shouldBuy) {
            const riskSize = Math.min(signal.riskMetrics.riskAdjustedSize, 0.2); 
            const entryValue = newState.balance * riskSize;
            const size = entryValue / currentPrice;

            if (entryValue > 10) { 
                const newTrade: Trade = {
                    id: `trade_${symbol}_${now}`,
                    symbol,
                    side: 'LONG',
                    entryPrice: currentPrice,
                    size,
                    entryTime: now,
                    status: 'OPEN'
                };
                
                newState.balance -= entryValue; 
                newState.openPositions.push(newTrade);
            }
        }
    }

    // Update Equity
    const openValue = newState.openPositions.reduce((acc, p) => {
        // We only know the exact price of the 'symbol' passed in this function
        // For other open positions, we use their entryPrice as a fallback if we don't have a live feed map
        // This is a limitation of background processing without a global price map
        const price = p.symbol === symbol ? currentPrice : p.entryPrice; 
        return acc + (p.size * price);
    }, 0); 

    newState.equity = newState.balance + openValue;

    const lastPoint = newState.equityCurve[newState.equityCurve.length - 1];
    if (!lastPoint || now - lastPoint.time > 3600 * 1000) {
        newState.equityCurve.push({ time: now, value: newState.equity });
    } else {
        lastPoint.value = newState.equity;
        lastPoint.time = now;
    }
    
    if (newState.equityCurve.length > 500) {
        newState.equityCurve = newState.equityCurve.slice(-500);
    }

    return newState;
};
