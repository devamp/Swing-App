import { useIsFocused } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { groupMyMatches } from '../data/myMatches';
import { authService, matchService } from '../services';

export function useMyMatches(userId: string | undefined) {
  const focused = useIsFocused();
  const enabled = focused && Boolean(userId);
  const { data, dataUpdatedAt, isLoading, isError, refetch } = useQuery({
    queryKey: ['myMatches', userId],
    enabled,
    queryFn: () => matchService.getMatchesForUser(userId!),
    refetchOnWindowFocus: false,
  });

  const [now, setNow] = useState(Date.now);
  const displayName = authService.getCurrentUser()?.displayName;
  const groups = useMemo(
    () => groupMyMatches(data ?? [], userId, Math.max(now, dataUpdatedAt), displayName),
    [data, userId, now, dataUpdatedAt, displayName],
  );

  useEffect(() => {
    if (!enabled) return;
    setNow(Date.now());
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        setNow(Date.now());
        void refetch({ cancelRefetch: false });
      }
    });
    return () => subscription.remove();
  }, [enabled, refetch]);

  // Expire matches at their start without polling Firestore. Cap long native timers.
  const nextStart = groups.upcoming[0]?.match.startsAt.toMillis();
  useEffect(() => {
    if (!enabled || nextStart === undefined) return;
    const delay = Math.max(0, Math.min(nextStart - Date.now(), 2_147_483_647));
    const timer = setTimeout(() => setNow(Date.now()), delay);
    return () => clearTimeout(timer);
  }, [enabled, nextStart, now]);

  return { ...groups, isLoading, isError, refetch };
}
