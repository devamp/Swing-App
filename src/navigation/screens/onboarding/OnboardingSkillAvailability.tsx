import type { StaticScreenProps } from '@react-navigation/core';
import { useIsFocused, useNavigation, usePreventRemove } from '@react-navigation/native';
import { useRef, useState } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialCommunityIcons from '@react-native-vector-icons/material-design-icons/static';
import Theme from '../../../theme';
import type { ProfileSkillLevel } from '../../../types';
import type {
  OnboardingLocationParams,
  OnboardingMatchPreferencesParams,
} from './OnboardingFlowTypes';
import { TennisRatingSlider, type TennisSystem } from './TennisRatingSlider';
import { OnboardingHeader } from './OnboardingHeader';
import { RatingField } from '../../../components/RatingField';
import { parseRating } from './onboardingPreferences';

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

export function OnboardingSkillAvailability({
  route,
}: StaticScreenProps<OnboardingLocationParams>) {
  const navigation = useNavigation();
  const focused = useIsFocused();
  const [step, setStep] = useState<3 | 4 | 5>(3);
  const [skillLevel, setSkillLevel] = useState<ProfileSkillLevel | null>(null);
  const [format, setFormat] = useState<Format | null>(null);
  const [tennisSystem, setTennisSystem] = useState<TennisSystem>('USTA');
  const [tennisDrafts, setTennisDrafts] = useState({ USTA: '', UTR: '' });
  const [dupr, setDupr] = useState('');
  const lastSearchKey = useRef<string | null>(null);
  const showTennis = route.params.selectedSport !== 'Pickleball';
  const showDupr = route.params.selectedSport !== 'Tennis';
  const tennisRating = showTennis
    ? parseRating(tennisSystem, tennisDrafts[tennisSystem])
    : undefined;
  const duprRating = showDupr ? parseRating('DUPR', dupr) : undefined;
  const ready =
    !!skillLevel &&
    (step === 3 || (tennisRating !== null && duprRating !== null && (step === 4 || !!format)));

  const previousStep = () => {
    Keyboard.dismiss();
    setStep(step === 5 ? 4 : 3);
  };
  usePreventRemove(focused && step !== 3, previousStep);

  const advance = () => {
    if (!skillLevel) return;
    if (step === 3) return setStep(4);
    if (tennisRating === null || duprRating === null) return;
    Keyboard.dismiss();
    if (step === 4) return setStep(5);
    if (!format) return;

    const params: OnboardingMatchPreferencesParams = {
      ...route.params,
      skillLevel,
      playStyles: format === 'Both' ? ['Singles', 'Doubles'] : [format],
      ...(tennisRating !== undefined &&
        (tennisSystem === 'USTA' ? { ustaRating: tennisRating } : { utrRating: tennisRating })),
      ...(duprRating !== undefined && { duprRating }),
    };
    const searchKey = JSON.stringify([route.params, skillLevel, format]);
    const skipSearchDelay = searchKey === lastSearchKey.current;
    lastSearchKey.current = searchKey;
    navigation.navigate('OnboardingMatchedPlayers', { ...params, skipSearchDelay });
  };

  return (
    <SafeAreaView style={Theme.styles.appContainer}>
      <ScrollView
        key={step}
        style={Theme.styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        {step === 3 && (
          <>
            <OnboardingHeader
              step={3}
              title="What’s your skill level?"
              description="Choose the level that fits your game today."
            />
            <Options choices={levels} value={skillLevel} onSelect={setSkillLevel} />
          </>
        )}
        {step === 4 && (
          <>
            <OnboardingHeader
              step={4}
              title="Do you have a rating?"
              description="Add your current rating to your profile if you know it. It’s optional and won’t affect your matches."
              onBack={previousStep}
            />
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
        {step === 5 && (
          <>
            <OnboardingHeader
              step={5}
              title="How do you like to play?"
              description="Choose the matches you’d like to see."
              onBack={previousStep}
            />
            <Options choices={formats} value={format} onSelect={setFormat} />
          </>
        )}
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
