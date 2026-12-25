import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import MaterialCommunityIcons from '@react-native-vector-icons/material-design-icons/static';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { doc, onSnapshot, type Timestamp } from 'firebase/firestore';
import { ActivityIndicator, Button, TextInput } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RatingField } from '../../../components/RatingField';
import { TennisRatingSlider, type TennisSystem } from '../onboarding/TennisRatingSlider';
import { profileRatingChanges, type RatingChanges } from '../../../services/ratings';
import SelectableChip from '../../../components/SelectableChip';
import { MembershipCard } from '../../../components/MembershipCard';
import { useMyMatches } from '../../../hooks/useMyMatches';
import CourtBackground from '../../../components/CourtBackground';
import { useToast } from '../../../components/ToastProvider';
import { authService } from '../../../services/authService';
import type {
  PlayerProfile,
  PlayerProfileUpdate,
  PreferredGameType,
  ProfilePlayStyle,
  ProfileSkillLevel,
  ProfileSport,
} from '../../../types';
import { userService } from '../../../services/userService';
import { Database } from '../../../services/firebase';
import Theme from '../../../theme';
import { usesNativeTabs } from '../../nativeTabs';
import { TabScrollContent } from '../../TabScrollContent';
import { OnboardingMatchPreferencesParams } from '../onboarding/OnboardingFlowTypes';
import {
  SwingBadRequestError,
  SwingError,
  SwingNotFoundError,
} from '../../../services/errorService';

type UserDocument = {
  username?: string;
  createdAt?: Timestamp;
  onboardingPreferences?: OnboardingMatchPreferencesParams;
  profile?: PlayerProfile;
};

type EditForm = PlayerProfileUpdate;

const SKILL_LEVELS: ProfileSkillLevel[] = ['Beginner', 'Intermediate', 'Advanced'];
const SPORTS: ProfileSport[] = ['Tennis', 'Pickleball'];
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

function normalizeSkillLevel(value?: string): ProfileSkillLevel | undefined {
  if (value === 'Intermediate' || value === 'Advanced' || value === 'Beginner') return value;
  if (value === 'Competitive') return 'Advanced';
  if (value === 'Casual') return 'Beginner';
  return undefined;
}

function getLegacySports(preferences?: OnboardingMatchPreferencesParams) {
  const sports: Partial<Record<ProfileSport, ProfileSkillLevel>> = {};
  if (!preferences) return sports;

  const skill = normalizeSkillLevel(preferences.skillLevel);
  if (!skill) return sports;
  if (preferences.selectedSport === 'Tennis' || preferences.selectedSport === 'Both') {
    sports.Tennis = skill;
  }
  if (preferences.selectedSport === 'Pickleball' || preferences.selectedSport === 'Both') {
    sports.Pickleball = skill;
  }
  return sports;
}

function getLegacyGameType(preferences?: OnboardingMatchPreferencesParams): PreferredGameType {
  const singles = preferences?.playStyles?.includes('Singles');
  const doubles = preferences?.playStyles?.includes('Doubles');
  if (singles && doubles) return 'Both';
  if (doubles) return 'Doubles';
  return 'Singles';
}

function getInitialForm(user: UserDocument, authDisplayName?: string | null): EditForm {
  return {
    displayName: user.username || authDisplayName || '',
    location: user.profile?.location || '',
    availabilityStatus: user.profile?.availabilityStatus || '',
    sports: user.profile?.sports || getLegacySports(user.onboardingPreferences),
    preferredGameType:
      user.profile?.preferredGameType || getLegacyGameType(user.onboardingPreferences),
    playStyle: user.profile?.playStyle || 'Casual',
    typicalAvailability:
      user.profile?.typicalAvailability || user.onboardingPreferences?.availability || [],
  };
}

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

