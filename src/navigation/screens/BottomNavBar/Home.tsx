import { useCallback, useState } from 'react';
import * as Location from 'expo-location';
import {
  selectNearbyMatches,
  type SearchCenter,
} from '../../../services/matchService/nearbyMatches';
import MaterialCommunityIcons from '@react-native-vector-icons/material-design-icons/static';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { ActivityIndicator, Button } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { UpcomingMatchCard } from '../../../components/MatchCards';
import NearbyMatchCard from '../../../components/NearbyMatchCard';
import HomeHeader from '../../../components/HomeHeader';
import { matchService } from '../../../services';
import { authService } from '../../../services/authService';
import { useHomeHero } from '../../../hooks/useHomeHero';
import { useSearchCenter } from '../../../hooks/useSearchCenter';
import { userService } from '../../../services/userService';
import Theme from '../../../theme';
import { usesNativeTabs } from '../../nativeTabs';
import { TabScrollContent } from '../../TabScrollContent';
import type { User } from '../../../types';

function DashboardSection({
  title,
  headerAction,
  children,
}: {
  title: string;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>
          {title}
        </Text>
        {headerAction}
      </View>
      {children}
    </View>
  );
}

function NoUpcomingMatch({
  onFindMatch,
  onCreateMatch,
}: {
  onFindMatch: () => void;
  onCreateMatch: () => void;
}) {
  const { fontScale, width } = useWindowDimensions();
  return (
    <View style={styles.emptyMatchCard}>
      <View style={styles.emptyMatchIcon}>
        <MaterialCommunityIcons name="calendar-blank-outline" size={27} color={Theme.PRIMARY} />
      </View>
      <Text style={styles.emptyMatchTitle}>Ready to play?</Text>
      <Text style={styles.emptyMatchMessage}>Find a match nearby or create your own.</Text>
      <View
        style={[
          styles.emptyMatchActions,
          (fontScale > 1.3 || width < 360) && styles.stackedActions,
        ]}
      >
        <Button
          compact
          mode="outlined"
          icon="map-search-outline"
          onPress={onFindMatch}
          textColor={Theme.PRIMARY}
          contentStyle={styles.actionContent}
          style={styles.emptyOutlinedButton}
        >
          Find a match
        </Button>
        <Button
          compact
          mode="contained"
          icon="plus"
          onPress={onCreateMatch}
          buttonColor={Theme.PRIMARY}
          textColor={Theme.SURFACE}
          contentStyle={styles.actionContent}
          style={styles.emptyContainedButton}
        >
          Create Match
        </Button>
      </View>
    </View>
  );
}

