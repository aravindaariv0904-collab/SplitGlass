import { useEffect } from 'react';
import { useAuthStore } from './store/useAuthStore';
import { useUIStore } from './store/useUIStore';
import { Auth } from './components/Auth';
import { TopNav } from './components/TopNav';
import { MobileNav } from './components/MobileNav';
import { Dashboard } from './components/Dashboard';
import { Groups } from './components/Groups';
import { Expenses } from './components/Expenses';
import { Profile } from './components/Profile';
import { RefreshCw } from 'lucide-react';

function App() {
  const { user, loading, checkSession, initialized } = useAuthStore();
  const { activeSection } = useUIStore();

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  // Loading spinner during session recovery
  if (loading && !initialized) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center gap-3">
        <RefreshCw className="w-8 h-8 text-blue-500 animate-spin" />
        <span className="text-slate-400 text-xs font-semibold tracking-wider font-mono uppercase">
          Initializing Node...
        </span>
      </div>
    );
  }

  // Redirect to Auth if not logged in
  if (!user) {
    return <Auth />;
  }

  return (
    <div className="bg-slate-950 text-slate-100 font-sans min-h-screen relative overflow-x-hidden antialiased selection:bg-blue-500/30">
      
      {/* Dynamic Floating Ambient Shapes */}
      <div className="ambient-glow-1"></div>
      <div className="ambient-glow-2"></div>
      <div className="sphere-glow-1 top-[15%] right-[10%] animate-float-slow"></div>
      <div className="sphere-glow-2 bottom-[10%] left-[5%] animate-float-slower"></div>

      {/* Sticky Header Top Navigation */}
      <TopNav />

      {/* Main Container Area */}
      <main className="max-w-7xl w-full mx-auto px-4 md:px-6 py-8 pb-24 md:pb-12 relative z-10">
        {activeSection === 'dashboard' && <Dashboard />}
        {activeSection === 'groups' && <Groups />}
        {activeSection === 'expenses' && <Expenses />}
        {activeSection === 'profile' && <Profile />}
      </main>

      {/* Mobile Bottom Sticky Nav */}
      <MobileNav />
    </div>
  );
}

export default App;
