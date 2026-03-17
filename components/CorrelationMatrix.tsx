
import React from 'react';
import { CorrelationMatrix } from '../types';

interface CorrelationMatrixProps {
  matrix: CorrelationMatrix | undefined;
}

const CorrelationMatrix: React.FC<CorrelationMatrixProps> = ({ matrix }) => {
  if (!matrix) return null;

  const assets = Object.keys(matrix);
  
  const getColor = (val: number) => {
      if (val >= 0.8) return 'bg-emerald-500';
      if (val >= 0.5) return 'bg-emerald-500/60';
      if (val >= 0.2) return 'bg-emerald-500/30';
      if (val >= -0.2) return 'bg-gray-700';
      if (val >= -0.5) return 'bg-rose-500/30';
      if (val >= -0.8) return 'bg-rose-500/60';
      return 'bg-rose-500';
  };

  return (
    <div className="bg-quantum-800 border border-quantum-700/50 rounded-xl p-4 flex flex-col h-full">
       <div className="flex justify-between items-center mb-3">
          <h3 className="text-gray-200 font-semibold uppercase tracking-wide text-xs">Sector Correlation</h3>
          <span className="text-[9px] text-gray-500 font-mono">1H PEARSON</span>
       </div>

       <div className="flex-1 flex flex-col justify-center gap-2">
           {assets.map(asset => (
               <div key={asset} className="flex items-center gap-2">
                   <div className="w-16 text-[10px] font-mono text-gray-400">{asset.replace('USDT','')}</div>
                   <div className="flex-1 h-3 bg-quantum-900 rounded-full overflow-hidden relative">
                        <div className="absolute left-1/2 w-px h-full bg-gray-600 z-10"></div>
                        <div 
                          className={`h-full absolute transition-all duration-500 ${getColor(matrix[asset])}`}
                          style={{
                              left: matrix[asset] >= 0 ? '50%' : `${(1 + matrix[asset])/2 * 100}%`,
                              width: `${Math.abs(matrix[asset]) * 50}%`
                          }}
                        ></div>
                   </div>
                   <div className="w-8 text-[9px] font-mono text-right text-white">
                       {matrix[asset].toFixed(2)}
                   </div>
               </div>
           ))}
       </div>
       <div className="mt-2 text-[8px] text-gray-500 text-center">
           Divergence Warning if Price ↑ but Corr ↓
       </div>
    </div>
  );
};

export default CorrelationMatrix;
