
import React from 'react';

interface MetricCardProps {
  label: string;
  value: string | number | null | undefined;
  subValue?: string;
  trend?: 'up' | 'down' | 'neutral';
  color?: string;
  icon?: React.ReactNode;
}

const MetricCard: React.FC<MetricCardProps> = ({ label, value, subValue, trend, color, icon }) => {
  const getTrendColor = () => {
    if (trend === 'up') return 'text-quantum-success';
    if (trend === 'down') return 'text-quantum-danger';
    return 'text-gray-400';
  };

  const displayValue = (value === null || value === undefined) ? 'N/A' : value;

  return (
    <div className="bg-quantum-800 border border-quantum-700/50 rounded-xl p-4 flex items-start justify-between hover:border-quantum-accent/30 transition-colors">
      <div>
        <h4 className="text-gray-400 text-xs font-semibold uppercase tracking-wider mb-1">{label}</h4>
        <div className={`text-2xl font-mono font-bold ${color || 'text-white'}`}>
          {displayValue}
        </div>
        {subValue && (
          <div className={`text-xs mt-1 font-mono ${getTrendColor()}`}>
            {subValue}
          </div>
        )}
      </div>
      {icon && <div className="text-quantum-accent opacity-80">{icon}</div>}
    </div>
  );
};

export default MetricCard;
