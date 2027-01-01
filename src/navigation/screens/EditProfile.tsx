import { useCallback, useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation, usePreventRemove } from '@react-navigation/native';
import { SettingsHeader } from '../../components/SettingsHeader';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button, TextInput } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RatingField } from '../../components/RatingField';
import { TennisRatingSlider, type TennisSystem } from './onboarding/TennisRatingSlider';
import type { OnboardingMatchPreferencesParams } from './onboarding/OnboardingFlowTypes';
import { profileRatingChanges, type RatingChanges } from '../../services/ratings';
import SelectableChip from '../../components/SelectableChip';
import { useToast } from '../../components/ToastProvider';
import { SPORTS, usePlayerProfile } from '../../hooks/usePlayerProfile';
import { authService } from '../../services/authService';
import { getLocationName, requestSearchLocation } from '../../services/onboardingLocation';
import { userService } from '../../services/userService';
import { SwingBadRequestError, SwingError } from '../../services/errorService';
import Theme from '../../theme';
import type {
  PlayerProfileUpdate,
  PreferredGameType,
  ProfilePlayStyle,
  ProfileSkillLevel,
  ProfileSport,
} from '../../types';

type EditForm = PlayerProfileUpdate;

const SKILL_LEVELS: ProfileSkillLevel[] = ['Beginner', 'Intermediate', 'Advanced'];
const GAME_TYPES: PreferredGameType[] = ['Singles', 'Doubles', 'Both'];
const PLAY_STYLES: ProfilePlayStyle[] = ['Casual', 'Competitive', 'Both'];
const AVAILABILITY_OPTIONS = [
  'Weekday mornings',
  'Weekday evenings',
  'Weekend mornings',
  'Weekend afternoons',
];

const STATUSES = [
  'Available to play',
  'Looking for doubles',
  'Open to invitations',
  'Taking a break',
];

function ChoiceField<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: T[];
  value?: T;
  onChange: (value: T) => void;
}) {
  return (
    <View style={styles.formGroup}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.chipRow}>
        {options.map((option) => (
          <SelectableChip
            key={option}
            label={option}
            selected={value === option}
            onPress={() => onChange(option)}
          />
        ))}
      </View>
    </View>
  );
}

export function EditProfile() {
  const navigation = useNavigation();
  const { userId, initialForm, profileQuery, profileQueryKey } = usePlayerProfile();
  const goBack = useCallback(
    () =>
      navigation.canGoBack()
        ? navigation.goBack()
        : navigation.reset({ index: 0, routes: [{ name: 'Settings' }] }),
    [navigation],
  );
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const saveMutation = useMutation({
    mutationFn: async ({ form, ratings }: { form: EditForm; ratings: RatingChanges }) => {
      if (!userId || authService.getCurrentUser()?.uid !== userId)
        throw new SwingBadRequestError('Please sign in to save your profile.');

      await userService.updateProfile(
        userId,
        {
          ...form,
          displayName: form.displayName.trim(),
          location: form.location?.trim(),
          availabilityStatus: form.availabilityStatus?.trim(),
        },
        ratings,
      );
      await authService.updateDisplayName(form.displayName.trim()).catch((error) => {
        console.warn('Could not sync Firebase Auth display name', error);
      });
    },
    onSuccess: () => {
      showToast('Profile saved', 'Your profile has been updated.');
      void queryClient.invalidateQueries({ queryKey: profileQueryKey });
      void queryClient.invalidateQueries({ queryKey: ['loadInitialUser', userId] });
    },
    onError: (error) => SwingError.showAlert(error),
  });

  const saving = saveMutation.isPending;
  usePreventRemove(saving, () => {});
  // Wait until the in-flight save guard has been released before popping the screen.
  useEffect(() => {
    if (saveMutation.isSuccess) goBack();
  }, [saveMutation.isSuccess, goBack]);

  return (
    <SafeAreaView style={styles.screen}>
      <SettingsHeader
        title="Edit profile"
        backLabel="Back to settings"
        onBack={goBack}
        disabled={saving}
      />
      {!userId || (!profileQuery.data && profileQuery.isError) ? (
        <View style={styles.state}>
          <Text style={styles.fieldLabel}>We couldn’t load your profile</Text>
          {userId ? (
            <Button onPress={() => profileQuery.refetch()}>Retry</Button>
          ) : (
            <Text style={styles.small}>Please sign in to edit your profile.</Text>
          )}
        </View>
      ) : !profileQuery.data ? (
        <View style={styles.state}>
          <ActivityIndicator accessibilityLabel="Loading your profile" color={Theme.PRIMARY} />
        </View>
      ) : (
        <ProfileForm
          key={userId}
          initialForm={initialForm}
          preferences={profileQuery.data.onboardingPreferences}
          saving={saving}
          onSave={saveMutation.mutate}
        />
      )}
    </SafeAreaView>
  );
}

