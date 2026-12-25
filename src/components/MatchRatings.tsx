import { StyleSheet, Text, View } from 'react-native';
import type { DBMatch } from '../services/matchService/types';
import { formatRating, validRating } from '../services/ratings';
import Theme from '../theme';

type RatingSource = Pick<DBMatch, 'userId' | 'ratings'> & {
  sport: DBMatch['sport'] | null;
  members?: string[];
};

function sharedRatings({ userId, members, ratings, sport }: RatingSource) {
  if (!ratings || !sport) return [];
  // Keep the host first and ignore stale ratings from players who have left.
  return Array.from(new Set([userId, ...(members ?? [])])).flatMap((id) => {
    const rating = ratings[id];
    if (!rating || typeof rating.name !== 'string' || !validRating(rating, sport)) return [];
    const host = id === userId;
    const name = rating.name.trim() || (host ? 'Host' : 'Player');
    return [{ id, name, host, label: formatRating(rating) }];
  });
}

export function ratingsAccessibilitySuffix(match: RatingSource) {
  return sharedRatings(match)
    .map(({ name, host, label }) => `, ${host ? 'Host ' : ''}${name}, ${label}`)
    .join('');
}

export function MatchRatings({
  match,
  color = Theme.PRIMARY,
  backgroundColor = Theme.PRIMARY_LIGHT,
}: {
  match: RatingSource;
  color?: string;
  backgroundColor?: string;
}) {
  const players = sharedRatings(match);
  if (!players.length) return null;
  return (
    <View style={styles.row}>
      {players.map(({ id, name, host, label }) => (
        <Text key={id} style={[styles.badge, { color, backgroundColor }]}>
          {name}
          {host ? ' (host)' : ''} · <Text style={styles.rating}>{label}</Text>
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: 7 },
  badge: {
    maxWidth: '100%',
    fontSize: 12,
    lineHeight: 17,
    borderRadius: 8,
    overflow: 'hidden',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  rating: { fontWeight: '700', fontVariant: ['tabular-nums'] },
});
