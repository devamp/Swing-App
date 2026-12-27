import { useIsFocused, useNavigation, usePreventRemove } from '@react-navigation/native';
import { useLayoutEffect, useRef, useState } from 'react';
import { Keyboard, ScrollView, StyleSheet, Text, View } from 'react-native';
import BrandButton from '../../../components/BrandButton';
import { SafeAreaView } from 'react-native-safe-area-context';
import { OnboardingChoice } from './OnboardingChoice';
import Theme from '../../../theme';
import type { ProfileSkillLevel } from '../../../types';
import type {
  SearchCriteria,
  SportPreference,
  OnboardingMatchPreferencesParams,
} from './OnboardingFlowTypes';
import { TennisRatingSlider, type TennisSystem } from './TennisRatingSlider';
import { OnboardingHeader } from './OnboardingHeader';
import { RatingField } from '../../../components/RatingField';
import { parseRating } from './onboardingPreferences';

import { OnboardingChooseSport } from './OnboardingChooseSport';
import { OnboardingChooseLocation } from './OnboardingChooseLocation';
import { hasCoordinates } from '../../../services/matchService/nearbyMatches';

const steps = {
  1: { title: 'What do you want to play?', description: 'Choose a sport or search for both.' },
  2: {
    title: 'Where do you want to play?',
    description:
      'Swing uses your chosen location to show the closest matches first. It stays on this device.',
  },
  3: {
    title: 'What’s your skill level?',
    description: 'Choose the level that fits your game today.',
  },
  4: {
    title: 'Do you have a rating?',
    description: 'Add your rating to your profile if you know it. It won’t affect your matches.',
  },
  5: { title: 'How do you like to play?', description: 'Choose the matches you’d like to see.' },
};
type Step = keyof typeof steps;

type Format = 'Singles' | 'Doubles' | 'Both';
const levels: Record<ProfileSkillLevel, string> = {
  Beginner: 'I’m learning the basics.',
  Intermediate: 'I can keep a rally going and play points.',
  Advanced: 'I play consistently and use strategy.',
};
const formats: Record<Format, string> = {
  Singles: 'One on one',
  Doubles: 'Two on two',
  Both: 'Show me singles and doubles matches.',
};

export function Onboarding() {
  const navigation = useNavigation();
  const focused = useIsFocused();
  const scroll = useRef<ScrollView>(null);
  const [step, setStep] = useState<Step>(1);
  const [selectedSport, setSelectedSport] = useState<SportPreference | null>(null);
  const [searchCriteria, setSearchCriteria] = useState<SearchCriteria | null>(null);
  const [locationName, setLocationName] = useState<string | null>(null);
  const [skillLevel, setSkillLevel] = useState<ProfileSkillLevel | null>(null);
  const [format, setFormat] = useState<Format | null>(null);
  const [tennisSystem, setTennisSystem] = useState<TennisSystem>('USTA');
  const [tennisDrafts, setTennisDrafts] = useState({ USTA: '', UTR: '' });
  const [dupr, setDupr] = useState('');
  const showTennis = selectedSport !== 'Pickleball';
  const showDupr = selectedSport !== 'Tennis';
  const tennisRating = showTennis
    ? parseRating(tennisSystem, tennisDrafts[tennisSystem])
    : undefined;
  const duprRating = showDupr ? parseRating('DUPR', dupr) : undefined;
  const ready = {
    1: !!selectedSport,
    2: !!searchCriteria && hasCoordinates(searchCriteria),
    3: !!skillLevel,
    4: tennisRating !== null && duprRating !== null,
    5: !!format,
  }[step];

  useLayoutEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [step]);

  const previousStep = () => {
    Keyboard.dismiss();
    if (step > 1) setStep((step - 1) as Step);
  };
  usePreventRemove(focused && step !== 1, previousStep);

  const advance = () => {
    if (!ready) return;
    Keyboard.dismiss();
    if (step < 5) return setStep((step + 1) as Step);
    if (
      !selectedSport ||
      !searchCriteria ||
      !skillLevel ||
      !format ||
      tennisRating === null ||
      duprRating === null
    )
      return;

    const params: OnboardingMatchPreferencesParams = {
      selectedSport,
      searchCriteria,
      skillLevel,
      playStyles: format === 'Both' ? ['Singles', 'Doubles'] : [format],
      ...(tennisRating !== undefined &&
        (tennisSystem === 'USTA' ? { ustaRating: tennisRating } : { utrRating: tennisRating })),
      ...(duprRating !== undefined && { duprRating }),
    };
    navigation.navigate('OnboardingMatchedPlayers', params);
  };

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView
        ref={scroll}
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <OnboardingHeader
          step={step}
          {...steps[step]}
          onBack={step === 1 ? undefined : previousStep}
        />
        {step === 1 && (
          <OnboardingChooseSport
            selectedSport={selectedSport}
            setSelectedSport={setSelectedSport}
          />
        )}
        {step === 2 && (
          <OnboardingChooseLocation
            searchCriteria={searchCriteria}
            setSearchCriteria={setSearchCriteria}
            locationName={locationName}
            setLocationName={setLocationName}
          />
        )}
        {step === 3 && <Options choices={levels} value={skillLevel} onSelect={setSkillLevel} />}
        {step === 4 && (
          <>
            {showTennis && (
              <View style={styles.tennisSection}>
                <Text style={styles.label}>Tennis rating</Text>
                <TennisRatingSlider warmSurface value={tennisSystem} onChange={setTennisSystem} />
                <RatingField
                  warmSurface
                  system={tennisSystem}
                  value={tennisDrafts[tennisSystem]}
                  onChangeText={(text) =>
                    setTennisDrafts((current) => ({ ...current, [tennisSystem]: text }))
                  }
                  invalid={tennisRating === null}
                />
              </View>
            )}
            {showDupr && (
              <RatingField
                warmSurface
                system="DUPR"
                value={dupr}
                onChangeText={setDupr}
                invalid={duprRating === null}
              />
            )}
          </>
        )}
        {step === 5 && <Options choices={formats} value={format} onSelect={setFormat} />}
        <BrandButton
          onPress={advance}
          disabled={!ready}
          label={
            step === 5
              ? 'Find Matches'
              : step === 4 && tennisRating === undefined && duprRating === undefined
                ? 'Skip for now'
                : 'Continue'
          }
        />
      </ScrollView>
    </SafeAreaView>
  );
}

function Options<T extends string>({
  choices,
  value,
  onSelect,
}: {
  choices: Record<T, string>;
  value: T | null;
  onSelect: (value: T) => void;
}) {
  return (
    <View style={styles.options}>
      {(Object.keys(choices) as T[]).map((option) => (
        <OnboardingChoice
          key={option}
          title={option}
          description={choices[option]}
          selected={value === option}
          onPress={() => onSelect(option)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Theme.IVORY },
  scroll: { width: '100%', maxWidth: 540, alignSelf: 'center' },
  content: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 30, gap: 26 },
  options: { gap: 12 },
  tennisSection: { gap: 12 },
  label: { color: Theme.PRIMARY, fontWeight: '800', fontSize: 18 },
});
