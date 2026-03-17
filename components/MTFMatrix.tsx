
import React from 'react';
import { MTFResult, Timeframe, SignalAction } from '../types';

interface MTFMatrixProps {
  mtfResult: MTFResult | null;
}

const MTFMatrix: React.FC<MTFMatrixProps> = ({ mtfResult }) => {
  if (!mtfResult) return null;

  const timeframes: Timeframe[] = ['15m', '1h', '4h', '1d'];

  const getActionColor = (action: SignalAction) => {
    switch (action) {
      case SignalAction.STRONG_BUY: return 'text-quantum-success';
      case SignalAction.BUY: return 'text-emerald-400';
      case SignalAction.STRONG_SELL: return 'text-quantum-danger';
      case SignalAction.SELL: return 'text-rose-400';
      default: return 'text-gray-400';
    }
  };

  const getBarColor = (score: number) => {
    if (score > 0.5) return 'bg-quantum-success';
    if (score > 0) return 'bg-emerald-400';
    if (score < -0.5) return 'bg-quantum-danger';
    if (score < 0) return 'bg-rose-400';
    return 'bg-gray-500';
  };

  return (
    <div className="bg-quantum-800 border border-quantum-700/50 rounded-xl p-4 flex flex-col md:flex-row items-center justify-between gap-4 h-full">
      
      {/* Label */}
      <div className="flex flex-col md:w-32">
        <h3 className="text-sm font-bold text-gray-200 uppercase tracking-wide">Multi-Timeframe</h3>
        <span className="text-[10px] text-gray-500 font-mono">FRACTAL ANALYSIS</span>
      </div>

      {/* Grid */}
      <div className="flex-1 grid grid-cols-4 gap-2 w-full">
        {timeframes.map((tf) => {
          // Strict null check for signal and action properties
          const sig = mtfResult.signals?.[tf];
          const action = sig?.action || SignalAction.HOLD;
          const score = sig?.score ?? 0;
          
          if (!sig) {
            return (
              <div key={tf} className="bg-quantum-900/30 border border-quantum-700/20 rounded p-2 flex flex-col items-center justify-center">
                 <span className="text-[9px] text-gray-600 font-bold">{tf.toUpperCase()}</span>
                 <span className="text-[8px] text-gray-700">WAITING</span>
              </div>
            );
          }

          return (
            <div key={tf} className="bg-quantum-900/50 border border-quantum-700/30 rounded p-2 flex flex-col items-center justify-center relative overflow-hidden group hover:border-quantum-accent/20 transition-colors">
              <span className="text-[10px] text-gray-500 font-bold mb-1">{tf.toUpperCase()}</span>
              
              <div className={`text-xs font-bold font-mono ${getActionColor(action)}`}>
                 {action.includes('STRONG') ? 'STR ' : ''}{action.split('_').pop()}
              </div>
              
              {/* Mini Score Bar */}
              <div className="w-full h-1 bg-quantum-800 rounded-full mt-2 overflow-hidden">
                <div 
                   className={`h-full ${getBarColor(score)} transition-all duration-500`}
                   style={{ width: `${Math.min(Math.abs(score) * 100, 100)}%`, marginLeft: score > 0 ? '0' : 'auto', marginRight: score < 0 ? '0' : 'auto' }}
                ></div>
              </div>

              {/* Verification Indicator */}
              {sig.isVerified === false && (
                <div className="absolute top-0 right-0 w-1.5 h-1.5 bg-yellow-500 rounded-bl-sm" title="Unverified Divergence"></div>
              )}
            </div>
          );
        })}
      </div>

      {/* Consensus Score */}
      <div className="md:w-32 bg-quantum-900 border border-quantum-700 rounded-lg p-2 text-center">
         <div className="text-[9px] text-gray-500 uppercase">Consensus</div>
         <div className={`text-xl font-bold font-mono ${getActionColor(mtfResult.compositeAction)}`}>
            {mtfResult.compositeScore > 0 ? '+' : ''}{mtfResult.compositeScore.toFixed(2)}
         </div>
      </div>
    </div>
  );
};

export default MTFMatrix;
