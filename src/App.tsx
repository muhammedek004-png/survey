import { useState, useEffect } from 'react';
import { 
  ClipboardCheck, 
  Sun, 
  Moon, 
  CloudLightning, 
  Database,
  ArrowRight,
  Sparkles
} from 'lucide-react';
import SurveyForm from './components/SurveyForm';
import AdminDashboard from './components/AdminDashboard';
import { getUnsyncedResponses } from './db/indexedDB';
import { syncAllUnsynced, supabase } from './db/supabase';

type AppView = 'form' | 'success' | 'admin';

function App() {
  const [view, setView] = useState<AppView>('form');
  const [submittedId, setSubmittedId] = useState<string>('');
  
  // Theme state
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('kerala_survey_theme');
    if (saved) return saved === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  // PWA install state
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallBanner, setShowInstallBanner] = useState<boolean>(false);
  
  // Database sync state
  const [unsyncedCount, setUnsyncedCount] = useState<number>(0);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  // Sync effect
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('kerala_survey_theme', isDarkMode ? 'dark' : 'light');
  }, [isDarkMode]);

  // Sync PWA trigger
  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstallBanner(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  // Check sync database size
  const checkSyncCount = async () => {
    try {
      const unsynced = await getUnsyncedResponses();
      setUnsyncedCount(unsynced.length);
    } catch (e) {
      console.error('Failed to read unsynced DB count', e);
    }
  };

  useEffect(() => {
    checkSyncCount();
    const interval = setInterval(checkSyncCount, 12000);
    return () => clearInterval(interval);
  }, [view]);

  const handleInstallApp = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      console.log(`PWA installation response: ${outcome}`);
      setDeferredPrompt(null);
      setShowInstallBanner(false);
    }
  };

  const handleManualSync = async () => {
    if (!supabase) {
      alert('Supabase database sync is not configured. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in environment to sync.');
      return;
    }
    setIsSyncing(true);
    try {
      const unsynced = await getUnsyncedResponses();
      if (unsynced.length > 0) {
        const synced = await syncAllUnsynced(unsynced);
        alert(`Successfully synced ${synced} responses to Supabase.`);
        await checkSyncCount();
      } else {
        alert('All responses are already synchronized.');
      }
    } catch (err) {
      console.error(err);
      alert('Sync failed. Please check network connection and try again.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSurveySuccess = (responseId: string) => {
    setSubmittedId(responseId);
    setView('success');
    checkSyncCount();
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-805 dark:text-slate-200 transition-colors duration-250 flex flex-col">
      
      {/* Navigation Header */}
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-100 dark:border-slate-800 transition-all duration-200">
        <div className="max-w-7xl mx-auto px-4 py-3.5 flex items-center justify-between">
          <button 
            onClick={() => setView('form')}
            className="flex items-center gap-2 text-left cursor-pointer"
          >
            <div className="w-8 h-8 bg-blue-600 dark:bg-blue-500 rounded-lg flex items-center justify-center text-white">
              <ClipboardCheck size={18} />
            </div>
            <div>
              <span className="block text-xs font-black font-heading text-slate-800 dark:text-slate-100 tracking-tight uppercase">Kerala Birth Rate Study</span>
              <span className="block text-[8px] tracking-wide text-slate-400 font-bold">DEPARTMENT OF ACADEMIC RESEARCH</span>
            </div>
          </button>

          {/* Header Controls */}
          <div className="flex items-center gap-2">
            
            {/* Supabase Sync Button */}
            {supabase && unsyncedCount > 0 && (
              <button
                onClick={handleManualSync}
                disabled={isSyncing}
                title={`Sync ${unsyncedCount} offline responses to cloud`}
                className="bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200/85 dark:border-amber-900 rounded-xl px-2.5 py-1.5 text-[10px] font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60 transition-all"
              >
                <Database size={12} className={isSyncing ? 'animate-bounce' : ''} />
                <span className="hidden sm:inline">Sync ({unsyncedCount})</span>
              </button>
            )}

            {/* View Switchers */}
            {view === 'admin' ? (
              <button
                onClick={() => setView('form')}
                className="bg-blue-50 hover:bg-blue-100 dark:bg-slate-800 dark:hover:bg-slate-750 text-blue-700 dark:text-blue-400 font-bold px-3 py-1.5 rounded-xl text-[10px] cursor-pointer transition-all border border-blue-100 dark:border-slate-700"
              >
                Take Survey
              </button>
            ) : (
              <button
                onClick={() => setView('admin')}
                className="bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 font-bold px-3 py-1.5 rounded-xl text-[10px] cursor-pointer transition-all border border-slate-200 dark:border-slate-700"
              >
                Admin Dashboard
              </button>
            )}

            {/* Dark Mode Toggle */}
            <button
              onClick={() => setIsDarkMode(prev => !prev)}
              className="p-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-550 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-750 transition-all cursor-pointer border border-slate-100 dark:border-slate-700"
              aria-label="Toggle theme mode"
            >
              {isDarkMode ? <Sun size={15} /> : <Moon size={15} />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1">
        
        {/* PWA Install Prompt Banner */}
        {showInstallBanner && (
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-3 px-4 shadow-md transition-all">
            <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <CloudLightning size={16} className="shrink-0 text-yellow-300" />
                <p className="text-xs font-semibold leading-snug">
                  Install this survey app on your device for fast offline access and one-handed mobile use.
                </p>
              </div>
              <div className="flex gap-2 shrink-0">
                <button
                  onClick={handleInstallApp}
                  className="bg-white text-blue-700 font-bold text-[10px] px-3.5 py-1.5 rounded-lg shadow hover:bg-slate-50 transition-all cursor-pointer"
                >
                  Install App
                </button>
                <button
                  onClick={() => setShowInstallBanner(false)}
                  className="text-white/80 hover:text-white text-[10px] font-medium px-2 py-1.5"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Dynamic View rendering */}
        {view === 'form' && (
          <SurveyForm 
            onSuccess={handleSurveySuccess} 
            onNavigateToDashboard={() => setView('admin')} 
          />
        )}

        {view === 'admin' && (
          <AdminDashboard 
            onNavigateToForm={() => setView('form')} 
          />
        )}

        {/* Success View */}
        {view === 'success' && (
          <div className="max-w-md mx-auto px-4 py-16 md:py-24 text-center animate-fadeIn">
            <div className="w-20 h-20 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-emerald-100/50 dark:shadow-none animate-bounce">
              <Sparkles size={38} />
            </div>
            
            <h1 className="text-2xl md:text-3xl font-extrabold font-heading text-slate-800 dark:text-slate-100 tracking-tight mb-2">
              Thank You!
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 leading-normal max-w-sm mx-auto mb-6">
              Your response has been saved securely to the local database. It will sync automatically when an internet connection is established.
            </p>

            {/* response ID container */}
            <div className="bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4.5 mb-8">
              <span className="block text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-widest font-bold mb-1">Generated Response ID</span>
              <span className="text-base font-mono font-bold text-slate-700 dark:text-slate-250 select-all">{submittedId}</span>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setView('form')}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 px-6 rounded-xl shadow-md flex items-center justify-center gap-1.5 transition-all cursor-pointer text-sm"
              >
                Submit Another Response <ArrowRight size={16} />
              </button>
              
              <button
                type="button"
                onClick={() => setView('admin')}
                className="w-full bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 text-slate-750 dark:text-slate-250 font-semibold py-3.5 px-6 rounded-xl border border-slate-200 dark:border-slate-700 transition-all text-sm cursor-pointer"
              >
                Go to Researchers' Dashboard
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 mt-auto py-5 text-center text-[10px] text-slate-400 dark:text-slate-500 transition-all duration-200">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row justify-between items-center gap-3">
          <span>&copy; {new Date().getFullYear()} Kerala Birth Rate Academic Study. All rights reserved.</span>
          <div className="flex items-center gap-4">
            <span className="font-semibold text-slate-500">Confidentiality Assured</span>
            <span className="font-semibold text-slate-550">Local-First Storage</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
