import type { DBMatch } from '../../../services/matchService/types';
import { formatRating, validRating } from '../../../services/ratings';
import type { OnboardingMatchedPlayerDetails, SearchCriteria } from './OnboardingFlowTypes';

// The search service already orders results by distance, then start time.
export function getVisibleMatches(matches: DBMatch[]) {
  return matches.slice(0, 3);
}

export function getMatchDistance(match: DBMatch, area: SearchCriteria) {
  // Manual searches rank by distance from the city center, not the player.
  const miles = match.matchCourtLocation.distanceMiles;
  if (area.type !== 'Current' || miles == null || !Number.isFinite(miles) || miles < 0) {
    return undefined;
  }
  return `${miles.toFixed(1)} mi away`;
}

export function getSportLabel(match: DBMatch) {
  return match.sport === 'tennis' ? 'Tennis' : 'Pickleball';
}

export function toPlayerDetails(
  match: DBMatch,
  coordinate: { latitude: number; longitude: number },
  distance?: string,
): OnboardingMatchedPlayerDetails {
  const start = match.startsAt.toDate();
  const court = match.matchCourtLocation;
  const hostRating = match.ratings?.[match.userId];
  const host = match.hostName?.trim();
  const name = match.matchName?.trim();
  // createMatch saves an automatic title when the host leaves the name blank.
  const generated = name === `${host}'s Match` || (host === '?' && name === "null's Match");

  return {
    id: match.id,
    name: host && host !== '?' ? host : hostRating?.name?.trim() || '',
    sport: getSportLabel(match),
    matchDetails: {
      matchName: name && !generated ? name : undefined,
      latitude: coordinate.latitude,
      longitude: coordinate.longitude,
      locationName: court.name?.trim(),
      distance,
      hostRating:
        hostRating && validRating(hostRating, match.sport) ? formatRating(hostRating) : undefined,
      playersJoined: new Set([match.userId, ...(match.members ?? [])]).size,
      playersNeeded: match.playersNeeded,
      gameType: match.gameType,
      playDate: start.toLocaleDateString(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      }),
      playTime: start.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }),
      skillLevel:
        match.skillLevel === 'any'
          ? 'All levels'
          : match.skillLevel.charAt(0).toUpperCase() + match.skillLevel.slice(1),
      courtType:
        court.courtType === 'public_indoor'
          ? 'Indoor'
          : court.courtType === 'public_outdoor'
            ? 'Outdoor'
            : undefined,
    },
  };
}
