import * as Location from 'expo-location';
import { hasCoordinates } from './matchService/nearbyMatches';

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
