import React, { useState } from 'react';
import { useGroups } from '../hooks/useGroups';
import { useGroupDetails } from '../hooks/useGroupDetails';
import { useAuthStore } from '../store/useAuthStore';
import { useUIStore } from '../store/useUIStore';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Users, Plus, Search, HelpCircle, ChevronRight, UserPlus, 
  Trash2, Landmark, CheckCircle, ArrowLeftRight 
} from 'lucide-react';

export function Groups() {
  const { user } = useAuthStore();
  const currentUserId = user?.id || '';
  
  const { groups, createGroup, deleteGroup } = useGroups();
  const { selectedGroupId, setSelectedGroupId } = useUIStore();

  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');
  const [newGroupShareId, setNewGroupShareId] = useState('');
  const [groupSearchQuery, setGroupSearchQuery] = useState('');
  const [createGroupError, setCreateGroupError] = useState<string | null>(null);

  // Settle up state
  const [isSettleOpen, setIsSettleOpen] = useState(false);
  const [settlePayer, setSettlePayer] = useState('');
  const [settlePayee, setSettlePayee] = useState('');
  const [settleAmount, setSettleAmount] = useState('');

  // Invite member state
  const [inviteShareId, setInviteShareId] = useState('');
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [inviteSuccess, setInviteSuccess] = useState<string | null>(null);

  // Bind active group details hook if a group is selected
  const activeGroupId = selectedGroupId || '';
  const {
    members,
    expenses,
    settlements,
    balances,
    simplifiedDebts,
    currentUserNet,
    inviteMember,
    isInviting,
    addSettlement,
    isSettling,
  } = useGroupDetails(activeGroupId);

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateGroupError(null);
    if (!newGroupName.trim()) return;
    try {
      const gShareId = newGroupShareId.trim() || '@' + newGroupName.toLowerCase().replace(/\s+/g, '.');
      await createGroup({ 
        name: newGroupName, 
        description: newGroupDesc, 
        shareId: gShareId 
      });
      setNewGroupName('');
      setNewGroupDesc('');
      setNewGroupShareId('');
    } catch (err: any) {
      console.error(err);
      setCreateGroupError(err.message || 'Failed to create group assembly.');
    }
  };

  const handleInviteMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviteError(null);
    setInviteSuccess(null);
    if (!inviteShareId.trim()) return;
    
    try {
      const addedUser = await inviteMember(inviteShareId.trim());
      setInviteSuccess(`Successfully added ${addedUser.name} to this cluster!`);
      setInviteShareId('');
      setTimeout(() => setInviteSuccess(null), 3000);
    } catch (err: any) {
      setInviteError(err.message || 'Invitation failed.');
    }
  };

  const handleRecordSettlement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settlePayer || !settlePayee || !settleAmount) return;
    const amt = parseFloat(settleAmount);
    if (isNaN(amt) || amt <= 0) return;

    try {
      await addSettlement({
        payerId: settlePayer,
        payeeId: settlePayee,
        amount: amt
      });
      setIsSettleOpen(false);
      setSettlePayer('');
      setSettlePayee('');
      setSettleAmount('');
    } catch (err) {
      console.error(err);
    }
  };

  const triggerQuickSettle = (fromId: string, toId: string, amount: number) => {
    setSettlePayer(fromId);
    setSettlePayee(toId);
    setSettleAmount(amount.toString());
    setIsSettleOpen(true);
  };

  // Filter groups based on search ShareID
  const filteredGroups = groups.filter((g: any) => 
    g.name.toLowerCase().includes(groupSearchQuery.toLowerCase()) || 
    g.share_id.toLowerCase().includes(groupSearchQuery.toLowerCase())
  );

  return (
    <div className="space-y-8 animate-[fadeIn_0.5s_cubic-bezier(0.16,1,0.3,1)_forwards]">
      
      {/* Header Info */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-extrabold text-2xl text-white tracking-tight">Group Ecosystem</h2>
          <p className="text-sm text-slate-400 mt-1">Deploy, search, and manage financial dynamic circles.</p>
        </div>
        
        {/* Group Filter */}
        <div className="flex items-center gap-2 max-w-sm w-full">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input 
              type="text" 
              placeholder="Search groups by ShareID..." 
              value={groupSearchQuery}
              onChange={(e) => setGroupSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl text-xs text-white glass-input font-mono"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: List of Groups & Creator Form */}
        <div className="space-y-6">
          
          {/* Initialize Group Card */}
          <div className="glass-panel rounded-2xl p-6 h-fit space-y-4 border border-white/10 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-bl-full blur-xl pointer-events-none"></div>
            <h3 className="font-display font-bold text-lg text-white">Initialize Cluster</h3>
            
            <form onSubmit={handleCreateGroup} className="space-y-4">
              {createGroupError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-400 font-semibold">
                  {createGroupError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Cluster Name</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Tokyo Launch 2026" 
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl text-sm text-white glass-input"
                />
              </div>
              
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Description</label>
                <input 
                  type="text" 
                  placeholder="Shared flight splits & dining" 
                  value={newGroupDesc}
                  onChange={(e) => setNewGroupDesc(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl text-sm text-white glass-input"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Cluster ShareID</label>
                <input 
                  type="text" 
                  placeholder="e.g. @tokyo.launch" 
                  value={newGroupShareId}
                  onChange={(e) => setNewGroupShareId(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl text-sm text-white glass-input font-mono"
                />
              </div>

              <button 
                type="submit"
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm rounded-xl transition-all duration-300 glow-button flex items-center justify-center gap-2 cursor-pointer border border-white/10"
              >
                <Plus className="w-4.5 h-4.5" /> Create Assembly
              </button>
            </form>
          </div>

          {/* Group Listing Cards */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active Assemblies</h4>
            
            {filteredGroups.length === 0 ? (
              <div className="glass-panel rounded-2xl p-6 text-center text-slate-500 text-xs font-semibold border border-white/10">
                No active groups found.
              </div>
            ) : (
              filteredGroups.map((g: any) => {
                const isSelected = activeGroupId === g.id;
                return (
                  <motion.div
                    whileHover={{ x: 3 }}
                    key={g.id}
                    onClick={() => setSelectedGroupId(g.id)}
                    className={`glass-panel rounded-2xl p-5 cursor-pointer flex flex-col justify-between hover:border-white/20 transition-all group border ${
                      isSelected ? 'border-blue-500/50 bg-blue-500/5 shadow-lg shadow-blue-500/5' : 'border-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h4 className={`font-display font-bold text-white group-hover:text-blue-400 transition-colors ${
                        isSelected ? 'text-blue-400' : ''
                      }`}>
                        {g.name}
                      </h4>
                      <span className="font-mono text-[10px] text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-md border border-blue-500/20">
                        {g.share_id}
                      </span>
                    </div>
                    
                    <p className="text-xs text-slate-400 line-clamp-1 mb-4">{g.description || 'No description provided.'}</p>
                    
                    <div className="flex items-center justify-between pt-3.5 border-t border-white/5">
                      <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Tap to review ledger</span>
                      <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-white transition-colors" />
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>

        </div>

        {/* Right Columns: Dynamic Detail Panel */}
        <div className="lg:col-span-2 space-y-6">
          <AnimatePresence mode="wait">
            {!activeGroupId ? (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="glass-panel rounded-2xl p-10 text-center border border-white/10 flex flex-col items-center justify-center gap-4 min-h-[300px]"
              >
                <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center text-slate-400">
                  <HelpCircle className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-white font-display font-bold text-base">Select a group cluster</h4>
                  <p className="text-slate-400 text-xs mt-1">Select an active assembly from the left panel to query balances, log expense splits, and settle debts.</p>
                </div>
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="space-y-6"
              >
                {/* Cluster Metadata Details */}
                <div className="glass-panel rounded-2xl p-6 border border-white/10 relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-bl-full blur-2xl pointer-events-none"></div>
                  <div>
                    <h3 className="text-xl font-display font-bold text-white tracking-tight">
                      {groups.find((g: any) => g.id === activeGroupId)?.name}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {groups.find((g: any) => g.id === activeGroupId)?.description}
                    </p>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <span className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Your Position</span>
                      <span className={`text-base font-mono font-bold ${
                        currentUserNet >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}>
                        {currentUserNet >= 0 ? `+$${currentUserNet.toFixed(2)}` : `-$${Math.abs(currentUserNet).toFixed(2)}`}
                      </span>
                    </div>

                    <button 
                      onClick={() => {
                        if (confirm('Are you sure you want to delete this group? All related expenses will be permanently wiped.')) {
                          deleteGroup(activeGroupId);
                          setSelectedGroupId(null);
                        }
                      }}
                      className="p-2.5 bg-white/3 hover:bg-rose-500/10 border border-white/5 hover:border-rose-500/20 text-slate-400 hover:text-rose-400 rounded-xl transition-all duration-300 cursor-pointer"
                      title="Wipe Cluster"
                    >
                      <Trash2 className="w-4.5 h-4.5" />
                    </button>
                  </div>
                </div>

                {/* Grid for Members and Simplified Debts */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  {/* Members Column */}
                  <div className="glass-panel rounded-2xl p-6 border border-white/10 space-y-4">
                    <h4 className="font-display font-bold text-white text-sm flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-blue-400" /> Member Nodes ({members.length})
                    </h4>

                    {/* Invite form */}
                    <form onSubmit={handleInviteMember} className="flex gap-2">
                      <div className="relative flex-1">
                        <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-3" />
                        <input
                          type="text"
                          required
                          placeholder="Invite ShareID (e.g. SID-S8J2K1)"
                          value={inviteShareId}
                          onChange={(e) => setInviteShareId(e.target.value)}
                          className="w-full pl-8 pr-3 py-2 rounded-xl text-xs text-white glass-input font-mono"
                        />
                      </div>
                      <button 
                        type="submit" 
                        disabled={isInviting}
                        className="px-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-semibold text-xs transition-all flex items-center justify-center gap-1 cursor-pointer border border-white/10"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                      </button>
                    </form>

                    {inviteError && <p className="text-[10px] text-rose-400 font-semibold">{inviteError}</p>}
                    {inviteSuccess && <p className="text-[10px] text-emerald-400 font-semibold">{inviteSuccess}</p>}

                    {/* List of members with balances */}
                    <div className="space-y-3 max-h-[200px] overflow-y-auto pr-1">
                      {members.map((member: any) => {
                        const bal = balances[member.id] || 0;
                        return (
                          <div key={member.id} className="p-3 bg-white/5 rounded-xl border border-white/5 flex items-center justify-between">
                            <div className="flex flex-col">
                              <span className="text-xs font-semibold text-slate-300">
                                {member.name} {member.id === currentUserId && '(You)'}
                              </span>
                              <span className="text-[10px] font-mono text-slate-500">{member.share_id}</span>
                            </div>
                            <span className={`text-xs font-mono font-bold ${
                              bal > 0 ? 'text-emerald-400' : bal < 0 ? 'text-rose-400' : 'text-slate-500'
                            }`}>
                              {bal > 0 ? `+$${bal.toFixed(2)}` : bal < 0 ? `-$${Math.abs(bal).toFixed(2)}` : '$0.00'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Debts Column */}
                  <div className="glass-panel rounded-2xl p-6 border border-white/10 space-y-4">
                    <h4 className="font-display font-bold text-white text-sm flex items-center gap-1.5">
                      <Landmark className="w-4 h-4 text-emerald-400" /> Simplified Settlement Matrix
                    </h4>

                    <div className="space-y-3 max-h-[250px] overflow-y-auto pr-1">
                      {simplifiedDebts.length === 0 ? (
                        <div className="text-center py-8 text-slate-500 text-xs font-semibold">
                          Group balances fully cleared. No transactions required.
                        </div>
                      ) : (
                        simplifiedDebts.map((debt, idx) => {
                          const debtorUser = members.find((m: any) => m.id === debt.from);
                          const creditorUser = members.find((m: any) => m.id === debt.to);
                          if (!debtorUser || !creditorUser) return null;

                          const isRelevant = debt.from === currentUserId || debt.to === currentUserId;

                          return (
                            <div 
                              key={idx}
                              className={`p-3 rounded-xl border flex flex-col justify-between gap-2 transition-all duration-300 ${
                                isRelevant 
                                  ? 'bg-blue-500/5 border-blue-500/20' 
                                  : 'bg-white/3 border-white/5 opacity-80'
                              }`}
                            >
                              <div className="flex items-center justify-between text-xs">
                                <div>
                                  <span className="font-semibold text-white">{debtorUser.name}</span>
                                  <span className="text-slate-400 px-1.5">owes</span>
                                  <span className="font-semibold text-white">{creditorUser.name}</span>
                                </div>
                                <span className="font-mono font-bold text-emerald-400">${debt.amount.toFixed(2)}</span>
                              </div>

                              {/* Action buttons */}
                              {isRelevant && (
                                <button
                                  type="button"
                                  onClick={() => triggerQuickSettle(debt.from, debt.to, debt.amount)}
                                  className="w-full py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[10px] rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer border border-white/10"
                                >
                                  <CheckCircle className="w-3 h-3" /> Settle Debt Relation
                                </button>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                </div>

                {/* Settle Up Overlay Modal form */}
                <AnimatePresence>
                  {isSettleOpen && (
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-[60]"
                    >
                      <motion.div 
                        initial={{ scale: 0.95 }}
                        animate={{ scale: 1 }}
                        exit={{ scale: 0.95 }}
                        className="w-full max-w-sm glass-panel rounded-2xl p-6 border border-white/10 space-y-4"
                      >
                        <h4 className="font-display font-bold text-white text-base">Record Settlement Node</h4>
                        
                        <form onSubmit={handleRecordSettlement} className="space-y-4">
                          <div>
                            <label className="block text-xs font-semibold text-slate-400 mb-1">Debtor (Payer)</label>
                            <select
                              required
                              value={settlePayer}
                              onChange={(e) => setSettlePayer(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl text-xs text-white bg-slate-900 border border-white/10"
                            >
                              <option value="">Select debtor...</option>
                              {members.map((m: any) => (
                                <option key={m.id} value={m.id}>{m.name}</option>
                              ))}
                            </select>
                          </div>

                          <div className="flex justify-center text-slate-500">
                            <ArrowLeftRight className="w-5 h-5 rotate-90" />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-400 mb-1">Creditor (Payee)</label>
                            <select
                              required
                              value={settlePayee}
                              onChange={(e) => setSettlePayee(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl text-xs text-white bg-slate-900 border border-white/10"
                            >
                              <option value="">Select creditor...</option>
                              {members.map((m: any) => (
                                <option key={m.id} value={m.id}>{m.name}</option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-400 mb-1">Amount ($ USD)</label>
                            <input
                              type="number"
                              step="0.01"
                              required
                              placeholder="0.00"
                              value={settleAmount}
                              onChange={(e) => setSettleAmount(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl text-xs text-white glass-input font-mono"
                            />
                          </div>

                          <div className="flex gap-2 pt-2">
                            <button
                              type="button"
                              onClick={() => setIsSettleOpen(false)}
                              className="flex-1 py-2 bg-white/5 hover:bg-white/10 border border-white/5 rounded-xl text-slate-400 text-xs font-semibold cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              disabled={isSettling}
                              className="flex-1 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-semibold text-xs rounded-xl transition-all glow-button cursor-pointer border border-white/10"
                            >
                              {isSettling ? 'Recording...' : 'Record Payment'}
                            </button>
                          </div>
                        </form>
                      </motion.div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Group Transactions / Settlements ledger log */}
                <div className="glass-panel rounded-2xl p-6 border border-white/10 space-y-4">
                  <h4 className="font-display font-bold text-white text-sm">Cluster Transaction History</h4>
                  
                  <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                    {expenses.length === 0 && settlements.length === 0 ? (
                      <div className="text-center py-8 text-slate-500 text-xs font-semibold">
                        No transactions logged in this cluster.
                      </div>
                    ) : (
                      // Combine and sort expenses and settlements by date
                      [
                        ...expenses.map((e: any) => ({ ...e, ledgerType: 'expense' })),
                        ...settlements.map((s: any) => ({ ...s, ledgerType: 'settlement' }))
                      ]
                        .sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
                        .map((item: any) => {
                          const date = new Date(item.created_at).toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          });

                          if (item.ledgerType === 'expense') {
                            const paidUser = members.find((m: any) => m.id === item.paid_by);
                            return (
                              <div key={`exp-${item.id}`} className="p-3 bg-white/5 rounded-xl border border-white/5 flex items-center justify-between gap-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                                    <Landmark className="w-4 h-4" />
                                  </div>
                                  <div>
                                    <span className="block text-xs font-semibold text-white">{item.title}</span>
                                    <span className="text-[10px] text-slate-400">
                                      Paid by <span className="text-slate-200">{paidUser?.name || 'Unknown'}</span>
                                    </span>
                                  </div>
                                </div>
                                <div className="text-right">
                                  <span className="block text-xs font-mono font-bold text-slate-200">
                                    ${Number(item.amount).toFixed(2)}
                                  </span>
                                  <span className="text-[9px] text-slate-500 font-semibold bg-white/3 px-1.5 py-0.5 rounded">
                                    {date}
                                  </span>
                                </div>
                              </div>
                            );
                          } else {
                            const payerUser = members.find((m: any) => m.id === item.payer_id);
                            const payeeUser = members.find((m: any) => m.id === item.payee_id);
                            return (
                              <div key={`set-${item.id}`} className="p-3 bg-emerald-500/5 rounded-xl border border-emerald-500/10 flex items-center justify-between gap-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                                    <ArrowLeftRight className="w-4 h-4" />
                                  </div>
                                  <div className="text-xs">
                                    <span className="font-semibold text-slate-300">{payerUser?.name || 'Payer'}</span>
                                    <span className="text-slate-400 px-1">settled with</span>
                                    <span className="font-semibold text-slate-300">{payeeUser?.name || 'Payee'}</span>
                                  </div>
                                </div>
                                <div className="text-right">
                                  <span className="block text-xs font-mono font-bold text-emerald-400">
                                    ${Number(item.amount).toFixed(2)}
                                  </span>
                                  <span className="text-[9px] text-slate-500 font-semibold bg-white/3 px-1.5 py-0.5 rounded">
                                    {date}
                                  </span>
                                </div>
                              </div>
                            );
                          }
                        })
                    )}
                  </div>
                </div>

              </motion.div>
            )}
          </AnimatePresence>
        </div>

      </div>

    </div>
  );
}
