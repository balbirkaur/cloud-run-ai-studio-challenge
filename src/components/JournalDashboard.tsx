import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Send,
  BookOpen,
  Save,
  Trash2,
  Search,
  MessageSquare,
  Lightbulb,
  CheckCircle2,
  Clock,
  Tag,
  AlertCircle,
  RefreshCw,
  ChevronRight,
  Bot,
  User as UserIcon,
  ShieldCheck,
  Plus,
  Compass,
} from 'lucide-react';
import {
  JournalEntry,
  JournalMessage,
  createJournalEntry,
  updateJournalEntry,
  deleteJournalEntry,
  subscribeToUserEntries,
} from '../lib/firebase';
import { stripUndefined } from '../utils/security';

interface JournalDashboardProps {
  user: {
    uid: string;
    displayName: string;
    email: string;
    photoURL?: string;
  };
}

export const JournalDashboard: React.FC<JournalDashboardProps> = ({ user }) => {
  // Journal Form State
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<'Reflection' | 'Brainstorming' | 'Deep Dive' | 'Daily Journal' | 'Strategic Plan'>('Reflection');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>(['Mindset', 'Growth']);

  // AI Reflection Output State
  const [summary, setSummary] = useState('');
  const [reflectionText, setReflectionText] = useState('');
  const [keyInsights, setKeyInsights] = useState<string[]>([]);
  const [brainstormIdeas, setBrainstormIdeas] = useState<string[]>([]);
  const [actionItems, setActionItems] = useState<string[]>([]);
  const [modelUsed, setModelUsed] = useState('gemini-3.6-flash');

  // Multi-Turn Chat Conversation State
  const [conversation, setConversation] = useState<JournalMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  // Status & Telemetry
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error' | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Entries List & Filter
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

  // Initial Real-time Firestore Subscription
  useEffect(() => {
    if (!user.uid) return;

    const unsubscribe = subscribeToUserEntries(
      user.uid,
      (fetchedEntries) => {
        setEntries(fetchedEntries);
        // If we have entries and none selected, or selected was deleted
        if (fetchedEntries.length > 0 && !selectedEntryId) {
          loadEntryIntoEditor(fetchedEntries[0]);
        }
      },
      (err) => {
        console.warn('Real-time sync error (falling back to local memory buffer):', err);
      }
    );

    return () => unsubscribe();
  }, [user.uid]);

  const loadEntryIntoEditor = (entry: JournalEntry) => {
    setSelectedEntryId(entry.id);
    setTitle(entry.title);
    setContent(entry.content);
    setCategory(entry.category || 'Reflection');
    setTags(entry.tags || []);
    setSummary(entry.summary || '');
    setReflectionText(entry.content ? '' : '');
    setKeyInsights(entry.keyInsights || []);
    setActionItems(entry.actionItems || []);
    setConversation(entry.conversation || []);
    setModelUsed(entry.modelLadderUsed || 'gemini-3.6-flash');
    setSaveStatus('saved');
  };

  const handleNewEntry = () => {
    setSelectedEntryId(null);
    setTitle('');
    setContent('');
    setCategory('Reflection');
    setTags(['Strategy', 'Focus']);
    setSummary('');
    setReflectionText('');
    setKeyInsights([]);
    setBrainstormIdeas([]);
    setActionItems([]);
    setConversation([]);
    setSaveStatus(null);
    setErrorMessage(null);
  };

  const handleAddTag = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && tagInput.trim()) {
      e.preventDefault();
      if (!tags.includes(tagInput.trim())) {
        setTags([...tags, tagInput.trim()]);
      }
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  // AI Reflection Trigger via Gemini 3.6 Flash
  const handleAnalyzeWithGemini = async () => {
    if (!content.trim()) {
      setErrorMessage('Please write some journal content before generating AI reflections.');
      return;
    }

    setAnalyzing(true);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/journal/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title || 'Journal Reflection',
          content,
          category,
        }),
      });

      if (!response.ok) {
        throw new Error(`Server returned HTTP ${response.status}`);
      }

      const data = await response.json();

      setSummary(data.summary || '');
      setReflectionText(data.reflection || '');
      setKeyInsights(data.keyInsights || []);
      setBrainstormIdeas(data.brainstormIdeas || []);
      setActionItems(data.actionItems || []);
      setModelUsed(data.modelUsed || 'gemini-3.6-flash');

      // Auto-add suggested tags if new
      if (data.suggestedTags && Array.isArray(data.suggestedTags)) {
        const combined = Array.from(new Set([...tags, ...data.suggestedTags]));
        setTags(combined);
      }

      // Automatically save with insights
      await handleSaveEntry({
        summary: data.summary,
        keyInsights: data.keyInsights,
        actionItems: data.actionItems,
        modelLadderUsed: data.modelUsed,
      });
    } catch (err: any) {
      console.error('Failed to generate reflection:', err);
      setErrorMessage('Unable to connect to Gemini API. Check your network or API Key in Settings.');
    } finally {
      setAnalyzing(false);
    }
  };

  // Multi-Turn Conversational Chat with Gemini
  const handleSendChatMessage = async () => {
    if (!chatInput.trim() || chatLoading) return;

    const userMsg: JournalMessage = {
      id: `msg_${Date.now()}`,
      sender: 'user',
      text: chatInput.trim(),
      timestamp: new Date().toISOString(),
    };

    const updatedConversation = [...conversation, userMsg];
    setConversation(updatedConversation);
    setChatInput('');
    setChatLoading(true);

    try {
      const response = await fetch('/api/journal/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMsg.text,
          context: `Title: ${title}\nCategory: ${category}\nContent: ${content}\nSummary: ${summary}`,
          history: updatedConversation,
        }),
      });

      if (!response.ok) {
        throw new Error(`Chat returned HTTP ${response.status}`);
      }

      const data = await response.json();

      const aiMsg: JournalMessage = {
        id: data.id || `msg_ai_${Date.now()}`,
        sender: 'gemini',
        text: data.reply || 'Thoughtful reflection processed.',
        timestamp: new Date().toISOString(),
        modelUsed: data.modelUsed || 'gemini-3.6-flash',
      };

      const finalConversation = [...updatedConversation, aiMsg];
      setConversation(finalConversation);

      // Save conversation state to Firestore
      if (selectedEntryId) {
        await updateJournalEntry(user.uid, selectedEntryId, {
          conversation: finalConversation,
        });
      }
    } catch (err: any) {
      console.error('Chat error:', err);
      const errorMsg: JournalMessage = {
        id: `msg_err_${Date.now()}`,
        sender: 'gemini',
        text: 'Apologies, I encountered a temporary connection issue. Please retry.',
        timestamp: new Date().toISOString(),
      };
      setConversation([...updatedConversation, errorMsg]);
    } finally {
      setChatLoading(false);
    }
  };

  // Save / Update to Firestore
  const handleSaveEntry = async (extraFields?: Partial<JournalEntry>) => {
    setSaving(true);
    setSaveStatus('saving');
    setErrorMessage(null);

    const entryPayload = {
      title: title.trim() || 'Untitled Reflection',
      content: content.trim(),
      category,
      tags,
      summary: extraFields?.summary !== undefined ? extraFields.summary : summary,
      keyInsights: extraFields?.keyInsights !== undefined ? extraFields.keyInsights : keyInsights,
      actionItems: extraFields?.actionItems !== undefined ? extraFields.actionItems : actionItems,
      conversation,
      modelLadderUsed: extraFields?.modelLadderUsed !== undefined ? extraFields.modelLadderUsed : modelUsed,
    };

    try {
      if (selectedEntryId) {
        await updateJournalEntry(user.uid, selectedEntryId, entryPayload);
        setSaveStatus('saved');
      } else {
        const newId = await createJournalEntry(user.uid, entryPayload);
        setSelectedEntryId(newId);
        setSaveStatus('saved');
      }
    } catch (err: any) {
      console.error('Firestore save failed:', err);
      setSaveStatus('error');
      setErrorMessage('Firestore write error: Verify security rules or check internet connection.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEntry = async (entryId: string) => {
    if (!confirm('Are you sure you want to delete this journal reflection?')) return;
    try {
      await deleteJournalEntry(user.uid, entryId);
      if (selectedEntryId === entryId) {
        handleNewEntry();
      }
    } catch (err: any) {
      console.error('Delete error:', err);
      setErrorMessage('Failed to delete entry from Firestore.');
    }
  };

  const filteredEntries = entries.filter((e) => {
    const matchesSearch =
      e.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (e.tags && e.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase())));
    const matchesCategory = categoryFilter === 'ALL' || e.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      
      {/* Top Banner / User Context */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center space-x-4">
          {user.photoURL ? (
            <img src={user.photoURL} alt={user.displayName} className="h-12 w-12 rounded-xl object-cover border border-slate-700" />
          ) : (
            <div className="h-12 w-12 rounded-xl bg-gradient-to-tr from-emerald-500 to-cyan-500 flex items-center justify-center font-bold text-slate-950 text-lg">
              {user.displayName?.charAt(0) || 'U'}
            </div>
          )}
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-xl font-bold text-white tracking-tight">{user.displayName || 'Private User'}</h2>
              <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                <ShieldCheck className="h-3 w-3" />
                <span>Isolated Path: /users/{user.uid.slice(0, 8)}...</span>
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">{user.email} • Authenticated via Firebase Google Auth</p>
          </div>
        </div>

        <div className="flex items-center space-x-3 w-full md:w-auto">
          <button
            id="btn-new-reflection"
            onClick={handleNewEntry}
            className="flex-1 md:flex-initial px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs flex items-center justify-center space-x-2 transition-all shadow-md shadow-emerald-500/20 cursor-pointer"
          >
            <Plus className="h-4 w-4 stroke-[3]" />
            <span>New Reflection</span>
          </button>
        </div>
      </div>

      {errorMessage && (
        <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-300 text-xs flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <AlertCircle className="h-4 w-4 text-amber-400 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            onClick={() => handleSaveEntry()}
            className="px-3 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 rounded text-xs font-semibold cursor-pointer"
          >
            Retry Save
          </button>
        </div>
      )}

      {/* Main 3-Column Layout: History | Editor & AI Insights | Multi-turn Chat */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: Past Reflections History (3 cols) */}
        <div className="lg:col-span-3 bg-slate-900/60 border border-slate-800 rounded-2xl p-4 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <BookOpen className="h-4 w-4 text-emerald-400" />
              <h3 className="text-sm font-bold text-white">Past Reflections</h3>
            </div>
            <span className="text-xs px-2 py-0.5 bg-slate-800 text-slate-300 rounded-full font-mono">
              {entries.length}
            </span>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search reflections..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500/50"
            />
          </div>

          {/* Category Filter Pills */}
          <div className="flex space-x-1 overflow-x-auto pb-1 scrollbar-none text-[10px]">
            {['ALL', 'Reflection', 'Brainstorming', 'Strategic Plan'].map((cat) => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Entries Scroll List */}
          <div className="space-y-2 max-h-[620px] overflow-y-auto pr-1">
            {filteredEntries.length === 0 ? (
              <div className="text-center py-10 px-2 space-y-2">
                <Compass className="h-8 w-8 text-slate-600 mx-auto" />
                <p className="text-xs text-slate-400 font-medium">No reflections found</p>
                <p className="text-[11px] text-slate-500">Write your first reflection to save into Firestore.</p>
              </div>
            ) : (
              filteredEntries.map((entry) => {
                const isSelected = selectedEntryId === entry.id;
                return (
                  <div
                    key={entry.id}
                    onClick={() => loadEntryIntoEditor(entry)}
                    className={`p-3 rounded-xl border transition-all cursor-pointer group ${
                      isSelected
                        ? 'bg-emerald-500/10 border-emerald-500/40 shadow-sm'
                        : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700 hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <h4 className="text-xs font-semibold text-slate-200 line-clamp-1 group-hover:text-emerald-300">
                        {entry.title || 'Untitled Entry'}
                      </h4>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteEntry(entry.id);
                        }}
                        className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-rose-400 transition-opacity p-1 cursor-pointer"
                        title="Delete reflection"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <p className="text-[11px] text-slate-400 line-clamp-2 mt-1">
                      {entry.summary || entry.content || 'No content written.'}
                    </p>

                    <div className="flex items-center justify-between text-[10px] text-slate-500 mt-2">
                      <span className="flex items-center space-x-1">
                        <Clock className="h-3 w-3" />
                        <span>{new Date(entry.createdAt).toLocaleDateString()}</span>
                      </span>
                      <span className="px-1.5 py-0.5 bg-slate-800 text-slate-400 rounded">
                        {entry.category}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Center Column: Journal Composer & Gemini Insights (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Main Journal Editor */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-4">
            
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <input
                id="input-reflection-title"
                type="text"
                placeholder="Reflection Title (e.g., Scaling Q3 AI Architecture)..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm font-bold text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500/50"
              />

              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-300 focus:outline-none focus:border-emerald-500/50"
              >
                <option value="Reflection">Reflection</option>
                <option value="Brainstorming">Brainstorming</option>
                <option value="Strategic Plan">Strategic Plan</option>
                <option value="Deep Dive">Deep Dive</option>
                <option value="Daily Journal">Daily Journal</option>
              </select>
            </div>

            {/* Content Textarea */}
            <div>
              <textarea
                id="textarea-reflection-content"
                rows={8}
                placeholder="Write your journal thoughts, strategic reflections, obstacles, or brainstorming ideas here..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 text-xs sm:text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-emerald-500/50 leading-relaxed font-sans"
              />
            </div>

            {/* Tags Input */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg text-xs bg-slate-800 text-slate-300 border border-slate-700"
                  >
                    <Tag className="h-3 w-3 text-emerald-400" />
                    <span>{tag}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag)}
                      className="text-slate-400 hover:text-rose-400 ml-1 cursor-pointer"
                    >
                      ×
                    </button>
                  </span>
                ))}
                <input
                  type="text"
                  placeholder="+ Add tag (hit Enter)"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={handleAddTag}
                  className="bg-transparent border-none text-xs text-slate-300 placeholder-slate-600 focus:outline-none px-2 py-1"
                />
              </div>
            </div>

            {/* Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
              <div className="flex items-center space-x-2">
                <button
                  id="btn-gemini-analyze"
                  onClick={handleAnalyzeWithGemini}
                  disabled={analyzing || !content.trim()}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-xs flex items-center space-x-2 transition-all shadow-md shadow-emerald-500/10 disabled:opacity-50 cursor-pointer"
                >
                  <Sparkles className={`h-3.5 w-3.5 ${analyzing ? 'animate-spin' : ''}`} />
                  <span>{analyzing ? 'Synthesizing with Gemini...' : 'Analyze with Gemini 3.6 Flash'}</span>
                </button>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  id="btn-save-entry"
                  onClick={() => handleSaveEntry()}
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs flex items-center space-x-2 border border-slate-700 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5 text-emerald-400" />
                  <span>{saving ? 'Saving...' : 'Save to Firestore'}</span>
                </button>

                {saveStatus === 'saved' && (
                  <span className="text-[11px] text-emerald-400 flex items-center space-x-1">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Saved</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* AI Insights & Structured Reflection Output */}
          {(summary || keyInsights.length > 0 || brainstormIdeas.length > 0) && (
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center space-x-2">
                  <div className="h-7 w-7 rounded-lg bg-emerald-500/20 text-emerald-300 flex items-center justify-center">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Gemini 3.6 Flash Cognitive Insights</h3>
                    <p className="text-[10px] text-slate-400">Structured takeaways & reflection synthesis</p>
                  </div>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 bg-slate-800 text-cyan-300 rounded border border-slate-700">
                  {modelUsed}
                </span>
              </div>

              {/* Executive Summary */}
              {summary && (
                <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800/80 space-y-1">
                  <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">Executive Summary</span>
                  <p className="text-xs text-slate-200 leading-relaxed">{summary}</p>
                </div>
              )}

              {/* Nuanced Reflection */}
              {reflectionText && (
                <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800/80 space-y-1">
                  <span className="text-[10px] font-bold text-teal-400 uppercase tracking-wider">Deep Reflection</span>
                  <p className="text-xs text-slate-300 leading-relaxed">{reflectionText}</p>
                </div>
              )}

              {/* Key Insights */}
              {keyInsights.length > 0 && (
                <div className="space-y-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Key Insights</span>
                  <ul className="space-y-1.5">
                    {keyInsights.map((insight, idx) => (
                      <li key={idx} className="flex items-start space-x-2 text-xs text-slate-300">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{insight}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Action Items */}
              {actionItems.length > 0 && (
                <div className="p-3 bg-emerald-500/5 border border-emerald-500/20 rounded-xl space-y-2">
                  <span className="text-[10px] font-bold text-emerald-300 uppercase tracking-wider flex items-center space-x-1">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Action Items & Next Steps</span>
                  </span>
                  <ul className="space-y-1">
                    {actionItems.map((item, idx) => (
                      <li key={idx} className="text-xs text-emerald-200 flex items-start space-x-2">
                        <span className="text-emerald-400 font-bold">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Brainstorming Ideas */}
              {brainstormIdeas.length > 0 && (
                <div className="p-3 bg-cyan-500/5 border border-cyan-500/20 rounded-xl space-y-2">
                  <span className="text-[10px] font-bold text-cyan-300 uppercase tracking-wider flex items-center space-x-1">
                    <Lightbulb className="h-3.5 w-3.5" />
                    <span>Brainstorm Angles</span>
                  </span>
                  <ul className="space-y-1">
                    {brainstormIdeas.map((idea, idx) => (
                      <li key={idx} className="text-xs text-cyan-200 flex items-start space-x-2">
                        <span className="text-cyan-400 font-bold">→</span>
                        <span>{idea}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Multi-Turn Conversational Companion (4 cols) */}
        <div className="lg:col-span-4 bg-slate-900/60 border border-slate-800 rounded-2xl p-5 flex flex-col h-[740px]">
          
          {/* Chat Header */}
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center space-x-2">
              <div className="h-7 w-7 rounded-lg bg-cyan-500/20 text-cyan-300 flex items-center justify-center">
                <Bot className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Gemini Conversation</h3>
                <p className="text-[10px] text-slate-400">Contextual multi-turn reflection chat</p>
              </div>
            </div>
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          </div>

          {/* Messages Transcript Scroll Area */}
          <div className="flex-1 overflow-y-auto py-4 space-y-3 pr-1">
            {conversation.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-4 space-y-3">
                <MessageSquare className="h-8 w-8 text-slate-600" />
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-slate-300">Start a reflection conversation</p>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Ask Gemini to brainstorm counter-arguments, explore subconscious patterns, or generate an action plan based on your journal entry.
                  </p>
                </div>
              </div>
            ) : (
              conversation.map((msg) => {
                const isUser = msg.sender === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex items-start space-x-2 ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isUser && (
                      <div className="h-6 w-6 rounded-lg bg-cyan-500/20 text-cyan-300 flex items-center justify-center shrink-0 mt-1">
                        <Bot className="h-3.5 w-3.5" />
                      </div>
                    )}

                    <div
                      className={`max-w-[85%] rounded-xl p-3 text-xs leading-relaxed ${
                        isUser
                          ? 'bg-emerald-500 text-slate-950 font-medium'
                          : 'bg-slate-950 border border-slate-800 text-slate-200'
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{msg.text}</p>
                      <span
                        className={`text-[9px] block mt-1 ${
                          isUser ? 'text-slate-800' : 'text-slate-500'
                        }`}
                      >
                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    {isUser && (
                      <div className="h-6 w-6 rounded-lg bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0 mt-1">
                        <UserIcon className="h-3.5 w-3.5" />
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {chatLoading && (
              <div className="flex items-center space-x-2 text-xs text-slate-400 p-2">
                <Bot className="h-4 w-4 text-cyan-400 animate-spin" />
                <span>Gemini is composing reflection...</span>
              </div>
            )}
          </div>

          {/* Chat Input */}
          <div className="pt-3 border-t border-slate-800">
            <div className="flex items-center space-x-2">
              <input
                id="input-chat-message"
                type="text"
                placeholder="Ask Gemini about this reflection..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendChatMessage()}
                disabled={chatLoading}
                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500/50"
              />
              <button
                id="btn-send-chat"
                onClick={handleSendChatMessage}
                disabled={chatLoading || !chatInput.trim()}
                className="h-9 w-9 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 flex items-center justify-center transition-all disabled:opacity-50 cursor-pointer shrink-0"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
