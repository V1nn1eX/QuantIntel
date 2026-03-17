
import React from 'react';
import { MicrostructureMetrics } from '../types';

interface MicrostructurePanelProps {
  metrics: MicrostructureMetrics | null;
}

const MicrostructurePanel: React.FC<MicrostructurePanelProps> = ({ metrics }) => {
  if (!metrics) {
    return (
        <div className="bg-quantum-800 border border-quantum-700/50 rounded-xl p-6 h-full flex flex-col items-center justify-center text-gray-500">
             <div className="animate-pulse text-xs uppercase tracking-widest">Loading Microstructure...</div>
        </div>
    );
  }

  const { obi, toxicity, bidWallVolume, askWallVolume, wallBidPrice, wallAskPrice, spread, pressureTrend, wallBidStrength, wallAskStrength } = metrics;
  
  // OBI Visualization: -1 (Red) to +1 (Green)
  const obiPercent = ((obi + 1) / 2) * 100; // 0 to 100
  
  // Toxicity Color
  const getToxicityColor = (val: number) => {
    if (val < 40) return 'text-quantum-success';
    if (val < 70) return 'text-yellow-400';
    return 'text-quantum-danger animate-pulse';
  };
  
  const getToxicityLabel = (val: number) => {
    if (val < 40) return 'HEALTHY';
    if (val < 70) return 'ELEVATED';
    return 'TOXIC';
  };

  const totalLiquidity = bidWallVolume + askWallVolume;
  const bidPercent = (bidWallVolume / totalLiquidity) * 100;
  
  const getTrendBadge = () => {
      const isRising = pressureTrend > 0;
      const absTrend = Math.abs(pressureTrend);
      
      if (absTrend < 2) return null;
      
      const isBuyPressureRising = (obi > 0 && isRising) || (obi < 0 && isRising);
      const isSellPressureRising = (obi < 0 && !isRising) || (obi > 0 && !isRising);
      
      if (isBuyPressureRising) return <span className="text-[9px] text-emerald-400 ml-2">▲ {absTrend.toFixed(0)}% Rising</span>;
      return <span className="text-[9px] text-rose-400 ml-2">▼ {absTrend.toFixed(0)}% Falling</span>;
  };

  return (
    <div className="bg-quantum-800 border border-quantum-700/50 rounded-xl p-5 flex flex-col h-full justify-between">
      <div className="flex justify-between items-center mb-2">
        <h3 className="text-gray-200 font-semibold uppercase tracking-wide text-xs flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
            Microstructure (L2)
        </h3>
        <div className="text-[10px] text-gray-500 font-mono text-right">
           <div>SPREAD</div>
           <div className="text-gray-300">${spread.toFixed(2)}</div>
        </div>
      </div>

      {/* 1. Order Book Imbalance (OBI) */}
      <div className="mb-3">
        <div className="flex justify-between text-[10px] uppercase text-gray-400 mb-1 items-center">
            <span>Sell Pressure</span>
            <div className="flex items-center">
                 <span className={obi > 0.2 ? 'text-emerald-400' : obi < -0.2 ? 'text-rose-400' : 'text-gray-400'}>
                    OBI: {obi.toFixed(2)}
                </span>
                {getTrendBadge()}
            </div>
            <span>Buy Pressure</span>
        </div>
        <div className="h-1.5 w-full bg-quantum-900 rounded-full relative overflow-hidden">
             {/* Center marker */}
             <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-gray-600 z-10"></div>
             {/* Gradient Bar */}
             <div 
               className="h-full absolute transition-all duration-700 ease-out"
               style={{ 
                   left: obi > 0 ? '50%' : `${obiPercent}%`,
                   width: `${Math.abs(obi) * 50}%`,
                   background: obi > 0 ? '#10b981' : '#ef4444'
               }}
             ></div>
        </div>
      </div>

      {/* 2. Depth Walls (Bids vs Asks) */}
      <div className="mb-3 flex-1 flex flex-col justify-center">
        <div className="flex justify-between text-[10px] text-gray-400 mb-1">
            <div className="flex flex-col">
                <span className="flex items-center gap-1">
                    BID WALL (SUPP)
                    <span className="text-[8px] bg-emerald-900/50 text-emerald-400 px-1 rounded">{wallBidStrength.toFixed(1)}x STR</span>
                </span>
                <span className="text-emerald-400 font-mono text-xs">${wallBidPrice.toLocaleString()}</span>
            </div>
             <div className="flex flex-col text-right">
                <span className="flex items-center gap-1 justify-end">
                     <span className="text-[8px] bg-rose-900/50 text-rose-400 px-1 rounded">{wallAskStrength.toFixed(1)}x STR</span>
                     ASK WALL (RES)
                </span>
                <span className="text-rose-400 font-mono text-xs">${wallAskPrice.toLocaleString()}</span>
            </div>
        </div>
        <div className="flex h-4 w-full gap-0.5 mt-1">
            <div 
                className="bg-emerald-500/20 border-r-2 border-emerald-500/50 flex items-center justify-start px-1 text-[9px] text-emerald-400 font-mono transition-all duration-500 relative"
                style={{ width: `${bidPercent}%` }}
            >
               <span className="absolute left-1">{bidWallVolume.toFixed(1)} Vol</span>
            </div>
            <div 
                className="bg-rose-500/20 border-l-2 border-rose-500/50 flex items-center justify-end px-1 text-[9px] text-rose-400 font-mono transition-all duration-500 relative"
                style={{ width: `${100 - bidPercent}%` }}
            >
                <span className="absolute right-1">{askWallVolume.toFixed(1)} Vol</span>
            </div>
        </div>
      </div>

      {/* 3. Flow Toxicity / VPIN Proxy */}
      <div className="bg-quantum-900/40 rounded-lg p-2 border border-quantum-700/30 flex items-center justify-between">
         <div>
             <div className="text-[10px] text-gray-400 uppercase">Flow Imbalance Intensity</div>
             <div className={`text-[10px] font-bold ${getToxicityColor(toxicity)}`}>{getToxicityLabel(toxicity)}</div>
         </div>
         <div className="text-right">
             <div className={`text-lg font-mono font-bold ${getToxicityColor(toxicity)}`}>
                 {toxicity.toFixed(0)}<span className="text-xs text-gray-600">/100</span>
             </div>
         </div>
      </div>

    </div>
  );
};

export default MicrostructurePanel;