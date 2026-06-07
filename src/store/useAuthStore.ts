import { create } from 'zustand';
import { dbService } from '../lib/dbService';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  share_id: string;
  created_at: string;
}

interface AuthState {
  user: UserProfile | null;
  loading: boolean;
  error: string | null;
  initialized: boolean;
  login: (email: string, password?: string) => Promise<void>;
  signup: (name: string, email: string, password?: string) => Promise<void>;
  logout: () => Promise<void>;
  checkSession: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: true,
  error: null,
  initialized: false,

  login: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const profile = await dbService.login(email, password);
      set({ user: profile as UserProfile, loading: false });
    } catch (err: any) {
      set({ error: err.message || 'Login failed', loading: false });
      throw err;
    }
  },

  signup: async (name, email, password) => {
    set({ loading: true, error: null });
    try {
      const profile = await dbService.signup(name, email, password);
      set({ user: profile as UserProfile, loading: false });
    } catch (err: any) {
      set({ error: err.message || 'Signup failed', loading: false });
      throw err;
    }
  },

  logout: async () => {
    set({ loading: true });
    try {
      await dbService.logout();
      set({ user: null, loading: false });
    } catch (err: any) {
      set({ error: err.message || 'Logout failed', loading: false });
    }
  },

  checkSession: async () => {
    set({ loading: true });
    try {
      const profile = await dbService.getCurrentUser();
      set({ user: profile as UserProfile, loading: false, initialized: true });
    } catch (err: any) {
      set({ user: null, loading: false, initialized: true });
    }
  },

  clearError: () => set({ error: null })
}));
