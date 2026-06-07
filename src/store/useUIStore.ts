import { create } from 'zustand';

type SectionType = 'dashboard' | 'groups' | 'expenses' | 'profile';

interface UIState {
  activeSection: SectionType;
  selectedGroupId: string | null;
  isGroupModalOpen: boolean;
  isExpenseModalOpen: boolean;
  isSettlementModalOpen: boolean;
  setActiveSection: (section: SectionType) => void;
  setSelectedGroupId: (groupId: string | null) => void;
  setGroupModalOpen: (open: boolean) => void;
  setExpenseModalOpen: (open: boolean) => void;
  setSettlementModalOpen: (open: boolean) => void;
}

export const useUIStore = create<UIState>((set) => ({
  activeSection: 'dashboard',
  selectedGroupId: null,
  isGroupModalOpen: false,
  isExpenseModalOpen: false,
  isSettlementModalOpen: false,

  setActiveSection: (section) => set({ activeSection: section }),
  setSelectedGroupId: (groupId) => set({ selectedGroupId: groupId }),
  setGroupModalOpen: (open) => set({ isGroupModalOpen: open }),
  setExpenseModalOpen: (open) => set({ isExpenseModalOpen: open }),
  setSettlementModalOpen: (open) => set({ isSettlementModalOpen: open }),
}));
