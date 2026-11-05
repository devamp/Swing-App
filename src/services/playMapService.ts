import * as Location from 'expo-location';
import { Platform } from 'react-native';
import type { CourtLocation } from '../types';
import Constants from '../constants';
import { courtCoordinate, parseManualCoordinate, type Coordinate } from '../data/playMap';

export type Place = Coordinate & { label: string };
export interface PlaceSearchProvider {
  search(query: string): Promise<Place[]>;
}

// Native iOS geocoding does not need device-location access. Android's native
// geocoder does; keep manual search independent of permission there and on web.
// An authenticated place-search provider can replace this boundary when available.
export const nativePlaceSearch: PlaceSearchProvider = {
  async search(query) {
    if (Platform.OS !== 'ios') return [];
    const places = await Location.geocodeAsync(query);
    return places.slice(0, 5).map((place) => ({ ...place, label: query }));
  },
};
export async function searchPlayMapPlaces(
  query: string,
  courts: CourtLocation[],
  provider: PlaceSearchProvider = nativePlaceSearch,
): Promise<Place[]> {
  const point = parseManualCoordinate(query);
  if (point) return [{ ...point, label: 'Chosen location' }];
  const text = query.trim().toLocaleLowerCase();
  if (!text) return [];
  const local = courts
    .flatMap((court) => {
      const coordinate = courtCoordinate(court);
      return coordinate &&
        [court.name, court.address].some((value) => value?.toLocaleLowerCase().includes(text))
        ? [{ ...coordinate, label: court.name }]
        : [];
    })
    .slice(0, 15);
  if ('portland, or'.includes(text) || text === 'portland')
    local.unshift({ ...Constants.PORTLAND_CENTER });
  return local.length ? local : provider.search(query.trim());
}
