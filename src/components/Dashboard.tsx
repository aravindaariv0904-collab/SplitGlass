import React, { useRef } from 'react';
import { useDashboardData } from '../hooks/useDashboardData';
import { useActivities } from '../hooks/useActivities';
import { useUIStore } from '../store/useUIStore';
import { useAuthStore } from '../store/useAuthStore';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { 
  Wallet, ArrowDownLeft, ArrowUpRight, TrendingUp, ChevronRight, 
  ShoppingBag, Users, Calendar, ShieldCheck 
} from 'lucide-react';

// ==========================================
// 3D TILT CARD COMPONENT
// ==========================================
export function TiltCard({ children, className }: { children: React.ReactNode; className?: string }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const rotateX = useMotionValue(0);
  const rotateY = useMotionValue(0);

  const springConfig = { damping: 25, stiffness: 200 };
  const rotateXSpring = useSpring(rotateX, springConfig);
  const rotateYSpring = useSpring(rotateY, springConfig);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    
    // Mouse coords relative to card center (-0.5 to 0.5)
    const mouseX = e.clientX - rect.left - width / 2;
    const mouseY = e.clientY - rect.top - height / 2;

    const rX = -(mouseY / (height / 2)) * 10; 
    const rY = (mouseX / (width / 2)) * 10;

    rotateX.set(rX);
    rotateY.set(rY);
  };

  const handleMouseLeave = () => {
    rotateX.set(0);
    rotateY.set(0);
  };

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        rotateX: rotateXSpring,
        rotateY: rotateYSpring,
        transformStyle: 'preserve-3d',
        perspective: 1000
      }}
      className={`glass-panel cursor-pointer select-none transition-all duration-300 ${className}`}
    >
      <div style={{ transform: 'translateZ(35px)' }} className="w-full h-full">
        {children}
      </div>
    </motion.div>
  );
}

