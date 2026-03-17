import React from 'react';
import { NewsIntelligence } from '../types';

interface SocialSentimentPanelProps {
  news: NewsIntelligence | null;
}

const SocialSentimentPanel: React.FC<SocialSentimentPanelProps> = ({ news }) => {
  if (!news || !news.socialMetrics) {
    return (
        <div className="bg-quantum-800 border border-quantum-700/50 rounded-xl p-6 h-full flex flex-col items-center justify-center text-gray-500">
             <div className="text-xs uppercase tracking-widest animate-pulse">Analyzing Social Data...</div>
        </div>
    );
  }

  const { socialScore, socialVolume, dominance } = news.socialMetrics;

  const getScoreColor = (score: number) => {
      if (score >= 80) return 'text-emerald-400';
      if (score >= 60) return 'text-blue-400';
      if (score <= 20) return 'text-rose-500';
      if (score <= 40) return 'text-orange-400';
      return 'text-gray-400';
  };

  const getVolumeColor = (vol: string) => {
      if (vol === 'HIGH') return 'text-quantum-accent animate-pulse';
      if (vol === 'LOW') return 'text-gray-500';
      return 'text-blue-300';
  };

  return (
    <div className="bg-quantum-800 border border-quantum-700/50 rounded-xl p-5 flex flex-col h-full">
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z" />
            </svg>
            <h3 className="text-gray-200 font-semibold uppercase tracking-wide text-xs">Social Sentiment</h3>
        </div>
        <div className="text-[9px] text-gray-500 font-mono border border-quantum-700 px-2 py-0.5 rounded">
            TWITTER / REDDIT
        </div>
      </div>

      <div className="flex-1 grid grid-cols-2 gap-4">
          {/* Score Gauge */}
          <div className="bg-quantum-900/50 border border-quantum-700/30 rounded-lg p-3 flex flex-col items-center justify-center relative overflow-hidden">
              <div className="text-[9px] text-gray-500 uppercase mb-1">Sentiment Score</div>
              <div className={`text-3xl font-mono font-bold ${getScoreColor(socialScore)}`}>
                  {socialScore}
              </div>
              <div className="w-full h-1.5 bg-quantum-800 rounded-full mt-2 relative">
                  <div 
                    className={`h-full rounded-full transition-all duration-1000 ${socialScore > 50 ? 'bg-emerald-500' : 'bg-rose-500'}`}
                    style={{ width: `${socialScore}%` }}
                  ></div>
              </div>
          </div>

          {/* Metrics */}
          <div className="flex flex-col justify-between gap-2">
              
              <div className="bg-quantum-900/50 border border-quantum-700/30 rounded-lg p-2 flex justify-between items-center">
                  <span className="text-[9px] text-gray-400 uppercase">Social Vol</span>
                  <span className={`text-xs font-bold font-mono ${getVolumeColor(socialVolume)}`}>
                      {socialVolume}
                  </span>
              </div>

              <div className="bg-quantum-900/50 border border-quantum-700/30 rounded-lg p-2 flex justify-between items-center">
                  <span className="text-[9px] text-gray-400 uppercase">Dominance</span>
                  <span className="text-xs font-bold font-mono text-white">
                      {dominance.toFixed(1)}%
                  </span>
              </div>
              
              <div className="bg-quantum-900/50 border border-quantum-700/30 rounded-lg p-2 text-center">
                  <span className="text-[8px] text-gray-500">Weighted by Engagement</span>
              </div>

          </div>
      </div>
    </div>
  );
};

export default SocialSentimentPanel;