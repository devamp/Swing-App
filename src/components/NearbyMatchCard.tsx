import { MatchRatings, ratingsAccessibilitySuffix } from './MatchRatings';
import MaterialCommunityIcons from '@react-native-vector-icons/material-design-icons/static';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { FoundMatch } from '../services/matchService/types';
import Theme from '../theme';
import { formatSkillLevel, getRelativeDateLabel } from './MatchCards';

export default function NearbyMatchCard({
  match,
  onPress,
}: {
  match: FoundMatch;
  onPress: () => void;
}) {
  const startDate = match.startsAt.toDate();
  const sport = match.sport === 'tennis' ? 'Tennis' : 'Pickleball';
  const startTime = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(startDate);
  const distance = match.matchCourtLocation.distanceMiles;
  const spots = Math.max(0, match.playersNeeded);
  const spotsLabel = spots > 0 ? `${spots} ${spots === 1 ? 'spot' : 'spots'} open` : 'Match full';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`View ${match.matchName}, ${sport}${match.gameType ? `, ${match.gameType}` : ''}, ${formatSkillLevel(match.skillLevel)}, ${getRelativeDateLabel(startDate)} at ${startTime}, ${match.matchCourtLocation.name}, ${spotsLabel}${ratingsAccessibilitySuffix(match)}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.headingRow}>
        <View style={styles.sportIcon}>
          <MaterialCommunityIcons
            name={match.sport === 'tennis' ? 'tennis' : 'table-tennis'}
            size={24}
            color={Theme.PRIMARY}
          />
        </View>
        <View style={styles.headingCopy}>
          <Text style={styles.title} numberOfLines={2}>
            {match.matchName}
          </Text>
          <Text style={styles.skill}>
            {sport} · {match.gameType ? `${match.gameType} · ` : ''}
            {formatSkillLevel(match.skillLevel)}
          </Text>
        </View>
      </View>

      <View style={styles.scheduleRow}>
        <MaterialCommunityIcons name="clock-outline" size={15} color={Theme.PRIMARY} />
        <Text style={styles.scheduleText}>
          {getRelativeDateLabel(startDate)} · {startTime}
        </Text>
      </View>
      <View style={styles.locationRow}>
        <MaterialCommunityIcons name="map-marker-outline" size={16} color={Theme.PRIMARY} />
        <Text style={styles.locationName} numberOfLines={2}>
          {match.matchCourtLocation.name}
          {typeof distance === 'number' && Number.isFinite(distance)
            ? ` · ${distance.toFixed(1)} mi`
            : ''}
        </Text>
      </View>
      <MatchRatings match={match} />
      <View style={styles.bottomRow}>
        <Text style={styles.spotsText}>{spotsLabel}</Text>
        <View style={styles.detailsLink}>
          <Text style={styles.detailsText}>View match</Text>
          <MaterialCommunityIcons name="arrow-right" size={15} color={Theme.PRIMARY} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E4E3D8',
    backgroundColor: '#FFFEFA',
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  pressed: { opacity: 0.8 },
  headingRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14 },
  sportIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.PRIMARY_LIGHT,
  },
  headingCopy: { flex: 1, minWidth: 0 },
  title: { color: Theme.PRIMARY, fontSize: 16, lineHeight: 22, fontWeight: '600' },
  skill: { color: '#5A6D65', fontSize: 13, lineHeight: 19, marginTop: 2 },
  scheduleRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  scheduleText: { flex: 1, color: Theme.PRIMARY, fontSize: 14, lineHeight: 20, fontWeight: '500' },
  locationRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 4, marginTop: 7 },
  locationName: {
    flex: 1,
    color: '#5A6D65',
    fontSize: 13,
    lineHeight: 19,
  },
  bottomRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E4E3D8',
  },
  spotsText: { color: '#5A6D65', fontSize: 13, lineHeight: 19 },
  detailsLink: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  detailsText: { color: Theme.PRIMARY, fontSize: 14, lineHeight: 20, fontWeight: '600' },
});