// ==========================================
// MAIN DASHBOARD COMPONENT
// ==========================================
export function Dashboard() {
  const { user } = useAuthStore();
  const { totalOwed, totalOwing, netBalance, userRelations, isLoading } = useDashboardData();
  const { activities, isLoading: isTimelineLoading } = useActivities();
  const { setActiveSection, setSelectedGroupId } = useUIStore();

  const handleGroupRedirect = (groupId: string) => {
    setSelectedGroupId(groupId);
    setActiveSection('groups');
  };

  // Helper to map activity type to icon & styles
  const getActivityMeta = (type: string) => {
    switch (type) {
      case 'group_created':
        return {
          icon: Users,
          bgColor: 'bg-blue-500/10 border-blue-500/20 text-blue-400',
          desc: 'Group initialized',
        };
      case 'user_joined':
        return {
          icon: Users,
          bgColor: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400',
          desc: 'User joined cluster',
        };
      case 'expense_added':
        return {
          icon: ShoppingBag,
          bgColor: 'bg-purple-500/10 border-purple-500/20 text-purple-400',
          desc: 'Expense added to ledger',
        };
      case 'receipt_uploaded':
        return {
          icon: ShieldCheck,
          bgColor: 'bg-amber-500/10 border-amber-500/20 text-amber-400',
          desc: 'Receipt uploaded to cluster',
        };
      default:
        return {
          icon: Wallet,
          bgColor: 'bg-slate-500/10 border-slate-500/20 text-slate-400',
          desc: 'Ledger update',
        };
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
          className="w-10 h-10 border-t-2 border-r-2 border-blue-500 rounded-full"
        />
        <span className="text-slate-400 text-sm font-medium">Reconciling ledger entries...</span>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-[fadeIn_0.5s_cubic-bezier(0.16,1,0.3,1)_forwards]">
      
      {/* 3D Dashboard Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        
        {/* Net Balance */}
        <TiltCard className="rounded-2xl p-6 relative overflow-hidden group border border-white/10">
          <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/10 rounded-bl-full blur-xl pointer-events-none transition-all group-hover:scale-125"></div>
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Net Position</span>
            <div className="w-9 h-9 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 shadow-md">
              <Wallet className="w-4.5 h-4.5" />
            </div>
          </div>
          <h3 className={`text-3xl font-display font-extrabold tracking-tight ${
            netBalance >= 0 ? 'text-white' : 'text-rose-400'
          }`}>
            {netBalance >= 0 ? `$${netBalance.toFixed(2)}` : `-$${Math.abs(netBalance).toFixed(2)}`}
          </h3>
          <p className="text-xs text-emerald-400 font-semibold mt-2.5 flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5" /> {netBalance >= 0 ? 'Overall positive balance' : 'Requires dynamic settlements'}
          </p>
        </TiltCard>

        {/* Total Owed to You */}
        <TiltCard className="rounded-2xl p-6 relative overflow-hidden group border border-white/10">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-bl-full blur-xl pointer-events-none"></div>
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Owed To You</span>
            <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shadow-md">
              <ArrowDownLeft className="w-4.5 h-4.5" />
            </div>
          </div>
          <h3 className="text-3xl font-display font-extrabold text-emerald-400 tracking-tight">
            ${totalOwed.toFixed(2)}
          </h3>
          <p className="text-xs text-slate-400 mt-2.5 font-medium">Across active dynamic circles</p>
        </TiltCard>

        {/* Total You Owe */}
        <TiltCard className="rounded-2xl p-6 relative overflow-hidden group border border-white/10">
          <div className="absolute top-0 right-0 w-24 h-24 bg-rose-500/5 rounded-bl-full blur-xl pointer-events-none"></div>
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total You Owe</span>
            <div className="w-9 h-9 rounded-lg bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 shadow-md">
              <ArrowUpRight className="w-4.5 h-4.5" />
            </div>
          </div>
          <h3 className="text-3xl font-display font-extrabold text-rose-400 tracking-tight">
            ${totalOwing.toFixed(2)}
          </h3>
          <p className="text-xs text-slate-400 mt-2.5 font-medium">Clear balance via settlement panel</p>
        </TiltCard>

      </div>

      {/* Main Body Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Recent Activity Feed */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-xl text-white tracking-tight flex items-center gap-2">
              Recent Activity Timeline
            </h2>
            <button 
              onClick={() => setActiveSection('expenses')} 
              className="text-xs text-blue-400 hover:text-blue-300 font-semibold flex items-center gap-0.5 transition-colors cursor-pointer"
            >
              View ledger <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="glass-panel rounded-2xl p-6 space-y-6 relative overflow-hidden border border-white/10">
            {isTimelineLoading ? (
              <div className="text-slate-500 text-xs text-center py-10 font-medium">Querying activities...</div>
            ) : activities.length === 0 ? (
              <div className="text-slate-500 text-xs text-center py-10 font-medium">No actions logged in your clusters.</div>
            ) : (
              activities.slice(0, 5).map((act: any, idx: number) => {
                const meta = getActivityMeta(act.type);
                const ActIcon = meta.icon;

                return (
                  <motion.div 
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    key={act.id} 
                    className="flex gap-4 relative group cursor-pointer"
                    onClick={() => handleGroupRedirect(act.group_id)}
                  >
                    {/* Line connecting nodes */}
                    <div className="absolute left-4.5 top-9 bottom-[-24px] w-[2px] bg-white/5 group-last:hidden"></div>
                    
                    {/* Activity Icon wrapper */}
                    <div className={`w-9.5 h-9.5 rounded-xl border flex items-center justify-center flex-shrink-0 relative z-10 shadow-md ${meta.bgColor}`}>
                      <ActIcon className="w-4.5 h-4.5" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-sm font-semibold text-white truncate group-hover:text-blue-400 transition-colors">
                          {act.type === 'expense_added' || act.type === 'receipt_uploaded'
                            ? act.metadata.expense_title
                            : act.type === 'group_created'
                            ? `Created group: ${act.metadata.group_name}`
                            : `${act.metadata.user_name} joined`}
                        </h4>
                        
                        {act.type === 'expense_added' && (
                          <span className="text-sm font-mono font-bold text-slate-300">
                            ${act.metadata.amount?.toFixed(2)}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-400 mt-0.5 font-medium">
                        {act.type === 'expense_added' && (
                          <>
                            Paid by <span className="text-slate-200">{act.actor?.name === user?.name ? 'You' : act.actor?.name}</span> in <span className="text-blue-400">{act.group_name}</span>
                          </>
                        )}
                        {act.type === 'receipt_uploaded' && (
                          <>
                            Receipt uploaded for <span className="text-blue-400">{act.metadata.expense_title}</span>
                          </>
                        )}
                        {act.type === 'group_created' && (
                          <>
                            Created by <span className="text-slate-200">{act.actor?.name === user?.name ? 'You' : act.actor?.name}</span>
                          </>
                        )}
                        {act.type === 'user_joined' && (
                          <>
                            Joined the active group circle
                          </>
                        )}
                      </p>

                      <span className="inline-flex items-center gap-1 text-[10px] text-slate-500 mt-1 font-semibold bg-white/5 px-2.5 py-0.5 rounded-md border border-white/5">
                        <Calendar className="w-3 h-3" />
                        {new Date(act.created_at).toLocaleDateString(undefined, { 
                          month: 'short', 
                          day: 'numeric', 
                          hour: '2-digit', 
                          minute: '2-digit' 
                        })}
                      </span>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: User Relations Active Matrix */}
        <div className="space-y-4">
          <h2 className="font-display font-bold text-xl text-white tracking-tight flex items-center gap-2">
            Active Matrix
          </h2>
          
          <div className="glass-panel rounded-2xl p-6 space-y-4 border border-white/10 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-bl-full blur-2xl pointer-events-none"></div>

            {userRelations.length === 0 ? (
              <div className="text-center py-8 text-slate-500 text-xs font-semibold">
                Ledger settled. No active outstanding balances.
              </div>
            ) : (
              userRelations.map((rel, idx) => (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  key={rel.share_id}
                  className="p-4 bg-white/5 rounded-xl border border-white/5 flex items-center justify-between hover:bg-white/8 transition-colors duration-300"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full ${rel.net >= 0 ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                    <div className="flex flex-col">
                      <span className="text-sm font-semibold text-slate-300">{rel.name}</span>
                      <span className="text-[10px] font-mono text-slate-500">{rel.share_id}</span>
                    </div>
                  </div>
                  
                  <span className={`text-xs font-mono font-bold px-2.5 py-1 rounded-md border ${
                    rel.net >= 0 
                      ? 'text-emerald-400 bg-emerald-500/5 border-emerald-500/10' 
                      : 'text-rose-400 bg-rose-500/5 border-rose-500/10'
                  }`}>
                    {rel.net >= 0 ? `owes you $${rel.net.toFixed(2)}` : `you owe $${Math.abs(rel.net).toFixed(2)}`}
                  </span>
                </motion.div>
              ))
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
