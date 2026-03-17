
import React from 'react';
import { WhaleMetrics } from '../types';
import { ResponsiveContainer, ComposedChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

interface WhalePanelProps {
  metrics: WhaleMetrics | null;
}

const WhalePanel: React.FC<WhalePanelProps> = ({ metrics }) => {
  if (!metrics) {
    return (
        <div className="bg-quantum-800 border border-quantum-700/50 rounded-xl p-6 h-full flex flex-col items-center justify-center text-gray-500">
             <div className="animate-pulse text-xs uppercase tracking-widest">Scanning Global Tapes...</div>
        </div>
    );
  }

  const { netFlow, buyVolume, sellVolume, cvdHistory } = metrics;
  const totalVol = buyVolume + sellVolume;
  const buyPercent = totalVol > 0 ? (buyVolume / totalVol) * 100 : 50;

  // Prepare data for Recharts
  // Downsample if needed, but App.tsx limits to 200
  const chartData = cvdHistory || [];

  return (
    <div className="bg-quantum-800 border border-quantum-700/50 rounded-xl p-5 flex flex-col h-full overflow-hidden">
        <div className="flex justify-between items-center mb-3">
            <h3 className="text-gray-200 font-semibold uppercase tracking-wide text-xs flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-quantum-purple animate-pulse"></span>
                Global Order Flow (CVD)
            </h3>
            <div className="text-[10px] text-gray-500 font-mono text-right">
                <div>NET FLOW (BIN+BFX)</div>
                <div className={`${netFlow > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {netFlow > 0 ? '+' : ''}${(netFlow / 1000).toFixed(0)}k
                </div>
            </div>
        </div>

        {/* Buy/Sell Ratio Bar */}
        <div className="mb-4">
             <div className="flex justify-between text-[9px] text-gray-400 mb-1 font-mono">
                <span>BUY PRESSURE</span>
                <span>SELL PRESSURE</span>
             </div>
             <div className="h-2 w-full bg-quantum-900 rounded-full flex overflow-hidden">
                <div 
                    className="h-full bg-emerald-500 transition-all duration-500 relative" 
                    style={{ width: `${buyPercent}%` }}
                >
                     {buyPercent > 20 && <span className="absolute left-1 top-[-2px] text-[8px] text-quantum-900 font-bold">{buyPercent.toFixed(0)}%</span>}
                </div>
                <div 
                    className="h-full bg-rose-500 transition-all duration-500 relative" 
                    style={{ width: `${100 - buyPercent}%` }}
                >
                     {(100 - buyPercent) > 20 && <span className="absolute right-1 top-[-2px] text-[8px] text-quantum-900 font-bold">{(100 - buyPercent).toFixed(0)}%</span>}
                </div>
             </div>
        </div>

        {/* CVD Divergence Chart */}
        <div className="flex-1 bg-quantum-900/30 rounded-lg p-1 border border-quantum-700/20 relative min-h-[150px]">
            {chartData.length < 2 ? (
                 <div className="h-full flex items-center justify-center text-xs text-gray-500 italic">
                     Waiting for trade data...
                 </div>
            ) : (
                <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={chartData}>
                        <CartesianGrid stroke="#1f2937" strokeDasharray="3 3" vertical={false} />
                        <XAxis hide dataKey="time" />
                        
                        {/* Left Axis: Price (Hidden mostly, just for correlation) */}
                        <YAxis yAxisId="left" domain={['auto', 'auto']} hide />
                        
                        {/* Right Axis: CVD */}
                        <YAxis yAxisId="right" orientation="right" tick={{fontSize: 9, fill: '#6b7280'}} tickFormatter={(val) => `${(val/1000).toFixed(0)}k`} />

                        <Tooltip 
                           contentStyle={{backgroundColor: '#111827', border: '1px solid #374151', fontSize: '10px'}}
                           labelFormatter={() => ''}
                           formatter={(val: number, name: string) => [name === 'price' ? `$${val}` : `${val.toFixed(0)}`, name.toUpperCase()]}
                        />

                        {/* Price Line (Cyan) */}
                        <Line yAxisId="left" type="monotone" dataKey="price" stroke="#00f2ea" dot={false} strokeWidth={1} strokeOpacity={0.5} />
                        
                        {/* CVD Line (Yellow) */}
                        <Line yAxisId="right" type="step" dataKey="cvd" stroke="#facc15" dot={false} strokeWidth={2} />
                    </ComposedChart>
                </ResponsiveContainer>
            )}
            <div className="absolute top-2 left-2 flex flex-col gap-1 pointer-events-none">
                 <div className="flex items-center gap-1">
                     <div className="w-2 h-0.5 bg-quantum-accent"></div>
                     <span className="text-[8px] text-gray-400">Price</span>
                 </div>
                 <div className="flex items-center gap-1">
                     <div className="w-2 h-0.5 bg-yellow-400"></div>
                     <span className="text-[8px] text-gray-400">CVD (Delta)</span>
                 </div>
            </div>
            {/* Edge Note */}
            <div className="absolute bottom-1 left-0 w-full text-center text-[8px] text-gray-600">
                Bullish Divergence: Price ↓ CVD ↑
            </div>
        </div>
    </div>
  );
};

export default WhalePanel;
