import MaterialCommunityIcons from '@react-native-vector-icons/material-design-icons/static';
import { StyleSheet, Text, View } from 'react-native';
import Theme from '../../../theme';
import { getPlayerInitials } from '../../../utils';
import type { MatchDetails } from './OnboardingFlowTypes';

type FactProps = {
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  label: string;
  value: string | number;
};

function MatchFact({ icon, label, value }: FactProps) {
  return (
    <View style={styles.fact} accessible accessibilityLabel={`${label}, ${value}`}>
      <View style={styles.icon}>
        <MaterialCommunityIcons name={icon} size={17} color={Theme.PRIMARY} />
      </View>
      <View style={styles.copy}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>{value}</Text>
      </View>
    </View>
  );
}

type Props = { matchDetails: MatchDetails; name: string };

export default function OnboardingMatchFacts({ matchDetails, name }: Props) {
  const { skillLevel, gameType, playersJoined, playersNeeded, hostRating } = matchDetails;
  const capacity = playersJoined + playersNeeded;

  return (
    <View style={styles.sections}>
      <View>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          Match details
        </Text>
        <View style={[styles.card, styles.facts]}>
          <View style={styles.row}>
            <MatchFact icon="signal-cellular-3" label="Skill level" value={skillLevel} />
            <MatchFact icon="trophy-outline" label="Game type" value={gameType} />
          </View>
          <View style={styles.divider} />
          <View style={styles.row}>
            <MatchFact icon="account-check-outline" label="Players joined" value={playersJoined} />
            <MatchFact icon="account-plus-outline" label="Players needed" value={playersNeeded} />
          </View>
          <View
            style={styles.capacity}
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel="Spots filled"
            accessibilityValue={{ min: 0, max: capacity, now: playersJoined }}
          >
            {Array.from({ length: capacity }, (_, index) => (
              <View key={index} style={[styles.spot, index < playersJoined && styles.filled]} />
            ))}
          </View>
        </View>
      </View>

      <View>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          Host
        </Text>
        <View style={[styles.card, styles.row]}>
          <View
            style={styles.avatar}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <Text style={styles.initials} maxFontSizeMultiplier={1.3}>
              {getPlayerInitials(name) || '?'}
            </Text>
          </View>
          <Text style={[styles.value, styles.hostName]}>{name || 'Name not shared'}</Text>
          {hostRating ? (
            <View style={styles.ratingBadge}>
              <Text style={styles.ratingText} accessibilityLabel={`Host rating, ${hostRating}`}>
                {hostRating}
              </Text>
            </View>
          ) : (
            <Text style={styles.label}>Rating not shared</Text>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sections: { gap: 16 },
  sectionTitle: {
    color: Theme.PRIMARY,
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: 9,
  },
  card: {
    padding: 12,
    borderRadius: 18,
    backgroundColor: Theme.WARM_WHITE,
    borderColor: Theme.PRIMARY_BORDER,
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: Theme.PRIMARY,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 1,
  },
  facts: { gap: 11 },
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: Theme.PRIMARY_BORDER },
  fact: { flexBasis: 114, flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: 7 },
  icon: {
    width: 26,
    height: 28,
    borderRadius: 9,
    backgroundColor: Theme.PRIMARY_LIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: { flex: 1, gap: 3 },
  label: { color: Theme.SUB_TEXT_COLOR, fontSize: 12 },
  value: { color: Theme.PRIMARY, fontSize: 14, fontWeight: '700' },
  capacity: { flexDirection: 'row', gap: 4 },
  spot: { flex: 1, height: 5, borderRadius: 3, backgroundColor: Theme.PRIMARY_BORDER },
  filled: { backgroundColor: Theme.PRIMARY },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.PRIMARY,
  },
  initials: { color: Theme.SURFACE, fontSize: 13, fontWeight: '800' },
  hostName: { flexBasis: 90, flexGrow: 1, fontSize: 15 },
  ratingBadge: {
    maxWidth: '100%',
    backgroundColor: Theme.GOLD,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  ratingText: { fontSize: 13, fontWeight: '700', color: Theme.PRIMARY },
});
