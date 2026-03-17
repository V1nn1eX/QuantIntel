
import React from 'react';
import { AssetCorrelationMatrix } from '../types';
import { SUPPORTED_ASSETS } from '../constants';

interface CorrelationHeatmapProps {
  matrix: AssetCorrelationMatrix | null;
}

const CorrelationHeatmap: React.FC<CorrelationHeatmapProps> = ({ matrix }) => {
  const assets = SUPPORTED_ASSETS.map(a => a.symbol);
  
  const getCellColor = (val: number) => {
    // Pearson Correlation scale: -1 to 1
    const abs = Math.abs(val);
    if (val >= 0.8) return 'bg-emerald-500 text-quantum-900';
    if (val >= 0.5) return 'bg-emerald-500/60 text-white';
    if (val >= 0.2) return 'bg-emerald-500/20 text-emerald-400';
    if (val >= -0.2) return 'bg-quantum-900/50 text-gray-500';
    if (val >= -0.5) return 'bg-rose-500/20 text-rose-400';
    if (val >= -0.8) return 'bg-rose-500/60 text-white';
    return 'bg-rose-500 text-quantum-900';
  };

  if (!matrix || Object.keys(matrix).length === 0) {
    return (
        <div className="bg-quantum-800 border border-quantum-700/50 rounded-xl p-6 h-[220px] flex flex-col items-center justify-center text-gray-500">
             <div className="animate-pulse text-xs uppercase tracking-widest text-center">Synchronizing Cross-Asset Pearson Gradients...</div>
        </div>
    );
  }

  return (
    <div className="bg-quantum-800 border border-quantum-700/50 rounded-xl p-5 flex flex-col h-full">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-gray-200 font-semibold uppercase tracking-wide text-xs flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-quantum-accent"></span>
            Cross-Asset Correlation Heatmap
        </h3>
        <span className="text-[10px] text-gray-500 font-mono">5X5 MULTI-SOURCE SYNC</span>
      </div>

      <div className="flex-1 overflow-x-auto">
        <table className="w-full h-full border-collapse">
          <thead>
            <tr>
              <th className="p-1"></th>
              {assets.map(a => (
                <th key={a} className="p-1 text-[9px] font-mono text-gray-500 uppercase">
                  {a.replace('USDT', '')}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {assets.map(base => (
              <tr key={base}>
                <td className="p-1 text-[9px] font-mono text-gray-500 uppercase text-right pr-2">
                  {base.replace('USDT', '')}
                </td>
                {assets.map(target => {
                  const val = matrix[base]?.[target] ?? 0;
                  return (
                    <td key={target} className="p-0.5">
                      <div 
                        className={`h-8 flex items-center justify-center rounded-sm text-[10px] font-bold font-mono transition-all duration-300 ${getCellColor(val)}`}
                        title={`${base} vs ${target}: ${val.toFixed(4)}`}
                      >
                        {val.toFixed(2)}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
      <div className="mt-3 flex justify-between items-center">
          <div className="flex gap-4 text-[8px] font-mono uppercase tracking-tighter">
              <div className="flex items-center gap-1"><span className="w-2 h-2 bg-emerald-500 rounded-sm"></span> Correlation</div>
              <div className="flex items-center gap-1"><span className="w-2 h-2 bg-rose-500 rounded-sm"></span> Inverse</div>
              <div className="flex items-center gap-1"><span className="w-2 h-2 bg-quantum-900/50 rounded-sm"></span> Neutral</div>
          </div>
          <p className="text-[8px] text-gray-600 font-mono italic">
              Sector decoupling signals hidden liquidity shifts
          </p>
      </div>
    </div>
  );
};

export default CorrelationHeatmap;
