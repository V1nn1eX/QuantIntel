
import React from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Bar,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ReferenceDot,
  ReferenceArea
} from 'recharts';
import { format } from 'date-fns';
import { Candle, RegimeBlock, SignalAction, PivotPoints, CandlePattern, PriceProjection } from '../types';

interface ChartLayers {
    volume: boolean;
    pivots: boolean;
    regimes: boolean;
    patterns: boolean;
    bb: boolean;
    projections: boolean; // NEW
}

interface ChartProps {
  data: any[]; 
  regimeBlocks?: RegimeBlock[];
  pivots?: PivotPoints;
  patterns?: CandlePattern[];
  layers?: ChartLayers;
  projections?: PriceProjection[]; // NEW
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-quantum-900 border border-quantum-700 p-3 rounded-lg shadow-xl text-xs font-mono z-50">
        <p className="text-gray-400 mb-1">{format(new Date(label), 'MMM dd HH:mm')}</p>
        <p className="text-white">Price: <span className="text-quantum-accent">${data.close?.toLocaleString()}</span></p>
        {data.upper && <p className="text-quantum-accent opacity-50">Proj Range: ${data.lower.toFixed(0)} - ${data.upper.toFixed(0)}</p>}
      </div>
    );
  }
  return null;
};

const getRegimeColor = (action: SignalAction) => {
  switch (action) {
    case SignalAction.STRONG_BUY: return '#10b981'; 
    case SignalAction.BUY: return '#34d399'; 
    case SignalAction.STRONG_SELL: return '#ef4444'; 
    case SignalAction.SELL: return '#fb7185'; 
    default: return '#9ca3af'; 
  }
};

const MarketChart: React.FC<ChartProps> = ({ 
    data, 
    regimeBlocks = [], 
    pivots, 
    patterns = [], 
    layers = { volume: true, pivots: true, regimes: true, patterns: true, bb: true, projections: true },
    projections = []
}) => {
  const minTime = data.length > 0 ? data[0].time : 0;
  const maxTime = projections.length > 0 ? projections[projections.length - 1].time : (data.length > 0 ? data[data.length - 1].time : 0);

  // Merge projections for rendering
  const chartData = [...data, ...projections.map(p => ({ ...p, close: null }))];

  return (
    <div className="bg-quantum-800 border border-quantum-700/50 rounded-xl p-4 h-[400px] relative">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={chartData} margin={{ top: 5, right: 5, bottom: 5, left: 0 }}>
          <defs>
            <linearGradient id="colorProj" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#00f2ea" stopOpacity={0.15}/>
              <stop offset="95%" stopColor="#00f2ea" stopOpacity={0.02}/>
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#1f2937" strokeDasharray="3 3" vertical={false} />
          
          <XAxis 
            dataKey="time" 
            tickFormatter={(t) => format(new Date(t), 'HH:mm')}
            stroke="#4b5563"
            fontSize={10}
            tickMargin={10}
          />
          <YAxis 
            yAxisId="right"
            orientation="right"
            domain={['auto', 'auto']}
            stroke="#4b5563"
            fontSize={10}
            tickFormatter={(val) => `$${val.toLocaleString()}`}
          />
          <Tooltip content={<CustomTooltip />} />
          
          {layers.projections && (
            <Area
                yAxisId="right"
                dataKey="upper"
                stroke="none"
                fill="url(#colorProj)"
                baseLine={p => p.lower}
                connectNulls
            />
          )}

          <Line 
            yAxisId="right"
            type="monotone" 
            dataKey="close" 
            stroke="#00f2ea" 
            strokeWidth={2}
            dot={false}
            connectNulls
          />

          {layers.regimes && regimeBlocks.map((block, idx) => (
             <ReferenceArea 
                key={idx}
                yAxisId="right"
                x1={block.startTime}
                x2={block.endTime}
                fill={getRegimeColor(block.action)}
                fillOpacity={0.03}
             />
          ))}

        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
};

export default MarketChart;
