import MaterialCommunityIcons from '@react-native-vector-icons/material-design-icons/static';
import { type StaticScreenProps, useNavigation } from '@react-navigation/native';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BrandButton from '../../../components/BrandButton';
import Constants from '../../../constants';
import Theme from '../../../theme';
import type { OnboardingMatchPreferencesParams } from './OnboardingFlowTypes';

type Props = StaticScreenProps<OnboardingMatchPreferencesParams>;

export function OnboardingMatchNotFound({ route }: Props) {
  const navigation = useNavigation();
  const { searchCriteria, selectedSport, skillLevel, playStyles } = route.params;
  const area = searchCriteria.type === 'Current' ? 'your location' : searchCriteria.label;
  const sport = selectedSport === 'Both' ? 'Both sports' : selectedSport;
  const changeSearch = () => navigation.goBack();

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={changeSearch}
          style={Theme.styles.brandBackButton}
        >
          <MaterialCommunityIcons name="arrow-left" size={22} color={Theme.PRIMARY} />
        </Pressable>
        <View style={styles.message}>
          <View style={styles.icon} aria-hidden>
            <MaterialCommunityIcons name="map-search-outline" size={38} color={Theme.GOLD} />
          </View>
          <Text accessibilityRole="header" style={Theme.styles.brandTitle}>
            No matches within {Constants.NEARBY_RADIUS_MILES} miles of {area}.
          </Text>
          <Text style={styles.filters}>
            {sport} · {skillLevel} · {playStyles.join(' or ')}
          </Text>
          <Text style={styles.copy}>
            Try changing your preferences or create a profile to be ready for your next match.
          </Text>
        </View>
        <BrandButton label="Change search preferences" onPress={changeSearch} />
        <Pressable
          accessibilityRole="button"
          onPress={() => navigation.navigate('SignUp', route.params)}
          style={styles.secondary}
        >
          <Text style={styles.link}>Create my Swing profile</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Theme.IVORY },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 540,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 20,
  },
  message: { flexGrow: 1, justifyContent: 'center', paddingVertical: 36 },
  icon: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: Theme.EVERGREEN,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  filters: { marginTop: 16, color: Theme.PRIMARY, fontSize: 15, lineHeight: 22, fontWeight: '700' },
  copy: { marginTop: 12, color: Theme.SUB_TEXT_COLOR, fontSize: 16, lineHeight: 24 },
  secondary: { minHeight: 52, marginTop: 8, justifyContent: 'center', alignItems: 'center' },
  link: { fontSize: 15, fontWeight: '700', color: Theme.PRIMARY },
});
