import OnboardingMatchCard from '../../../components/OnboardingMatchCard';
import type { StaticScreenProps } from '@react-navigation/core';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  useWindowDimensions,
  View,
  Text,
  StyleSheet,
  ScrollView,
  Platform,
  Pressable,
} from 'react-native';
import Theme from '../../../theme';
import { useEffect, useMemo, useRef, useState } from 'react';
import MaterialCommunityIcons from '@react-native-vector-icons/material-design-icons/static';
import { StackActions, useNavigation, useRoute } from '@react-navigation/native';
import PlayerSearchLoader from '../../../components/PlayerSearchLoader';
import type { OnboardingMatchPreferencesParams } from './OnboardingFlowTypes';
import MapView, { Marker, PROVIDER_GOOGLE, type Region } from 'react-native-maps';
import { courtCoordinate } from '../../../data/playMap';
import { useMapAccessibility } from '../../../hooks/usePlayMapAppearance';
import {
  getMatchDistance,
  getSportLabel,
  getVisibleMatches,
  toPlayerDetails,
} from './onboardingResults';
import { useQuery } from '@tanstack/react-query';
import { matchService } from '../../../services';
import type { DBMatch } from '../../../services/matchService/types';
import { getSavedSearchCenter } from '../../../services/matchService/nearbyMatches';

export type OnboardingMatchedPlayersParams = OnboardingMatchPreferencesParams & {
  skipSearchDelay?: boolean;
};

type OnboardingMatchedPlayersProps = StaticScreenProps<OnboardingMatchedPlayersParams>;

const MINIMUM_SEARCH_DURATION_MS = 3000;
const GUTTER = 20;
const CARD_GAP = 12;
const PIN_SIZE = 42;

// Fan out games at the same court without changing their geographic coordinates.
function markerAnchor(index: number, coordinates: Pick<Region, 'latitude' | 'longitude'>[]) {
  const point = coordinates[index];
  const siblings = coordinates.flatMap((other, i) =>
    other.latitude === point.latitude && other.longitude === point.longitude ? [i] : [],
  );
  if (siblings.length === 1) return { x: 0.5, y: 0.5 };
  const position = siblings.indexOf(index);
  if (siblings.length === 2) return { x: 1 - position, y: 0.5 };
  return position === 0 ? { x: 0.5, y: 1 } : { x: 2 - position, y: 0 };
}

