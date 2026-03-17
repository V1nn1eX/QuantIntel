
import React from 'react';
import { DerivativesMetrics } from '../types';
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';

interface DerivativesPanelProps {
  metrics: DerivativesMetrics | null;
}

const DerivativesPanel: React.FC<DerivativesPanelProps> = ({ metrics }) => {
  if (!metrics) {
    return (
        <div className="bg-quantum-800 border border-quantum-700/50 rounded-xl p-6 h-full flex flex-col items-center justify-center text-gray-500">
             <div className="animate-pulse text-xs uppercase tracking-widest">Loading Futures Data...</div>
        </div>
    );
  }

  const { openInterest, openInterestValue, openInterestTrend, fundingRate, longShortRatio, topTraderLongShortRatio, predictedSqueeze, history } = metrics;
  
  // Format Funding Rate (usually 8-hour rate, convert to annualized for impact)
  const annualizedFunding = fundingRate * 3 * 365 * 100;
  
  const getFundingColor = (rate: number) => {
      if (rate > 0.05) return 'text-rose-400'; // High positive = Longs paying shorts (Bearish skew)
      if (rate < -0.05) return 'text-emerald-400'; // High negative = Shorts paying longs (Bullish skew)
      return 'text-gray-300';
  };

  const getSqueezeBadge = () => {
      if (predictedSqueeze === 'SHORT_SQUEEZE') return <span className="text-[9px] bg-emerald-900/50 text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/30 font-bold animate-pulse">SHORT SQUEEZE RISK</span>;
      if (predictedSqueeze === 'LONG_SQUEEZE') return <span className="text-[9px] bg-rose-900/50 text-rose-400 px-2 py-0.5 rounded border border-rose-500/30 font-bold animate-pulse">LONG SQUEEZE RISK</span>;
      return null;
  };

  // Smart Money Logic
  // If Global is Long (>1.5) but Top Traders are Short (<0.9), it's a trap.
  let sentimentWarning = null;
  if (longShortRatio > 1.2 && topTraderLongShortRatio < 0.9) {
      sentimentWarning = "Retail Long / Pros Short (Bearish)";
  } else if (longShortRatio < 0.8 && topTraderLongShortRatio > 1.1) {
      sentimentWarning = "Retail Short / Pros Long (Bullish)";
  }

  return (
    <div className="bg-quantum-800 border border-quantum-700/50 rounded-xl p-5 flex flex-col h-full">
        <div className="flex justify-between items-center mb-4">
             <div className="flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-orange-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                </svg>
                <h3 className="text-gray-200 font-semibold uppercase tracking-wide text-xs">Derivatives (Futures)</h3>
            </div>
            {getSqueezeBadge()}
        </div>

        {/* Top Row: OI & Funding */}
        <div className="grid grid-cols-2 gap-4 mb-3">
            {/* Open Interest */}
            <div className="bg-quantum-900/50 border border-quantum-700/30 rounded-lg p-2.5">
                <div className="text-[9px] text-gray-500 uppercase mb-1">Open Interest (USD)</div>
                <div className="text-lg font-mono font-bold text-white">
                    ${(openInterestValue / 1000000).toFixed(2)}M
                </div>
                <div className="flex items-center gap-2 mt-1">
                    <span className={`text-[9px] font-bold ${openInterestTrend === 'RISING' ? 'text-emerald-400' : openInterestTrend === 'FALLING' ? 'text-rose-400' : 'text-gray-400'}`}>
                        {openInterestTrend}
                    </span>
                    <span className="text-[9px] text-gray-500">
                        ({metrics.openInterestChange24h > 0 ? '+' : ''}{metrics.openInterestChange24h.toFixed(2)}% 24h)
                    </span>
                </div>
            </div>

            {/* Funding Rate */}
            <div className="bg-quantum-900/50 border border-quantum-700/30 rounded-lg p-2.5">
                 <div className="text-[9px] text-gray-500 uppercase mb-1">Funding (Ann.)</div>
                 <div className={`text-lg font-mono font-bold ${getFundingColor(annualizedFunding)}`}>
                     {annualizedFunding.toFixed(2)}%
                 </div>
                 <div className="text-[9px] text-gray-500 mt-1">
                     Rate: {(fundingRate * 100).toFixed(4)}%
                 </div>
            </div>
        </div>

        {/* OI History Chart */}
        <div className="flex-1 min-h-[80px] mb-3 bg-quantum-900/30 rounded-lg p-2 border border-quantum-700/20 relative">
             <div className="absolute top-1 left-2 text-[8px] text-gray-500 uppercase">OI Trend (24h)</div>
             <ResponsiveContainer width="100%" height="100%">
                 <AreaChart data={history || []}>
                    <defs>
                        <linearGradient id="colorOI" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#fb923c" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#fb923c" stopOpacity={0}/>
                        </linearGradient>
                    </defs>
                    <Area type="monotone" dataKey="openInterest" stroke="#fb923c" fillOpacity={1} fill="url(#colorOI)" strokeWidth={2} />
                    <Tooltip 
                        contentStyle={{backgroundColor: '#111827', border: '1px solid #374151', fontSize: '10px'}}
                        labelFormatter={() => ''}
                        formatter={(val: number) => [val.toFixed(0), 'Contracts']}
                    />
                 </AreaChart>
             </ResponsiveContainer>
        </div>

        {/* Long/Short Ratios (Global vs Top Trader) */}
        <div className="grid grid-cols-2 gap-3">
             {/* Global Retail */}
             <div className="bg-quantum-900/50 border border-quantum-700/30 rounded-lg p-2 text-center">
                 <div className="text-[8px] text-gray-500 uppercase">Retail L/S</div>
                 <div className={`text-xs font-mono font-bold ${longShortRatio > 1.2 ? 'text-rose-300' : 'text-gray-300'}`}>
                     {longShortRatio.toFixed(2)}
                 </div>
                 <div className="w-full bg-quantum-800 h-1 mt-1 rounded-full overflow-hidden">
                    <div className="bg-blue-400 h-full" style={{width: `${Math.min(longShortRatio * 30, 100)}%`}}></div>
                 </div>
             </div>

             {/* Smart Money */}
             <div className="bg-quantum-900/50 border border-quantum-700/30 rounded-lg p-2 text-center relative overflow-hidden">
                 <div className="text-[8px] text-quantum-accent uppercase font-bold">Smart Money L/S</div>
                 <div className="text-xs font-mono font-bold text-white">
                     {topTraderLongShortRatio?.toFixed(2) || 'N/A'}
                 </div>
                 <div className="w-full bg-quantum-800 h-1 mt-1 rounded-full overflow-hidden">
                    <div className="bg-quantum-accent h-full" style={{width: `${Math.min(topTraderLongShortRatio * 30, 100)}%`}}></div>
                 </div>
             </div>
        </div>
        
        {sentimentWarning && (
            <div className="mt-2 text-[9px] text-center text-yellow-400 font-bold animate-pulse bg-yellow-900/20 border border-yellow-700/30 rounded py-1">
                ⚠ {sentimentWarning}
            </div>
        )}

    </div>
  );
};

export default DerivativesPanel;