function EditProfileModal({
  visible,
  initialForm,
  preferences,
  saving,
  onClose,
  onSave,
}: {
  visible: boolean;
  initialForm: EditForm;
  preferences?: OnboardingMatchPreferencesParams;
  saving: boolean;
  onClose: () => void;
  onSave: (form: EditForm, ratings: RatingChanges) => void;
}) {
  const [form, setForm] = useState(initialForm);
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
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.modalSafeArea}>
        <KeyboardAvoidingView
          style={styles.modalSafeArea}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalHeader}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close edit profile"
              disabled={saving}
              onPress={onClose}
              style={styles.iconButton}
            >
              <MaterialCommunityIcons name="close" size={26} color={Theme.TEXT} />
            </Pressable>
            <Text style={styles.modalTitle}>Edit Profile</Text>
            <View style={styles.iconButton} />
          </View>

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
              onChangeText={(location) => setForm((current) => ({ ...current, location }))}
              disabled={saving}
              maxLength={80}
            />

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
                      onChangeText={(text) =>
                        setDrafts((current) => ({ ...current, [tennis]: text }))
                      }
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
              onPress={() => onSave(form, ratings.changes)}
              disabled={!canSave || saving}
              loading={saving}
              buttonColor={Theme.PRIMARY}
              style={styles.saveButton}
              contentStyle={styles.saveButtonContent}
            >
              {saving ? 'Saving…' : 'Save profile'}
            </Button>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

