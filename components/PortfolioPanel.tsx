
import React, { useState, useEffect } from 'react';
import { SignalResult, SignalAction, PaperTradingState, RegimeHistoryEntry, WebhookConfig } from '../types';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { format } from 'date-fns';

interface PortfolioPanelProps {
  signal: SignalResult | null;
  currentPrice: number;
  entryPrice: number;
  paperState?: PaperTradingState | null;
  history?: RegimeHistoryEntry[];
  symbol?: string;
  onUpdateWebhooks?: (config: WebhookConfig) => void;
}

const PortfolioPanel: React.FC<PortfolioPanelProps> = ({ signal, currentPrice, entryPrice, paperState, history = [], symbol = 'ASSET', onUpdateWebhooks }) => {
  const [balance, setBalance] = useState<number>(10000);
  const [view, setView] = useState<'LIVE' | 'HISTORY' | 'HOOKS'>('LIVE');
  const [hookUrl, setHookUrl] = useState(paperState?.webhooks?.url || '');

  const saveHooks = () => {
      onUpdateWebhooks?.({ url: hookUrl, secret: 'quantum_sec', enabled: true });
  };

  if (!signal) return null;

  const { riskMetrics, action } = signal;
  const kellySizeUSD = balance * riskMetrics.riskAdjustedSize;
  const tradeHistory = history.filter(h => h.action !== SignalAction.HOLD);

  return (
    <div className="bg-quantum-800 border border-quantum-700/50 rounded-xl p-5 flex flex-col h-full">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-gray-200 font-semibold uppercase tracking-wide text-xs flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-quantum-accent animate-pulse"></span>
            Execution Terminal
        </h3>
        <div className="flex bg-quantum-900/50 rounded p-0.5 border border-quantum-700/50">
            <button onClick={() => setView('LIVE')} className={`text-[9px] px-2 py-0.5 rounded transition-colors ${view === 'LIVE' ? 'bg-quantum-700 text-white shadow-sm' : 'text-gray-500 hover:text-gray-300'}`}>LIVE</button>
            <button onClick={() => setView('HISTORY')} className={`text-[9px] px-2 py-0.5 rounded transition-colors ${view === 'HISTORY' ? 'bg-quantum-700 text-white shadow-sm' : 'text-gray-500 hover:text-gray-300'}`}>HISTORY</button>
            <button onClick={() => setView('HOOKS')} className={`text-[9px] px-2 py-0.5 rounded transition-colors ${view === 'HOOKS' ? 'bg-quantum-700 text-white shadow-sm' : 'text-gray-500 hover:text-gray-300'}`}>HOOKS</button>
        </div>
      </div>

      {view === 'LIVE' && (
        <div className="flex-1 flex flex-col gap-4 animate-in fade-in duration-300">
            <div className="bg-quantum-900/50 border border-quantum-700/30 rounded-lg p-3">
                <span className="text-[10px] text-gray-400 uppercase">Balance Cap</span>
                <div className="text-xl font-mono font-bold text-white">${balance.toLocaleString()}</div>
            </div>
            <div className="grid grid-cols-2 gap-3">
                <div className="bg-quantum-900/50 border border-quantum-700/30 rounded-lg p-3">
                    <div className="text-[9px] text-gray-500 uppercase mb-1">Kelly Size</div>
                    <div className="text-lg font-mono font-bold text-quantum-accent">${kellySizeUSD.toLocaleString(undefined, {maximumFractionDigits: 0})}</div>
                </div>
                <div className="bg-quantum-900/50 border border-quantum-700/30 rounded-lg p-3">
                    <div className="text-[9px] text-gray-500 uppercase mb-1">Risk Adjusted</div>
                    <div className="text-lg font-mono font-bold text-white">{(riskMetrics.riskAdjustedSize * 100).toFixed(1)}%</div>
                </div>
            </div>
            <div className="flex-1 bg-quantum-900/50 border border-quantum-700/30 rounded-lg p-3 flex flex-col justify-center">
                <div className="text-[10px] text-gray-400 uppercase mb-2">Signal Status</div>
                <div className={`text-xl font-bold ${action.includes('BUY') ? 'text-emerald-400' : action.includes('SELL') ? 'text-rose-400' : 'text-gray-500'}`}>
                    {action.replace('_', ' ')}
                </div>
            </div>
        </div>
      )}

      {view === 'HOOKS' && (
          <div className="flex-1 space-y-4 animate-in fade-in duration-300">
              <div className="bg-blue-900/20 border border-blue-500/20 p-3 rounded text-[10px] text-blue-200">
                  Connect to Zapier or TradingView. Payloads sent on Signal shifts.
              </div>
              <div>
                  <label className="text-[10px] text-gray-500 uppercase block mb-1">Webhook URL</label>
                  <input 
                    type="text" 
                    value={hookUrl}
                    onChange={(e) => setHookUrl(e.target.value)}
                    placeholder="https://hooks.zapier.com/..." 
                    className="w-full bg-quantum-900 border border-quantum-700 rounded px-3 py-2 text-xs text-white outline-none focus:border-quantum-accent"
                  />
              </div>
              <button 
                onClick={saveHooks}
                className="w-full bg-quantum-accent/10 hover:bg-quantum-accent/20 border border-quantum-accent/30 text-quantum-accent py-2 rounded text-xs font-bold uppercase tracking-widest transition-all"
              >
                  Deploy Webhook
              </button>
          </div>
      )}

      {view === 'HISTORY' && (
          <div className="flex-1 overflow-y-auto custom-scrollbar text-[10px] space-y-1">
              {tradeHistory.map((t, idx) => (
                  <div key={idx} className="flex justify-between p-2 border-b border-quantum-700/30 font-mono">
                      <span className="text-gray-500">{format(t.timestamp, 'HH:mm')}</span>
                      <span className={t.action.includes('BUY') ? 'text-emerald-400' : 'text-rose-400'}>{t.action}</span>
                      <span className="text-white">${t.priceAtSignal.toLocaleString()}</span>
                  </div>
              ))}
          </div>
      )}
    </div>
  );
};

export default PortfolioPanel;
