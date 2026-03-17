
import React from 'react';
import { SUPPORTED_ASSETS } from '../constants';

interface AssetSidebarProps {
  selectedSymbol: string;
  onSelect: (symbol: string) => void;
}

const AssetSidebar: React.FC<AssetSidebarProps> = ({ selectedSymbol, onSelect }) => {
  return (
    <div className="hidden md:flex flex-col w-20 bg-quantum-800 border-r border-quantum-700/50 h-screen fixed left-0 top-0 pt-20 pb-4 items-center gap-4 z-40">
      {SUPPORTED_ASSETS.map((asset) => {
        const isSelected = selectedSymbol === asset.symbol;
        return (
          <button
            key={asset.symbol}
            onClick={() => onSelect(asset.symbol)}
            className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300 group relative
              ${isSelected 
                ? 'bg-quantum-700 shadow-[0_0_15px_rgba(0,242,234,0.2)] border border-quantum-accent/30' 
                : 'hover:bg-quantum-700/50 border border-transparent'
              }`}
          >
            <div className={`text-[10px] font-bold font-mono ${isSelected ? 'text-quantum-accent' : 'text-gray-400 group-hover:text-gray-200'}`}>
              {asset.symbol.replace('USDT', '')}
            </div>
            
            {/* Tooltip */}
            <div className="absolute left-14 bg-quantum-900 text-xs px-2 py-1 rounded border border-quantum-700 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
              {asset.name}
            </div>
          </button>
        );
      })}
    </div>
  );
};

export default AssetSidebar;
