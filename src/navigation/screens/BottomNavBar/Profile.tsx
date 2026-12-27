import { useCallback, useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import MaterialCommunityIcons from '@react-native-vector-icons/material-design-icons/static';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
import { doc, onSnapshot } from 'firebase/firestore';
import { ActivityIndicator, Button } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SPORTS, usePlayerProfile, type UserDocument } from '../../../hooks/usePlayerProfile';
import { SwingError } from '../../../services/errorService';
import { MembershipCard } from '../../../components/MembershipCard';
import { useMyMatches } from '../../../hooks/useMyMatches';
import CourtBackground from '../../../components/CourtBackground';
import { Database } from '../../../services/firebase';
import Theme from '../../../theme';
import { usesNativeTabs } from '../../nativeTabs';
import { TabScrollContent } from '../../TabScrollContent';

export function Profile() {
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  const { authUser, userId, profileQueryKey, profileQuery, initialForm } = usePlayerProfile();
  const matches = useMyMatches(userId);
  const { width, fontScale } = useWindowDimensions();
  const largeText = width / fontScale < 305;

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
          {!!status && (
            <View style={styles.status}>
              <View style={[styles.dot, status === 'Taking a break' && styles.away]} />
              <Text style={styles.statusText}>{status}</Text>
            </View>
          )}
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
            {!sports.length && <Text style={styles.small}>No sports selected</Text>}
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
            <PreferenceItem
              label="Usual availability"
              value={availability.join(' · ') || 'Not set'}
            />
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
});
