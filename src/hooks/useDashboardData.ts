import { useQuery, useQueries } from '@tanstack/react-query';
import { dbService } from '../lib/dbService';
import { useAuthStore } from '../store/useAuthStore';
import { calculateBalancesAndDebts } from '../lib/calculations';

interface GroupDetailsResult {
  groupId: string;
  groupName: string;
  members: any[];
  expenses: any[];
  settlements: any[];
}

export function useDashboardData() {
  const { user } = useAuthStore();
  const userId = user?.id || '';

  // 1. Fetch user groups
  const groupsQuery = useQuery({
    queryKey: ['groups', userId],
    queryFn: () => dbService.getGroups(userId),
    enabled: !!userId,
  });

  const groups = groupsQuery.data || [];

  // 2. Fetch details for each group in parallel
  const detailsQueries = useQueries({
    queries: groups.map((g: any) => ({
      queryKey: ['group-all-details', g.id],
      queryFn: async (): Promise<GroupDetailsResult> => {
        const [members, expenses, settlements] = await Promise.all([
          dbService.getGroupMembers(g.id),
          dbService.getExpenses(g.id),
          dbService.getSettlements(g.id),
        ]);
        return {
          groupId: g.id,
          groupName: g.name,
          members,
          expenses,
          settlements,
        };
      },
      enabled: !!g.id,
    })),
  });

  const isLoading = groupsQuery.isLoading || detailsQueries.some((q) => q.isLoading);

  // 3. Aggregate statistics
  let totalOwed = 0;
  let totalOwing = 0;
  
  // Record of user id -> { name, share_id, netBalance }
  const userBalances: Record<string, { name: string; share_id: string; net: number }> = {};
  
  // Group balances record
  const groupBalances: Record<string, number> = {};

  detailsQueries.forEach((q) => {
    if (!q.data) return;
    const { groupId, members, expenses, settlements } = q.data as GroupDetailsResult;

    // Run math for this group
    const { balances, simplifiedDebts } = calculateBalancesAndDebts(
      members as any[],
      expenses as any[],
      settlements as any[]
    );

    // Group balance for current user
    const groupNet = balances[userId] || 0;
    groupBalances[groupId] = groupNet;

    // Aggregate simplified debts involving current user
    simplifiedDebts.forEach((debt) => {
      if (debt.from === userId) {
        // Current user owes someone
        const toUser = members.find((m: any) => m.id === debt.to);
        if (toUser) {
          if (!userBalances[toUser.id]) {
            userBalances[toUser.id] = { name: toUser.name, share_id: toUser.share_id, net: 0 };
          }
          userBalances[toUser.id].net -= debt.amount;
        }
      } else if (debt.to === userId) {
        // Someone owes current user
        const fromUser = members.find((m: any) => m.id === debt.from);
        if (fromUser) {
          if (!userBalances[fromUser.id]) {
            userBalances[fromUser.id] = { name: fromUser.name, share_id: fromUser.share_id, net: 0 };
          }
          userBalances[fromUser.id].net += debt.amount;
        }
      }
    });
  });

  // Calculate global totals from direct net user-to-user balances
  Object.values(userBalances).forEach((ub) => {
    // Round to prevent float errors
    ub.net = Math.round(ub.net * 100) / 100;
    if (ub.net > 0) {
      totalOwed += ub.net;
    } else if (ub.net < 0) {
      totalOwing += Math.abs(ub.net);
    }
  });

  const netBalance = Math.round((totalOwed - totalOwing) * 100) / 100;

  return {
    groups,
    groupBalances,
    totalOwed,
    totalOwing,
    netBalance,
    userRelations: Object.values(userBalances).filter((ub) => Math.abs(ub.net) > 0.01),
    isLoading,
  };
}
