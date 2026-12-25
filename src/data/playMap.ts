import type { CourtLocation, SkillLevel, Sport } from '../types';
import type { FoundMatch } from '../services/matchService/types';
import { hasCoordinates } from '../services/matchService/nearbyMatches';
import { distanceMiles } from '../services/distance';

export type Coordinate = { latitude: number; longitude: number };
export type MapArea = Coordinate & { latitudeDelta: number; longitudeDelta: number };
export type PlayMapFilters = {
  openOnly: boolean;
  sport: Sport | 'all';
  skill: SkillLevel;
  time: 'any' | 'today' | 'week' | 'evening';
};
export const DEFAULT_FILTERS: PlayMapFilters = {
  openOnly: false,
  sport: 'all',
  skill: 'any',
  time: 'any',
};
export type CourtResult = {
  id: string;
  kind: 'court';
  court: CourtLocation;
  coordinate: Coordinate;
  sports: Sport[];
  distance: number;
};
export type GameResult = {
  id: string;
  kind: 'game';
  game: FoundMatch;
  coordinate: Coordinate;
  sports: Sport[];
  distance: number;
};
export type PlayMapResult = CourtResult | GameResult;
export type GameStatus = 'open' | 'joined' | 'hosting' | 'full' | 'unavailable';

export function courtCoordinate(court: CourtLocation): Coordinate | null {
  const coordinate = court.courtLocation ?? court;
  return hasCoordinates(coordinate)
    ? { latitude: coordinate.latitude, longitude: coordinate.longitude }
    : null;
}
export function courtSports(court: CourtLocation): Sport[] {
  return [...new Set([...(Array.isArray(court.sports) ? court.sports : []), court.sport])].filter(
    (sport): sport is Sport => sport === 'tennis' || sport === 'pickleball',
  );
}
export function courtAmenities(court: CourtLocation): string[] {
  return Array.isArray(court.amenities)
    ? [...new Set(court.amenities.filter((value) => typeof value === 'string' && value.trim()))]
    : [];
}
export function courtKey(court: CourtLocation): string {
  return `court:${court.id ?? `${court.name}:${JSON.stringify(courtCoordinate(court))}`}`;
}
export function gameStart(game: FoundMatch): number {
  try {
    return game.startsAt.toMillis();
  } catch {
    return NaN;
  }
}
export function gameStatus(game: FoundMatch, userId?: string, now = Date.now()): GameStatus {
  if (!Number.isFinite(gameStart(game)) || gameStart(game) <= now) return 'unavailable';
  if (userId && game.userId === userId) return 'hosting';
  if (userId && game.members?.includes(userId)) return 'joined';
  if (!Number.isInteger(game.playersNeeded) || game.playersNeeded < 0) return 'unavailable';
  return game.playersNeeded === 0 ? 'full' : 'open';
}
export function gameStatusLabel(game: FoundMatch, userId?: string, now = Date.now()): string {
  const status = gameStatus(game, userId, now);
  return status === 'hosting'
    ? 'You’re hosting'
    : status === 'joined'
      ? 'Joined'
      : status === 'full'
        ? 'Full'
        : status === 'unavailable'
          ? 'Unavailable'
          : `${game.playersNeeded} ${game.playersNeeded === 1 ? 'spot' : 'spots'} open`;
}
export function timeMatches(startsAt: number, time: PlayMapFilters['time'], now: number) {
  if (!Number.isFinite(startsAt) || startsAt <= now) return false;
  const start = new Date(startsAt);
  if (time === 'today') return start.toDateString() === new Date(now).toDateString();
  if (time === 'week') return startsAt <= now + 7 * 86400000;
  if (time === 'evening') return start.getHours() >= 17;
  return true;
}

