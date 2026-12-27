import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  FlatList,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { CommonActions, type StaticScreenProps, useNavigation } from '@react-navigation/native';
import { ActivityIndicator, Button } from 'react-native-paper';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from '@react-native-vector-icons/material-design-icons/static';
import * as Location from 'expo-location';
import GlassSurface from '../../../components/GlassSurface';
import PlayMapCanvas from '../../../components/playMap/PlayMapCanvas';
import FilterSheet from '../../../components/playMap/FilterSheet';
import LocationSheet from '../../../components/playMap/LocationSheet';
import MapSheet from '../../../components/playMap/MapSheet';
import ResultSummary, { resultAccessibilityLabel } from '../../../components/playMap/ResultSummary';
import { useMapAccessibility, usePlayMapColors } from '../../../hooks/usePlayMapAppearance';
import { usePlayMapData } from '../../../hooks/usePlayMapData';
import {
  initialMapArea,
  courtCoordinate,
  DEFAULT_FILTERS,
  gameStatus,
  selectPlayMapResults,
  type MapArea,
  type PlayMapFilters,
  type PlayMapResult,
} from '../../../data/playMap';
import { distanceMiles } from '../../../services/distance';
import { useSearchCenter } from '../../../hooks/useSearchCenter';
import type { Place } from '../../../services/playMapService';
import Constants from '../../../constants';
import { usesNativeTabs } from '../../nativeTabs';
import { TabScrollContent } from '../../TabScrollContent';

type FindMatchesProps = StaticScreenProps<
  { browse?: 'explore' | 'join'; origin?: Place } | undefined
>;

