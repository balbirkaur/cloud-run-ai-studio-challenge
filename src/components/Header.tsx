import React from 'react';
import {
  Shield,
  ShieldAlert,
  Terminal,
  FileCode2,
  Cloud,
  Database,
  CheckCircle2,
  Zap,
  BookOpen,
  LogOut,
  User as UserIcon,
} from 'lucide-react';
import { logoutUser } from '../lib/firebase';

export type ActiveTab =
  | 'journal'
  | 'threat-model'
  | 'security-review'
  | 'resilient-console'
  | 'test-walkthrough'
  | 'cloud-run-deploy'
  | 'vault';

interface HeaderProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  serverHealthy: boolean;
  user: {
    uid: string;
    displayName: string;
    email: string;
    photoURL?: string;
  } | null;
  onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  serverHealthy,
  user,
  onLogout,
}) => {
  const handleLogout = async () => {
    try {
      await logoutUser();
    } catch (err) {
      console.warn('Sign out:', err);
    }
    onLogout();
  };

  return (
    <header className="bg-slate-900 border-b border-slate-800 text-slate-100 sticky top-0 z-50 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo & Brand */}
          <div className="flex items-center space-x-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-emerald-400 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/20 text-slate-950 font-bold">
              <Shield className="h-5 w-5 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-lg text-white tracking-tight">SentinelAI</span>
                <span className="text-[10px] uppercase font-bold px-2 py-0.5 bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 rounded-full">
                  Verified Production
                </span>
              </div>
              <p className="text-[11px] text-slate-400">Authenticated Journal & Threat Modeling Suite</p>
            </div>
          </div>

          {/* Right Controls: Telemetry & User Profile */}
          <div className="flex items-center space-x-4">
            
            <div className="hidden lg:flex items-center space-x-3">
              <div className="flex items-center space-x-2 px-3 py-1 rounded-lg bg-slate-800/80 border border-slate-700/60 text-xs">
                <div className={`h-2 w-2 rounded-full ${serverHealthy ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
                <span className="text-slate-300">Backend:</span>
                <span className="font-semibold text-emerald-300">{serverHealthy ? 'Port 3000' : 'Syncing'}</span>
              </div>

              <div className="flex items-center space-x-2 px-3 py-1 rounded-lg bg-slate-800/80 border border-slate-700/60 text-xs">
                <Zap className="h-3 w-3 text-cyan-400" />
                <span className="text-slate-300">Gemini:</span>
                <span className="font-semibold text-cyan-300">3.6 Flash</span>
              </div>
            </div>

            {user && (
              <div className="flex items-center space-x-3 pl-3 border-l border-slate-800">
                <div className="flex items-center space-x-2">
                  {user.photoURL ? (
                    <img src={user.photoURL} alt={user.displayName} className="h-8 w-8 rounded-full border border-slate-700 object-cover" />
                  ) : (
                    <div className="h-8 w-8 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center font-bold text-xs border border-emerald-500/30">
                      {user.displayName?.charAt(0) || 'U'}
                    </div>
                  )}
                  <div className="hidden sm:block text-left">
                    <p className="text-xs font-semibold text-white leading-none line-clamp-1">{user.displayName || 'Authenticated User'}</p>
                    <p className="text-[10px] text-slate-400 leading-none mt-1">/users/{user.uid.slice(0, 6)}...</p>
                  </div>
                </div>

                <button
                  id="btn-logout"
                  onClick={handleLogout}
                  title="Sign Out"
                  className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex space-x-1 overflow-x-auto py-2 border-t border-slate-800/60 scrollbar-none">
          
          <button
            id="tab-journal"
            onClick={() => setActiveTab('journal')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'journal'
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            <span>Private Journal & Gemini</span>
          </button>

          <button
            id="tab-threat-model"
            onClick={() => setActiveTab('threat-model')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'threat-model'
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <ShieldAlert className="h-4 w-4" />
            <span>5-Zone Threat Modeling</span>
          </button>

          <button
            id="tab-security-review"
            onClick={() => setActiveTab('security-review')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'security-review'
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <FileCode2 className="h-4 w-4" />
            <span>Security Reviewer & Diffs</span>
          </button>

          <button
            id="tab-resilient-console"
            onClick={() => setActiveTab('resilient-console')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'resilient-console'
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Terminal className="h-4 w-4" />
            <span>Resilient Gemini Console</span>
          </button>

          <button
            id="tab-test-walkthrough"
            onClick={() => setActiveTab('test-walkthrough')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'test-walkthrough'
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>Test Walkthroughs</span>
          </button>

          <button
            id="tab-cloud-run-deploy"
            onClick={() => setActiveTab('cloud-run-deploy')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'cloud-run-deploy'
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Cloud className="h-4 w-4" />
            <span>Cloud Run & IAM Setup</span>
          </button>

          <button
            id="tab-vault"
            onClick={() => setActiveTab('vault')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'vault'
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Database className="h-4 w-4" />
            <span>Isolated Interaction Vault</span>
          </button>
        </nav>
      </div>
    </header>
  );
};