export function Home() {
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  const { fontScale, width } = useWindowDimensions();
  const stacked = width / fontScale < 350;
  const [locationOverride, setLocationOverride] = useState<SearchCenter | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [permissionBlocked, setPermissionBlocked] = useState(false);
  const authUser = authService.getCurrentUser();
  const currentUserId = authUser?.uid;
  const heroId = useHomeHero(currentUserId);

  const { data: user, isLoading: isUserLoading } = useQuery({
    queryKey: ['loadInitialUser', currentUserId],
    queryFn: () => userService.getUserById(currentUserId!),
    enabled: Boolean(currentUserId),
  });

  const {
    data: savedCenter,
    isLoading: loadingCenter,
    isError: centerError,
    refetch: retryCenter,
  } = useSearchCenter(currentUserId);
  const center = locationOverride ?? savedCenter;
  const isDiscoveryEnabled = Boolean(currentUserId && center);
  const {
    data: discoverableMatches = [],
    isLoading: areNearbyMatchesLoading,
    isError: areNearbyMatchesError,
    refetch: refetchNearbyMatches,
  } = useQuery({
    queryKey: ['dashboardDiscovery', currentUserId],
    queryFn: () => matchService.getDiscoverableMatches(),
    enabled: isDiscoveryEnabled,
  });

  useFocusEffect(
    useCallback(() => {
      if (!isDiscoveryEnabled) return;

      void refetchNearbyMatches();
      return matchService.subscribeToDiscoverableMatchChanges(
        () => {
          // Invalidate instead of writing snapshots over an in-flight query result.
          void queryClient.invalidateQueries({
            queryKey: ['dashboardDiscovery', currentUserId],
            exact: true,
          });
        },
        (error) => {
          console.warn('Could not sync nearby match changes', error);
          void refetchNearbyMatches();
        },
      );
    }, [currentUserId, isDiscoveryEnabled, queryClient, refetchNearbyMatches]),
  );

  const nearbyMatches =
    center && currentUserId
      ? selectNearbyMatches(discoverableMatches, center, currentUserId).slice(0, 3)
      : [];

  const useCurrentLocation = async () => {
    setLocating(true);
    setLocationError('');
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      setPermissionBlocked(!permission.canAskAgain && !permission.granted);
      if (!permission.granted) {
        setLocationError('Allow location access to search for matches near you.');
        return;
      }
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setLocationOverride({ ...location.coords, label: 'Current location' });
    } catch {
      setLocationError('Couldn’t get your location. Check location services and try again.');
    } finally {
      setLocating(false);
    }
  };

  const {
    data: upcomingMatch,
    isLoading: isUpcomingMatchLoading,
    isError: isUpcomingMatchError,
    refetch: refetchUpcomingMatch,
  } = useQuery({
    queryKey: ['upcomingMatch', currentUserId],
    queryFn: () => matchService.getUpcomingMatchForUser(currentUserId!),
    enabled: Boolean(currentUserId),
  });

  const userName = (user as User | null)?.username || authUser?.displayName || 'Player';

  const openMatchDetails = (matchId: string) => {
    navigation.navigate('MatchDetail', { matchId });
  };
  const openPlayMap = () =>
    navigation.navigate('Home', { screen: 'FindMatches', params: { browse: 'explore' } });
  const openJoinableMatches = () =>
    navigation.navigate('Home', { screen: 'FindMatches', params: { browse: 'join' } });
  const openCreateMatch = () => navigation.navigate('CreateMatch');

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      {isUserLoading ? (
        <ActivityIndicator style={styles.scrollView} color={Theme.PRIMARY} />
      ) : (
        <TabScrollContent>
          <ScrollView
            contentInsetAdjustmentBehavior={usesNativeTabs ? 'automatic' : 'never'}
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <HomeHeader
              heroId={heroId}
              userName={userName}
              onOpenProfile={() => navigation.navigate('Home', { screen: 'Profile' })}
              onFindMatch={openPlayMap}
              onCreateMatch={openCreateMatch}
              onJoinMatch={openJoinableMatches}
            />

            <DashboardSection title="UPCOMING MATCH">
              {isUpcomingMatchLoading ? (
                <View style={styles.sectionLoader}>
                  <ActivityIndicator color={Theme.PRIMARY} />
                </View>
              ) : isUpcomingMatchError ? (
                <View style={styles.loadError}>
                  <Text style={styles.loadErrorText}>Couldn’t load your upcoming match.</Text>
                  <Button compact mode="text" onPress={() => refetchUpcomingMatch()}>
                    Try again
                  </Button>
                </View>
              ) : upcomingMatch ? (
                <UpcomingMatchCard
                  dashboard
                  match={upcomingMatch}
                  onPress={() => openMatchDetails(upcomingMatch.id)}
                />
              ) : (
                <NoUpcomingMatch onFindMatch={openPlayMap} onCreateMatch={openCreateMatch} />
              )}
            </DashboardSection>

            <DashboardSection title="QUICK ACTIONS">
              <View style={[styles.quickActionsMenu, stacked && styles.stackedActions]}>
                {(
                  [
                    ['Create Match', 'plus', openCreateMatch],
                    ['My Matches', 'calendar-outline', () => navigation.navigate('MyMatches')],
                    ['Explore Map', 'map-search-outline', openPlayMap],
                  ] as const
                ).map(([label, icon, onPress]) => (
                  <Pressable
                    key={label}
                    accessibilityRole="button"
                    onPress={onPress}
                    style={({ pressed }) => [
                      styles.quickActionButton,
                      stacked && styles.quickActionRow,
                      pressed && styles.pressed,
                    ]}
                  >
                    <View style={styles.quickActionIcon}>
                      <MaterialCommunityIcons name={icon} size={23} color={Theme.PRIMARY} />
                    </View>
                    <Text style={styles.quickActionLabel}>{label}</Text>
                  </Pressable>
                ))}
              </View>
            </DashboardSection>

            <DashboardSection
              title="NEARBY MATCHES"
              headerAction={
                nearbyMatches.length > 0 && !areNearbyMatchesError ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Open match discovery"
                    hitSlop={8}
                    onPress={openPlayMap}
                    style={({ pressed }) => [styles.inlineAction, pressed && styles.pressed]}
                  >
                    <Text style={styles.inlineActionText}>See all</Text>
                    <MaterialCommunityIcons name="arrow-right" size={15} color={Theme.PRIMARY} />
                  </Pressable>
                ) : undefined
              }
            >
              {centerError && !center ? (
                <View style={styles.nearbyEmptyState}>
                  <Text style={styles.loadErrorText}>Couldn’t load your search area.</Text>
                  <Button onPress={() => retryCenter()}>Try again</Button>
                </View>
              ) : loadingCenter || locating || areNearbyMatchesLoading ? (
                <View style={styles.sectionLoader} accessibilityLiveRegion="polite">
                  <ActivityIndicator color={Theme.PRIMARY} />
                  <Text style={styles.searchArea}>
                    {locating ? 'Finding your location…' : 'Finding nearby matches…'}
                  </Text>
                </View>
              ) : !center ? (
                <View style={styles.emptyMatchCard}>
                  <Text style={styles.emptyMatchTitle}>Choose a search location</Text>
                  <Text style={styles.emptyMatchMessage}>
                    {locationError || 'Use your current location to find nearby matches.'}
                  </Text>
                  <Button
                    mode="outlined"
                    onPress={permissionBlocked ? () => Linking.openSettings() : useCurrentLocation}
                  >
                    {permissionBlocked ? 'Open settings' : 'Use current location'}
                  </Button>
                </View>
              ) : areNearbyMatchesError ? (
                <View style={styles.nearbyEmptyState}>
                  <Text style={styles.loadErrorText}>Couldn’t load nearby matches.</Text>
                  <Button mode="text" onPress={() => refetchNearbyMatches()}>
                    Try again
                  </Button>
                </View>
              ) : nearbyMatches.length ? (
                <View style={styles.nearbyMatchesRow}>
                  {nearbyMatches.map((match) => (
                    <NearbyMatchCard
                      key={match.id}
                      match={match}
                      onPress={() => openMatchDetails(match.id)}
                    />
                  ))}
                </View>
              ) : (
                <View style={styles.emptyMatchCard}>
                  <View style={styles.emptyMatchIcon}>
                    <MaterialCommunityIcons
                      name="map-search-outline"
                      size={27}
                      color={Theme.PRIMARY}
                      accessible={false}
                    />
                  </View>
                  <Text accessibilityRole="header" style={styles.emptyMatchTitle}>
                    No matches nearby yet
                  </Text>
                  <Text style={styles.emptyMatchMessage}>
                    Couldn't find any open matches nearby. Create a match to get a game started.
                  </Text>
                </View>
              )}
            </DashboardSection>
          </ScrollView>
        </TabScrollContent>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F8F6EF' },
  scrollView: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 40, gap: 26 },
  section: { gap: 12 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
  },
  sectionTitle: { color: '#607570', fontSize: 10, fontWeight: '700', letterSpacing: 1.8 },
  pressed: {
    opacity: 0.7,
  },
  sectionLoader: {
    width: '100%',
    paddingVertical: 18,
    alignItems: 'center',
  },
  loadError: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: 10,
  },
  loadErrorText: {
    color: '#5A6D65',
    fontSize: 13,
  },
  emptyMatchCard: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 20,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E4E3D8',
    backgroundColor: '#FFFEFA',
  },
  emptyMatchIcon: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    backgroundColor: Theme.PRIMARY_LIGHT,
  },
  emptyMatchTitle: {
    marginTop: 10,
    color: Theme.PRIMARY,
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '600',
    textAlign: 'center',
  },
  emptyMatchMessage: {
    marginTop: 4,
    color: '#5A6D65',
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginBottom: 10,
  },
  emptyMatchActions: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginTop: 6,
  },
  actionContent: { minHeight: 44 },
  emptyOutlinedButton: {
    flex: 1,
    borderColor: '#AABDB3',
    borderRadius: 24,
  },
  emptyContainedButton: {
    flex: 1,
    borderRadius: 24,
  },
  quickActionsMenu: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#E4E3D8',
    borderRadius: 20,
    backgroundColor: '#FFFEFA',
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  stackedActions: { flexDirection: 'column' },
  quickActionButton: {
    flex: 1,
    paddingHorizontal: 4,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 10,
  },
  quickActionRow: { flex: 0, flexDirection: 'row', paddingHorizontal: 14, gap: 14 },
  quickActionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Theme.PRIMARY_LIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Theme.PRIMARY,
    textAlign: 'center',
  },
  searchArea: { fontSize: 13, color: '#5A6D65' },
  inlineAction: {
    minHeight: 28,
    minWidth: 44,
    marginVertical: -7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  inlineActionText: {
    color: Theme.PRIMARY,
    fontSize: 14,
    fontWeight: '600',
  },
  nearbyMatchesRow: {
    gap: 12,
  },
  nearbyEmptyState: {
    width: '100%',
    alignItems: 'flex-start',
    paddingVertical: 4,
  },
});
