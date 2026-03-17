
import React from 'react';
import { LiquidationMetrics, HeatmapLevel } from '../types';

interface LiquidationPanelProps {
  metrics: LiquidationMetrics | null;
  currentPrice: number;
}

const LiquidationPanel: React.FC<LiquidationPanelProps> = ({ metrics, currentPrice }) => {
  if (!metrics) {
    return (
        <div className="bg-quantum-800 border border-quantum-700/50 rounded-xl p-6 h-full flex flex-col items-center justify-center text-gray-500">
             <div className="animate-pulse text-xs uppercase tracking-widest">Generating Heatmap...</div>
        </div>
    );
  }

  const { clusters, totalLongLiquidationRisk, totalShortLiquidationRisk, riskSkew } = metrics;
  
  // Sort clusters by price (descending) so they render top-to-bottom
  const sortedClusters = [...clusters].sort((a, b) => b.price - a.price);
  
  // Find max intensity for scaling
  const maxIntensity = Math.max(...clusters.map(c => c.intensity));

  const getSkewColor = (skew: string) => {
      if (skew === 'LONG_HEAVY') return 'text-rose-400';
      if (skew === 'SHORT_HEAVY') return 'text-emerald-400';
      return 'text-gray-400';
  };

  return (
    <div className="bg-quantum-800 border border-quantum-700/50 rounded-xl p-5 flex flex-col h-full overflow-hidden">
      <div className="flex justify-between items-center mb-3">
        <h3 className="text-gray-200 font-semibold uppercase tracking-wide text-xs flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse"></span>
            Liquidation Heatmap
        </h3>
        <span className={`text-[9px] font-mono border border-quantum-700 px-2 py-0.5 rounded ${getSkewColor(riskSkew)}`}>
             SKEW: {riskSkew.replace('_', ' ')}
        </span>
      </div>

      {/* Stats Header */}
      <div className="grid grid-cols-2 gap-2 mb-3">
          <div className="bg-rose-900/20 border border-rose-500/20 rounded p-2 text-center">
              <div className="text-[8px] text-rose-300 uppercase">Long Liq Risk (Down)</div>
              <div className="text-xs font-mono font-bold text-rose-400">
                  ${(totalLongLiquidationRisk / 1000).toFixed(1)}k
              </div>
          </div>
          <div className="bg-emerald-900/20 border border-emerald-500/20 rounded p-2 text-center">
              <div className="text-[8px] text-emerald-300 uppercase">Short Liq Risk (Up)</div>
              <div className="text-xs font-mono font-bold text-emerald-400">
                  ${(totalShortLiquidationRisk / 1000).toFixed(1)}k
              </div>
          </div>
      </div>

      {/* Heatmap Visualizer */}
      <div className="flex-1 overflow-y-auto custom-scrollbar relative pr-1">
          {sortedClusters.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-gray-500 italic">
                  No significant clusters nearby.
              </div>
          ) : (
              <div className="space-y-1 relative py-4">
                  
                  {/* Current Price Line Indicator */}
                  <div className="absolute left-0 right-0 border-t border-dashed border-white/30 z-10 flex items-center" style={{top: '50%'}}>
                       <span className="bg-quantum-800 text-[8px] text-gray-300 px-1 ml-auto">Current Price</span>
                  </div>

                  {sortedClusters.map((cluster, idx) => {
                      const isShortLiq = cluster.side === 'SHORT_LIQ';
                      // Intensity Bar Width
                      const widthPct = (cluster.intensity / maxIntensity) * 100;
                      
                      return (
                          <div key={idx} className="flex items-center gap-2 h-5 group relative">
                              {/* Price Label */}
                              <div className="w-12 text-[9px] font-mono text-gray-500 text-right">
                                  ${cluster.price.toLocaleString(undefined, {maximumFractionDigits: 0})}
                              </div>
                              
                              {/* Bar Area */}
                              <div className="flex-1 h-full bg-quantum-900/50 rounded-sm relative">
                                  <div 
                                      className={`h-full rounded-sm opacity-80 transition-all duration-500 ${isShortLiq ? 'bg-emerald-500' : 'bg-rose-500'}`}
                                      style={{ width: `${widthPct}%` }}
                                  ></div>
                                  
                                  {/* Leverage Tag */}
                                  <div className={`absolute top-0 right-1 text-[8px] font-bold ${isShortLiq ? 'text-emerald-200' : 'text-rose-200'}`}>
                                      {cluster.leverageTier}
                                  </div>
                              </div>
                              
                              {/* Tooltip on Hover */}
                              <div className="absolute left-1/2 -translate-x-1/2 -top-6 bg-gray-900 border border-gray-700 px-2 py-1 rounded text-[9px] text-white opacity-0 group-hover:opacity-100 pointer-events-none z-50 whitespace-nowrap">
                                  Est. Liq Vol: {cluster.intensity.toFixed(0)} ({cluster.leverageTier})
                              </div>
                          </div>
                      );
                  })}
              </div>
          )}
      </div>

      <div className="mt-2 text-[8px] text-gray-600 text-center">
          Projected 100x/50x/25x levels from High Volume Nodes
      </div>
    </div>
  );
};

export default LiquidationPanel;
