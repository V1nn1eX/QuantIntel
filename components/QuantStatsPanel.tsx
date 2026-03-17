
import React, { useState } from 'react';
import { QuantMetrics } from '../types';

interface QuantStatsPanelProps {
  metrics: QuantMetrics | undefined;
}

const QuantStatsPanel: React.FC<QuantStatsPanelProps> = ({ metrics }) => {
  const [activeTab, setActiveTab] = useState<'STATS' | 'MACRO'>('STATS');

  if (!metrics) return null;

  const { hurst, pivots, macroMetrics, activePatterns } = metrics;

  return (
    <div className="bg-quantum-800 border border-quantum-700/50 rounded-xl flex flex-col h-full overflow-hidden">
      <div className="flex border-b border-quantum-700/50">
        <button onClick={() => setActiveTab('STATS')} className={`flex-1 py-3 text-[10px] font-bold uppercase ${activeTab === 'STATS' ? 'bg-quantum-800 text-quantum-accent border-b-2 border-quantum-accent' : 'bg-quantum-900/30 text-gray-500'}`}>Regime</button>
        <button onClick={() => setActiveTab('MACRO')} className={`flex-1 py-3 text-[10px] font-bold uppercase ${activeTab === 'MACRO' ? 'bg-quantum-800 text-quantum-accent border-b-2 border-quantum-accent' : 'bg-quantum-900/30 text-gray-500'}`}>Macro</button>
      </div>

      <div className="p-4 flex-1 overflow-y-auto">
        {activeTab === 'STATS' && (
           <div className="space-y-4">
              <div className="bg-quantum-900/50 p-3 rounded border border-quantum-700/30">
                  <div className="text-[10px] text-gray-500 mb-1">Hurst Exponent</div>
                  <div className="text-xl font-mono text-quantum-accent">{hurst.toFixed(2)}</div>
              </div>
              <div className="bg-quantum-900/50 p-3 rounded border border-quantum-700/30">
                  <div className="text-[10px] text-gray-500 mb-2">Candle Patterns</div>
                  {activePatterns.map((p, i) => (
                      <div key={i} className={`text-[10px] font-bold ${p.type === 'BULLISH' ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {p.name} ({p.significance})
                      </div>
                  ))}
                  {activePatterns.length === 0 && <span className="text-[10px] text-gray-600">No patterns detected.</span>}
              </div>
           </div>
        )}

        {activeTab === 'MACRO' && (
            <div className="space-y-4">
                <div className="bg-quantum-900/50 p-3 rounded border border-quantum-700/30">
                    <div className="text-[10px] text-gray-500 mb-2">Pearson Correlation</div>
                    <div className="flex justify-between items-center mb-2">
                        <span className="text-[10px] text-gray-400">Gold (PAXG)</span>
                        <span className={`text-xs font-mono font-bold ${macroMetrics.goldCorrelation > 0.5 ? 'text-emerald-400' : 'text-gray-400'}`}>
                            {macroMetrics.goldCorrelation.toFixed(2)}
                        </span>
                    </div>
                    <div className="flex justify-between items-center">
                        <span className="text-[10px] text-gray-400">Dollar (DXY Proxy)</span>
                        <span className={`text-xs font-mono font-bold ${macroMetrics.dxyCorrelation < -0.5 ? 'text-rose-400' : 'text-gray-400'}`}>
                            {macroMetrics.dxyCorrelation.toFixed(2)}
                        </span>
                    </div>
                </div>
                <div className="text-[8px] text-gray-600 italic">
                    Inverse DXY correlation &lt; -0.7 is a strong risk-on confirming signal.
                </div>
            </div>
        )}
      </div>
    </div>
  );
};

export default QuantStatsPanel;
