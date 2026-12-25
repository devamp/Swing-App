import { useIsFocused, useNavigation, usePreventRemove } from '@react-navigation/native';
import { useLayoutEffect, useRef, useState } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialCommunityIcons from '@react-native-vector-icons/material-design-icons/static';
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
    description:
      'Add your current rating to your profile if you know it. It’s optional and won’t affect your matches.',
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
  const lastSearchKey = useRef<string | null>(null);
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
    const searchKey = JSON.stringify([selectedSport, searchCriteria, skillLevel, format]);
    const skipSearchDelay = searchKey === lastSearchKey.current;
    lastSearchKey.current = searchKey;
    navigation.navigate('OnboardingMatchedPlayers', { ...params, skipSearchDelay });
  };

  return (
    <SafeAreaView style={Theme.styles.appContainer}>
      <ScrollView
        ref={scroll}
        style={Theme.styles.scrollView}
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
                <TennisRatingSlider value={tennisSystem} onChange={setTennisSystem} />
                <RatingField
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
                system="DUPR"
                value={dupr}
                onChangeText={setDupr}
                invalid={duprRating === null}
              />
            )}
          </>
        )}
        {step === 5 && <Options choices={formats} value={format} onSelect={setFormat} />}
        <Button
          mode="contained"
          icon={step === 5 ? 'account-search-outline' : 'chevron-right'}
          buttonColor={Theme.PRIMARY}
          textColor={Theme.SURFACE}
          style={styles.button}
          contentStyle={[styles.buttonContent, step !== 5 && styles.reverse]}
          labelStyle={styles.buttonText}
          onPress={advance}
          disabled={!ready}
        >
          {step === 5
            ? 'Find Matches'
            : step === 4 && tennisRating === undefined && duprRating === undefined
              ? 'Skip for now'
              : 'Continue'}
        </Button>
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
      {(Object.keys(choices) as T[]).map((option) => {
        const selected = value === option;
        return (
          <Pressable
            key={option}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            onPress={() => onSelect(option)}
            style={[styles.option, selected && styles.selected]}
          >
            <View style={styles.copy}>
              <Text style={[styles.label, selected && styles.light]}>{option}</Text>
              <Text style={[styles.hint, selected && styles.light]}>{choices[option]}</Text>
            </View>
            <MaterialCommunityIcons
              name={selected ? 'check-circle' : 'circle-outline'}
              size={24}
              color={selected ? Theme.SURFACE : Theme.SECONDARY}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 30, gap: 22 },
  options: { gap: 12 },
  tennisSection: { gap: 12 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Theme.SURFACE,
    borderWidth: 1,
    borderColor: Theme.SECONDARY,
    borderRadius: 18,
    padding: 18,
  },
  selected: { backgroundColor: Theme.PRIMARY, borderColor: Theme.PRIMARY },
  copy: { flexGrow: 1, flexShrink: 1, gap: 5 },
  label: { color: Theme.PRIMARY, fontWeight: '800', fontSize: 18 },
  hint: { color: Theme.SUB_TEXT_COLOR, fontSize: 14, lineHeight: 20 },
  light: { color: Theme.SURFACE },
  button: { borderRadius: 16 },
  buttonContent: { minHeight: 52 },
  reverse: { flexDirection: 'row-reverse' },
  buttonText: { fontSize: 16, fontWeight: '800' },
});
