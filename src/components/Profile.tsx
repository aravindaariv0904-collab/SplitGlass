import { useState } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { Copy, Check, ShieldCheck, Mail, User } from 'lucide-react';


export function Profile() {
  const { user } = useAuthStore();
  const [copied, setCopied] = useState(false);

  if (!user) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(user.share_id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-[fadeIn_0.5s_cubic-bezier(0.16,1,0.3,1)_forwards]">
      <h2 className="font-display font-extrabold text-2xl text-white tracking-tight">Identity Parameters</h2>
      
      <div className="glass-panel rounded-2xl p-6 space-y-6 border border-white/10 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-bl-full blur-2xl pointer-events-none"></div>

        {/* Profile Card Header */}
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center font-display text-2xl font-extrabold text-white shadow-xl shadow-blue-500/10 border border-white/10">
            {getInitials(user.name)}
          </div>
          <div>
            <h3 className="font-display font-extrabold text-lg text-white">{user.name}</h3>
            <p className="text-xs text-slate-400 font-semibold flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-400" /> Authenticated Node Member
            </p>
          </div>
        </div>

        {/* Form Details */}
        <div className="space-y-4 pt-6 border-t border-white/5">
          
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-slate-500" /> Email Route
            </label>
            <input 
              type="text" 
              readOnly 
              value={user.email} 
              className="w-full px-4 py-2.5 rounded-xl text-sm text-slate-300 bg-white/5 border border-white/5 cursor-default font-mono focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-slate-500" /> Your Unique ShareID Token
            </label>
            
            <div className="relative flex items-center">
              <input 
                type="text" 
                readOnly 
                value={user.share_id} 
                className="w-full px-4 py-2.5 rounded-xl text-sm text-blue-400 bg-blue-500/5 border border-blue-500/20 cursor-default font-mono focus:outline-none"
              />
              
              <button 
                onClick={handleCopy}
                className="absolute right-2 px-3 py-1 bg-white/5 hover:bg-white/10 text-xs font-semibold text-slate-300 rounded-lg transition-all border border-white/5 flex items-center gap-1.5 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-400">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            <p className="text-[10px] text-slate-500 mt-2 font-medium">
              Share this unique token with others so they can invite you to their expense assemblies.
            </p>
          </div>

        </div>
      </div>
    </div>
  );
}
