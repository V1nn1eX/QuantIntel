
import React from 'react';
import { FootprintData } from '../types';

interface FootprintPanelProps {
  data: FootprintData | undefined;
}

const FootprintPanel: React.FC<FootprintPanelProps> = ({ data }) => {
  if (!data || !data.buckets.length) {
    return (
      <div className="bg-quantum-800 border border-quantum-700/50 rounded-xl p-6 h-full flex flex-col items-center justify-center text-gray-500">
        <div className="animate-pulse text-[10px] uppercase tracking-widest">Awaiting Granular Flow...</div>
      </div>
    );
  }

  const { buckets, pocPrice, highVolumeNode } = data;
  const displayBuckets = buckets.slice(0, 15); // Show relevant range

  return (
    <div className="bg-quantum-800 border border-quantum-700/50 rounded-xl p-5 flex flex-col h-full overflow-hidden">
      <div className="flex justify-between items-center mb-3">
        <h3 className="text-gray-200 font-semibold uppercase tracking-wide text-xs flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-quantum-accent"></span>
            Footprint (Cluster Map)
        </h3>
        <div className="text-[10px] text-gray-500 font-mono text-right">
            POC: <span className="text-quantum-accent">${pocPrice.toLocaleString()}</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar space-y-0.5">
          {displayBuckets.map((b, idx) => {
              const isPOC = Math.abs(b.price - pocPrice) < 0.1;
              const buyWidth = (b.buyVol / highVolumeNode) * 100;
              const sellWidth = (b.sellVol / highVolumeNode) * 100;

              return (
                  <div key={idx} className={`flex items-center gap-1 h-6 group relative transition-colors ${isPOC ? 'bg-quantum-accent/5' : ''}`}>
                      <div className="w-14 text-[9px] font-mono text-gray-400 text-right">
                          ${b.price.toLocaleString()}
                      </div>
                      
                      <div className="flex-1 flex h-full gap-0.5 relative">
                          {/* Sell Side */}
                          <div className="flex-1 bg-quantum-900/40 relative overflow-hidden flex justify-end">
                              <div 
                                className="h-full bg-rose-500/40" 
                                style={{ width: `${sellWidth}%` }}
                              ></div>
                              <span className="absolute right-1 top-0 text-[8px] text-rose-300 font-mono z-10">{b.sellVol.toFixed(1)}</span>
                          </div>

                          {/* Buy Side */}
                          <div className="flex-1 bg-quantum-900/40 relative overflow-hidden">
                              <div 
                                className="h-full bg-emerald-500/40" 
                                style={{ width: `${buyWidth}%` }}
                              ></div>
                              <span className="absolute left-1 top-0 text-[8px] text-emerald-300 font-mono z-10">{b.buyVol.toFixed(1)}</span>
                          </div>

                          {isPOC && (
                              <div className="absolute inset-0 border-y border-quantum-accent/30 pointer-events-none"></div>
                          )}
                      </div>
                  </div>
              );
          })}
      </div>
      <div className="mt-2 text-[8px] text-gray-600 text-center uppercase tracking-widest font-mono">
          AGGRESSIVE BID VS ASK PER PRICE NODE
      </div>
    </div>
  );
};

export default FootprintPanel;
