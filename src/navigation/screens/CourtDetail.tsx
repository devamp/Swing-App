import type { StaticScreenProps } from '@react-navigation/core';
import { useNavigation } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import MaterialCommunityIcons from '@react-native-vector-icons/material-design-icons/static';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ActivityIndicator, Button } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { courtService } from '../../services/courtService';
import { courtAmenities, courtCoordinate, courtSports, type CourtResult } from '../../data/playMap';
import { useMapAccessibility, usePlayMapColors } from '../../hooks/usePlayMapAppearance';
import PlayMapCanvas from '../../components/playMap/PlayMapCanvas';
import { sportLabel } from '../../components/playMap/ResultSummary';
import { SwingError } from '../../services/errorService';

export function CourtDetail({ route }: StaticScreenProps<{ courtId: string }>) {
  const navigation = useNavigation();
  const colors = usePlayMapColors();
  const { reduceMotion } = useMapAccessibility();
  const {
    data: court,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['courtDetail', route.params.courtId],
    queryFn: () => courtService.getCourtById(route.params.courtId),
  });
  const coordinate = court && courtCoordinate(court);
  const sports = court ? courtSports(court) : [];
  const amenities = court ? courtAmenities(court) : [];
  const typeLabel =
    court?.courtType === 'public_outdoor'
      ? 'Public outdoor court'
      : court?.courtType === 'public_indoor'
        ? 'Public indoor court'
        : court?.courtType === 'private'
          ? 'Private court'
          : null;
  const directions = async () => {
    if (!court) return;
    const destination = coordinate
      ? `${coordinate.latitude},${coordinate.longitude}`
      : court.address || court.name;
    const url =
      Platform.OS === 'ios'
        ? `https://maps.apple.com/?daddr=${encodeURIComponent(destination)}`
        : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
    try {
      await Linking.openURL(url);
    } catch (error) {
      SwingError.showAlert(error);
    }
  };
  const result: CourtResult | null =
    court && coordinate
      ? { id: `court:${court.id}`, kind: 'court', court, coordinate, sports, distance: 0 }
      : null;
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() =>
            navigation.canGoBack()
              ? navigation.goBack()
              : navigation.navigate('Home', { screen: 'FindMatches' })
          }
          style={styles.back}
        >
          <MaterialCommunityIcons name="arrow-left" size={24} color={colors.accent} />
        </Pressable>
        <Text accessibilityRole="header" style={[styles.heading, { color: colors.accent }]}>
          Court Details
        </Text>
      </View>
      {isLoading ? (
        <ActivityIndicator accessibilityLabel="Loading court" color={colors.accent} />
      ) : isError ? (
        <View style={styles.state}>
          <Text style={{ color: colors.text }}>
            Couldn’t load this court. Check your connection.
          </Text>
          <Button textColor={colors.accent} onPress={() => void refetch()}>
            Try again
          </Button>
        </View>
      ) : !court ? (
        <View style={styles.state}>
          <Text style={{ color: colors.text }}>This court is no longer listed.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={[styles.title, { color: colors.text }]}>{court.name}</Text>
          <Text style={[styles.body, { color: colors.accent }]}>{sportLabel(sports)}</Text>
          {court.address ? (
            <Text style={[styles.body, { color: colors.secondary }]}>{court.address}</Text>
          ) : null}
          {typeLabel ? (
            <Text style={[styles.body, { color: colors.text }]}>{typeLabel}</Text>
          ) : null}
          {result && coordinate ? (
            <View style={[styles.map, { borderColor: colors.border }]}>
              <PlayMapCanvas
                area={{ ...coordinate, latitudeDelta: 0.012, longitudeDelta: 0.012 }}
                results={[result]}
                colors={colors}
                reduceMotion={reduceMotion}
                onMove={() => {}}
                onSelect={() => {}}
              />
            </View>
          ) : null}
          {amenities.length ? (
            <View
              style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <Text style={[styles.heading, { color: colors.text }]}>Amenities</Text>
              {amenities.map((amenity) => (
                <Text key={amenity} style={[styles.body, { color: colors.text }]}>
                  {amenity}
                </Text>
              ))}
            </View>
          ) : null}
          <Button
            mode="contained"
            icon="directions"
            buttonColor={colors.action}
            textColor="#FFFFFF"
            contentStyle={styles.button}
            onPress={() => void directions()}
          >
            Get directions
          </Button>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  back: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  heading: { fontSize: 20, fontWeight: '800', flexShrink: 1 },
  content: { padding: 20, gap: 14 },
  title: { fontSize: 28, fontWeight: '800' },
  body: { fontSize: 16, lineHeight: 24 },
  card: { padding: 18, gap: 10, borderWidth: 1, borderRadius: 18 },
  map: { height: 220, borderWidth: 1, borderRadius: 18, overflow: 'hidden' },
  button: { minHeight: 48 },
  state: { padding: 24, alignItems: 'center', gap: 12 },
});