export function Profile() {
  const { showToast } = useToast();
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  const authUser = authService.getCurrentUser();
  const userId = authUser?.uid;
  const profileQueryKey = useMemo(() => ['profile', userId] as const, [userId]);
  const [editVisible, setEditVisible] = useState(false);
  const matches = useMyMatches(userId);
  const { width, fontScale } = useWindowDimensions();
  const largeText = width / fontScale < 305;

  const profileQuery = useQuery({
    queryKey: profileQueryKey,
    enabled: Boolean(userId),
    queryFn: async () => {
      if (!userId) throw new SwingBadRequestError('Please sign in to view your profile.');
      const loadedUser = await userService.getUserById(userId);
      if (!loadedUser) throw new SwingNotFoundError('Your profile could not be found.');
      return loadedUser as UserDocument;
    },
  });

  useFocusEffect(
    useCallback(() => {
      if (userId) void profileQuery.refetch();
    }, [profileQuery.refetch, userId]),
  );

  useEffect(() => {
    if (!userId) return;

    return onSnapshot(
      doc(Database, 'Users', userId),
      (snapshot) => {
        if (snapshot.exists()) {
          queryClient.setQueryData<UserDocument>(profileQueryKey, snapshot.data() as UserDocument);
        } else {
          void profileQuery.refetch();
        }
      },
      (error) => console.warn('Could not sync profile changes', error),
    );
  }, [profileQuery.refetch, profileQueryKey, queryClient, userId]);

  const user = profileQuery.data;
  const initialForm = useMemo(
    () => getInitialForm(user || {}, authUser?.displayName),
    [authUser?.displayName, user],
  );

  const saveMutation = useMutation({
    mutationFn: async ({ form, ratings }: { form: EditForm; ratings: RatingChanges }) => {
      if (!authUser?.uid) throw new SwingBadRequestError('Please sign in to save your profile.');

      await userService.updateProfile(
        authUser.uid,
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
    onSuccess: async () => {
      setEditVisible(false);
      showToast('Profile saved', 'Your profile has been updated.');
      await Promise.all([
        profileQuery.refetch(),
        queryClient.invalidateQueries({ queryKey: ['loadInitialUser', userId] }),
      ]);
    },
    onError: (error) => SwingError.showAlert(error),
  });

  if (!authUser || profileQuery.isError) {
    return (
      <SafeAreaView style={styles.stateContainer}>
        <CourtBackground />
        <MaterialCommunityIcons name="account-alert-outline" size={48} color={Theme.PRIMARY} />
        <Text style={styles.stateTitle}>We couldn’t load your profile</Text>
        <Text style={styles.stateCopy}>{SwingError.parse(profileQuery.error).message}</Text>
        <Button mode="contained" onPress={() => profileQuery.refetch()} buttonColor={Theme.PRIMARY}>
          Retry
        </Button>
      </SafeAreaView>
    );
  }

  if (profileQuery.isLoading || !user) {
    return (
      <SafeAreaView style={styles.stateContainer}>
        <CourtBackground />
        <ActivityIndicator size="large" color={Theme.PRIMARY} />
        <Text style={styles.stateCopy}>Loading your profile…</Text>
      </SafeAreaView>
    );
  }

  const name = initialForm.displayName || 'Swing Player';
  const sports = SPORTS.filter((sport) => Boolean(initialForm.sports?.[sport]));
  const availability = initialForm.typicalAvailability || [];
  const status = initialForm.availabilityStatus;
  const createdAt =
    user.createdAt?.toDate?.() ??
    (authUser.metadata.creationTime ? new Date(authUser.metadata.creationTime) : undefined);
  const { joined, hosted } = matches.pastRecord;
  const ratings = user.onboardingPreferences;
  const sportRatings = {
    Tennis: [
      typeof ratings?.ustaRating === 'number' && 'NTRP ' + ratings.ustaRating.toFixed(1),
      typeof ratings?.utrRating === 'number' && 'UTR ' + ratings.utrRating.toFixed(2),
    ]
      .filter(Boolean)
      .join(' · '),
    Pickleball:
      typeof ratings?.duprRating === 'number' ? 'DUPR ' + ratings.duprRating.toFixed(3) : '',
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <TabScrollContent>
        <ScrollView
          contentInsetAdjustmentBehavior={usesNativeTabs ? 'automatic' : 'never'}
          style={styles.scrollView}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.row, styles.header]}>
            <View style={styles.flex}>
              <Text numberOfLines={1} adjustsFontSizeToFit style={styles.eyebrow}>
                YOUR COURTSIDE CLUB
              </Text>
              <Text
                accessibilityRole="header"
                numberOfLines={1}
                adjustsFontSizeToFit
                style={styles.title}
              >
                My Profile
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open settings"
              style={({ pressed }) => [styles.gear, pressed && styles.pressed]}
              onPress={() => navigation.navigate('Settings')}
            >
              <MaterialCommunityIcons name="cog-outline" size={23} color={Theme.PRIMARY} />
            </Pressable>
          </View>
          <MembershipCard
            name={name}
            sports={sports}
            location={initialForm.location}
            photo={authUser.photoURL}
            createdAt={createdAt}
          />
          <View style={[styles.row, largeText && styles.stacked]}>
            <View style={[!largeText && styles.flex, styles.status]}>
              {!!status && (
                <>
                  <View style={[styles.dot, status === 'Taking a break' && styles.away]} />
                  <Text style={styles.statusText}>{status}</Text>
                </>
              )}
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => setEditVisible(true)}
              style={({ pressed }) => [styles.edit, pressed && styles.pressed]}
            >
              <MaterialCommunityIcons name="pencil-outline" size={16} color={Theme.PRIMARY} />
              <Text style={styles.link}>Edit profile</Text>
            </Pressable>
          </View>

          <SectionHeading label="YOUR GAME" />
          <View style={styles.panel}>
            {sports.map((sport) => (
              <View style={[styles.sport, largeText && styles.stacked]} key={sport}>
                <View style={styles.icon}>
                  <MaterialCommunityIcons
                    name={sport === 'Tennis' ? 'tennis' : 'table-tennis'}
                    size={24}
                    color={Theme.PRIMARY}
                    accessible={false}
                  />
                </View>
                <View style={!largeText && styles.flex}>
                  <Text style={styles.sportName}>{sport}</Text>
                  {!!sportRatings[sport] && <Text style={styles.small}>{sportRatings[sport]}</Text>}
                </View>
                <Text style={[styles.level, largeText && { maxWidth: '100%' }]}>
                  {initialForm.sports?.[sport]}
                </Text>
              </View>
            ))}
            {!sports.length && <Button onPress={() => setEditVisible(true)}>Add a sport</Button>}
            <View style={[styles.preferences, largeText && styles.stacked]}>
              <PreferenceItem
                label="Preferred format"
                value={
                  initialForm.preferredGameType === 'Both'
                    ? 'Singles & doubles'
                    : initialForm.preferredGameType
                }
              />
              <PreferenceItem
                label="Play style"
                value={
                  initialForm.playStyle === 'Both' ? 'Casual & competitive' : initialForm.playStyle
                }
              />
            </View>
            {availability.length ? (
              <PreferenceItem label="Usual availability" value={availability.join(' · ')} />
            ) : (
              <Pressable
                accessibilityRole="button"
                style={styles.edit}
                onPress={() => setEditVisible(true)}
              >
                <Text style={styles.link}>Set availability</Text>
              </Pressable>
            )}
          </View>
          <SectionHeading label="YOUR CLUB RECORD" />
          <View style={styles.panel}>
            {matches.isLoading ? (
              <ActivityIndicator color={Theme.PRIMARY} />
            ) : matches.isError ? (
              <>
                <Text style={styles.small}>Your match record is unavailable.</Text>
                <Button onPress={() => void matches.refetch()}>Retry</Button>
              </>
            ) : (
              <View style={styles.record}>
                <Stat label="Past matches" count={joined + hosted} />
                <Stat label="Joined" count={joined} />
                <Stat label="Hosted" count={hosted} />
              </View>
            )}
          </View>
        </ScrollView>
      </TabScrollContent>

      {editVisible ? (
        <EditProfileModal
          visible={editVisible}
          initialForm={initialForm}
          preferences={ratings}
          saving={saveMutation.isPending}
          onClose={() => !saveMutation.isPending && setEditVisible(false)}
          onSave={(form, changes) => saveMutation.mutate({ form, ratings: changes })}
        />
      ) : null}
    </SafeAreaView>
  );
}

