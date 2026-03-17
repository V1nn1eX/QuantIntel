

import React, { useState } from 'react';
import { RegimeBlock, SignalAction } from '../types';
import { formatDistanceToNowStrict } from 'date-fns';

interface RegimePanelProps {
  blocks: RegimeBlock[];
}

const RegimePanel: React.FC<RegimePanelProps> = ({ blocks }) => {
  const currentRegime = blocks[0];
  const previousRegimes = blocks.slice(1, 4); 
  const [showLearningInfo, setShowLearningInfo] = useState(false);

  const getRegimeColor = (action: SignalAction) => {
    switch (action) {
      case SignalAction.STRONG_BUY: return 'text-quantum-success border-quantum-success';
      case SignalAction.BUY: return 'text-emerald-400 border-emerald-400';
      case SignalAction.STRONG_SELL: return 'text-quantum-danger border-quantum-danger';
      case SignalAction.SELL: return 'text-rose-400 border-rose-400';
      default: return 'text-gray-400 border-gray-400';
    }
  };

  const getRegimeBg = (action: SignalAction) => {
     switch (action) {
      case SignalAction.STRONG_BUY: return 'bg-quantum-success';
      case SignalAction.BUY: return 'bg-emerald-400';
      case SignalAction.STRONG_SELL: return 'bg-quantum-danger';
      case SignalAction.SELL: return 'bg-rose-400';
      default: return 'bg-gray-400';
    }
  };

  const formatDuration = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    
    if (hours > 0) return `${hours}h ${minutes % 60}m`;
    if (minutes > 0) return `${minutes}m`;
    return `${seconds}s`;
  };

  return (
    <div className="bg-quantum-800 border border-quantum-700/50 rounded-xl p-6 flex flex-col h-full relative">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-quantum-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <h3 className="text-gray-200 font-semibold uppercase tracking-wide text-sm">Regime Persistence</h3>
        </div>
        {/* Memory/Accuracy Badge with Tooltip */}
        <div 
            className="relative cursor-help"
            onMouseEnter={() => setShowLearningInfo(true)}
            onMouseLeave={() => setShowLearningInfo(false)}
        >
            <div className="text-[10px] bg-quantum-900 px-2 py-1 rounded border border-quantum-700 text-gray-400 font-mono flex items-center gap-1">
                <div className="w-1.5 h-1.5 rounded-full bg-quantum-accent animate-pulse"></div>
                Learning Active
            </div>
            
            {showLearningInfo && (
                <div className="absolute right-0 top-8 w-64 bg-quantum-900 border border-quantum-700 rounded-lg p-3 shadow-xl z-50 text-[10px] text-gray-300 font-sans leading-relaxed">
                    <h4 className="text-quantum-accent font-bold mb-1 uppercase">Dual-Speed Adaptive Weights</h4>
                    <p className="mb-2">The system utilizes two distinct lookback windows for adaptive learning:</p>
                    <ul className="list-disc pl-3 space-y-1 text-gray-400">
                        <li><strong className="text-white">Tactical (Fast):</strong> Analyzes last 30 signals. If accuracy &lt; 40%, it cuts Flow weight to prioritize Momentum (Regime Shift protection).</li>
                        <li><strong className="text-white">Strategic (Stable):</strong> Analyzes last 100 signals. If accuracy drops, it shifts focus from Macro to Trend Following.</li>
                    </ul>
                </div>
            )}
        </div>
      </div>

      {!currentRegime ? (
        <div className="flex-1 flex flex-col items-center justify-center text-gray-500 opacity-60">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 mb-2 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-xs text-center font-mono">Awaiting signal history...</p>
        </div>
      ) : (
        <>
            {/* Current Persistence Status */}
            <div className="mb-6">
                <div className="flex justify-between items-end mb-2">
                <span className={`text-lg font-bold font-mono ${getRegimeColor(currentRegime.action).split(' ')[0]}`}>
                    {currentRegime.action.replace('_', ' ')}
                </span>
                <span className="text-xs text-gray-400 font-mono">
                    ACTIVE FOR {formatDistanceToNowStrict(currentRegime.startTime).toUpperCase()}
                </span>
                </div>
                
                <div className="w-full bg-quantum-900 rounded-full h-1.5 overflow-hidden">
                <div className={`h-full ${getRegimeBg(currentRegime.action)} w-full origin-left animate-[pulse_3s_ease-in-out_infinite]`}></div>
                </div>
            </div>

            {/* Transition Timeline */}
            <div className="flex-1 overflow-y-auto custom-scrollbar">
                <h4 className="text-[10px] text-gray-500 uppercase tracking-wider mb-3">Recent Transitions</h4>
                <div className="relative pl-4 border-l border-quantum-700 space-y-6">
                {previousRegimes.map((block, idx) => (
                    <div key={idx} className="relative">
                    <div className={`absolute -left-[21px] top-1 w-3 h-3 rounded-full border-2 bg-quantum-900 ${getRegimeColor(block.action).split(' ')[1]}`}></div>
                    
                    <div className="flex justify-between items-start">
                        <div>
                        <div className={`text-xs font-bold ${getRegimeColor(block.action).split(' ')[0]}`}>
                            {block.action.replace('_', ' ')}
                        </div>
                        <div className="text-[10px] text-gray-500 font-mono mt-0.5">
                            {new Date(block.startTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} 
                            {' - '}
                            {new Date(block.endTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                        </div>
                        </div>
                        <div className="text-right">
                        <div className="text-[10px] text-gray-400">Duration</div>
                        <div className="text-xs font-mono text-gray-300">
                             {formatDuration(block.duration)}
                        </div>
                        </div>
                    </div>
                    </div>
                ))}
                {previousRegimes.length === 0 && (
                    <div className="text-xs text-gray-600 italic">No recent transitions recorded.</div>
                )}
                </div>
            </div>
            
            <div className="mt-auto pt-2 text-[10px] text-gray-600 text-center font-mono border-t border-quantum-700/30">
                Performance feedback loop active
            </div>
        </>
      )}
    </div>
  );
};

export default RegimePanel;
