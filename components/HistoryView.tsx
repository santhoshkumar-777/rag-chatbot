import React, { useState, useMemo } from 'react';
import type { HistoryEntry } from '../types';
import { HistoryActionType } from '../types';
import { ChatIcon, KnowledgeIcon } from './icons';

interface HistoryViewProps {
  history: HistoryEntry[];
}

const HistoryItem: React.FC<{ item: HistoryEntry }> = ({ item }) => {
  const Icon = item.type === HistoryActionType.Chat ? ChatIcon : KnowledgeIcon;
  const formattedTime = new Date(item.timestamp).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short'
  });

  return (
    <li className="flex items-start gap-4 p-4 rounded-lg bg-slate-800/50 hover:bg-slate-800 transition-colors border border-transparent hover:border-slate-700">
      <div className="p-2 bg-slate-700/80 rounded-full">
        <Icon className="w-5 h-5 text-slate-300" />
      </div>
      <div className="flex-1">
        <p className="text-sm font-medium text-slate-200">{item.summary}</p>
        <time className="text-xs text-slate-400 mt-1" dateTime={item.timestamp}>
          {formattedTime}
        </time>
      </div>
    </li>
  );
};

export const HistoryView: React.FC<HistoryViewProps> = ({ history }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | HistoryActionType>('all');

  const filteredHistory = useMemo(() => {
    return history
      .filter(item => {
        const typeMatch = filterType === 'all' || item.type === filterType;
        const searchMatch = searchTerm === '' || item.summary.toLowerCase().includes(searchTerm.toLowerCase());
        return typeMatch && searchMatch;
      })
      .reverse(); // Show most recent first
  }, [history, searchTerm, filterType]);

  const FilterButton: React.FC<{ type: 'all' | HistoryActionType, label: string }> = ({ type, label }) => (
    <button
      onClick={() => setFilterType(type)}
      className={`px-3 py-1.5 text-sm font-semibold rounded-full transition-colors ${
        filterType === type 
          ? 'bg-blue-500/20 text-blue-300' 
          : 'bg-slate-700/60 text-slate-300 hover:bg-slate-700'
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="flex flex-col h-full bg-slate-800/60 rounded-lg overflow-hidden border border-slate-700/50 shadow-2xl">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-3 border-b border-slate-700/50 bg-slate-800/80">
        <h2 className="text-base font-semibold text-slate-200">Activity History</h2>
        <div className="flex items-center gap-2">
            <input
                type="text"
                placeholder="Search history..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full sm:w-48 bg-slate-900 border border-slate-700 rounded-full py-1.5 px-4 text-sm focus:ring-2 focus:ring-cyan-500 focus:outline-none transition-all shadow-inner"
            />
            <div className="flex items-center p-1 bg-slate-900/50 rounded-full">
                <FilterButton type="all" label="All" />
                <FilterButton type={HistoryActionType.Chat} label="Chat" />
                <FilterButton type={HistoryActionType.KnowledgeUpdate} label="Knowledge" />
            </div>
        </div>
      </div>

      <div className="flex-1 p-2 sm:p-4 overflow-y-auto">
        {filteredHistory.length > 0 ? (
          <ul className="space-y-3">
            {filteredHistory.map(item => (
              <HistoryItem key={item.id} item={item} />
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center text-slate-500">
            <h3 className="text-lg font-semibold text-slate-300">No History Found</h3>
            <p className="mt-1">
              {searchTerm 
                ? `Your search for "${searchTerm}" did not match any history.` 
                : "Your activity will be recorded here."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
