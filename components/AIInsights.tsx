
import React from 'react';
import ReactMarkdown from 'react-markdown';
import { AIAnalysisResult } from '../types';

interface AIInsightsProps {
  analysis: AIAnalysisResult | null;
  loading: boolean;
  onGenerate: () => void;
}

const AIInsights: React.FC<AIInsightsProps> = ({ analysis, loading, onGenerate }) => {
  return (
    <div className="bg-quantum-800 border border-quantum-700/50 rounded-xl p-6 flex flex-col h-full">
      <div className="flex justify-between items-center mb-4 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-quantum-purple animate-pulse"></div>
          <h3 className="text-gray-200 font-semibold uppercase tracking-wide">Gemini Intelligence</h3>
        </div>
        <button 
          onClick={onGenerate}
          disabled={loading}
          className={`px-4 py-1.5 text-xs font-bold uppercase tracking-wider rounded transition-all
            ${loading 
              ? 'bg-quantum-900 text-gray-500 cursor-not-allowed' 
              : 'bg-quantum-purple hover:bg-purple-600 text-white shadow-[0_0_10px_rgba(126,34,206,0.4)]'
            }`}
        >
          {loading ? 'Analyzing...' : 'Generate Insights'}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto text-sm text-gray-300 font-light leading-relaxed custom-scrollbar">
        {!analysis && !loading && (
          <div className="h-full flex flex-col items-center justify-center text-gray-500 opacity-60">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            <p className="font-mono text-xs uppercase tracking-widest">Ready to analyze market signals</p>
          </div>
        )}

        {loading && (
          <div className="space-y-3 animate-pulse">
             <div className="h-4 bg-quantum-700 rounded w-3/4"></div>
             <div className="h-4 bg-quantum-700 rounded w-full"></div>
             <div className="h-4 bg-quantum-700 rounded w-5/6"></div>
             <div className="h-24 bg-quantum-700 rounded w-full mt-4"></div>
          </div>
        )}

        {analysis && !loading && (
          <div className="markdown-content">
            <div className="prose prose-invert prose-sm max-w-none text-gray-300">
               <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">{analysis.text}</pre>
            </div>
            
            {analysis.sources.length > 0 && (
              <div className="mt-6 pt-4 border-t border-quantum-700">
                <h4 className="text-[10px] text-gray-500 uppercase mb-2 tracking-widest">Grounding Sources</h4>
                <div className="flex flex-wrap gap-2">
                  {analysis.sources.map((source, idx) => (
                    <a 
                      key={idx}
                      href={source.uri} 
                      target="_blank" 
                      rel="noreferrer"
                      className="text-[10px] text-quantum-accent bg-quantum-accent/5 px-2 py-1 rounded border border-quantum-accent/20 hover:bg-quantum-accent/10 transition-colors truncate max-w-[200px]"
                    >
                      {source.title}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AIInsights;
