import { useQuery } from '@tanstack/react-query';
import { userService } from '../services/userService';

export function useSearchCenter(userId?: string) {
  return useQuery({
    queryKey: ['deviceSearchCenter', userId],
    queryFn: () => userService.getSearchCenter(userId!),
    enabled: Boolean(userId),
    gcTime: 0,
  });
}
