import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { dbService } from '../lib/dbService';
import { useAuthStore } from '../store/useAuthStore';
import { calculateBalancesAndDebts } from '../lib/calculations';

export function useGroupDetails(groupId: string) {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const currentUserId = user?.id || '';

  // 1. Fetch group members
  const membersQuery = useQuery({
    queryKey: ['group-members', groupId],
    queryFn: () => dbService.getGroupMembers(groupId),
    enabled: !!groupId,
  });

  // 2. Fetch group expenses
  const expensesQuery = useQuery({
    queryKey: ['group-expenses', groupId],
    queryFn: () => dbService.getExpenses(groupId),
    enabled: !!groupId,
  });

  // 3. Fetch group settlements
  const settlementsQuery = useQuery({
    queryKey: ['group-settlements', groupId],
    queryFn: () => dbService.getSettlements(groupId),
    enabled: !!groupId,
  });

  const members = membersQuery.data || [];
  const expenses = expensesQuery.data || [];
  const settlements = settlementsQuery.data || [];

  // Calculate balances and simplified debts dynamically
  const { balances, simplifiedDebts } = calculateBalancesAndDebts(
    members as any[],
    expenses as any[],
    settlements as any[]
  );

  // Calculate currentUser's totals in this group
  const currentUserNet = balances[currentUserId] || 0;

  // Invite member mutation
  const inviteMemberMutation = useMutation({
    mutationFn: (shareId: string) => dbService.inviteMemberByShareID(groupId, shareId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['group-members', groupId] });
      queryClient.invalidateQueries({ queryKey: ['activities'] });
    },
  });

  // Add expense mutation
  const addExpenseMutation = useMutation({
    mutationFn: ({
      title,
      description,
      amount,
      paidBy,
      splitType,
      splits,
      receiptUrl,
    }: {
      title: string;
      description: string;
      amount: number;
      paidBy: string;
      splitType: 'equal' | 'percentage' | 'custom';
      splits: { userId: string; amount: number; percentage?: number }[];
      receiptUrl: string | null;
    }) =>
      dbService.addExpense(groupId, title, description, amount, paidBy, splitType, splits, receiptUrl),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['group-expenses', groupId] });
      queryClient.invalidateQueries({ queryKey: ['activities'] });
    },
  });

  // Delete expense mutation
  const deleteExpenseMutation = useMutation({
    mutationFn: (expenseId: string) => dbService.deleteExpense(expenseId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['group-expenses', groupId] });
      queryClient.invalidateQueries({ queryKey: ['activities'] });
    },
  });

  // Add settlement mutation
  const addSettlementMutation = useMutation({
    mutationFn: ({ payerId, payeeId, amount }: { payerId: string; payeeId: string; amount: number }) =>
      dbService.addSettlement(groupId, payerId, payeeId, amount),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['group-settlements', groupId] });
      queryClient.invalidateQueries({ queryKey: ['activities'] });
    },
  });

  const isLoading = membersQuery.isLoading || expensesQuery.isLoading || settlementsQuery.isLoading;

  return {
    members,
    expenses,
    settlements,
    balances,
    simplifiedDebts,
    currentUserNet,
    isLoading,
    inviteMember: inviteMemberMutation.mutateAsync,
    isInviting: inviteMemberMutation.isPending,
    addExpense: addExpenseMutation.mutateAsync,
    isAddingExpense: addExpenseMutation.isPending,
    deleteExpense: deleteExpenseMutation.mutateAsync,
    isDeletingExpense: deleteExpenseMutation.isPending,
    addSettlement: addSettlementMutation.mutateAsync,
    isSettling: addSettlementMutation.isPending,
  };
}
