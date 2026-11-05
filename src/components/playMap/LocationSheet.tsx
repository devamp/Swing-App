import { useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button } from 'react-native-paper';
import MapSheet from './MapSheet';
import type { PlayMapColors } from '../../hooks/usePlayMapAppearance';
import { searchPlayMapPlaces, type Place } from '../../services/playMapService';
import type { CourtLocation } from '../../types';
import Constants from '../../constants';

export default function LocationSheet({
  visible,
  onClose,
  onChoose,
  onLocate,
  locating,
  message,
  blocked,
  onSettings,
  courts,
  colors,
}: {
  visible: boolean;
  onClose: () => void;
  onChoose: (place: Place) => void;
  onLocate: () => void;
  locating: boolean;
  message: string;
  blocked: boolean;
  onSettings: () => void;
  courts: CourtLocation[];
  colors: PlayMapColors;
}) {
  const [query, setQuery] = useState('');
  const [places, setPlaces] = useState<Place[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchMessage, setSearchMessage] = useState('');
  const generation = useRef(0);
  const search = async () => {
    if (searching || !query.trim()) return;
    const request = ++generation.current;
    setSearching(true);
    setSearchMessage('');
    try {
      const results = await searchPlayMapPlaces(query, courts);
      if (request !== generation.current) return;
      setPlaces(results);
      if (!results.length)
        setSearchMessage('No location found. Try a court name, address, or latitude, longitude.');
    } catch {
      if (request === generation.current)
        setSearchMessage('Couldn’t search right now. Try a saved court name or coordinates.');
    } finally {
      if (request === generation.current) setSearching(false);
    }
  };
  return (
    <MapSheet visible={visible} title="Choose your search area" onClose={onClose} colors={colors}>
      <Text style={{ color: colors.secondary }}>
        Use your location to find nearby courts and games. Your location is not shared with players.
      </Text>
      <Button
        mode="outlined"
        textColor={colors.accent}
        icon="crosshairs-gps"
        loading={locating}
        disabled={locating}
        contentStyle={styles.action}
        onPress={onLocate}
      >
        Use my location
      </Button>
      {message ? (
        <Text accessibilityLiveRegion="polite" style={{ color: colors.text }}>
          {message}
        </Text>
      ) : null}
      {blocked ? (
        <Button mode="text" textColor={colors.accent} onPress={onSettings}>
          Open location settings
        </Button>
      ) : null}
      <Text style={[styles.label, { color: colors.text }]}>Or search manually</Text>
      <Text style={{ color: colors.secondary }}>
        {Platform.OS === 'ios'
          ? 'Search a city, court, address, or latitude, longitude.'
          : 'Search saved courts by name or address, or enter latitude, longitude.'}
      </Text>
      <TextInput
        value={query}
        onChangeText={(text) => {
          generation.current++;
          setQuery(text);
          setPlaces([]);
          setSearching(false);
          setSearchMessage('');
        }}
        accessibilityLabel="Location search"
        placeholder="Court, address, or 45.52, -122.68"
        placeholderTextColor={colors.secondary}
        returnKeyType="search"
        onSubmitEditing={() => void search()}
        autoCorrect={false}
        style={[
          styles.input,
          { color: colors.text, backgroundColor: colors.background, borderColor: colors.border },
        ]}
      />
      <Button
        mode="contained"
        buttonColor={colors.action}
        textColor="#FFFFFF"
        loading={searching}
        disabled={searching || !query.trim()}
        onPress={() => void search()}
        contentStyle={styles.action}
      >
        Search location
      </Button>
      {searchMessage ? (
        <Text accessibilityLiveRegion="polite" style={{ color: colors.text }}>
          {searchMessage}
        </Text>
      ) : null}
      {places.map((place, index) => (
        <Pressable
          key={`${place.latitude}:${place.longitude}:${index}`}
          accessibilityRole="button"
          onPress={() => onChoose(place)}
          style={[styles.place, { borderColor: colors.border }]}
        >
          <Text style={[styles.label, { color: colors.accent }]}>{place.label}</Text>
          <Text style={{ color: colors.secondary }}>Search this area</Text>
        </Pressable>
      ))}
      <View style={styles.preset}>
        <Text style={{ color: colors.secondary }}>Swing’s home city</Text>
        <Button
          mode="text"
          textColor={colors.accent}
          onPress={() => onChoose(Constants.PORTLAND_CENTER)}
        >
          Portland, OR
        </Button>
      </View>
    </MapSheet>
  );
}
const styles = StyleSheet.create({
  label: { fontSize: 16, fontWeight: '700' },
  input: { borderRadius: 12, padding: 14, fontSize: 16, borderWidth: 1, minHeight: 48 },
  action: { minHeight: 48 },
  place: { padding: 14, borderWidth: 1, borderRadius: 12, gap: 5 },
  preset: { alignItems: 'flex-start', gap: 4 },
});
