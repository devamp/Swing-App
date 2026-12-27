import MaterialCommunityIcons from '@react-native-vector-icons/material-design-icons/static';
import * as Linking from 'expo-linking';
import { useRef } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, type LatLng } from 'react-native-maps';
import { getSavedSearchCenter, hasCoordinates } from '../../../services/matchService/nearbyMatches';
import Theme from '../../../theme';
import type {
  MatchDetails,
  OnboardingMatchedPlayerDetails,
  SearchCriteria,
} from './OnboardingFlowTypes';

type Props = {
  matchDetails: MatchDetails;
  searchCriteria: SearchCriteria;
  sport: OnboardingMatchedPlayerDetails['sport'];
};

const PIN_SIZE = 36;
const TIP_HEIGHT = 6;

export default function OnboardingMatchLocation({ matchDetails, searchCriteria, sport }: Props) {
  const { latitude, longitude, locationName, courtType, distance } = matchDetails;
  const venue = { latitude, longitude };
  const title = locationName?.trim() || 'Match location';
  const user = searchCriteria.type === 'Current' ? getSavedSearchCenter(searchCriteria) : null;
  const description = [courtType, user && distance].filter(Boolean).join(' · ');
  const map = useRef<MapView>(null);
  const firstFix = useRef<LatLng | null>(null);

  function fitMap(position: LatLng | null) {
    if (!position) return;
    if (
      Math.abs(latitude - position.latitude) < 0.001 &&
      Math.abs(longitude - position.longitude) < 0.001
    ) {
      map.current?.animateToRegion({ ...venue, latitudeDelta: 0.009, longitudeDelta: 0.009 }, 0);
      return;
    }
    map.current?.fitToCoordinates([venue, position], {
      animated: false,
      edgePadding: { top: 52, right: 36, bottom: 36, left: 36 },
    });
  }

  async function openMaps() {
    try {
      await Linking.openURL(
        `https://maps.apple.com/?ll=${latitude},${longitude}&q=${encodeURIComponent(title)}`,
      );
    } catch {
      Alert.alert('Couldn’t open Apple Maps', 'Please try again.');
    }
  }

  return (
    <View style={styles.card}>
      <MapView
        ref={map}
        style={styles.map}
        initialRegion={{ ...venue, latitudeDelta: 0.009, longitudeDelta: 0.009 }}
        showsUserLocation={!!user}
        showsMyLocationButton={false}
        toolbarEnabled={false}
        rotateEnabled={false}
        pitchEnabled={false}
        moveOnMarkerPress={false}
        onMapReady={() => fitMap(firstFix.current ?? user)}
        onUserLocationChange={({ nativeEvent: { coordinate } }) => {
          // Refine the initial framing once, then leave the camera under the player's control.
          if (!user || firstFix.current || !coordinate || !hasCoordinates(coordinate)) return;
          firstFix.current = { latitude: coordinate.latitude, longitude: coordinate.longitude };
          fitMap(firstFix.current);
        }}
      >
        <Marker
          coordinate={venue}
          title={title}
          accessibilityLabel={`${sport} at ${title}`}
          anchor={{ x: 0.5, y: 1 }}
          centerOffset={{ x: 0, y: -(PIN_SIZE + TIP_HEIGHT) / 2 }}
        >
          <View style={styles.pin}>
            <View style={styles.pinHead}>
              <MaterialCommunityIcons
                name={sport === 'Tennis' ? 'tennis' : 'table-tennis'}
                color={Theme.SURFACE}
                size={21}
                allowFontScaling={false}
              />
            </View>
            <View style={styles.pinTip} />
          </View>
        </Marker>
      </MapView>
      <View style={styles.caption}>
        <View style={styles.location}>
          <Text style={styles.name}>{title}</Text>
          {description ? <Text style={styles.description}>{description}</Text> : null}
        </View>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={`Open ${title} in Apple Maps`}
          onPress={openMaps}
          style={({ pressed }) => [styles.link, pressed && styles.pressed]}
        >
          <Text style={styles.linkText}>Apple Maps</Text>
          <MaterialCommunityIcons name="open-in-new" size={13} color={Theme.SUB_TEXT_COLOR} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    backgroundColor: Theme.WARM_WHITE,
    borderColor: Theme.PRIMARY_BORDER,
    borderWidth: 1,
    overflow: 'hidden',
    boxShadow: '0 2px 8px rgba(22, 61, 56, 0.05)',
  },
  map: { width: '100%', height: 160 },
  pin: { alignItems: 'center' },
  pinHead: {
    width: PIN_SIZE,
    height: PIN_SIZE,
    borderRadius: PIN_SIZE / 2,
    backgroundColor: Theme.PRIMARY,
    borderWidth: 2,
    borderColor: Theme.SURFACE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinTip: {
    borderLeftWidth: TIP_HEIGHT,
    borderRightWidth: TIP_HEIGHT,
    borderTopWidth: TIP_HEIGHT,
    borderColor: 'transparent',
    borderTopColor: Theme.PRIMARY,
  },
  caption: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 7,
    columnGap: 10,
  },
  location: { flexGrow: 1, flexBasis: 130, gap: 3 },
  name: { fontSize: 14, fontWeight: '700', color: Theme.PRIMARY },
  description: { fontSize: 12, color: Theme.SUB_TEXT_COLOR },
  link: { flexDirection: 'row', alignItems: 'center', gap: 3, minHeight: 44, maxWidth: '100%' },
  linkText: {
    flexShrink: 1,
    color: Theme.SUB_TEXT_COLOR,
    fontWeight: '500',
    fontSize: 12,
  },
  pressed: { opacity: 0.65 },
});
