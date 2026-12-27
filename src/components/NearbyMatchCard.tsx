import MaterialCommunityIcons from '@react-native-vector-icons/material-design-icons/static';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { FoundMatch } from '../services/matchService/types';
import Theme from '../theme';
import { formatSkillLevel, getRelativeDateLabel } from './MatchCards';
import { MatchRatings, ratingsAccessibilitySuffix } from './MatchRatings';

export default function NearbyMatchCard({
  match,
  onPress,
}: {
  match: FoundMatch;
  onPress: () => void;
}) {
  const startDate = match.startsAt.toDate();
  const sport = match.sport === 'tennis' ? 'Tennis' : 'Pickleball';
  const format = match.gameType ? `${sport} · ${match.gameType}` : sport;
  const skill = formatSkillLevel(match.skillLevel);
  const day = getRelativeDateLabel(startDate);
  const startTime = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(startDate);
  const distance = match.matchCourtLocation.distanceMiles;
  const miles =
    typeof distance === 'number' && Number.isFinite(distance) && distance >= 0
      ? distance.toFixed(1)
      : null;
  const venue = match.matchCourtLocation.name?.trim() || 'Location shared later';
  const title = match.matchName?.trim();
  const spots = Math.max(0, match.playersNeeded);
  const spotsLabel = spots > 0 ? `${spots} ${spots === 1 ? 'spot' : 'spots'} open` : 'Match full';
  const summary = [
    venue,
    title && title !== venue ? title : null,
    format,
    skill,
    `${day} at ${startTime}`,
    miles && `${miles} miles`,
    spotsLabel,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`View match, ${summary}${ratingsAccessibilitySuffix(match)}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.row}>
        <Text style={styles.format}>{format}</Text>
        {miles && (
          <View style={styles.distance}>
            <MaterialCommunityIcons name="map-marker-outline" size={15} color={Theme.PRIMARY} />
            <Text style={styles.mileage}>{miles} mi</Text>
          </View>
        )}
      </View>
      <Text style={styles.venue}>{venue}</Text>
      {title && title !== venue ? <Text style={styles.matchName}>{title}</Text> : null}
      <View style={styles.schedule}>
        <MaterialCommunityIcons name="clock-outline" size={16} color={Theme.PRIMARY} />
        <Text style={styles.time}>
          {day} · {startTime}
        </Text>
      </View>
      <MatchRatings match={match} />
      <View style={[styles.row, styles.availability]}>
        <Text style={styles.skill}>{skill}</Text>
        <Text style={styles.spots}>{spotsLabel}</Text>
      </View>
      <View style={[styles.row, styles.footer]}>
        <Text style={styles.action}>View match</Text>
        <MaterialCommunityIcons name="arrow-right" size={19} color={Theme.PRIMARY} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Theme.PRIMARY_BORDER,
    backgroundColor: Theme.WARM_WHITE,
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  pressed: { opacity: 0.78 },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  format: {
    ...Theme.styles.brandEyebrow,
    color: Theme.PRIMARY,
    letterSpacing: 1.2,
    maxWidth: '100%',
  },
  distance: { flexDirection: 'row', alignItems: 'center', gap: 3, maxWidth: '100%' },
  mileage: { color: Theme.PRIMARY, fontSize: 13, fontWeight: '600', flexShrink: 1 },
  venue: {
    marginTop: 12,
    color: Theme.EVERGREEN,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  matchName: { marginTop: 3, color: Theme.SUB_TEXT_COLOR, fontSize: 14, lineHeight: 20 },
  schedule: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  time: { flex: 1, color: Theme.PRIMARY, fontSize: 15, lineHeight: 21, fontWeight: '600' },
  availability: { marginVertical: 12 },
  skill: { color: Theme.SUB_TEXT_COLOR, fontSize: 14, maxWidth: '100%' },
  spots: {
    maxWidth: '100%',
    color: Theme.PRIMARY,
    fontSize: 13,
    fontWeight: '700',
    backgroundColor: Theme.PRIMARY_LIGHT,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    overflow: 'hidden',
  },
  footer: { paddingTop: 12, borderTopWidth: 1, borderTopColor: Theme.PRIMARY_BORDER },
  action: { flexShrink: 1, color: Theme.PRIMARY, fontSize: 15, fontWeight: '700' },
});
