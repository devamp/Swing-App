import MaterialCommunityIcons from '@react-native-vector-icons/material-design-icons/static';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { DBMatch } from '../services/matchService/types';
import Theme from '../theme';

type Props = {
  match: DBMatch;
  number: number;
  selected: boolean;
  distance?: string;
  onSelect: () => void;
  onViewDetails: () => void;
};

export default function OnboardingMatchCard({
  match,
  number,
  selected,
  distance,
  onSelect,
  onViewDetails,
}: Props) {
  const sport = match.sport === 'tennis' ? 'Tennis' : 'Pickleball';
  const venue = match.matchCourtLocation.name?.trim() || 'Location shared later';
  const start = match.startsAt.toDate();
  const date = start.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const time = start.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  const spots = `${match.playersNeeded} ${match.playersNeeded === 1 ? 'spot' : 'spots'} open`;
  const action = selected ? 'View details' : 'Show on map';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`Match ${number}, ${sport}, ${match.gameType}, ${venue}${distance ? ', ' + distance : ''}, ${date} at ${time}, ${spots}. ${action}`}
      onPress={selected ? onViewDetails : onSelect}
      style={({ pressed }) => [styles.card, selected && styles.selected, pressed && styles.pressed]}
    >
      <View style={styles.heading}>
        <View style={styles.number}>
          <Text style={styles.numberText}>{number}</Text>
        </View>
        <Text style={styles.sport}>
          {sport} · {match.gameType}
        </Text>
      </View>

      <View style={styles.venueBlock}>
        <Text style={styles.venue}>{venue}</Text>
        {distance && (
          <View style={styles.row}>
            <MaterialCommunityIcons name="map-marker-outline" size={16} color={Theme.PRIMARY} />
            <Text style={styles.detail}>{distance}</Text>
          </View>
        )}
      </View>

      <View style={styles.schedule}>
        <View style={styles.row}>
          <MaterialCommunityIcons name="calendar-blank-outline" size={15} color={Theme.PRIMARY} />
          <Text style={styles.detail}>{date}</Text>
        </View>
        <View style={styles.row}>
          <MaterialCommunityIcons name="clock-outline" size={15} color={Theme.PRIMARY} />
          <Text style={styles.detail}>{time}</Text>
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.detail}>{spots}</Text>
        <View style={styles.row}>
          <Text style={styles.action}>{action}</Text>
          <MaterialCommunityIcons
            name={selected ? 'arrow-right' : 'map-marker-outline'}
            size={16}
            color={Theme.PRIMARY}
          />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexGrow: 1,
    backgroundColor: Theme.SURFACE,
    borderColor: Theme.PRIMARY_BORDER,
    borderWidth: 1,
    borderRadius: 19,
    overflow: 'hidden',
    padding: 16,
    gap: 12,
  },
  selected: { borderColor: Theme.PRIMARY },
  pressed: { opacity: 0.84 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  number: {
    backgroundColor: Theme.PRIMARY,
    minWidth: 28,
    minHeight: 28,
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberText: { color: Theme.SURFACE, fontSize: 14, fontWeight: '800' },
  sport: { color: Theme.PRIMARY, flexShrink: 1, fontSize: 14, fontWeight: '700' },
  venueBlock: { gap: 5 },
  venue: { color: Theme.PRIMARY, fontSize: 19, fontWeight: '800', letterSpacing: -0.5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 5, maxWidth: '100%' },
  schedule: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 7 },
  detail: { color: Theme.PRIMARY, flexShrink: 1, fontSize: 13, fontWeight: '500' },
  footer: {
    marginTop: 'auto',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopColor: Theme.PRIMARY_BORDER,
    borderTopWidth: 1,
    paddingTop: 12,
  },
  action: { color: Theme.PRIMARY, flexShrink: 1, fontSize: 13, fontWeight: '800' },
});
