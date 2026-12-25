import type { FoundMatch } from '../services/matchService/types';

export type MatchPlayer = { id: string; name: string };
export type MyMatch = {
  match: FoundMatch;
  role: 'hosted' | 'joined';
  players: MatchPlayer[];
};

// getMatchesForUser returns matches in ascending start order.
export function groupMyMatches(
  matches: FoundMatch[],
  userId: string | undefined,
  now: number,
  displayName?: string | null,
) {
  const upcoming: MyMatch[] = [];
  const hosted: MyMatch[] = [];
  const pastRecord = { joined: 0, hosted: 0 };

  for (const match of matches) {
    if (!userId) continue;
    const isHost = match.userId === userId;
    const members = match.members ?? [];
    if (!isHost && !members.includes(userId)) continue;

    const role = isHost ? 'hosted' : 'joined';
    // Start times tell us which matches are past, but do not confirm attendance.
    if (match.startsAt.toMillis() <= now) {
      pastRecord[role]++;
      continue;
    }

    const item: MyMatch = {
      match,
      role,
      players: [...new Set([match.userId, ...members])].map((id) => ({
        id,
        name:
          (id === userId && displayName?.trim()) ||
          (id === match.userId && match.hostName?.trim()) ||
          match.ratings?.[id]?.name?.trim() ||
          'Player',
      })),
    };
    upcoming.push(item);
    if (isHost) hosted.push(item);
  }

  return { upcoming, hosted, pastRecord };
}
