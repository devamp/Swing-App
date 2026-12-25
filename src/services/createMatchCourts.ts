import Constants from '../constants';
import { courtCoordinate, type Coordinate } from '../data/playMap';
import type { CourtLocation } from '../types';
import { distanceMiles } from './distance';
import type { SearchCenter } from './matchService/nearbyMatches';
import { requestSearchLocation } from './onboardingLocation';

export const COURT_LIMIT_MILES = 50;

export async function resolveCourtCenter(saved: SearchCenter | null, signal: AbortSignal) {
  const portland = { ...Constants.PORTLAND_CENTER, live: false };
  if (saved?.label === Constants.PORTLAND) return portland;

  // Respect the onboarding choice without requesting new permissions.
  try {
    const current = await requestSearchLocation(() => !signal.aborted, true);
    if (typeof current !== 'string')
      return { ...current, label: 'your current location', live: true };
  } catch {
    // An unavailable GPS fix still leaves a usable saved point.
  }
  return saved ? { ...saved, label: 'your saved location', live: false } : portland;
}

export function nearbyCreationCourts(courts: CourtLocation[], center: Coordinate) {
  return courts
    .flatMap((court) => {
      const coordinate = courtCoordinate(court);
      if (!coordinate) return [];
      const miles = distanceMiles(center, coordinate);
      return miles <= COURT_LIMIT_MILES ? [{ court, miles }] : [];
    })
    .sort((a, b) => a.miles - b.miles || a.court.name.localeCompare(b.court.name))
    .map(({ court }) => court);
}