function ProfileForm({
  initialForm,
  preferences,
  saving,
  onSave,
}: {
  initialForm: EditForm;
  preferences?: OnboardingMatchPreferencesParams;
  saving: boolean;
  onSave: (update: { form: EditForm; ratings: RatingChanges }) => void;
}) {
  const [form, setForm] = useState(initialForm);
  const locationRequest = useRef(0);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');

  useEffect(
    () => () => {
      locationRequest.current++;
    },
    [],
  );

  const fillHomeCity = async () => {
    const request = ++locationRequest.current;
    const isActive = () => request === locationRequest.current;
    setLocating(true);
    setLocationError('');
    try {
      const result = await requestSearchLocation(isActive);
      if (!isActive() || result === 'cancelled') return;
      if (typeof result === 'string') {
        if (result === 'disabled') {
          setLocationError('Turn on Location Services or enter your city manually.');
        } else if (result === 'denied') {
          setLocationError(
            'Allow location access to use this feature or enter your city manually.',
          );
        } else {
          const settings = Platform.OS === 'web' ? 'your browser settings' : 'Settings for Swing';
          setLocationError(`Allow location in ${settings} or enter your city manually.`);
        }
        return;
      }
      const location = await getLocationName(result);
      if (!isActive()) return;
      if (location && location.length <= 80) {
        setForm((current) => ({ ...current, location }));
      } else {
        setLocationError('Couldn’t identify your city. Enter it manually.');
      }
    } catch {
      if (isActive()) setLocationError('Couldn’t get your location. Try again or enter your city.');
    } finally {
      if (isActive()) setLocating(false);
    }
  };
  const selectedSports = SPORTS.filter((sport) => Boolean(form.sports?.[sport]));
  const [saved] = useState(preferences);
  const [tennis, setTennis] = useState<TennisSystem>(
    saved?.ustaRating == null && saved?.utrRating != null ? 'UTR' : 'USTA',
  );
  const [drafts, setDrafts] = useState(() => ({
    USTA: saved?.ustaRating?.toString() ?? '',
    UTR: saved?.utrRating?.toString() ?? '',
    DUPR: saved?.duprRating?.toString() ?? '',
  }));
  const ratings = profileRatingChanges(saved, drafts, tennis, form.sports);
  const canSave = Boolean(
    form.displayName.trim() &&
    selectedSports.length &&
    !ratings.invalidTennis &&
    !ratings.invalidPickleball,
  );

  const toggleSport = (sport: ProfileSport) => {
    setForm((current) => {
      const sports = { ...current.sports };
      if (sports[sport]) delete sports[sport];
      else sports[sport] = 'Beginner';
      return { ...current, sports };
    });
  };

  const toggleAvailability = (availability: string) => {
    setForm((current) => {
      const currentAvailability = current.typicalAvailability || [];
      return {
        ...current,
        typicalAvailability: currentAvailability.includes(availability)
          ? currentAvailability.filter((item) => item !== availability)
          : [...currentAvailability, availability],
      };
    });
  };

  return (
    <KeyboardAvoidingView
      style={styles.form}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.formContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <TextInput
          mode="outlined"
          label="Display name *"
          value={form.displayName}
          onChangeText={(displayName) => setForm((current) => ({ ...current, displayName }))}
          error={!form.displayName.trim()}
          disabled={saving}
          maxLength={60}
        />
        {!form.displayName.trim() ? (
          <Text style={styles.errorText}>Display name is required.</Text>
        ) : null}

        <TextInput
          mode="outlined"
          label="Home city or general area"
          value={form.location}
          onChangeText={(location) => {
            // Manual edits take precedence over a pending location lookup.
            locationRequest.current++;
            setLocating(false);
            setLocationError('');
            setForm((current) => ({ ...current, location }));
          }}
          right={
            <TextInput.Icon
              icon="crosshairs-gps"
              accessibilityLabel={locating ? 'Finding your city' : 'Use current location'}
              forceTextInputFocus={false}
              loading={locating}
              disabled={saving || locating}
              onPress={fillHomeCity}
            />
          }
          disabled={saving}
          maxLength={80}
        />
        {locationError ? (
          <Text accessibilityRole="alert" style={styles.errorText}>
            {locationError}
          </Text>
        ) : null}

        <Text style={styles.fieldLabel}>Sports played *</Text>
        <View style={styles.chipRow}>
          {SPORTS.map((sport) => (
            <SelectableChip
              key={sport}
              label={sport}
              icon={sport === 'Tennis' ? 'tennis' : 'table-tennis'}
              selected={selectedSports.includes(sport)}
              onPress={() => toggleSport(sport)}
            />
          ))}
        </View>
        {!selectedSports.length ? (
          <Text style={styles.errorText}>Select at least one sport.</Text>
        ) : null}

        {selectedSports.map((sport) => (
          <View key={sport} style={styles.formGroup}>
            <Text style={styles.fieldLabel}>{sport} skill level *</Text>
            <View style={styles.chipRow}>
              {SKILL_LEVELS.map((level) => (
                <SelectableChip
                  key={level}
                  label={level}
                  selected={form.sports?.[sport] === level}
                  onPress={() =>
                    setForm((current) => ({
                      ...current,
                      sports: { ...current.sports, [sport]: level },
                    }))
                  }
                />
              ))}
            </View>
            <Text style={styles.fieldLabel}>{sport} rating (optional)</Text>
            {sport === 'Tennis' ? (
              <>
                <TennisRatingSlider value={tennis} onChange={setTennis} />
                <RatingField
                  system={tennis}
                  value={drafts[tennis]}
                  invalid={ratings.invalidTennis && !ratings.needsTennisValue}
                  disabled={saving}
                  onChangeText={(text) => setDrafts((current) => ({ ...current, [tennis]: text }))}
                />
                {ratings.needsTennisValue && (
                  <Text style={styles.errorText}>
                    Enter your {tennis} rating or switch back to keep your current rating.
                  </Text>
                )}
              </>
            ) : (
              <RatingField
                system="DUPR"
                value={drafts.DUPR}
                invalid={ratings.invalidPickleball}
                disabled={saving}
                onChangeText={(text) => setDrafts((current) => ({ ...current, DUPR: text }))}
              />
            )}
          </View>
        ))}
        {selectedSports.length > 0 && (
          <Text style={styles.small}>
            Clear a saved rating to remove it. Changes won’t affect ratings already shared on
            matches.
          </Text>
        )}

        <ChoiceField
          label="Preferred game type"
          options={GAME_TYPES}
          value={form.preferredGameType}
          onChange={(preferredGameType) =>
            setForm((current) => ({ ...current, preferredGameType }))
          }
        />
        <ChoiceField
          label="Play style"
          options={PLAY_STYLES}
          value={form.playStyle}
          onChange={(playStyle) => setForm((current) => ({ ...current, playStyle }))}
        />
        <View style={styles.formGroup}>
          <Text style={styles.fieldLabel}>Typical availability</Text>
          <View style={styles.chipRow}>
            {AVAILABILITY_OPTIONS.map((option) => (
              <SelectableChip
                key={option}
                label={option}
                selected={form.typicalAvailability?.includes(option) || false}
                onPress={() => toggleAvailability(option)}
              />
            ))}
          </View>
        </View>
        <TextInput
          mode="outlined"
          label="Availability status (optional)"
          placeholder="Open to games this weekend"
          value={form.availabilityStatus}
          onChangeText={(availabilityStatus) =>
            setForm((current) => ({ ...current, availabilityStatus }))
          }
          disabled={saving}
          maxLength={60}
        />
        <View style={styles.chipRow}>
          {STATUSES.map((status) => (
            <SelectableChip
              key={status}
              label={status}
              selected={form.availabilityStatus === status}
              onPress={() =>
                setForm((current) => ({
                  ...current,
                  availabilityStatus: current.availabilityStatus === status ? '' : status,
                }))
              }
            />
          ))}
        </View>
        <Button
          mode="contained"
          icon="content-save-outline"
          onPress={() => onSave({ form, ratings: ratings.changes })}
          disabled={!canSave || saving || locating}
          loading={saving}
          buttonColor={Theme.PRIMARY}
          style={styles.saveButton}
          contentStyle={styles.saveButtonContent}
        >
          {saving ? 'Saving…' : 'Save profile'}
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  small: { color: '#5A6D65', fontSize: 13, lineHeight: 19 },
  screen: { flex: 1, backgroundColor: '#F8F6EF' },
  form: { flex: 1 },
  state: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  formContent: { padding: 20, paddingBottom: 40, gap: 14 },
  formGroup: { gap: 9 },
  fieldLabel: { color: Theme.TEXT, fontSize: 15, fontWeight: '800' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  errorText: { color: '#B42318', fontSize: 12, lineHeight: 17 },
  saveButton: { marginTop: 8, borderRadius: 14 },
  saveButtonContent: { minHeight: 52 },
});
