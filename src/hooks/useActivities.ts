import { useQuery } from '@tanstack/react-query';
import { dbService } from '../lib/dbService';

export function useActivities(groupId?: string) {
  const activitiesQuery = useQuery({
    queryKey: ['activities', groupId || 'all'],
    queryFn: () => dbService.getActivities(groupId),
  });

  return {
    activities: activitiesQuery.data || [],
    isLoading: activitiesQuery.isLoading,
    error: activitiesQuery.error,
    refetch: activitiesQuery.refetch,
  };
}