export function FindMatches({ route }: FindMatchesProps) {
  const browse = route.params?.browse;
  const origin = route.params?.origin;
  const navigation = useNavigation();
  const colors = usePlayMapColors();
  const { reduceMotion } = useMapAccessibility();
  const { height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const data = usePlayMapData();
  const [filters, setFilters] = useState<PlayMapFilters>({ ...DEFAULT_FILTERS });
  const [center, setCenter] = useState<Place>({ ...Constants.PORTLAND_CENTER });
  const [area, setArea] = useState<MapArea>(() => initialMapArea(Constants.PORTLAND_CENTER));
  const [pendingArea, setPendingArea] = useState<MapArea | null>(null);
  const initialView = browse === 'join' || Platform.OS === 'web' ? 'list' : 'map';
  const [view, setView] = useState<'map' | 'list'>(initialView);
  const [selected, setSelected] = useState<PlayMapResult | null>(null);
  const [group, setGroup] = useState<PlayMapResult[]>([]);
  const [filtersVisible, setFiltersVisible] = useState(false);
  const [locationVisible, setLocationVisible] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState('');
  const [blocked, setBlocked] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [stageHeight, setStageHeight] = useState(height * 0.65);
  const [controlHeight, setControlHeight] = useState(100);
  const list = useRef<FlatList<PlayMapResult>>(null);
  const userMoved = useRef(false);
  const locatingRef = useRef(false);
  const locationRequest = useRef(0);
  const camera = useRef(area);
  const mounted = useRef(true);
  useLayoutEffect(() => {
    if (!browse) return;
    const openOnly = browse === 'join';
    // A previous map search shouldn't hide games from the Home preview.
    if (openOnly && origin) {
      userMoved.current = true;
      camera.current = initialMapArea(origin);
      setCenter(origin);
      setArea(camera.current);
      setPendingArea(null);
      setFilters({ ...DEFAULT_FILTERS, openOnly });
    } else {
      setFilters((current) => ({ ...current, openOnly }));
    }
    setView(initialView);
    setSelected(null);
    setGroup([]);
    list.current?.scrollToOffset({ offset: 0, animated: false });
    // Consume the dashboard shortcut so returning to the tab keeps manual changes.
    navigation.dispatch(CommonActions.setParams({ browse: undefined, origin: undefined }));
  }, [browse, origin, initialView, navigation]);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const { data: savedCenter } = useSearchCenter(data.userId);
  useEffect(() => {
    if (!savedCenter || userMoved.current) return;
    setCenter(savedCenter);
    setArea(initialMapArea(savedCenter));
  }, [savedCenter?.latitude, savedCenter?.longitude, savedCenter?.label]);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);
  const results = useMemo(
    () => selectPlayMapResults(data.courts, data.games, center, filters, now, data.userId),
    [data.courts, data.games, center, filters, now, data.userId],
  );
  const currentSelected = selected ? results.find((item) => item.id === selected.id) : undefined;
  const selectedResult = currentSelected ?? selected;
  const unavailable =
    selected?.kind === 'game' &&
    (!currentSelected ||
      (currentSelected.kind === 'game' &&
        gameStatus(currentSelected.game, data.userId, now) === 'unavailable'));
  const hiddenCoordinates =
    data.courts.filter((court) => !courtCoordinate(court)).length +
    data.games.filter(
      (game) => !game.matchCourtLocation || !courtCoordinate(game.matchCourtLocation),
    ).length;
  const courtCount = results.filter((item) => item.kind === 'court').length;
  const gameCount = results.length - courtCount;
  const filterCount =
    Number(filters.openOnly) +
    Number(filters.sport !== 'all') +
    Number(filters.skill !== 'any') +
    Number(filters.time !== 'any');
  // Keep overlays clear of the floating UIKit bar while the map and list
  // continue underneath it, including the space on either side.
  const bottomInset = usesNativeTabs ? insets.bottom + 60 : 0;
  const availableStageHeight = Math.max(0, stageHeight - bottomInset);
  const previewHeight = Math.max(140, Math.min(350, availableStageHeight * 0.52));
  const choosePlace = (place: Place) => {
    locationRequest.current++;
    userMoved.current = true;
    setCenter(place);
    setArea(initialMapArea(place));
    setPendingArea(null);
    setSelected(null);
    setLocationVisible(false);
  };
  const changeFilters = (next: PlayMapFilters) => {
    setFilters(next);
    setSelected(null);
    setGroup([]);
  };
  const onMapMove = useCallback(
    (next: MapArea) => {
      camera.current = next;
      setPendingArea(distanceMiles(center, next) > 0.25 ? next : null);
    },
    [center],
  );
  const selectResult = (item: PlayMapResult) => {
    setSelected(item);
    setGroup([]);
    AccessibilityInfo.announceForAccessibility(
      `${item.kind === 'court' ? item.court.name : item.game.matchName}, preview opened. View details or close preview.`,
    );
  };
  const toggleView = (next: 'map' | 'list') => {
    setView(next);
    if (next === 'map' && selectedResult)
      setArea({ ...selectedResult.coordinate, latitudeDelta: 0.025, longitudeDelta: 0.025 });
    else if (next === 'map') setArea(camera.current);
  };
  const useLocation = async () => {
    if (locatingRef.current) return;
    const request = ++locationRequest.current;
    locatingRef.current = true;
    setLocating(true);
    setLocationMessage('');
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!mounted.current || request !== locationRequest.current) return;
      setBlocked(!permission.canAskAgain && !permission.granted);
      if (!permission.granted) {
        setLocationMessage(
          'Location access is off. Search manually below or move the map to explore.',
        );
        return;
      }
      const position =
        (await Location.getLastKnownPositionAsync({
          maxAge: 5 * 60_000,
          requiredAccuracy: 1500,
        })) ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
      if (mounted.current && request === locationRequest.current)
        choosePlace({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          label: 'Near my location',
        });
    } catch {
      if (mounted.current && request === locationRequest.current)
        setLocationMessage(
          'Couldn’t find your location. Check location services or search manually below.',
        );
    } finally {
      locatingRef.current = false;
      if (mounted.current) setLocating(false);
    }
  };
  const openDetails = () => {
    if (!selectedResult || unavailable) return;
    if (selectedResult.kind === 'game')
      navigation.navigate('MatchDetail', { matchId: selectedResult.game.id });
    else if (selectedResult.court.id)
      navigation.navigate('CourtDetail', { courtId: selectedResult.court.id });
  };
  const renderResult = ({ item }: { item: PlayMapResult }) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Preview ${resultAccessibilityLabel(item, data.userId)}`}
      accessibilityState={{ selected: item.id === selected?.id }}
      onPress={() => selectResult(item)}
      style={[
        styles.result,
        {
          backgroundColor: colors.surface,
          borderColor: item.id === selected?.id ? colors.accent : colors.border,
          borderWidth: item.id === selected?.id ? 2 : 1,
        },
      ]}
    >
      <ResultSummary result={item} colors={colors} userId={data.userId} />
    </Pressable>
  );
  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <View style={styles.header}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.accent }]}>
          Find Matches
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Search area: ${center.label}. Change location`}
          onPress={() => setLocationVisible(true)}
          style={[styles.location, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <MaterialCommunityIcons name="map-marker-outline" size={20} color={colors.accent} />
          <Text
            style={[styles.locationLabel, { color: colors.text }]}
            numberOfLines={fontScale < 1.5 ? 1 : 2}
          >
            {center.label}
          </Text>
          <MaterialCommunityIcons name="magnify" size={21} color={colors.accent} />
        </Pressable>
      </View>
      <View
        style={styles.stage}
        onLayout={(event) => setStageHeight(event.nativeEvent.layout.height)}
      >
        {view === 'map' ? (
          <PlayMapCanvas
            area={area}
            results={results}
            selectedId={selected?.id}
            userId={data.userId}
            colors={colors}
            reduceMotion={reduceMotion}
            onMove={onMapMove}
            onSelect={(items) => (items.length === 1 ? selectResult(items[0]) : setGroup(items))}
          />
        ) : (
          <TabScrollContent>
            <FlatList
              ref={list}
              data={results}
              keyExtractor={(item) => item.id}
              renderItem={renderResult}
              contentContainerStyle={[
                styles.listContent,
                {
                  paddingTop: controlHeight + 22,
                  paddingBottom: bottomInset + (selected ? previewHeight + 24 : 24),
                },
              ]}
              refreshing={data.refreshing}
              onRefresh={data.retry}
              ListEmptyComponent={
                !data.loading ? (
                  <Text style={[styles.emptyList, { color: colors.secondary }]}>
                    Change your search area or filters to explore.
                  </Text>
                ) : null
              }
              onScrollToIndexFailed={({ index }) =>
                list.current?.scrollToOffset({ offset: index * 220, animated: !reduceMotion })
              }
              onContentSizeChange={() => {
                if (selected) {
                  const index = results.findIndex((item) => item.id === selected.id);
                  if (index >= 0)
                    list.current?.scrollToIndex({
                      index,
                      animated: false,
                      viewOffset: controlHeight + 12,
                    });
                }
              }}
            />
          </TabScrollContent>
        )}
        <View
          pointerEvents="box-none"
          style={[
            styles.controls,
            {
              maxHeight: selected
                ? availableStageHeight - previewHeight - 32
                : availableStageHeight - 20,
            },
          ]}
          onLayout={(event) => setControlHeight(event.nativeEvent.layout.height)}
        >
          <ScrollView
            style={{ flexGrow: 0 }}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ gap: 8 }}
          >
            <GlassSurface
              key={`controls-${fontScale}`}
              style={[
                styles.controlSurface,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.controlRow}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Filters, ${filterCount} active`}
                  onPress={() => setFiltersVisible(true)}
                  style={[styles.filterButton, { backgroundColor: colors.soft }]}
                >
                  <MaterialCommunityIcons name="tune-variant" size={21} color={colors.accent} />
                  <Text style={[styles.controlLabel, { color: colors.accent }]}>
                    Filters{filterCount ? ` · ${filterCount}` : ''}
                  </Text>
                </Pressable>
                <View
                  style={[styles.switch, { borderColor: colors.border }]}
                  accessibilityRole="tablist"
                >
                  {(['map', 'list'] as const).map((mode) => (
                    <Pressable
                      key={mode}
                      accessibilityRole="tab"
                      accessibilityLabel={mode === 'map' ? 'Map view' : 'List view'}
                      accessibilityState={{ selected: view === mode }}
                      onPress={() => toggleView(mode)}
                      style={[
                        styles.viewButton,
                        view === mode && { backgroundColor: colors.action },
                      ]}
                    >
                      <MaterialCommunityIcons
                        name={mode === 'map' ? 'map-outline' : 'format-list-bulleted'}
                        size={19}
                        color={view === mode ? '#FFFFFF' : colors.accent}
                      />
                      <Text
                        style={[
                          styles.controlLabel,
                          { color: view === mode ? '#FFFFFF' : colors.accent },
                        ]}
                      >
                        {mode === 'map' ? 'Map' : 'List'}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
              <View style={styles.legend} accessibilityLiveRegion="polite">
                {!filters.openOnly && (
                  <View style={styles.legendItem}>
                    <MaterialCommunityIcons name="grid" size={16} color={colors.accent} />
                    <Text style={[styles.small, { color: colors.text }]}>{courtCount} courts</Text>
                  </View>
                )}
                <View style={styles.legendItem}>
                  <MaterialCommunityIcons name="account-group" size={17} color={colors.accent} />
                  <Text style={[styles.small, { color: colors.text }]}>
                    {gameCount} {filters.openOnly ? 'open ' : ''}
                    {gameCount === 1 ? 'game' : 'games'}
                  </Text>
                </View>
              </View>
            </GlassSurface>
            {pendingArea && view === 'map' ? (
              <Button
                mode="contained"
                icon="map-search-outline"
                buttonColor={colors.action}
                textColor="#FFFFFF"
                contentStyle={styles.buttonContent}
                style={styles.searchArea}
                onPress={() => {
                  const point = pendingArea;
                  userMoved.current = true;
                  setCenter({
                    latitude: point.latitude,
                    longitude: point.longitude,
                    label: 'Map area',
                  });
                  setArea(point);
                  setPendingArea(null);
                  setSelected(null);
                }}
              >
                Search this area
              </Button>
            ) : null}
            {data.loading ? (
              <View
                style={[styles.notice, { backgroundColor: colors.surface }]}
                accessibilityLiveRegion="polite"
              >
                <ActivityIndicator size="small" color={colors.accent} />
                <Text style={{ color: colors.text }}>Finding courts and games…</Text>
              </View>
            ) : null}
            {data.courtsError || data.gamesError || data.fromCache ? (
              <View
                style={[
                  styles.notice,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Text
                  accessibilityLiveRegion="polite"
                  style={[styles.noticeText, { color: colors.text }]}
                >
                  {data.gamesError || data.courtsError
                    ? `Couldn’t load ${data.courtsError && data.gamesError ? 'courts or games' : data.courtsError ? 'courts' : 'games'}. Showing any saved results. Check your connection.`
                    : 'Offline or reconnecting · showing saved games. Availability will be checked when joining.'}
                </Text>
                <Button compact textColor={colors.accent} onPress={data.retry}>
                  Retry
                </Button>
              </View>
            ) : null}
            {!data.loading && !results.length ? (
              <View
                style={[
                  styles.empty,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Text style={[styles.emptyTitle, { color: colors.text }]}>
                  {data.courtsError || data.gamesError
                    ? 'Results are unavailable'
                    : filters.openOnly
                      ? 'No open games here yet'
                      : 'No courts or games here yet'}
                </Text>
                <Text style={{ color: colors.secondary }}>Try clearing your filters.</Text>
                <View style={styles.emptyActions}>
                  <Button
                    compact
                    textColor={colors.accent}
                    onPress={() => changeFilters({ ...DEFAULT_FILTERS })}
                  >
                    Clear filters
                  </Button>
                </View>
              </View>
            ) : null}
            {hiddenCoordinates > 0 &&
            !data.loading &&
            !selected &&
            results.length > 0 &&
            !data.courtsError &&
            !data.gamesError ? (
              <View style={[styles.catalogNote, { backgroundColor: colors.surface }]}>
                <Text style={[styles.small, { color: colors.secondary }]}>
                  {hiddenCoordinates} records have no map location and can’t be placed.
                </Text>
              </View>
            ) : null}
          </ScrollView>
        </View>
        {selectedResult ? (
          <View
            style={[
              styles.preview,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                bottom: bottomInset + 10,
                maxHeight: previewHeight,
              },
            ]}
            onAccessibilityEscape={() => setSelected(null)}
          >
            <GlassSurface style={[styles.previewChrome, { backgroundColor: colors.surface }]}>
              <Text
                accessibilityRole="header"
                style={[styles.controlLabel, { color: colors.accent }]}
              >
                {selectedResult.kind === 'court' ? 'Court preview' : 'Game preview'}
              </Text>
              <Pressable
                onPress={() => setSelected(null)}
                accessibilityRole="button"
                accessibilityLabel="Close preview"
                style={styles.close}
              >
                <MaterialCommunityIcons name="close" size={22} color={colors.accent} />
              </Pressable>
            </GlassSurface>
            <ScrollView contentContainerStyle={styles.previewContent}>
              <ResultSummary
                result={selectedResult}
                colors={colors}
                userId={data.userId}
                unavailable={unavailable}
              />
            </ScrollView>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: Boolean(unavailable) }}
              disabled={Boolean(unavailable)}
              onPress={openDetails}
              style={[
                styles.detailButton,
                { backgroundColor: unavailable ? colors.soft : colors.action },
              ]}
            >
              <Text
                style={[
                  styles.detailButtonLabel,
                  { color: unavailable ? colors.secondary : '#FFFFFF' },
                ]}
              >
                {unavailable
                  ? 'Game unavailable'
                  : selectedResult.kind === 'court'
                    ? 'View Court'
                    : 'View Game'}
              </Text>
            </Pressable>
          </View>
        ) : null}
      </View>
      <FilterSheet
        visible={filtersVisible}
        filters={filters}
        onChange={changeFilters}
        onClose={() => setFiltersVisible(false)}
        colors={colors}
      />
      <LocationSheet
        visible={locationVisible}
        onClose={() => setLocationVisible(false)}
        onChoose={choosePlace}
        onLocate={() => void useLocation()}
        locating={locating}
        message={locationMessage}
        blocked={blocked}
        onSettings={() =>
          void Linking.openSettings().catch(() =>
            setLocationMessage('Open your device settings to allow location for Swing.'),
          )
        }
        courts={data.courts}
        colors={colors}
      />
      <MapSheet
        visible={group.length > 0}
        title="At this location"
        onClose={() => setGroup([])}
        colors={colors}
        scrollable={false}
      >
        <FlatList
          style={{ height: height * 0.6 }}
          contentContainerStyle={{ gap: 10 }}
          data={group.flatMap((item) => results.find((result) => result.id === item.id) ?? [])}
          keyExtractor={(item) => item.id}
          renderItem={renderResult}
          initialNumToRender={6}
          windowSize={5}
          ListEmptyComponent={
            <Text style={{ color: colors.secondary }}>
              These results are no longer available in this search area.
            </Text>
          }
        />
      </MapSheet>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 16, paddingTop: 6, paddingBottom: 10, gap: 8 },
  title: { fontSize: 28, fontWeight: '800' },
  location: {
    minHeight: 44,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationLabel: { flex: 1, fontSize: 15, fontWeight: '600' },
  stage: { flex: 1, overflow: 'hidden' },
  controls: { position: 'absolute', top: 10, left: 12, right: 12, gap: 8 },
  controlSurface: { borderRadius: 20, borderWidth: 1, padding: 10, gap: 10, overflow: 'hidden' },
  controlRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  filterButton: {
    minHeight: 44,
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  controlLabel: { fontSize: 14, fontWeight: '700' },
  switch: { flexDirection: 'row', flexWrap: 'wrap', borderRadius: 24, borderWidth: 1, padding: 2 },
  viewButton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 24,
  },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  small: { fontSize: 12, lineHeight: 17 },
  searchArea: { alignSelf: 'center', borderRadius: 24 },
  buttonContent: { minHeight: 46 },
  notice: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
  },
  noticeText: { flex: 1, minWidth: 150, fontSize: 13, lineHeight: 19 },
  empty: { borderRadius: 18, borderWidth: 1, padding: 16, gap: 8 },
  emptyTitle: { fontWeight: '800', fontSize: 17 },
  emptyActions: { flexDirection: 'row', flexWrap: 'wrap' },
  catalogNote: { padding: 8, borderRadius: 12 },
  listContent: { paddingHorizontal: 12, gap: 10 },
  result: { borderRadius: 18, padding: 16 },
  emptyList: { padding: 20, textAlign: 'center' },
  preview: {
    position: 'absolute',
    bottom: 10,
    left: 12,
    right: 12,
    borderWidth: 1,
    borderRadius: 22,
    overflow: 'hidden',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
  },
  previewChrome: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 16,
    paddingRight: 4,
    minHeight: 44,
  },
  close: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' },
  previewContent: { paddingHorizontal: 16, paddingBottom: 12 },
  detailButton: {
    marginHorizontal: 12,
    marginBottom: 12,
    minHeight: 48,
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailButtonLabel: { fontSize: 16, fontWeight: '700', textAlign: 'center' },
});