// Both map and list consume this exact result set. Distances are always recalculated
// from the chosen search area, never a distance stored by another player.
export function selectPlayMapResults(
  courts: CourtLocation[],
  games: FoundMatch[],
  center: Coordinate,
  filters: PlayMapFilters,
  now = Date.now(),
  userId?: string,
): PlayMapResult[] {
  const results: PlayMapResult[] = [];
  for (const court of filters.openOnly ? [] : courts) {
    const coordinate = courtCoordinate(court);
    if (!coordinate) continue;
    const sports = courtSports(court);
    const distance = distanceMiles(center, coordinate);
    if (filters.sport !== 'all' && !sports.includes(filters.sport)) continue;
    results.push({ id: courtKey(court), kind: 'court', court, coordinate, sports, distance });
  }
  for (const game of games) {
    if (filters.openOnly && gameStatus(game, userId, now) !== 'open') continue;
    const coordinate = game.matchCourtLocation && courtCoordinate(game.matchCourtLocation);
    if (!coordinate || !timeMatches(gameStart(game), filters.time, now)) continue;
    if (game.sport !== 'tennis' && game.sport !== 'pickleball') continue;
    if (filters.sport !== 'all' && game.sport !== filters.sport) continue;
    // An all-levels game welcomes players using any specific skill filter.
    if (filters.skill !== 'any' && game.skillLevel !== 'any' && game.skillLevel !== filters.skill)
      continue;
    const distance = distanceMiles(center, coordinate);
    results.push({
      id: `game:${game.id}`,
      kind: 'game',
      game,
      coordinate,
      sports: [game.sport],
      distance,
    });
  }
  return results.sort((a, b) => a.distance - b.distance || a.id.localeCompare(b.id));
}

export function initialMapArea(center: Coordinate): MapArea {
  const latitudeDelta = 0.36;
  return {
    ...center,
    latitudeDelta,
    longitudeDelta: Math.min(
      350,
      latitudeDelta / Math.max(0.1, Math.cos((center.latitude * Math.PI) / 180)),
    ),
  };
}
export function longitudeDifference(a: number, b: number) {
  return ((a - b + 540) % 360) - 180;
}
export type MarkerGroup = { id: string; coordinate: Coordinate; items: PlayMapResult[] };

// Screen-space spatial bins bound the work for dense catalogs. Adjacent bins are
// checked too so markers on a tile boundary can still be grouped.
export function groupMapMarkers(
  results: PlayMapResult[],
  area: MapArea,
  width: number,
  height: number,
): MarkerGroup[] {
  const groups: (MarkerGroup & { x: number; y: number })[] = [];
  const bins = new Map<string, number[]>();
  const size = 56;
  for (const item of results) {
    const x =
      (longitudeDifference(item.coordinate.longitude, area.longitude) / area.longitudeDelta) *
        width +
      width / 2;
    const y =
      ((area.latitude - item.coordinate.latitude) / area.latitudeDelta) * height + height / 2;
    if (x < -size || y < -size || x > width + size || y > height + size) continue;
    const bx = Math.floor(x / size),
      by = Math.floor(y / size);
    let match: number | undefined;
    for (let dx = -1; dx <= 1 && match === undefined; dx++) {
      for (let dy = -1; dy <= 1 && match === undefined; dy++) {
        match = bins
          .get(`${bx + dx}:${by + dy}`)
          ?.find((index) => Math.hypot(groups[index].x - x, groups[index].y - y) < size);
      }
    }
    if (match !== undefined) {
      groups[match].items.push(item);
      continue;
    }
    const index = groups.length;
    groups.push({ id: item.id, coordinate: item.coordinate, items: [item], x, y });
    const key = `${bx}:${by}`;
    bins.set(key, [...(bins.get(key) ?? []), index]);
  }
  return groups.map(({ x, y, ...group }) => group);
}

export function parseManualCoordinate(query: string): Coordinate | null {
  const values = query.trim().match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (!values) return null;
  const point = { latitude: Number(values[1]), longitude: Number(values[2]) };
  return hasCoordinates(point) ? point : null;
}
