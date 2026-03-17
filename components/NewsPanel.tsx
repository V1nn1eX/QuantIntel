
import React, { useState } from 'react';
import { NewsIntelligence, NewsItem } from '../types';

interface NewsPanelProps {
  news: NewsIntelligence | null;
  loading: boolean;
}

const NewsPanel: React.FC<NewsPanelProps> = ({ news, loading }) => {
  const [activeTab, setActiveTab] = useState<'1H' | '4H' | '24H'>('1H');

  const getSentimentColor = (s: string) => {
    if (s === 'BULLISH') return 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20';
    if (s === 'BEARISH') return 'text-rose-400 bg-rose-400/10 border-rose-400/20';
    return 'text-gray-400 bg-gray-400/10 border-gray-400/20';
  };

  const activeItems = news ? (
      activeTab === '1H' ? news.breaking :
      activeTab === '4H' ? news.trending :
      news.context
  ) : [];

  return (
    <div className="bg-quantum-800 border border-quantum-700/50 rounded-xl flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-quantum-700/50">
         <div className="flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
            </svg>
            <h3 className="text-gray-200 font-semibold uppercase tracking-wide text-xs">News Intelligence</h3>
         </div>
         {news && !loading && (
             <span className="text-[9px] text-gray-500 font-mono border border-quantum-700 px-2 py-0.5 rounded">
                 VERIFIED SOURCES
             </span>
         )}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-quantum-700/50">
         {(['1H', '4H', '24H'] as const).map(tab => (
             <button
               key={tab}
               onClick={() => setActiveTab(tab)}
               className={`flex-1 py-2 text-[10px] font-bold uppercase tracking-wider transition-colors border-b-2
                 ${activeTab === tab 
                   ? 'border-blue-400 text-blue-400 bg-quantum-900/40' 
                   : 'border-transparent text-gray-500 hover:text-gray-300 hover:bg-quantum-700/20'
                 }`}
             >
               {tab === '1H' ? 'Breaking (1H)' : tab === '4H' ? 'Trending (4H)' : 'Context (24H)'}
             </button>
         ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto custom-scrollbar p-4">
        {loading ? (
           <div className="space-y-3 animate-pulse">
              <div className="h-12 bg-quantum-700/30 rounded"></div>
              <div className="h-12 bg-quantum-700/30 rounded"></div>
              <div className="h-12 bg-quantum-700/30 rounded"></div>
           </div>
        ) : !news ? (
            <div className="text-center text-xs text-gray-500 mt-10">Select a symbol to load news.</div>
        ) : activeItems.length === 0 ? (
            <div className="text-center text-xs text-gray-500 mt-10 italic">No significant events detected in this timeframe.</div>
        ) : (
            <div className="space-y-3">
               {activeItems.map((item, idx) => (
                  <a 
                    key={idx} 
                    href={item.url} 
                    target="_blank" 
                    rel="noreferrer"
                    className="block bg-quantum-900/40 border border-quantum-700/30 rounded-lg p-3 hover:border-quantum-accent/30 transition-all group"
                  >
                     <div className="flex justify-between items-start gap-2 mb-1">
                        <h4 className="text-xs text-gray-200 font-medium leading-snug group-hover:text-quantum-accent transition-colors">
                            {item.headline}
                        </h4>
                        <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded border ${getSentimentColor(item.sentiment)}`}>
                            {item.sentiment}
                        </span>
                     </div>
                     <div className="flex justify-between items-center mt-2">
                        <span className="text-[9px] text-gray-500 uppercase">{item.source}</span>
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 text-gray-600 group-hover:text-quantum-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                        </svg>
                     </div>
                  </a>
               ))}
               
               {/* Summary Footer */}
               <div className="mt-4 p-2 bg-blue-900/10 border border-blue-500/20 rounded text-[10px] text-blue-200/80 italic text-center">
                  "{news.summary}"
               </div>
            </div>
        )}
      </div>
    </div>
  );
};

export default NewsPanel;
