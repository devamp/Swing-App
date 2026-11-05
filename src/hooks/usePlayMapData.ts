import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import { courtService } from '../services/courtService';
import { matchService } from '../services/matchService/matchService';
import { authService } from '../services/authService';
import type { FoundMatch } from '../services/matchService/types';

export function usePlayMapData() {
  const userId = authService.getCurrentUser()?.uid;
  const courts = useQuery({
    queryKey: ['loadCourts'],
    queryFn: () => courtService.loadCourts(),
    staleTime: 5 * 60_000,
    retry: 1,
  });
  const [games, setGames] = useState<FoundMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [fromCache, setFromCache] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useFocusEffect(
    useCallback(() => {
      let active = true;
      setError(false);
      const timer = setTimeout(() => {
        if (active) {
          setLoading(false);
          setError(true);
        }
      }, 15_000);
      const unsubscribe = matchService.subscribeToPlayMapGames(
        (matches, cached) => {
          if (!active) return;
          clearTimeout(timer);
          setGames(matches);
          setFromCache(cached);
          setLoading(false);
          setError(false);
        },
        () => {
          clearTimeout(timer);
          if (active) {
            setLoading(false);
            setError(true);
          }
        },
      );
      // Don't strand the user behind a spinner if the first network response stalls.
      return () => {
        active = false;
        clearTimeout(timer);
        unsubscribe();
      };
    }, [userId, attempt]),
  );
  return {
    courts: courts.data ?? [],
    games,
    userId,
    loading: courts.isLoading || loading,
    refreshing: courts.isFetching,
    courtsError: courts.isError,
    gamesError: error,
    fromCache,
    retry: () => {
      void courts.refetch();
      setAttempt((value) => value + 1);
    },
  };
}
