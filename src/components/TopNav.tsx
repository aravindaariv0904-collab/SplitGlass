import { useUIStore } from '../store/useUIStore';
import { useAuthStore } from '../store/useAuthStore';
import { Layers, LogOut } from 'lucide-react';


export function TopNav() {
  const { activeSection, setActiveSection, setSelectedGroupId } = useUIStore();
  const { user, logout } = useAuthStore();

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  const handleNavClick = (section: any) => {
    setSelectedGroupId(null); // Clear selected group when navigating tabs
    setActiveSection(section);
  };

  return (
    <nav className="glass-panel border-t-0 border-x-0 sticky top-0 z-50 backdrop-blur-md px-6 py-4">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        
        {/* Brand Logo */}
        <div 
          onClick={() => handleNavClick('dashboard')} 
          className="flex items-center gap-3 cursor-pointer group"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/20 group-hover:scale-105 transition-transform duration-300">
            <Layers className="w-5 h-5 text-white" />
          </div>
          <span className="font-display font-extrabold text-xl tracking-tight bg-gradient-to-r from-white to-slate-300 bg-clip-text text-transparent group-hover:text-white transition-colors">
            SplitGlass
          </span>
        </div>

        {/* Desktop Navigation Links */}
        <div className="hidden md:flex items-center gap-1.5 bg-white/5 p-1 rounded-2xl border border-white/5">
          <button
            onClick={() => handleNavClick('dashboard')}
            className={`px-5 py-2 text-sm font-semibold rounded-xl transition-all duration-300 cursor-pointer ${
              activeSection === 'dashboard'
                ? 'text-white bg-white/10 shadow-sm border border-white/5'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Dashboard
          </button>
          <button
            onClick={() => handleNavClick('groups')}
            className={`px-5 py-2 text-sm font-semibold rounded-xl transition-all duration-300 cursor-pointer ${
              activeSection === 'groups'
                ? 'text-white bg-white/10 shadow-sm border border-white/5'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Groups
          </button>
          <button
            onClick={() => handleNavClick('expenses')}
            className={`px-5 py-2 text-sm font-semibold rounded-xl transition-all duration-300 cursor-pointer ${
              activeSection === 'expenses'
                ? 'text-white bg-white/10 shadow-sm border border-white/5'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Ledger Operations
          </button>
        </div>

        {/* User Identity Details & Logout */}
        {user && (
          <div className="flex items-center gap-2">
            <div
              onClick={() => handleNavClick('profile')}
              className={`flex items-center gap-3 cursor-pointer group bg-white/5 hover:bg-white/10 border border-white/5 rounded-xl pl-3 pr-4 py-2 transition-all duration-300 ${
                activeSection === 'profile' ? 'border-blue-500/30 bg-blue-500/5' : ''
              }`}
            >
              <div className="w-8 h-8 rounded-lg bg-blue-500/20 border border-blue-500/30 flex items-center justify-center text-xs font-bold text-blue-400 font-display">
                {getInitials(user.name)}
              </div>
              <span className="text-xs font-semibold text-slate-300 group-hover:text-white transition-colors font-mono">
                {user.share_id}
              </span>
            </div>
            
            <button
              onClick={() => logout()}
              title="Logout"
              className="p-2.5 bg-white/3 hover:bg-rose-500/10 border border-white/5 hover:border-rose-500/20 rounded-xl text-slate-400 hover:text-rose-400 transition-all duration-300 cursor-pointer"
            >
              <LogOut className="w-4.5 h-4.5" />
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}
