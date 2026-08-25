import React, { useState, useEffect } from 'react';
import { onAuthChanged, auth } from './lib/firebase';
import { AuthLanding } from './components/AuthLanding';
import { Header, ActiveTab } from './components/Header';
import { JournalDashboard } from './components/JournalDashboard';
import { ThreatModelStudio } from './components/ThreatModelStudio';
import { SecurityReviewer } from './components/SecurityReviewer';
import { ResilientConsole } from './components/ResilientConsole';
import { TestWalkthrough } from './components/TestWalkthrough';
import { CloudRunSetup } from './components/CloudRunSetup';
import { VaultHistory } from './components/VaultHistory';

export interface AppUser {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
}

export default function App() {
  const [user, setUser] = useState<AppUser | null>(null);
  const [authInitialized, setAuthInitialized] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('journal');
  const [serverHealthy, setServerHealthy] = useState(true);

  // Monitor Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthChanged((firebaseUser) => {
      if (firebaseUser) {
        setUser({
          uid: firebaseUser.uid,
          displayName: firebaseUser.displayName || 'Authenticated User',
          email: firebaseUser.email || 'user@cloud-run.internal',
          photoURL: firebaseUser.photoURL || undefined,
        });
      } else {
        // Only clear if not in an active demo test session
        setUser((currentUser) => {
          if (currentUser?.uid.startsWith('user_sentinel_')) return currentUser;
          return null;
        });
      }
      setAuthInitialized(true);
    });

    // Check backend health
    fetch('/api/health')
      .then((res) => res.json())
      .then((data) => setServerHealthy(data.status === 'ok'))
      .catch(() => setServerHealthy(false));

    return () => unsubscribe();
  }, []);

  const handleAuthenticated = (authUser: AppUser) => {
    setUser(authUser);
  };

  const handleLogout = () => {
    setUser(null);
    setActiveTab('journal');
  };

  // If not authenticated, show the Auth Landing Page with Google Sign-in & Demo session
  if (!user) {
    return <AuthLanding onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-slate-950">
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        serverHealthy={serverHealthy}
        user={user}
        onLogout={handleLogout}
      />

      <main className="flex-1 pb-16">
        {activeTab === 'journal' && <JournalDashboard user={user} />}
        {activeTab === 'threat-model' && <ThreatModelStudio />}
        {activeTab === 'security-review' && <SecurityReviewer />}
        {activeTab === 'resilient-console' && <ResilientConsole />}
        {activeTab === 'test-walkthrough' && <TestWalkthrough />}
        {activeTab === 'cloud-run-deploy' && <CloudRunSetup />}
        {activeTab === 'vault' && <VaultHistory />}
      </main>
    </div>
  );
}
