import React, { useState, useEffect } from 'react';
import { Database, ShieldCheck, Clock, CheckCircle2, Search, Filter, RefreshCw, FileText } from 'lucide-react';
import { SavedInteraction } from '../types';

export const VaultHistory: React.FC = () => {
  const [interactions, setInteractions] = useState<SavedInteraction[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<SavedInteraction | null>(null);
  const [search, setSearch] = useState('');

  const fetchInteractions = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/interactions');
      if (!res.ok) throw new Error('Fetch failed');
      const data = await res.json();
      setInteractions(data.interactions || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInteractions();
  }, []);

  const filtered = interactions.filter((item) =>
    item.title.toLowerCase().includes(search.toLowerCase()) ||
    item.type.toLowerCase().includes(search.toLowerCase()) ||
    item.persistedLocation.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      
      {/* Header */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-xl font-bold text-white tracking-tight">User-Isolated Interaction Vault</h2>
            <span className="text-[10px] uppercase font-bold px-2 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 rounded-full">
              Firestore Verified
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Persisted multi-turn prompts, reflections, and threat models isolated to <code className="text-emerald-300 bg-slate-950 px-1 py-0.5 rounded">/users/&#123;userId&#125;/interactions</code>.
          </p>
        </div>

        <button
          onClick={fetchInteractions}
          disabled={loading}
          className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs flex items-center space-x-2 border border-slate-700 transition-colors cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Vault</span>
        </button>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* List of Saved Interactions */}
        <div className="lg:col-span-5 bg-slate-900/60 border border-slate-800 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">Persisted Documents</h3>
            <span className="text-xs font-mono text-slate-400">{filtered.length} records</span>
          </div>

          <div className="relative">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search vault..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500/50"
            />
          </div>

          <div className="space-y-2 max-h-[580px] overflow-y-auto pr-1">
            {filtered.length === 0 ? (
              <div className="text-center py-12 text-xs text-slate-500">
                No persisted interaction documents in vault yet.
              </div>
            ) : (
              filtered.map((item) => {
                const isSelected = selectedRecord?.id === item.id;
                return (
                  <div
                    key={item.id}
                    onClick={() => setSelectedRecord(item)}
                    className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-500/10 border-emerald-500/40 shadow-sm'
                        : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700 hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-200 line-clamp-1">{item.title}</span>
                      <span className="text-[9px] font-mono px-1.5 py-0.5 bg-slate-800 text-cyan-300 rounded">
                        {item.type}
                      </span>
                    </div>

                    <p className="text-[11px] font-mono text-slate-400 mt-1 truncate">
                      {item.persistedLocation}
                    </p>

                    <div className="flex items-center justify-between text-[10px] text-slate-500 mt-2">
                      <span className="flex items-center space-x-1">
                        <Clock className="h-3 w-3" />
                        <span>{new Date(item.timestamp).toLocaleString()}</span>
                      </span>
                      <span className="text-emerald-400 flex items-center space-x-1 font-semibold">
                        <CheckCircle2 className="h-3 w-3" />
                        <span>CONFIRMED</span>
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Selected Record Payload Inspector */}
        <div className="lg:col-span-7 bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center space-x-2">
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
              <div>
                <h3 className="text-sm font-bold text-white">Document Payload Inspector</h3>
                <p className="text-[10px] text-slate-400">Strictly sanitized zero-undefined JSON</p>
              </div>
            </div>
            {selectedRecord && (
              <span className="text-xs font-mono px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded">
                ID: {selectedRecord.id}
              </span>
            )}
          </div>

          {selectedRecord ? (
            <div className="space-y-3">
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 font-mono text-xs text-slate-300 space-y-1">
                <div>
                  <span className="text-slate-500">Firestore Path: </span>
                  <span className="text-emerald-400">{selectedRecord.persistedLocation}</span>
                </div>
                <div>
                  <span className="text-slate-500">User Scope: </span>
                  <span className="text-cyan-400">{selectedRecord.userId}</span>
                </div>
                <div>
                  <span className="text-slate-500">Persistence Status: </span>
                  <span className="text-emerald-300">{selectedRecord.verificationStatus}</span>
                </div>
              </div>

              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Sanitized JSON Document
                </span>
                <pre className="p-4 bg-slate-950 rounded-xl border border-slate-800 font-mono text-xs text-emerald-300 max-h-[460px] overflow-y-auto whitespace-pre-wrap leading-relaxed">
                  {JSON.stringify(selectedRecord.sanitizedPayload, null, 2)}
                </pre>
              </div>
            </div>
          ) : (
            <div className="text-center py-24 space-y-2">
              <Database className="h-10 w-10 text-slate-600 mx-auto" />
              <p className="text-xs text-slate-400 font-medium">Select a document from the list</p>
              <p className="text-[11px] text-slate-500">Inspect verified Firestore documents and sanitization metadata.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