function SectionHeading({ label }: { label: string }) {
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.eyebrow}>
        {label}
      </Text>
    </View>
  );
}

function PreferenceItem({ label, value }: { label: string; value?: string }) {
  return (
    <View style={styles.preference}>
      <Text style={styles.small}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

function Stat({ label, count }: { label: string; count: number }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.count}>{count}</Text>
      <Text style={[styles.small, styles.center]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F8F6EF' },
  scrollView: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 40, gap: 12 },
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  header: { marginBottom: 8 },
  stacked: { flexDirection: 'column', alignItems: 'flex-start' },
  gear: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E4EDDC',
  },
  eyebrow: { color: '#607570', fontSize: 10, fontWeight: '700', letterSpacing: 1.8 },
  title: {
    fontWeight: '700',
    fontSize: 25,
    lineHeight: 31,
    letterSpacing: -0.8,
    color: Theme.PRIMARY,
    marginTop: 5,
  },
  section: { marginTop: 14 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { height: 8, width: 8, borderRadius: 4, backgroundColor: '#388157' },
  away: { backgroundColor: '#978457' },
  statusText: { fontSize: 14, color: Theme.PRIMARY, fontWeight: '600', flexShrink: 1 },
  edit: { flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: 6 },
  link: { color: Theme.PRIMARY, fontSize: 14, fontWeight: '600' },
  pressed: { opacity: 0.6 },
  panel: {
    backgroundColor: '#FFFEFA',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E4E3D8',
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  sport: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderBottomColor: '#E4E3D8',
    borderBottomWidth: 1,
    paddingVertical: 12,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Theme.PRIMARY_LIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sportName: { fontSize: 16, color: Theme.PRIMARY, fontWeight: '600' },
  level: { color: Theme.PRIMARY, fontSize: 14, maxWidth: '42%' },
  small: { color: '#5A6D65', fontSize: 13, lineHeight: 19 },
  preferences: { flexDirection: 'row', gap: 12, paddingTop: 8 },
  preference: { flexGrow: 1, flexBasis: 'auto', flexShrink: 1, gap: 4, paddingVertical: 9 },
  value: { fontSize: 15, lineHeight: 21, color: Theme.PRIMARY, fontWeight: '500' },
  record: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 10 },
  stat: { flex: 1, alignItems: 'center' },
  count: { fontSize: 26, fontWeight: '700', marginBottom: 4, color: Theme.PRIMARY },
  center: { textAlign: 'center' },
  stateContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    padding: 28,
    backgroundColor: Theme.BACKGROUND,
  },
  stateTitle: { color: Theme.TEXT, fontSize: 20, fontWeight: '800', textAlign: 'center' },
  stateCopy: { color: Theme.SUB_TEXT_COLOR, fontSize: 15, lineHeight: 21, textAlign: 'center' },
  modalSafeArea: { flex: 1, backgroundColor: Theme.BACKGROUND },
  modalHeader: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Theme.PRIMARY_BORDER,
    backgroundColor: Theme.SURFACE,
  },
  modalTitle: { color: Theme.TEXT, fontSize: 18, fontWeight: '800' },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  formContent: { padding: 20, paddingBottom: 40, gap: 14 },
  formGroup: { gap: 9 },
  fieldLabel: { color: Theme.TEXT, fontSize: 15, fontWeight: '800' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  errorText: { color: '#B42318', fontSize: 12, lineHeight: 17 },
  saveButton: { marginTop: 8, borderRadius: 14 },
  saveButtonContent: { minHeight: 52 },
});
