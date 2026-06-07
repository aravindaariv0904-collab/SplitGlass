import { supabase, isSupabaseConfigured } from './supabase';
import { getMockDB, saveMockDB } from './mockDb';
import type { MockUser, MockGroup, MockExpense, MockSettlement } from './mockDb';

// Helper to generate unique ShareID (e.g. SID-A7F4K2)
export function generateShareID(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = 'SID-';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export const dbService = {
  // ==========================================
  // AUTHENTICATION
  // ==========================================
  async getCurrentUser() {
    if (isSupabaseConfigured && supabase) {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;

      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .single();
      
      if (error) {
        console.error('Error fetching public user record', error);
        return null;
      }
      return data;
    } else {
      const db = getMockDB();
      return db.currentUser;
    }
  },

  async login(email: string, password?: string) {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password: password || '',
      });
      if (error) throw error;
      
      // Fetch public user profile
      let { data: profile } = await supabase
        .from('users')
        .select('*')
        .eq('id', data.user.id)
        .maybeSingle();
      
      // Fallback: Create public profile if it doesn't exist
      if (!profile) {
        const newShareId = generateShareID();
        const { data: newProfile, error: createErr } = await supabase
          .from('users')
          .insert({
            id: data.user.id,
            name: data.user.user_metadata?.name || 'User',
            email: data.user.email || email,
            share_id: newShareId
          })
          .select()
          .single();
        
        if (createErr) throw createErr;
        profile = newProfile;
      }
      return profile;
    } else {
      const db = getMockDB();
      const user = db.users.find((u: any) => u.email.toLowerCase() === email.toLowerCase());
      if (!user) throw new Error('User not found. Try alex.morgan@premium.io or signup.');
      
      db.currentUser = user;
      saveMockDB(db);
      return user;
    }
  },

  async signup(name: string, email: string, password?: string) {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password: password || '',
        options: {
          data: { name }
        }
      });
      if (error) throw error;
      if (!data.user) throw new Error('User signup returned empty data.');

      // Wait slightly and fetch the profile
      let retries = 5;
      let profile = null;
      while (retries > 0) {
        await new Promise(r => setTimeout(r, 400));
        const { data: prof } = await supabase
          .from('users')
          .select('*')
          .eq('id', data.user.id)
          .maybeSingle();
        if (prof) {
          profile = prof;
          break;
        }
        retries--;
      }

      // Fallback: Create public profile if trigger was delayed or user already existed
      if (!profile) {
        const newShareId = generateShareID();
        const { data: newProfile, error: createErr } = await supabase
          .from('users')
          .insert({
            id: data.user.id,
            name: name,
            email: email,
            share_id: newShareId
          })
          .select()
          .single();
        
        if (createErr) throw createErr;
        profile = newProfile;
      }
      return profile;
    } else {
      const db = getMockDB();
      const existing = db.users.find((u: any) => u.email.toLowerCase() === email.toLowerCase());
      if (existing) throw new Error('User email already exists.');

      const newId = 'user-' + Math.random().toString(36).substr(2, 9);
      const newShareId = generateShareID();
      const newUser: MockUser = {
        id: newId,
        name,
        email,
        share_id: newShareId,
        created_at: new Date().toISOString()
      };

      db.users.push(newUser);
      db.currentUser = newUser;
      saveMockDB(db);
      return newUser;
    }
  },

  async logout() {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    } else {
      const db = getMockDB();
      db.currentUser = null;
      saveMockDB(db);
    }
  },

  // ==========================================
  // GROUPS
  // ==========================================
  async getGroups(userId: string) {
    if (isSupabaseConfigured && supabase) {
      try {
        // Get group IDs user belongs to
        const { data: memberships, error: memError } = await supabase
          .from('group_members')
          .select('group_id')
          .eq('user_id', userId);
        
        if (memError) throw memError;
        if (!memberships || memberships.length === 0) return [];

        const groupIds = memberships.map((m: any) => m.group_id);
        const { data, error } = await supabase
          .from('groups')
          .select('*')
          .in('id', groupIds);
        
        if (error) throw error;
        return data;
      } catch (err) {
        console.error('Error in getGroups:', err);
        throw err;
      }
    } else {
      const db = getMockDB();
      const groupIds = db.groupMembers
        .filter((gm: any) => gm.user_id === userId)
        .map((gm: any) => gm.group_id);
      return db.groups.filter((g: any) => groupIds.includes(g.id));
    }
  },

  async createGroup(name: string, description: string, shareId: string, createdBy: string) {
    if (isSupabaseConfigured && supabase) {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("No authenticated user found.");

        const { data, error } = await supabase
          .from('groups')
          .insert({ 
            name, 
            description, 
            share_id: shareId, 
            owner_id: user.id 
          })
          .select()
          .single();
        
        if (error) throw error;
        return data;
      } catch (err: any) {
        console.error('Error in createGroup:', err);
        throw err;
      }
    } else {
      const db = getMockDB();
      const newGroup: MockGroup = {
        id: 'group-' + Math.random().toString(36).substr(2, 9),
        name,
        description,
        share_id: shareId || '@' + name.toLowerCase().replace(/\s+/g, '.'),
        owner_id: createdBy,
        created_at: new Date().toISOString()
      };

      db.groups.push(newGroup);
      // Automatically add creator as member
      db.groupMembers.push({
        group_id: newGroup.id,
        user_id: createdBy,
        joined_at: new Date().toISOString()
      });
      // Add activity
      db.activities.push({
        id: 'act-' + Math.random().toString(36).substr(2, 9),
        group_id: newGroup.id,
        user_id: createdBy,
        type: 'group_created',
        metadata: { group_name: name },
        created_at: new Date().toISOString()
      });

      saveMockDB(db);
      return newGroup;
    }
  },

  async deleteGroup(groupId: string) {
    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase
          .from('groups')
          .delete()
          .eq('id', groupId);
        if (error) throw error;
      } catch (err) {
        console.error('Error in deleteGroup:', err);
        throw err;
      }
    } else {
      const db = getMockDB();
      db.groups = db.groups.filter((g: any) => g.id !== groupId);
      db.groupMembers = db.groupMembers.filter((gm: any) => gm.group_id !== groupId);
      db.expenses = db.expenses.filter((e: any) => e.group_id !== groupId);
      db.settlements = db.settlements.filter((s: any) => s.group_id !== groupId);
      db.activities = db.activities.filter((a: any) => a.group_id !== groupId);
      saveMockDB(db);
    }
    return true;
  },

  async getGroupMembers(groupId: string) {
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('group_members')
          .select('*, users(*)')
          .eq('group_id', groupId);
        
        if (error) throw error;
        return data.map((m: any) => m.users);
      } catch (err) {
        console.error('Error in getGroupMembers:', err);
        throw err;
      }
    } else {
      const db = getMockDB();
      const userIds = db.groupMembers
        .filter((gm: any) => gm.group_id === groupId)
        .map((gm: any) => gm.user_id);
      return db.users.filter((u: any) => userIds.includes(u.id));
    }
  },

  async inviteMemberByShareID(groupId: string, shareId: string) {
    // Clean search token
    const cleanedShareId = shareId.trim();
    if (isSupabaseConfigured && supabase) {
      try {
        // Find user by shareId
        const { data: user, error: userErr } = await supabase
          .from('users')
          .select('*')
          .eq('share_id', cleanedShareId)
          .maybeSingle();
        
        if (userErr) throw userErr;
        if (!user) throw new Error(`ShareID "${cleanedShareId}" not found.`);

        // Check if already in group
        const { data: member } = await supabase
          .from('group_members')
          .select('*')
          .eq('group_id', groupId)
          .eq('user_id', user.id)
          .maybeSingle();

        if (member) throw new Error('User is already a member of this group.');

        const { error } = await supabase
          .from('group_members')
          .insert({ group_id: groupId, user_id: user.id });
        
        if (error) throw error;
        return user;
      } catch (err) {
        console.error('Error in inviteMemberByShareID:', err);
        throw err;
      }
    } else {
      const db = getMockDB();
      const user = db.users.find((u: any) => u.share_id === cleanedShareId);
      if (!user) throw new Error(`ShareID "${cleanedShareId}" not found.`);

      const exists = db.groupMembers.some((gm: any) => gm.group_id === groupId && gm.user_id === user.id);
      if (exists) throw new Error('User is already a member of this group.');

      db.groupMembers.push({
        group_id: groupId,
        user_id: user.id,
        joined_at: new Date().toISOString()
      });

      db.activities.push({
        id: 'act-' + Math.random().toString(36).substr(2, 9),
        group_id: groupId,
        user_id: user.id,
        type: 'user_joined',
        metadata: { user_name: user.name },
        created_at: new Date().toISOString()
      });

      saveMockDB(db);
      return user;
    }
  },

  // ==========================================
  // EXPENSES & SPLITS
  // ==========================================
  async getExpenses(groupId: string) {
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('expenses')
          .select('*, expense_splits(*)')
          .eq('group_id', groupId)
          .order('created_at', { ascending: false });
        
        if (error) throw error;
        return data;
      } catch (err) {
        console.error('Error in getExpenses:', err);
        throw err;
      }
    } else {
      const db = getMockDB();
      const groupExpenses = db.expenses
        .filter((e: any) => e.group_id === groupId)
        .sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      
      return groupExpenses.map((e: any) => ({
        ...e,
        expense_splits: db.expenseSplits.filter((es: any) => es.expense_id === e.id)
      }));
    }
  },

  async addExpense(
    groupId: string,
    title: string,
    description: string,
    amount: number,
    paidBy: string,
    splitType: 'equal' | 'percentage' | 'custom',
    splits: { userId: string; amount: number; percentage?: number }[],
    receiptUrl: string | null = null
  ) {
    if (isSupabaseConfigured && supabase) {
      try {
        // 1. Insert expense
        const { data: expense, error: expErr } = await supabase
          .from('expenses')
          .insert({
            group_id: groupId,
            title,
            description,
            amount,
            paid_by: paidBy,
            split_type: splitType,
            receipt_url: receiptUrl
          })
          .select()
          .single();
        
        if (expErr) throw expErr;

        // 2. Insert expense splits
        const splitRows = splits.map(s => ({
          expense_id: expense.id,
          user_id: s.userId,
          amount: s.amount,
          percentage: s.percentage ?? null
        }));

        const { error: splitErr } = await supabase
          .from('expense_splits')
          .insert(splitRows);

        if (splitErr) {
          await supabase.from('expenses').delete().eq('id', expense.id);
          throw splitErr;
        }

        return { ...expense, expense_splits: splitRows };
      } catch (err) {
        console.error('Error in addExpense:', err);
        throw err;
      }
    } else {
      const db = getMockDB();
      const newExpId = 'exp-' + Math.random().toString(36).substr(2, 9);
      const newExpense: MockExpense = {
        id: newExpId,
        group_id: groupId,
        title,
        description,
        amount,
        paid_by: paidBy,
        split_type: splitType,
        receipt_url: receiptUrl,
        created_at: new Date().toISOString()
      };

      db.expenses.push(newExpense);

      const splitRows = splits.map(s => {
        const splitRow = {
          id: 'split-' + Math.random().toString(36).substr(2, 9),
          expense_id: newExpId,
          user_id: s.userId,
          amount: s.amount,
          percentage: s.percentage,
          created_at: new Date().toISOString()
        };
        db.expenseSplits.push(splitRow);
        return splitRow;
      });

      // Add expense activity
      db.activities.push({
        id: 'act-' + Math.random().toString(36).substr(2, 9),
        group_id: groupId,
        user_id: paidBy,
        type: 'expense_added',
        metadata: { expense_id: newExpId, expense_title: title, amount },
        created_at: new Date().toISOString()
      });

      if (receiptUrl) {
        db.activities.push({
          id: 'act-' + Math.random().toString(36).substr(2, 9),
          group_id: groupId,
          user_id: paidBy,
          type: 'receipt_uploaded',
          metadata: { expense_id: newExpId, expense_title: title, receipt_url: receiptUrl },
          created_at: new Date().toISOString()
        });
      }

      saveMockDB(db);
      return { ...newExpense, expense_splits: splitRows };
    }
  },

  async deleteExpense(expenseId: string) {
    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase
          .from('expenses')
          .delete()
          .eq('id', expenseId);
        if (error) throw error;
      } catch (err) {
        console.error('Error in deleteExpense:', err);
        throw err;
      }
    } else {
      const db = getMockDB();
      db.expenses = db.expenses.filter((e: any) => e.id !== expenseId);
      db.expenseSplits = db.expenseSplits.filter((es: any) => es.expense_id !== expenseId);
      db.activities = db.activities.filter((a: any) => a.metadata.expense_id !== expenseId);
      saveMockDB(db);
    }
    return true;
  },

  // ==========================================
  // SETTLEMENTS
  // ==========================================
  async getSettlements(groupId: string) {
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('settlements')
          .select('*')
          .eq('group_id', groupId)
          .order('created_at', { ascending: false });
        
        if (error) throw error;
        return data;
      } catch (err) {
        console.error('Error in getSettlements:', err);
        throw err;
      }
    } else {
      const db = getMockDB();
      return db.settlements
        .filter((s: any) => s.group_id === groupId)
        .sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }
  },

  async addSettlement(groupId: string, payerId: string, payeeId: string, amount: number) {
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('settlements')
          .insert({ group_id: groupId, payer_id: payerId, payee_id: payeeId, amount })
          .select()
          .single();
        
        if (error) throw error;
        return data;
      } catch (err) {
        console.error('Error in addSettlement:', err);
        throw err;
      }
    } else {
      const db = getMockDB();
      const newSettlement: MockSettlement = {
        id: 'set-' + Math.random().toString(36).substr(2, 9),
        group_id: groupId,
        payer_id: payerId,
        payee_id: payeeId,
        amount,
        created_at: new Date().toISOString()
      };

      db.settlements.push(newSettlement);
      saveMockDB(db);
      return newSettlement;
    }
  },

  // ==========================================
  // ACTIVITIES
  // ==========================================
  async getActivities(groupId?: string) {
    if (isSupabaseConfigured && supabase) {
      try {
        let query = supabase.from('activities').select('*, users(*)').order('created_at', { ascending: false });
        if (groupId) {
          query = query.eq('group_id', groupId);
        }
        const { data, error } = await query;
        if (error) throw error;
        return data.map((act: any) => ({
          ...act,
          actor: act.users
        }));
      } catch (err) {
        console.error('Error in getActivities:', err);
        throw err;
      }
    } else {
      const db = getMockDB();
      let activities = db.activities;
      if (groupId) {
        activities = activities.filter((a: any) => a.group_id === groupId);
      }
      // Sort descending
      const sorted = activities.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      
      return sorted.map(act => {
        const actor = db.users.find((u: any) => u.id === act.user_id);
        const group = db.groups.find((g: any) => g.id === act.group_id);
        return {
          ...act,
          actor,
          group_name: group?.name || 'Group'
        };
      });
    }
  },

  // ==========================================
  // RECEIPT STORAGE UPLOADING
  // ==========================================
  async uploadReceiptFile(file: File): Promise<string> {
    if (isSupabaseConfigured && supabase) {
      try {
        const fileExt = file.name.split('.').pop();
        const fileName = `${Math.random().toString(36).substring(2, 15)}.${fileExt}`;
        const filePath = `receipts/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('receipts')
          .upload(filePath, file);

        if (uploadError) {
          throw uploadError;
        }

        const { data } = supabase.storage
          .from('receipts')
          .getPublicUrl(filePath);

        return data.publicUrl;
      } catch (err) {
        console.error('Error in uploadReceiptFile:', err);
        throw err;
      }
    } else {
      // Local mock simulated upload delay and returns dummy receipt url
      await new Promise(resolve => setTimeout(resolve, 1500));
      return `https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?q=80&w=600&auto=format&fit=crop`;
    }
  }
};
