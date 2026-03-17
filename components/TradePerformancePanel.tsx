
import React, { useState } from 'react';
import { RegimeHistoryEntry, SignalAction } from '../types';
import { format } from 'date-fns';

interface TradePerformancePanelProps {
  history: RegimeHistoryEntry[];
  currentPrice: number;
  symbol: string; 
}

const TradePerformancePanel: React.FC<TradePerformancePanelProps> = ({ history, currentPrice, symbol }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const trades = history.filter(h => h.symbol === symbol && h.action !== SignalAction.HOLD).slice(0, 50);
    
  const calculatePnL = (t: RegimeHistoryEntry) => {
    if (t.symbol !== symbol || !t.priceAtSignal || t.action === SignalAction.HOLD || t.priceAtSignal <= 0 || currentPrice <= 0) return 0;
    const priceDiff = currentPrice - t.priceAtSignal;
    return t.side === 'LONG' ? priceDiff : -priceDiff;
  };

  const calculatePnLPct = (t: RegimeHistoryEntry) => {
    if (t.symbol !== symbol || !t.priceAtSignal || t.priceAtSignal <= 0 || t.action === SignalAction.HOLD || currentPrice <= 0) return 0;
    const pnl = calculatePnL(t);
    return Math.max(Math.min((pnl / t.priceAtSignal) * 100, 500), -100);
  };

  const activeSignals = trades.filter(t => {
      if (!t.tp || !t.sl || currentPrice <= 0) return false;
      return t.side === 'LONG' 
        ? (currentPrice < t.tp && currentPrice > t.sl)
        : (currentPrice > t.tp && currentPrice < t.sl);
  }).length;

  const totalPnLPct = trades.length > 0 ? trades.reduce((acc, t) => acc + calculatePnLPct(t), 0) / trades.length : 0;

  return (
    <div className="bg-quantum-800 border border-quantum-700/50 rounded-xl overflow-hidden mt-6 transition-all duration-300">
      <button onClick={() => setIsExpanded(!isExpanded)} className="w-full flex items-center justify-between p-4 bg-quantum-900/40 hover:bg-quantum-900/60 transition-colors">
        <div className="flex items-center gap-3">
            <div className={`w-2 h-2 rounded-full ${totalPnLPct >= 0 ? 'bg-quantum-success shadow-[0_0_8px_#10b981]' : 'bg-quantum-danger shadow-[0_0_8px_#ef4444]'}`}></div>
            <h3 className="text-sm font-bold text-gray-200 uppercase tracking-widest font-mono">{symbol.replace('USDT', '')} Forensic Performance Log</h3>
        </div>
        <div className="flex items-center gap-6">
            <div className="hidden md:flex gap-4">
                <div className="text-right"><div className="text-[8px] text-gray-500 uppercase">Signals</div><div className="text-xs font-mono font-bold text-white">{trades.length}</div></div>
                <div className="text-right"><div className="text-[8px] text-gray-500 uppercase">Active</div><div className="text-xs font-mono font-bold text-quantum-accent">{activeSignals}</div></div>
                <div className="text-right"><div className="text-[8px] text-gray-500 uppercase">Avg PnL</div><div className={`text-xs font-mono font-bold ${totalPnLPct >= 0 ? 'text-quantum-success' : 'text-quantum-danger'}`}>{totalPnLPct >= 0 ? '+' : ''}{totalPnLPct.toFixed(2)}%</div></div>
            </div>
            <svg xmlns="http://www.w3.org/2000/svg" className={`h-4 w-4 text-gray-500 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
        </div>
      </button>
      <div className={`transition-all duration-300 ease-in-out ${isExpanded ? 'max-h-[1000px] opacity-100' : 'max-h-0 opacity-0'} overflow-hidden`}>
        <div className="p-4 border-t border-quantum-700/50">
            {trades.length === 0 ? (<div className="py-10 text-center text-gray-600 font-mono text-xs italic uppercase tracking-widest">No historical {symbol} signals captured in current engine cycle</div>) : (
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-[10px] font-mono">
                        <thead><tr className="text-gray-500 uppercase border-b border-quantum-700/30 pb-2"><th className="pb-2 font-semibold">Time</th><th className="pb-2 font-semibold">Action</th><th className="pb-2 font-semibold">Entry ({symbol})</th><th className="pb-2 font-semibold">TP</th><th className="pb-2 font-semibold">SL</th><th className="pb-2 font-semibold text-right">PnL (Est)</th><th className="pb-2 font-semibold text-right">Status</th></tr></thead>
                        <tbody className="divide-y divide-quantum-700/20">{trades.map((t, i) => {
                                const pnl = calculatePnLPct(t);
                                let status = 'OPEN';
                                if (t.tp && t.sl && currentPrice > 0) {
                                    if (t.side === 'LONG') {
                                        if (currentPrice >= t.tp) status = 'TP HIT';
                                        else if (currentPrice <= t.sl) status = 'SL HIT';
                                    } else if (t.side === 'SHORT') {
                                        if (currentPrice <= t.tp) status = 'TP HIT';
                                        else if (currentPrice >= t.sl) status = 'SL HIT';
                                    }
                                }
                                return (<tr key={i} className="hover:bg-quantum-900/30 transition-colors"><td className="py-3 text-gray-400">{format(t.timestamp, 'HH:mm:ss')}</td><td className={`py-3 font-bold ${t.side === 'LONG' ? 'text-emerald-400' : 'text-rose-400'}`}>{t.side} <span className={t.horizon === 'STRATEGIC' ? 'text-purple-400 font-extrabold' : 'text-gray-500'}>({t.horizon === 'TACTICAL' ? 'TAC' : 'STR'})</span></td><td className="py-3 text-white">${t.priceAtSignal.toLocaleString()}</td><td className="py-3 text-emerald-500/80">${t.tp?.toLocaleString() || 'N/A'}</td><td className="py-3 text-rose-500/80">${t.sl?.toLocaleString() || 'N/A'}</td><td className={`py-3 text-right font-bold ${pnl >= 0 ? 'text-quantum-success' : 'text-quantum-danger'}`}>{pnl >= 0 ? '+' : ''}{pnl.toFixed(2)}%</td><td className="py-3 text-right"><span className={`px-1.5 py-0.5 rounded-[2px] text-[8px] font-bold ${status === 'TP HIT' ? 'bg-emerald-900/40 text-emerald-400 border border-emerald-500/20' : status === 'SL HIT' ? 'bg-rose-900/40 text-rose-400 border border-rose-500/20' : 'bg-blue-900/40 text-blue-400 border border-blue-500/20'}`}>{status}</span></td></tr>);
                            })}</tbody>
                    </table>
                </div>
            )}
        </div>
        <div className="bg-quantum-900/60 p-3 text-center border-t border-quantum-700/50">
             <p className="text-[9px] text-gray-600 font-mono italic uppercase tracking-wider">Asset attribution engine active // Fixed directional risk logic // Signal persistence layer enabled</p>
        </div>
      </div>
    </div>
  );
};

export default TradePerformancePanel;