export function OnboardingMatchedPlayers({ route }: OnboardingMatchedPlayersProps) {
  const { key: routeKey } = useRoute();
  const sport = route.params.selectedSport;
  const searchArea = route.params.searchCriteria;
  const skipSearchDelay = route.params.skipSearchDelay ?? false;
  const navigation = useNavigation();
  const [hasMinimumSearchTimeElapsed, setHasMinimumSearchTimeElapsed] = useState(skipSearchDelay);
  const { width, height } = useWindowDimensions();
  const { reduceMotion } = useMapAccessibility();
  const [carouselWidth, setCarouselWidth] = useState(width);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const cardsRef = useRef<ScrollView>(null);
  const mapRef = useRef<MapView>(null);
  const params = useMemo(() => {
    const { skipSearchDelay: _skipSearchDelay, ...preferences } = route.params;
    return preferences;
  }, [route.params]);

  const {
    data: matches = [],
    isPending,
    isFetching,
    isSuccess,
    isError,
    refetch,
  } = useQuery<DBMatch[]>({
    queryKey: [
      'onboardingMatches',
      routeKey,
      sport,
      searchArea,
      params.skillLevel,
      params.playStyles,
    ],
    queryFn: () => matchService.findOnboardingMatches(params),
    gcTime: 0,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  useEffect(() => {
    setHasMinimumSearchTimeElapsed(skipSearchDelay);
    if (skipSearchDelay) return;

    const timeout = setTimeout(
      () => setHasMinimumSearchTimeElapsed(true),
      MINIMUM_SEARCH_DURATION_MS,
    );
    return () => clearTimeout(timeout);
  }, [skipSearchDelay]);

  useEffect(() => {
    if (hasMinimumSearchTimeElapsed && isSuccess && !matches.length) {
      navigation.dispatch(StackActions.replace('OnboardingMatchNotFound', params));
    }
  }, [hasMinimumSearchTimeElapsed, isSuccess, matches.length, navigation, params]);

  // Keep the loader visible while an empty result transitions to the no-matches screen.
  const showLoader =
    !hasMinimumSearchTimeElapsed || isPending || isFetching || (isSuccess && !matches.length);

  const visibleMatches = getVisibleMatches(matches);
  const mapCenter = getSavedSearchCenter(searchArea) ?? { latitude: 0, longitude: 0 };
  const coordinates = visibleMatches.map(
    (match) => courtCoordinate(match.matchCourtLocation) ?? mapCenter,
  );
  const first = coordinates[0] ?? mapCenter;
  const overview = { ...first, latitudeDelta: 0.025, longitudeDelta: 0.025 };
  const hasMultiple = visibleMatches.length > 1;
  const cardWidth = carouselWidth - GUTTER * 2 - (hasMultiple ? 16 : 0);
  const stride = cardWidth + CARD_GAP;

  const showOverview = (animated: boolean) => {
    if (
      coordinates.some(
        (point) => point.latitude !== first.latitude || point.longitude !== first.longitude,
      )
    ) {
      mapRef.current?.fitToCoordinates(coordinates, {
        animated,
        edgePadding: { top: 50, right: 50, bottom: 50, left: 50 },
      });
    } else {
      mapRef.current?.animateToRegion(overview, animated ? 300 : 0);
    }
  };

  const selectMatch = (index: number) => {
    setSelectedIndex(index);
    mapRef.current?.animateToRegion(
      { ...coordinates[index], latitudeDelta: 0.008, longitudeDelta: 0.008 },
      reduceMotion ? 0 : 300,
    );
  };

  useEffect(() => {
    if (selectedIndex !== null) {
      cardsRef.current?.scrollTo({ x: selectedIndex * stride, animated: !reduceMotion });
    }
  }, [selectedIndex, stride, reduceMotion]);

  return (
    <SafeAreaView style={Theme.styles.appContainer} edges={showLoader ? [] : undefined}>
      {showLoader ? (
        <View style={styles.loadingContainer}>
          <PlayerSearchLoader />
        </View>
      ) : isError ? (
        <View style={styles.searchError}>
          <Text style={styles.sectionTitle}>Couldn’t load matches</Text>
          <Text style={styles.loadingText}>Please try your search again.</Text>
          <Pressable
            onPress={() => void refetch()}
            accessibilityRole="button"
            style={Theme.styles.rowButton}
          >
            <Text style={styles.filterText}>Try again</Text>
          </Pressable>
          <Pressable onPress={() => navigation.goBack()} accessibilityRole="button">
            <Text style={styles.filterText}>Back to preferences</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView
          style={Theme.styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.hero}>
            <View style={styles.topRow}>
              <Pressable
                onPress={() => navigation.goBack()}
                accessibilityRole="button"
                accessibilityLabel="Go back"
                hitSlop={10}
                style={[Theme.styles.backButton, styles.backButton]}
              >
                <MaterialCommunityIcons name="arrow-left" size={24} color={Theme.PRIMARY} />
              </Pressable>
              <View style={styles.resultBadge}>
                <View style={styles.statusDot} />
                <Text style={styles.resultBadgeText}>
                  {visibleMatches.length} {hasMultiple ? 'matches' : 'match'} found
                </Text>
              </View>
            </View>
            <Text style={styles.screenTitle} accessibilityRole="header">
              Matches near {searchArea.type === 'Current' ? 'you' : searchArea.label}
            </Text>
            <Text style={styles.screenSubtitle}>Tap a pin or card to preview a match.</Text>
          </View>

          <View
            style={[styles.mapContainer, { height: Math.min(276, Math.max(190, height * 0.28)) }]}
          >
            <MapView
              ref={mapRef}
              style={StyleSheet.absoluteFill}
              initialRegion={overview}
              onMapReady={() => {
                if (selectedIndex === null) showOverview(false);
                else selectMatch(selectedIndex);
              }}
              showsUserLocation={searchArea.type === 'Current'}
              showsMyLocationButton={false}
              moveOnMarkerPress={false}
              toolbarEnabled={false}
              rotateEnabled={false}
              pitchEnabled={false}
              provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
              loadingEnabled
              loadingIndicatorColor={Theme.PRIMARY}
            >
              {visibleMatches.map((match, index) => {
                const selected = selectedIndex === index;
                const anchor = markerAnchor(index, coordinates);
                return (
                  <Marker
                    key={match.id}
                    coordinate={coordinates[index]}
                    anchor={anchor}
                    centerOffset={{
                      x: (0.5 - anchor.x) * PIN_SIZE,
                      y: (0.5 - anchor.y) * PIN_SIZE,
                    }}
                    accessibilityLabel={`Match ${index + 1}, ${getSportLabel(match)} at ${match.matchCourtLocation.name}`}
                    onPress={() => selectMatch(index)}
                    zIndex={selected ? 1 : 0}
                  >
                    <View style={[styles.marker, selected && styles.selectedMarker]}>
                      <Text
                        maxFontSizeMultiplier={1.4}
                        style={[styles.markerText, selected && styles.selectedMarkerText]}
                      >
                        {index + 1}
                      </Text>
                    </View>
                  </Marker>
                );
              })}
            </MapView>
            {selectedIndex !== null && (
              <Pressable
                style={styles.overviewButton}
                accessibilityRole="button"
                accessibilityLabel="Show all matches on map"
                onPress={() => {
                  setSelectedIndex(null);
                  cardsRef.current?.scrollTo({ x: 0, animated: !reduceMotion });
                  showOverview(!reduceMotion);
                }}
              >
                <MaterialCommunityIcons
                  name="fit-to-screen-outline"
                  size={22}
                  color={Theme.PRIMARY}
                />
              </Pressable>
            )}
          </View>

          <View style={styles.listHeader}>
            <Text style={styles.sectionTitle} accessibilityRole="header">
              Available matches
            </Text>
            {hasMultiple && (
              <View style={styles.pagination}>
                {visibleMatches.map((match, index) => (
                  <View
                    key={match.id}
                    style={[styles.pageDot, index === (selectedIndex ?? 0) && styles.activePage]}
                  />
                ))}
              </View>
            )}
          </View>

          <Text style={styles.listHint}>
            {selectedIndex === null
              ? 'Tap a card once to select it, then again for details.'
              : 'Tap the highlighted card to view details.'}
          </Text>

          <ScrollView
            ref={cardsRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            decelerationRate="fast"
            snapToInterval={stride}
            disableIntervalMomentum
            contentContainerStyle={[
              styles.cards,
              { paddingRight: carouselWidth - cardWidth - GUTTER },
            ]}
            onLayout={(event) => setCarouselWidth(event.nativeEvent.layout.width)}
            onMomentumScrollEnd={(event) => {
              const index = Math.round(event.nativeEvent.contentOffset.x / stride);
              if (visibleMatches[index] && index !== (selectedIndex ?? 0)) selectMatch(index);
            }}
          >
            {visibleMatches.map((match, index) => {
              const distance = getMatchDistance(match, searchArea);
              return (
                <View key={match.id} style={{ width: cardWidth }}>
                  <OnboardingMatchCard
                    match={match}
                    number={index + 1}
                    selected={selectedIndex === index}
                    distance={distance}
                    onSelect={() => selectMatch(index)}
                    onViewDetails={() =>
                      navigation.navigate('OnboardingPlayerDetails', {
                        ...params,
                        ...toPlayerDetails(match, coordinates[index], distance),
                      })
                    }
                  />
                </View>
              );
            })}
          </ScrollView>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scrollContent: { paddingTop: 8, paddingBottom: 16 },
  hero: { paddingHorizontal: GUTTER, marginBottom: 18 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
    gap: 12,
  },
  backButton: { marginBottom: 0 },
  resultBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    gap: 8,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#E0F2E5',
  },
  statusDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#218150' },
  resultBadgeText: { fontSize: 12, fontWeight: '700', color: Theme.PRIMARY, flexShrink: 1 },
  screenTitle: {
    color: Theme.PRIMARY,
    fontSize: 24,
    lineHeight: 34,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  screenSubtitle: {
    color: Theme.SUB_TEXT_COLOR,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 5,
  },
  filterText: { color: Theme.PRIMARY, fontSize: 14, fontWeight: '700' },
  mapContainer: {
    marginHorizontal: GUTTER,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Theme.PRIMARY_BORDER,
    backgroundColor: Theme.PRIMARY_LIGHT,
  },
  overviewButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.SURFACE,
    borderColor: Theme.PRIMARY_BORDER,
    borderWidth: 1,
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: GUTTER,
    marginTop: 20,
    marginBottom: 4,
    gap: 12,
  },
  sectionTitle: {
    color: Theme.PRIMARY,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
    flexShrink: 1,
  },
  listHint: {
    marginHorizontal: GUTTER,
    marginBottom: 5,
    color: Theme.SUB_TEXT_COLOR,
    fontSize: 13,
    lineHeight: 18,
  },
  pagination: { flexDirection: 'row', gap: 5 },
  pageDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#B7CAC3' },
  activePage: { width: 20, backgroundColor: Theme.PRIMARY },
  marker: {
    width: PIN_SIZE,
    height: PIN_SIZE,
    borderRadius: PIN_SIZE / 2,
    borderWidth: 3,
    borderColor: Theme.SURFACE,
    backgroundColor: Theme.PRIMARY,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Theme.TEXT,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 4,
  },
  selectedMarker: { borderColor: Theme.PRIMARY, backgroundColor: '#DFF599' },
  markerText: { color: Theme.SURFACE, fontSize: 17, fontWeight: '800' },
  selectedMarkerText: { color: Theme.PRIMARY },
  cards: { paddingLeft: GUTTER, paddingTop: 8, paddingBottom: 16, gap: CARD_GAP },
  loadingContainer: {
    flex: 1,
    width: '100%',
  },

  searchError: {
    width: '100%',
    padding: 24,
    alignItems: 'center',
    gap: 16,
  },

  loadingText: {
    color: Theme.SUB_TEXT_COLOR,
    fontSize: 14,
    fontWeight: '500',
  },
});
