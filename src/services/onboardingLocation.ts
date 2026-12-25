import * as Location from 'expo-location';
import { hasCoordinates } from './matchService/nearbyMatches';

export async function getLocationName(point: { latitude: number; longitude: number }) {
  try {
    const [place] = await Location.reverseGeocodeAsync({
      latitude: point.latitude,
      longitude: point.longitude,
    });
    if (!place) return null;
    // Use area names only. A placemark name can contain a house number.
    const city = place.city?.trim() || place.district?.trim() || place.subregion?.trim();
    const region = place.region?.trim();
    return (
      [city, region !== city && region].filter(Boolean).join(', ') || place.country?.trim() || null
    );
  } catch {
    // Matching still works offline or when the geocoder isn't available.
    return null;
  }
}

export async function requestSearchLocation(isActive: () => boolean, returning = false) {
  if (!(await Location.hasServicesEnabledAsync())) return 'disabled';
  let permission = await Location.getForegroundPermissionsAsync();
  if (!isActive()) return 'cancelled';
  if (!permission.granted && permission.canAskAgain && !returning) {
    permission = await Location.requestForegroundPermissionsAsync();
    if (!permission.granted) return permission.canAskAgain ? 'denied' : 'blocked';
  }
  if (!permission.granted) return returning ? 'blocked' : 'settings';
  if (!isActive()) return 'cancelled';

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const { coords } = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('Location timed out')), 15000);
      }),
    ]);
    if (!hasCoordinates(coords)) throw new Error('Invalid coordinates');
    return {
      type: 'Current' as const,
      label: 'Current location' as const,
      latitude: coords.latitude,
      longitude: coords.longitude,
    };
  } finally {
    clearTimeout(timer);
  }
}
