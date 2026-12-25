import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import MaterialCommunityIcons from '@react-native-vector-icons/material-design-icons/static';
import Theme from '../../../theme';
import type { SportPreference } from './OnboardingFlowTypes';

type SportOption = {
  name: SportPreference;
  copy: string;
  image: ReturnType<typeof require>;
};

const BOTH_SPORTS_IMAGE = require('../../../../assets/both-sport.png');

const SPORTS: SportOption[] = [
  {
    name: 'Tennis',
    copy: 'Find a tennis match near you.',
    image: require('../../../../assets/tennis-court.png'),
  },
  {
    name: 'Pickleball',
    copy: 'Find a pickleball match near you.',
    image: require('../../../../assets/pickle-ball-court.png'),
  },
  { name: 'Both', copy: 'See tennis and pickleball in one search.', image: BOTH_SPORTS_IMAGE },
];

export function OnboardingChooseSport({
  selectedSport,
  setSelectedSport,
}: {
  selectedSport: SportPreference | null;
  setSelectedSport: (sport: SportPreference) => void;
}) {
  return (
    <View style={styles.cardGrid}>
      {SPORTS.map((sport) => {
        const isSelected = selectedSport === sport.name;
        return (
          <Pressable
            key={sport.name}
            accessibilityRole="radio"
            accessibilityState={{ checked: isSelected }}
            accessibilityLabel={sport.name}
            accessibilityHint={sport.copy}
            onPress={() => setSelectedSport(sport.name)}
            style={[styles.sportCard, isSelected && styles.selectedCard]}
          >
            <View style={[styles.iconFrame, isSelected && styles.selectedIconFrame]}>
              <Image source={sport.image} style={styles.sportIcon} resizeMode="contain" />
            </View>
            <View style={styles.cardText}>
              <Text style={[styles.cardTitle, isSelected && styles.selectedCardTitle]}>
                {sport.name}
              </Text>
              <Text style={[styles.cardCopy, isSelected && styles.selectedCardCopy]}>
                {sport.copy}
              </Text>
            </View>
            {isSelected ? (
              <MaterialCommunityIcons name="check-circle" size={24} color={Theme.SURFACE} />
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  cardGrid: { gap: 12 },
  sportCard: {
    minHeight: 124,
    backgroundColor: Theme.SURFACE,
    width: '100%',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Theme.SECONDARY,
    shadowColor: Theme.PRIMARY,
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 2,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  selectedCard: {
    backgroundColor: Theme.PRIMARY,
    borderColor: Theme.PRIMARY,
    borderWidth: 2,
  },
  iconFrame: {
    width: 76,
    height: 76,
    borderRadius: 16,
    backgroundColor: Theme.BACKGROUND,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedIconFrame: {
    backgroundColor: Theme.SURFACE,
    shadowColor: Theme.TEXT,
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  sportIcon: {
    width: 58,
    height: 58,
  },
  cardText: {
    flex: 1,
    gap: 5,
  },
  cardTitle: {
    color: Theme.TEXT,
    fontSize: 20,
    fontWeight: '800',
  },
  selectedCardTitle: {
    color: Theme.SURFACE,
  },
  cardCopy: {
    color: Theme.SUB_TEXT_COLOR,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '500',
  },
  selectedCardCopy: {
    color: Theme.SURFACE,
  },
});
