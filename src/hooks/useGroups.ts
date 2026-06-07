import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { dbService } from '../lib/dbService';
import { useAuthStore } from '../store/useAuthStore';

export function useGroups() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const userId = user?.id || '';

  const groupsQuery = useQuery({
    queryKey: ['groups', userId],
    queryFn: () => dbService.getGroups(userId),
    enabled: !!userId,
  });

  const createGroupMutation = useMutation({
    mutationFn: ({ name, description, shareId }: { name: string; description: string; shareId: string }) =>
      dbService.createGroup(name, description, shareId, userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['groups', userId] });
      queryClient.invalidateQueries({ queryKey: ['activities'] });
    },
  });

  const deleteGroupMutation = useMutation({
    mutationFn: (groupId: string) => dbService.deleteGroup(groupId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['groups', userId] });
      queryClient.invalidateQueries({ queryKey: ['activities'] });
    },
  });

  return {
    groups: groupsQuery.data || [],
    isLoading: groupsQuery.isLoading,
    error: groupsQuery.error,
    createGroup: createGroupMutation.mutateAsync,
    isCreating: createGroupMutation.isPending,
    deleteGroup: deleteGroupMutation.mutateAsync,
    isDeleting: deleteGroupMutation.isPending,
  };
}
