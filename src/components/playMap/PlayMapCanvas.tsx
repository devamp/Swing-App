import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import MaterialCommunityIcons from '@react-native-vector-icons/material-design-icons/static';
import {
  groupMapMarkers,
  type MapArea,
  type MarkerGroup,
  type PlayMapResult,
} from '../../data/playMap';
import type { PlayMapColors } from '../../hooks/usePlayMapAppearance';
import { resultAccessibilityLabel } from './ResultSummary';

export type CanvasProps = {
  area: MapArea;
  results: PlayMapResult[];
  selectedId?: string;
  userId?: string;
  colors: PlayMapColors;
  reduceMotion: boolean;
  onMove: (area: MapArea) => void;
  onSelect: (items: PlayMapResult[]) => void;
};
export default function PlayMapCanvas({
  area,
  results,
  selectedId,
  userId,
  colors,
  reduceMotion,
  onMove,
  onSelect,
}: CanvasProps) {
  const map = useRef<MapView>(null);
  const [ready, setReady] = useState(false);
  const [viewport, setViewport] = useState(area);
  const [size, setSize] = useState({ width: 360, height: 500 });
  useEffect(() => {
    if (!ready) return;
    map.current?.animateToRegion(area, reduceMotion ? 0 : 250);
  }, [area, ready, reduceMotion]);
  const groups = useMemo(
    () => groupMapMarkers(results, viewport, size.width, size.height),
    [results, viewport, size],
  );
  return (
    <MapView
      ref={map}
      style={StyleSheet.absoluteFill}
      initialRegion={area}
      onLayout={(event) => setSize(event.nativeEvent.layout)}
      onMapReady={() => setReady(true)}
      onRegionChangeComplete={(region) => {
        setViewport(region);
        onMove(region);
      }}
      userInterfaceStyle="light"
      showsUserLocation={false}
      showsMyLocationButton={false}
      showsCompass={false}
      rotateEnabled={false}
      pitchEnabled={false}
      loadingEnabled
      loadingIndicatorColor={colors.accent}
      accessibilityLabel="Courts and games map. Use the List button for accessible results."
    >
      {groups.map((group) => (
        <PlayMarker
          key={`${group.id}:${group.items.length}:${group.items.some((item) => item.id === selectedId)}`}
          group={group}
          selected={group.items.some((item) => item.id === selectedId)}
          colors={colors}
          userId={userId}
          onPress={() => {
            if (group.items.length === 1 || viewport.latitudeDelta < 0.003) {
              onSelect(group.items);
              return;
            }
            // Zoom toward a group first. Co-located items remain accessible as a list.
            map.current?.animateToRegion(
              {
                ...group.coordinate,
                latitudeDelta: viewport.latitudeDelta / 3,
                longitudeDelta: viewport.longitudeDelta / 3,
              },
              reduceMotion ? 0 : 250,
            );
          }}
        />
      ))}
    </MapView>
  );
}
function PlayMarker({
  group,
  selected,
  colors,
  userId,
  onPress,
}: {
  group: MarkerGroup;
  selected: boolean;
  colors: PlayMapColors;
  userId?: string;
  onPress: () => void;
}) {
  const clustered = group.items.length > 1;
  const item = group.items[0];
  const game = item.kind === 'game';
  const [tracks, setTracks] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setTracks(false), 800);
    return () => clearTimeout(timer);
  }, []);
  return (
    <Marker
      coordinate={group.coordinate}
      title={
        clustered
          ? `${group.items.length} courts and games`
          : resultAccessibilityLabel(item, userId)
      }
      onPress={(event) => {
        event.stopPropagation();
        onPress();
      }}
      tracksViewChanges={tracks}
      accessibilityLabel={
        clustered
          ? `${group.items.length} courts and games. Zoom or select to explore.`
          : `${game ? 'Game' : 'Court'}, ${item.sports.join(' and ') || 'sport not listed'}, ${game ? item.game.matchName : item.court.name}`
      }
      zIndex={selected ? 20 : clustered ? 10 : game ? 2 : 1}
    >
      <View
        style={[
          styles.marker,
          {
            borderRadius: game && !clustered ? 25 : 10,
            backgroundColor: game && !clustered ? colors.action : colors.surface,
            borderColor: selected ? colors.accent : colors.border,
            borderWidth: selected ? 3 : 2,
          },
        ]}
      >
        {clustered ? (
          <>
            <MaterialCommunityIcons
              name="map-marker-multiple-outline"
              size={20}
              color={colors.accent}
            />
            <Text style={[styles.count, { color: colors.text }]}>{group.items.length}</Text>
          </>
        ) : (
          <>
            {item.sports.length ? (
              item.sports.map((sport) => (
                <MaterialCommunityIcons
                  key={sport}
                  name={sport === 'tennis' ? 'tennis' : 'table-tennis'}
                  size={22}
                  color={game ? '#FFFFFF' : colors.accent}
                />
              ))
            ) : (
              <MaterialCommunityIcons name="map-marker-outline" size={22} color={colors.accent} />
            )}
            {game ? (
              <MaterialCommunityIcons name="account-group" size={13} color="#FFFFFF" />
            ) : (
              <MaterialCommunityIcons name="grid" size={13} color={colors.accent} />
            )}
          </>
        )}
      </View>
    </Marker>
  );
}
const styles = StyleSheet.create({
  marker: {
    minWidth: 44,
    minHeight: 44,
    padding: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  count: { fontSize: 15, fontWeight: '800' },
});
