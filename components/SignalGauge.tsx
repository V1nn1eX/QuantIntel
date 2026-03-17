
import React, { useState } from 'react';
import { SignalResult, SignalAction } from '../types';

interface SignalGaugeProps {
  signal: SignalResult | null; 
  tacticalSignal?: SignalResult | null;
  strategicSignal?: SignalResult | null;
}

const SignalGauge: React.FC<SignalGaugeProps> = ({ signal: initialSignal, tacticalSignal, strategicSignal }) => {
  const [mode, setMode] = useState<'TACTICAL' | 'STRATEGIC'>('STRATEGIC');

  const activeSignal = (mode === 'TACTICAL' && tacticalSignal) ? tacticalSignal : (strategicSignal || initialSignal);

  // Guard against null/undefined signals during loading
  if (!activeSignal) {
    return (
      <div className="bg-quantum-800 border border-quantum-700/50 rounded-xl p-3 flex flex-col items-center justify-center h-full">
         <div className="w-8 h-8 border-2 border-quantum-accent border-t-transparent rounded-full animate-spin mb-2"></div>
         <span className="text-[10px] text-gray-500 font-mono">CALCULATING SIGNAL...</span>
      </div>
    );
  }

  // Score -1 to 1. Map to angle -90 to 90.
  const rotation = activeSignal.score * 90;

  const getActionColor = (action: SignalAction) => {
    switch (action) {
      case SignalAction.STRONG_BUY: return 'text-quantum-success drop-shadow-[0_0_8px_rgba(16,185,129,0.5)]';
      case SignalAction.BUY: return 'text-emerald-400';
      case SignalAction.STRONG_SELL: return 'text-quantum-danger drop-shadow-[0_0_8px_rgba(239,68,68,0.5)]';
      case SignalAction.SELL: return 'text-rose-400';
      default: return 'text-purple-400';
    }
  };

  const renderScoreBar = (label: string, value: number) => {
    const percent = Math.min(Math.max((value + 1) / 2 * 100, 5), 95); 
    const color = value > 0.1 ? 'bg-emerald-500' : value < -0.1 ? 'bg-rose-500' : 'bg-gray-500';
    
    return (
      <div className="flex items-center gap-2 text-[9px]">
        <span className="w-14 text-gray-400 uppercase tracking-tight truncate">{label}</span>
        <div className="flex-1 h-1.5 bg-quantum-900 rounded-full overflow-hidden">
           <div className={`h-full ${color}`} style={{ width: `${percent}%` }}></div>
        </div>
        <span className="w-6 text-right font-mono text-gray-300">{value.toFixed(2)}</span>
      </div>
    );
  };

  return (
    <div className="bg-quantum-800 border border-quantum-700/50 rounded-xl p-3 flex flex-col relative h-full overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-quantum-accent to-transparent opacity-20"></div>
      
      {/* Header with Tabs */}
      <div className="flex justify-between items-start mb-2 z-10 shrink-0">
         <div className="flex bg-quantum-900/50 rounded-lg p-0.5 border border-quantum-700/30">
            <button 
                onClick={() => setMode('TACTICAL')}
                className={`text-[9px] px-3 py-1 rounded transition-colors uppercase font-bold tracking-wider ${mode === 'TACTICAL' ? 'bg-quantum-700 text-white shadow-sm' : 'text-gray-500 hover:text-gray-300'}`}
            >
                Tactical
            </button>
            <button 
                onClick={() => setMode('STRATEGIC')}
                className={`text-[9px] px-3 py-1 rounded transition-colors uppercase font-bold tracking-wider ${mode === 'STRATEGIC' ? 'bg-quantum-700 text-white shadow-sm' : 'text-gray-500 hover:text-gray-300'}`}
            >
                Strategic
            </button>
         </div>
         
         {activeSignal.newsImpact === 'HIGH' && (
             <div className="flex items-center gap-1 px-2 py-1 bg-yellow-900/30 border border-yellow-600/50 rounded animate-pulse">
                 <span className="w-1.5 h-1.5 rounded-full bg-yellow-500"></span>
                 <span className="text-[9px] font-bold text-yellow-500 uppercase">NEWS</span>
             </div>
         )}
      </div>

      <div className="flex-shrink-0 flex flex-col items-center justify-center relative mb-2 min-h-[120px]">
        <div className="relative w-full max-w-[240px] aspect-[2/1.2]">
           <svg viewBox="0 0 200 130" className="w-full h-full overflow-visible">
              <defs>
                 <linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#f43f5e" />
                    <stop offset="50%" stopColor="#a855f7" />
                    <stop offset="100%" stopColor="#10b981" />
                 </linearGradient>
                 <filter id="glow" x="-40%" y="-40%" width="180%" height="180%">
                    <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                    <feMerge>
                        <feMergeNode in="coloredBlur" />
                        <feMergeNode in="SourceGraphic" />
                    </feMerge>
                 </filter>
              </defs>
              <text x="20" y="115" fill="#f43f5e" fontSize="9" fontWeight="bold" textAnchor="middle">SELL</text>
              <text x="180" y="115" fill="#10b981" fontSize="9" fontWeight="bold" textAnchor="middle">BUY</text>
              <text x="100" y="55" fill="#a855f7" fontSize="8" fontWeight="bold" textAnchor="middle" opacity="0.8">HOLD</text>
              <path d="M 30 90 A 70 70 0 0 1 170 90" fill="none" stroke="#1f2937" strokeWidth="12" strokeLinecap="round" />
              <path d="M 30 90 A 70 70 0 0 1 170 90" fill="none" stroke="url(#gaugeGradient)" strokeWidth="12" strokeLinecap="round" filter="url(#glow)" strokeOpacity="0.8" />
              <g transform={`translate(100, 90) rotate(${rotation})`}>
                 <path d="M 0 0 L 0 -60" stroke="white" strokeWidth="2" strokeLinecap="round" />
                 <circle cx="0" cy="0" r="4" fill="#111827" stroke="white" strokeWidth="2" />
              </g>
           </svg>
        </div>
        <div className="flex flex-col items-center z-20 -mt-6">
            <div className={`text-xl font-bold font-mono ${getActionColor(activeSignal.action)}`}>
            {activeSignal.action.replace('_', ' ')}
            </div>
            <div className="text-[10px] text-gray-400 font-mono">
                CONFIDENCE: {activeSignal.confidence}%
            </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-1 mb-2 px-1 shrink-0">
         {renderScoreBar('Technical', activeSignal.breakdown.technical)}
         {renderScoreBar('Flow', activeSignal.breakdown.flow)}
         {renderScoreBar('Sentiment', activeSignal.breakdown.sentiment)}
         {renderScoreBar('On-Chain', activeSignal.breakdown.onChain || 0)}
      </div>

      <div className="border-t border-quantum-700/50 pt-2 mt-auto min-h-0 overflow-y-auto custom-scrollbar">
        <div className="flex justify-between items-center mb-2 text-[10px] font-mono bg-quantum-900/50 p-1.5 rounded border border-quantum-700/30">
            <div className="flex flex-col text-left">
                <span className="text-gray-500 text-[8px] uppercase">Stop Loss</span>
                <span className="text-rose-400 font-bold tracking-tight">${activeSignal.riskMetrics.stopLoss.toLocaleString()}</span>
            </div>
             <div className="flex flex-col text-right">
                <span className="text-gray-500 text-[8px] uppercase">Take Profit</span>
                <span className="text-emerald-400 font-bold tracking-tight">${activeSignal.riskMetrics.takeProfit.toLocaleString()}</span>
            </div>
        </div>

        {activeSignal.anomalies && activeSignal.anomalies.length > 0 && (
          <div className="mb-2 bg-yellow-900/20 border border-yellow-700/30 rounded p-1 flex items-start gap-1.5">
             <div className="text-[9px] text-yellow-200/90 leading-tight">
                ⚠ {activeSignal.anomalies[0]}
             </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SignalGauge;
