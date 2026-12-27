import { Image, StyleSheet, View } from 'react-native';
import Theme from '../../../theme';
import { OnboardingChoice } from './OnboardingChoice';
import type { SportPreference } from './OnboardingFlowTypes';

const SPORTS = [
  { name: 'Tennis', image: require('../../../../assets/tennis-court.png') },
  { name: 'Pickleball', image: require('../../../../assets/pickle-ball-court.png') },
  { name: 'Both', image: require('../../../../assets/both-sport.png') },
] as const;

export function OnboardingChooseSport({
  selectedSport,
  setSelectedSport,
}: {
  selectedSport: SportPreference | null;
  setSelectedSport: (sport: SportPreference) => void;
}) {
  return (
    <View style={styles.options}>
      {SPORTS.map(({ name, image }) => (
        <OnboardingChoice
          key={name}
          title={name === 'Both' ? 'Both sports' : name}
          selected={selectedSport === name}
          onPress={() => setSelectedSport(name)}
          leading={
            <View style={styles.iconFrame}>
              <Image
                source={image}
                style={styles.sportIcon}
                resizeMode="contain"
                accessible={false}
              />
            </View>
          }
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  options: { gap: 12 },
  iconFrame: {
    width: 64,
    height: 64,
    borderRadius: 16,
    backgroundColor: Theme.IVORY,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sportIcon: { width: 52, height: 52 },
});
