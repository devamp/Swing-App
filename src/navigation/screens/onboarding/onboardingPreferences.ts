import type { OnboardingMatchPreferencesParams } from './OnboardingFlowTypes';

// An empty field is optional. Null signals an entry that needs correction.
export function parseRating(
  system: 'USTA' | 'UTR' | 'DUPR',
  input: string,
): number | null | undefined {
  const text = input.trim().replace(',', '.');
  if (!text) return undefined;
  const format = system === 'UTR' ? /^[1-9]\d?(?:\.\d{1,2})?$/ : /^\d(?:\.\d{1,3})?$/;
  if (!format.test(text)) return null;

  const value = Number(text);
  if (system === 'UTR') return value >= 1 && value <= 16.5 ? value : null;
  if (system === 'USTA') {
    return value >= 1.5 && value <= 7 && Number.isInteger(value * 2) ? value : null;
  }
  return value >= 2 && value <= 8 ? value : null;
}

export function isValidSearchPreferences(params: OnboardingMatchPreferencesParams): boolean {
  const { selectedSport, searchCriteria, skillLevel, playStyles } = params;
  const { latitude, longitude, type, label } = searchCriteria ?? {};
  return (
    ['Tennis', 'Pickleball', 'Both'].includes(selectedSport) &&
    (type === 'Manual' || type === 'Current') &&
    typeof label === 'string' &&
    label.trim().length > 0 &&
    typeof latitude === 'number' &&
    Math.abs(latitude) <= 90 &&
    typeof longitude === 'number' &&
    Math.abs(longitude) <= 180 &&
    ['Beginner', 'Intermediate', 'Advanced'].includes(skillLevel) &&
    Array.isArray(playStyles) &&
    playStyles.length > 0 &&
    new Set(playStyles).size === playStyles.length &&
    playStyles.every((style) => style === 'Singles' || style === 'Doubles')
  );
}

export function isValidPreferences(params: OnboardingMatchPreferencesParams): boolean {
  const { selectedSport, ustaRating, utrRating, duprRating } = params;
  return (
    isValidSearchPreferences(params) &&
    (ustaRating === undefined || utrRating === undefined) &&
    (utrRating === undefined ||
      (selectedSport !== 'Pickleball' &&
        typeof utrRating === 'number' &&
        parseRating('UTR', String(utrRating)) === utrRating)) &&
    (ustaRating === undefined ||
      (selectedSport !== 'Pickleball' &&
        typeof ustaRating === 'number' &&
        parseRating('USTA', String(ustaRating)) === ustaRating)) &&
    (duprRating === undefined ||
      (selectedSport !== 'Tennis' &&
        typeof duprRating === 'number' &&
        parseRating('DUPR', String(duprRating)) === duprRating))
  );
}
