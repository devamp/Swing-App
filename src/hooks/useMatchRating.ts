import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { parseRating } from '../navigation/screens/onboarding/onboardingPreferences';
import type { TennisSystem } from '../navigation/screens/onboarding/TennisRatingSlider';
import { authService, userService } from '../services';
import { getSportRating, type Rating } from '../services/ratings';
import type { Sport } from '../types';

export function useMatchRating(sport: Sport | null) {
  const userId = authService.getCurrentUser()?.uid;
  const profile = useQuery({
    queryKey: ['loadInitialUser', userId],
    enabled: !!userId && !!sport,
    queryFn: async () => (await userService.getUserById(userId!)) ?? null,
  });
  const saved = sport ? getSportRating(profile.data?.onboardingPreferences, sport) : null;
  const [tennis, setTennis] = useState<TennisSystem>('USTA');
  const [drafts, setDrafts] = useState({ USTA: '', UTR: '', DUPR: '' });
  const system = sport === 'tennis' ? tennis : 'DUPR';
  const text = drafts[system];
  const value = parseRating(system, text);
  const draft: Rating | undefined =
    !saved && sport && value != null ? { system, value } : undefined;

  return {
    userId,
    profile,
    saved,
    draft,
    invalid: !saved && value === null,
    tennis,
    setTennis,
    system,
    text,
    setText: (next: string) => setDrafts((previous) => ({ ...previous, [system]: next })),
  } as const;
}
