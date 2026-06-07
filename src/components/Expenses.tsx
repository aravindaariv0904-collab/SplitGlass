import React, { useState, useEffect } from 'react';
import { useGroups } from '../hooks/useGroups';
import { useGroupDetails } from '../hooks/useGroupDetails';
import { useAuthStore } from '../store/useAuthStore';
import { useUIStore } from '../store/useUIStore';
import { dbService } from '../lib/dbService';
import { 
  CheckCircle, CloudLightning, FileText, 
  HelpCircle, Check, AlertCircle, RefreshCw 
} from 'lucide-react';

export function Expenses() {
  const { user } = useAuthStore();
  const currentUserId = user?.id || '';

  const { groups } = useGroups();
  const { setActiveSection, setSelectedGroupId } = useUIStore();

  // Selected group for this expense
  const [selectedGroup, setSelectedGroup] = useState('');

  // Fetch members and trigger mutations for the selected group
  const { members, addExpense, isAddingExpense } = useGroupDetails(selectedGroup);

  // Expense Fields
  const [title, setTitle] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [paidBy, setPaidBy] = useState(currentUserId);
  const [splitStrategy, setSplitStrategy] = useState<'equal' | 'percentage' | 'custom'>('equal');
  const [checkedMembers, setCheckedMembers] = useState<Record<string, boolean>>({});

  // Strategy values: records of userId -> value (string)
  const [percentages, setPercentages] = useState<Record<string, string>>({});
  const [customAmounts, setCustomAmounts] = useState<Record<string, string>>({});

  // Receipt upload state
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [receiptUrl, setReceiptUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Errors
  const [validationError, setValidationError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState(false);

  // Auto-select first group if available
  useEffect(() => {
    if (groups.length > 0 && !selectedGroup) {
      setSelectedGroup(groups[0].id);
    }
  }, [groups, selectedGroup]);

  // Pre-fill paidBy and check all members by default when group changes
  useEffect(() => {
    if (members.length > 0) {
      setPaidBy(currentUserId);
      const defaults: Record<string, boolean> = {};
      members.forEach((m: any) => {
        defaults[m.id] = true;
      });
      setCheckedMembers(defaults);
      
      // Setup initial percentages
      const share = Math.round((100 / members.length) * 100) / 100;
      const initialPerc: Record<string, string> = {};
      members.forEach((m: any) => {
        initialPerc[m.id] = share.toString();
      });
      setPercentages(initialPerc);

      // Setup initial custom amounts
      const initialCust: Record<string, string> = {};
      members.forEach((m: any) => {
        initialCust[m.id] = '';
      });
      setCustomAmounts(initialCust);
    }
  }, [members, currentUserId]);

  const handleToggleMember = (userId: string) => {
    setCheckedMembers(prev => ({
      ...prev,
      [userId]: !prev[userId]
    }));
  };

  const handlePercentageChange = (userId: string, val: string) => {
    setPercentages(prev => ({
      ...prev,
      [userId]: val
    }));
  };

  const handleCustomAmountChange = (userId: string, val: string) => {
    setCustomAmounts(prev => ({
      ...prev,
      [userId]: val
    }));
  };

  // Receipt drag & drop actions
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files.length > 0) {
      await processFileUpload(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      await processFileUpload(e.target.files[0]);
    }
  };

  const processFileUpload = async (file: File) => {
    setUploadedFileName(file.name);
    setUploadProgress(0);
    
    // Simulate upload progress animation
    const interval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev === null) return 0;
        if (prev >= 90) {
          clearInterval(interval);
          return 90;
        }
        return prev + 15;
      });
    }, 150);

    try {
      const url = await dbService.uploadReceiptFile(file);
      clearInterval(interval);
      setUploadProgress(100);
      setReceiptUrl(url);
      setTimeout(() => setUploadProgress(null), 1500);
    } catch (err) {
      clearInterval(interval);
      setUploadProgress(null);
      alert('Failed to upload file.');
    }
  };

  const handleCommitTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!selectedGroup) {
      setValidationError('Please select a group cluster first.');
      return;
    }

    const totalAmount = parseFloat(amountStr);
    if (isNaN(totalAmount) || totalAmount <= 0) {
      setValidationError('Please enter a valid absolute amount greater than 0.');
      return;
    }

    const activeParticipants = Object.entries(checkedMembers)
      .filter(([_, checked]) => checked)
      .map(([id]) => id);

    if (activeParticipants.length === 0) {
      setValidationError('At least one entity must be checked to allocate split values.');
      return;
    }

    // Allocate splits based on strategy
    let finalSplits: { userId: string; amount: number; percentage?: number }[] = [];

    if (splitStrategy === 'equal') {
      const share = Math.round((totalAmount / activeParticipants.length) * 100) / 100;
      
      // Distribute evenly, adjust tiny cents discrepancy to the payer or first participant
      let sum = 0;
      finalSplits = activeParticipants.map((pid, idx) => {
        const amt = idx === activeParticipants.length - 1 ? totalAmount - sum : share;
        sum += amt;
        return {
          userId: pid,
          amount: Math.round(amt * 100) / 100,
        };
      });

    } else if (splitStrategy === 'percentage') {
      let percentSum = 0;
      activeParticipants.forEach(pid => {
        percentSum += parseFloat(percentages[pid] || '0');
      });

      if (Math.abs(percentSum - 100) > 0.01) {
        setValidationError(`Total percentages must equal exactly 100%. Current sum: ${percentSum}%`);
        return;
      }

      let sum = 0;
      finalSplits = activeParticipants.map((pid, idx) => {
        const perc = parseFloat(percentages[pid] || '0');
        const calculatedAmt = (totalAmount * perc) / 100;
        const amt = idx === activeParticipants.length - 1 ? totalAmount - sum : calculatedAmt;
        sum += amt;
        return {
          userId: pid,
          amount: Math.round(amt * 100) / 100,
          percentage: perc
        };
      });

    } else if (splitStrategy === 'custom') {
      let customSum = 0;
      const parsedSplits = activeParticipants.map(pid => {
        const amt = parseFloat(customAmounts[pid] || '0');
        if (isNaN(amt) || amt < 0) {
          throw new Error('Custom amounts must be positive numbers.');
        }
        customSum += amt;
        return { userId: pid, amount: amt };
      });

      if (Math.abs(customSum - totalAmount) > 0.01) {
        setValidationError(`Sum of custom allocations ($${customSum.toFixed(2)}) must equal exactly total expense amount ($${totalAmount.toFixed(2)})`);
        return;
      }

      finalSplits = parsedSplits;
    }

    try {
      await addExpense({
        title,
        description: '',
        amount: totalAmount,
        paidBy,
        splitType: splitStrategy,
        splits: finalSplits,
        receiptUrl
      });

      // Clear fields on success
      setTitle('');
      setAmountStr('');
      setReceiptUrl(null);
      setUploadedFileName('');
      setSuccessMsg(true);
      
      setTimeout(() => {
        setSuccessMsg(false);
        // Navigate back to groups panel
        setSelectedGroupId(selectedGroup);
        setActiveSection('groups');
      }, 1500);

    } catch (err: any) {
      setValidationError(err.message || 'Transaction logging failed.');
    }
  };

  return (
    <div className="space-y-8 animate-[fadeIn_0.5s_cubic-bezier(0.16,1,0.3,1)_forwards]">
      
      {/* Title block */}
      <div>
        <h2 className="font-display font-extrabold text-2xl text-white tracking-tight">Ledger Operations</h2>
        <p className="text-sm text-slate-400 mt-1">Inject transactions and execute precision architecture splits.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Form Panel */}
        <div className="lg:col-span-2 glass-panel rounded-2xl p-6 space-y-6 border border-white/10 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-bl-full blur-2xl pointer-events-none"></div>
          
          <h3 className="font-display font-bold text-lg text-white">Log Transaction Instance</h3>

          {validationError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-400 font-semibold flex items-center gap-2">
              <AlertCircle className="w-4.5 h-4.5 flex-shrink-0" />
              <span>{validationError}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-400 font-semibold flex items-center gap-2">
              <CheckCircle className="w-4.5 h-4.5 flex-shrink-0" />
              <span>Transaction successfully logged. Routing to cluster...</span>
            </div>
          )}

          <form onSubmit={handleCommitTransaction} className="space-y-6">
            
            {/* Group selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Select Cluster Group</label>
              <select
                required
                value={selectedGroup}
                onChange={(e) => setSelectedGroup(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl text-sm text-white bg-slate-900 border border-white/10 cursor-pointer"
              >
                {groups.length === 0 ? (
                  <option value="">No groups initialized yet...</option>
                ) : (
                  groups.map((g: any) => (
                    <option key={g.id} value={g.id}>{g.name} ({g.share_id})</option>
                  ))
                )}
              </select>
            </div>

            {/* Inputs: Descriptor and Amount */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Description / Descriptor</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. AWS Core Infrastructure Statement" 
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl text-sm text-white glass-input"
                />
              </div>
              
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Absolute Amount ($ USD)</label>
                <input 
                  type="number" 
                  step="0.01"
                  required
                  placeholder="1250.00" 
                  value={amountStr}
                  onChange={(e) => setAmountStr(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl text-sm text-white glass-input font-mono"
                />
              </div>
            </div>

            {/* Paid By selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Paid By</label>
              <select
                required
                value={paidBy}
                onChange={(e) => setPaidBy(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl text-sm text-white bg-slate-900 border border-white/10 cursor-pointer"
              >
                {members.map((m: any) => (
                  <option key={m.id} value={m.id}>{m.name} {m.id === currentUserId && '(You)'}</option>
                ))}
              </select>
            </div>

            {/* Strategy Switcher */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">Allocation Topology Strategy</label>
              <div className="grid grid-cols-3 gap-2 bg-white/5 p-1 rounded-2xl border border-white/5">
                {(['equal', 'percentage', 'custom'] as const).map(strat => (
                  <button
                    key={strat}
                    type="button"
                    onClick={() => setSplitStrategy(strat)}
                    className={`py-2 text-xs font-semibold rounded-xl transition-all duration-300 cursor-pointer ${
                      splitStrategy === strat
                        ? 'text-white bg-white/10 shadow-sm border border-white/5'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {strat === 'equal' ? 'Equal Split' : strat === 'percentage' ? 'Percentage' : 'Custom Matrix'}
                  </button>
                ))}
              </div>
            </div>

            {/* Strategy Context Config Fields */}
            <div className="p-4 bg-white/3 rounded-xl border border-white/5 space-y-3">
              
              {splitStrategy === 'equal' && (
                <p className="text-xs text-slate-400 leading-relaxed flex items-center gap-1.5">
                  <HelpCircle className="w-4 h-4 text-blue-400 flex-shrink-0" />
                  Transaction values will be distributed exactly evenly across all active checked participants below. Fractional variances are balanced inherently.
                </p>
              )}

              {splitStrategy === 'percentage' && (
                <div className="space-y-3">
                  <span className="block text-[10px] uppercase font-bold tracking-widest text-slate-500">Configure Percent Matrix</span>
                  {members.map((m: any) => {
                    const isChecked = checkedMembers[m.id];
                    if (!isChecked) return null;
                    return (
                      <div key={m.id} className="flex items-center justify-between text-xs">
                        <span className="text-slate-300 font-semibold">{m.name}</span>
                        <div className="flex items-center gap-1">
                          <input 
                            type="number" 
                            step="any"
                            value={percentages[m.id] || ''}
                            onChange={(e) => handlePercentageChange(m.id, e.target.value)}
                            className="w-16 bg-white/5 text-center text-white border border-white/10 rounded-lg px-2 py-1 font-mono focus:border-blue-500 focus:outline-none"
                          />
                          <span className="text-slate-500 font-bold">%</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {splitStrategy === 'custom' && (
                <div className="space-y-3">
                  <span className="block text-[10px] uppercase font-bold tracking-widest text-slate-500">Configure Dollar Matrix</span>
                  {members.map((m: any) => {
                    const isChecked = checkedMembers[m.id];
                    if (!isChecked) return null;
                    return (
                      <div key={m.id} className="flex items-center justify-between text-xs">
                        <span className="text-slate-300 font-semibold">{m.name}</span>
                        <div className="flex items-center gap-1">
                          <span className="text-slate-500 font-bold">$</span>
                          <input 
                            type="number" 
                            step="0.01"
                            placeholder="0.00"
                            value={customAmounts[m.id] || ''}
                            onChange={(e) => handleCustomAmountChange(m.id, e.target.value)}
                            className="w-24 bg-white/5 text-right text-white border border-white/10 rounded-lg px-2 py-1 font-mono focus:border-blue-500 focus:outline-none"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

            </div>

            {/* Checkbox matrix for members involved */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">Entities Involved</label>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {members.map((m: any) => {
                  const isChecked = checkedMembers[m.id] || false;
                  return (
                    <label 
                      key={m.id}
                      onClick={() => handleToggleMember(m.id)}
                      className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all duration-300 ${
                        isChecked 
                          ? 'bg-blue-500/5 border-blue-500/30' 
                          : 'bg-white/3 border-white/5'
                      }`}
                    >
                      <span className={`text-xs font-semibold ${isChecked ? 'text-white' : 'text-slate-400'}`}>
                        {m.name} {m.id === currentUserId && '(You)'}
                      </span>
                      <div className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${
                        isChecked ? 'bg-blue-600 border-blue-500 text-white' : 'border-white/20'
                      }`}>
                        {isChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Submit btn */}
            <button 
              type="submit"
              disabled={isAddingExpense || groups.length === 0}
              className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold rounded-xl transition-all duration-300 glow-button flex items-center justify-center gap-2 cursor-pointer border border-white/10"
            >
              <CheckCircle className="w-5 h-5" /> Commit Transaction Structure
            </button>

          </form>
        </div>

        {/* Right Upload Panel */}
        <div className="space-y-6">
          <h3 className="font-display font-bold text-lg text-white">Optical Receipt Engine</h3>
          
          <div 
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`glass-panel rounded-2xl p-8 text-center border-dashed border-2 transition-all duration-300 cursor-pointer group relative ${
              isDragging 
                ? 'border-blue-500 bg-blue-500/5 scale-[1.02]' 
                : 'border-white/10 hover:border-blue-500/40'
            }`}
          >
            {/* Hidden Input */}
            <input 
              type="file" 
              accept=".pdf,.png,.jpg,.jpeg"
              onChange={handleFileInputChange}
              id="receipt-file-input" 
              className="hidden" 
            />
            
            <label htmlFor="receipt-file-input" className="cursor-pointer space-y-3 block">
              <div className="w-12 h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center mx-auto group-hover:text-blue-400 transition-colors shadow-md">
                <CloudLightning className="w-5.5 h-5.5" />
              </div>
              <div className="text-sm font-semibold text-slate-200">Drop invoice array or browse</div>
              <p className="text-xs text-slate-400 leading-relaxed">Supports PDF, PNG, JPEG high definition metadata profiles</p>
            </label>

            {/* Upload progress indicator */}
            {uploadProgress !== null && (
              <div className="mt-6 p-4 bg-slate-950/40 border border-white/5 rounded-xl space-y-2 text-left animate-[fadeIn_0.3s_ease]">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-slate-300 truncate max-w-[150px] flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-blue-400" />
                    {uploadedFileName}
                  </span>
                  <span className="text-blue-400 font-extrabold font-mono flex items-center gap-1">
                    {uploadProgress < 100 && <RefreshCw className="w-3 h-3 animate-spin text-blue-400" />}
                    {uploadProgress}%
                  </span>
                </div>
                
                <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-blue-500 transition-all duration-300" 
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Attached receipt confirmation */}
            {receiptUrl && uploadProgress === null && (
              <div className="mt-6 p-4 bg-emerald-500/5 border border-emerald-500/10 rounded-xl space-y-2 text-left animate-[fadeIn_0.3s_ease]">
                <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5">
                  <Check className="w-4 h-4" /> Receipt metadata successfully attached
                </span>
                <span className="block text-[10px] font-mono text-slate-500 truncate">{receiptUrl}</span>
              </div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
