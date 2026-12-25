import type { OnboardingMatchPreferencesParams } from '../navigation/screens/onboarding/OnboardingFlowTypes';
import { parseRating } from '../navigation/screens/onboarding/onboardingPreferences';
import type { PlayerProfile, Sport } from '../types';

export type Rating = { system: 'USTA' | 'UTR' | 'DUPR'; value: number };
export type SharedRating = Rating & { name: string };

export const ratingFields = {
  USTA: 'ustaRating',
  UTR: 'utrRating',
  DUPR: 'duprRating',
} as const;

export function validRating(rating: Rating, sport: Sport): boolean {
  const { system, value } = rating;
  return (
    (sport === 'tennis'
      ? system === 'USTA' || system === 'UTR'
      : sport === 'pickleball' && system === 'DUPR') &&
    typeof value === 'number' &&
    parseRating(system, String(value)) === value
  );
}

export function getSportRating(
  preferences: Partial<OnboardingMatchPreferencesParams> | undefined,
  sport: Sport,
): Rating | null {
  if (!preferences) return null;
  const system = sport === 'pickleball' ? 'DUPR' : preferences.ustaRating != null ? 'USTA' : 'UTR';
  const value = preferences[ratingFields[system]];
  if (value == null) return null;
  const rating: Rating = { system, value };
  return validRating(rating, sport) ? rating : null;
}

export function formatRating({ system, value }: Rating): string {
  const precision = { USTA: 1, UTR: 2, DUPR: 3 }[system];
  return typeof value === 'number' && precision ? `${system} ${value.toFixed(precision)}` : '';
}

export type RatingChanges = Partial<Record<Rating['system'], number | null>>;

// Omitted systems stay untouched. A null change explicitly removes a saved rating.
export function profileRatingChanges(
  saved: Partial<OnboardingMatchPreferencesParams> | undefined,
  drafts: Record<Rating['system'], string>,
  tennis: 'USTA' | 'UTR',
  sports: PlayerProfile['sports'],
) {
  const changes: RatingChanges = {};
  const other = tennis === 'USTA' ? 'UTR' : 'USTA';
  const tennisValue = parseRating(tennis, drafts[tennis]);
  const pickleballValue = parseRating('DUPR', drafts.DUPR);
  const switching = saved?.[ratingFields[other]] != null;
  const needsTennisValue =
    switching && saved?.[ratingFields[tennis]] == null && tennisValue === undefined;

  if (sports?.Tennis && tennisValue !== null && !needsTennisValue) {
    if (tennisValue !== saved?.[ratingFields[tennis]]) {
      changes[tennis] = tennisValue ?? null;
      if (tennisValue !== undefined) changes[other] = null;
    }
  }
  if (sports?.Pickleball && pickleballValue !== null && pickleballValue !== saved?.duprRating) {
    changes.DUPR = pickleballValue ?? null;
  }
  return {
    changes,
    needsTennisValue,
    invalidTennis: !!sports?.Tennis && (tennisValue === null || needsTennisValue),
    invalidPickleball: !!sports?.Pickleball && pickleballValue === null,
  };
}
