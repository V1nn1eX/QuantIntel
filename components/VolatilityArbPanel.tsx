
import React from 'react';
import { VolatilityProfile } from '../types';

interface VolArbPanelProps {
  vol: VolatilityProfile | undefined;
}

const VolatilityArbPanel: React.FC<VolArbPanelProps> = ({ vol }) => {
  if (!vol) return (
    <div className="bg-quantum-800 border border-quantum-700/50 rounded-xl p-6 h-full flex items-center justify-center text-gray-500 italic text-[10px]">
        SCANNING OPTIONS DATA...
    </div>
  );

  const { garchVol, dvol = 0, volArb = 'FAIR', skew = 0 } = vol;
  const annualizedRV = garchVol * Math.sqrt(365 * 24) * 100;
  
  return (
    <div className="bg-quantum-800 border border-quantum-700/50 rounded-xl p-5 flex flex-col h-full justify-between">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-gray-200 font-semibold uppercase tracking-wide text-xs">Volatility Arbitrage</h3>
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${volArb === 'OVERVALUED' ? 'text-rose-400 bg-rose-400/10' : 'text-emerald-400 bg-emerald-400/10'}`}>
            {volArb}
        </span>
      </div>

      <div className="flex-1 grid grid-cols-2 gap-4 mb-4">
          <div className="bg-quantum-900/50 border border-quantum-700/30 rounded-lg p-3 text-center">
              <div className="text-[9px] text-gray-500 uppercase">Implied (DVOL)</div>
              <div className="text-xl font-mono font-bold text-white">{dvol > 0 ? `${dvol.toFixed(1)}%` : 'N/A'}</div>
          </div>
          <div className="bg-quantum-900/50 border border-quantum-700/30 rounded-lg p-3 text-center">
              <div className="text-[9px] text-gray-500 uppercase">Realized (RV)</div>
              <div className="text-xl font-mono font-bold text-quantum-accent">{annualizedRV.toFixed(1)}%</div>
          </div>
      </div>

      <div className="p-3 bg-quantum-900/40 rounded-lg border border-quantum-700/30">
          <div className="flex justify-between items-center mb-1">
              <span className="text-[10px] text-gray-400 uppercase">25-Delta Skew</span>
              <span className={`text-xs font-bold ${skew > 0 ? 'text-rose-400' : skew < 0 ? 'text-emerald-400' : 'text-gray-400'}`}>
                  {skew > 0 ? 'Calls < Puts' : skew < 0 ? 'Calls > Puts' : 'Neutral'} ({skew.toFixed(1)})
              </span>
          </div>
          <div className="w-full h-1 bg-quantum-800 rounded-full relative">
               <div className={`h-full absolute left-1/2 ${skew > 0 ? 'bg-rose-500' : 'bg-emerald-500'}`} style={{ width: `${Math.min(Math.abs(skew) * 5, 50)}%`, left: skew < 0 ? `${50 - Math.min(Math.abs(skew)*5, 50)}%` : '50%' }}></div>
          </div>
      </div>
    </div>
  );
};

export default VolatilityArbPanel;
