
import React from 'react';
import { ArbitrageOpportunity, ExchangeTicker } from '../types';

interface ArbitragePanelProps {
  tickers: ExchangeTicker[];
  opportunity: ArbitrageOpportunity | null;
}

const ArbitragePanel: React.FC<ArbitragePanelProps> = ({ tickers }) => {
  // Ensure we have at least 2 exchanges to compare
  const validTickers = tickers.filter(t => t.price > 0);

  if (validTickers.length < 2) {
    return (
        <div className="bg-quantum-800 border border-quantum-700/50 rounded-xl p-6 h-full flex flex-col items-center justify-center text-gray-500">
             <div className="animate-pulse text-xs uppercase tracking-widest text-center">Scanning Multi-Exchange Liquidity...</div>
        </div>
    );
  }

  // Calculate real spread from tickers across exchanges
  const sorted = [...validTickers].sort((a, b) => a.price - b.price);
  const min = sorted[0];
  const max = sorted[sorted.length - 1];
  const spread = max.price - min.price;
  const spreadPct = (spread / min.price) * 100;

  return (
    <div className="bg-quantum-800 border border-quantum-700/50 rounded-xl p-5 flex flex-col h-full justify-between">
      <div className="flex justify-between items-center mb-3">
        <h3 className="text-gray-200 font-semibold uppercase tracking-wide text-xs flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-quantum-accent animate-pulse"></span>
            Cross-Exchange Delta
        </h3>
        {spreadPct > 0.02 && (
            <span className="text-[10px] bg-emerald-900/50 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded font-mono">
                ARBITRAGE SIGNAL
            </span>
        )}
      </div>

      <div className="mb-4 bg-quantum-900/50 border border-quantum-700/30 rounded-lg p-3">
          <div className="flex justify-between items-center mb-2">
              <div className="flex flex-col">
                  <span className="text-[9px] text-gray-500 uppercase">Min ({min.exchange})</span>
                  <span className="text-sm font-bold text-white">${min.price.toLocaleString()}</span>
              </div>
              
              <div className="flex flex-col items-center">
                  <span className="text-[9px] text-gray-500 uppercase">Max Spread</span>
                  <span className="text-lg font-mono font-bold text-quantum-accent">{spreadPct.toFixed(3)}%</span>
              </div>

              <div className="flex flex-col text-right">
                  <span className="text-[9px] text-gray-500 uppercase">Max ({max.exchange})</span>
                  <span className="text-sm font-bold text-white">${max.price.toLocaleString()}</span>
              </div>
          </div>
          <div className="w-full h-1 bg-quantum-700 rounded-full overflow-hidden">
               <div className="h-full bg-quantum-accent transition-all duration-500" style={{ width: `${Math.min(spreadPct * 40, 100)}%` }}></div>
          </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar">
          <div className="space-y-1">
              {validTickers.map((t) => (
                  <div key={t.exchange} className="flex justify-between items-center p-2 rounded hover:bg-quantum-700/30 transition-colors border-b border-quantum-800/50">
                      <span className="text-[10px] font-bold text-gray-300">{t.exchange}</span>
                      <span className="text-xs font-mono text-gray-300">
                          ${t.price.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </span>
                  </div>
              ))}
          </div>
      </div>
      
      <div className="mt-2 text-[9px] text-gray-600 text-center border-t border-quantum-700/30 pt-2 font-mono italic">
          Monitoring Cross-Venue Arbitrage Inefficiency
      </div>
    </div>
  );
};

export default ArbitragePanel;
