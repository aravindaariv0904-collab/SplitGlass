import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { generateShareID } from '../lib/dbService';
import { motion, AnimatePresence } from 'framer-motion';
import { Layers, ArrowRight, Loader2, Sparkles, Mail, Lock, User } from 'lucide-react';

export function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [previewShareID, setPreviewShareID] = useState('');
  const { login, signup, loading, error, clearError } = useAuthStore();

  useEffect(() => {
    if (!isLogin) {
      setPreviewShareID(generateShareID());
    }
    clearError();
  }, [isLogin, clearError]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (isLogin) {
        await login(email, password);
      } else {
        await signup(name, email, password);
      }
    } catch (err) {
      // Error handled by store
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden bg-slate-950 text-slate-100 font-sans">
      <div className="ambient-glow-1"></div>
      <div className="ambient-glow-2"></div>
      <div className="sphere-glow-1 top-[20%] right-[10%] animate-float-slow"></div>
      <div className="sphere-glow-2 bottom-[15%] left-[5%] animate-float-slower"></div>

      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md glass-panel rounded-3xl p-8 relative overflow-hidden z-10 border border-white/10"
      >
        <div className="text-center mb-8">
          <motion.div 
            whileHover={{ scale: 1.08, rotate: 5 }}
            className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 mb-4 shadow-xl shadow-blue-500/30 cursor-pointer"
          >
            <Layers className="w-7 h-7 text-white" />
          </motion.div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
            SplitGlass
          </h1>
          <p className="text-sm text-slate-400 mt-2 font-medium">
            Premium expense mechanics, beautifully simplified.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex p-1 bg-white/5 rounded-2xl mb-6 border border-white/5 relative">
          <button
            onClick={() => setIsLogin(true)}
            className={`flex-1 py-2.5 text-sm font-semibold rounded-xl transition-all duration-300 ${
              isLogin ? 'text-white bg-white/10 shadow-lg border border-white/5' : 'text-slate-400 hover:text-white'
            }`}
          >
            Log In
          </button>
          <button
            onClick={() => setIsLogin(false)}
            className={`flex-1 py-2.5 text-sm font-semibold rounded-xl transition-all duration-300 ${
              !isLogin ? 'text-white bg-white/10 shadow-lg border border-white/5' : 'text-slate-400 hover:text-white'
            }`}
          >
            Sign Up
          </button>
        </div>

        {error && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-400 font-medium leading-relaxed"
          >
            {error}
          </motion.div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <AnimatePresence mode="popLayout">
            {!isLogin && (
              <motion.div
                initial={{ opacity: 0, height: 0, y: -20 }}
                animate={{ opacity: 1, height: 'auto', y: 0 }}
                exit={{ opacity: 0, height: 0, y: -20 }}
                transition={{ duration: 0.3 }}
                className="space-y-4 overflow-hidden"
              >
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5" /> Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Morgan"
                    className="w-full px-4 py-3 rounded-xl text-sm text-white glass-input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-blue-400" /> Generated ShareID
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      readOnly
                      value={previewShareID}
                      className="w-full px-4 py-3 rounded-xl text-sm text-blue-400 font-mono bg-blue-500/5 border border-blue-500/20 cursor-default"
                    />
                    <span className="absolute right-3 top-3 text-[10px] uppercase font-bold text-blue-400/80 tracking-widest bg-blue-500/10 px-2.5 py-1 rounded-md">
                      Auto Preview
                    </span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5" /> Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@example.com"
              className="w-full px-4 py-3 rounded-xl text-sm text-white glass-input"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" /> Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-3 rounded-xl text-sm text-white glass-input"
            />
          </div>

          <motion.button
            whileTap={{ scale: 0.98 }}
            type="submit"
            disabled={loading}
            className="w-full py-3.5 mt-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold text-sm rounded-xl transition-all duration-300 glow-button flex items-center justify-center gap-2 cursor-pointer border border-white/10"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Processing Profile...</span>
              </>
            ) : (
              <>
                <span>{isLogin ? 'Access Dashboard' : 'Generate Node Profile'}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </motion.button>
        </form>
      </motion.div>
    </div>
  );
}
