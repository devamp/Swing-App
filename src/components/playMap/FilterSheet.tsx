import { StyleSheet, Text, View } from 'react-native';
import { Button } from 'react-native-paper';
import SelectableChip from '../SelectableChip';
import MapSheet from './MapSheet';
import { DEFAULT_FILTERS, type PlayMapFilters } from '../../data/playMap';
import type { PlayMapColors } from '../../hooks/usePlayMapAppearance';

export default function FilterSheet({
  visible,
  filters,
  onChange,
  onClose,
  colors,
}: {
  visible: boolean;
  filters: PlayMapFilters;
  onChange: (filters: PlayMapFilters) => void;
  onClose: () => void;
  colors: PlayMapColors;
}) {
  const options = <K extends keyof PlayMapFilters>(
    key: K,
    choices: { value: PlayMapFilters[K]; label: string }[],
  ) => (
    <View style={styles.choices}>
      {choices.map(({ value, label }) => (
        <SelectableChip
          key={String(value)}
          label={label}
          selected={filters[key] === value}
          onPress={() => onChange({ ...filters, [key]: value })}
          colors={colors}
        />
      ))}
    </View>
  );
  return (
    <MapSheet visible={visible} title="Find your next game" onClose={onClose} colors={colors}>
      <Text style={{ color: colors.secondary }}>
        Filters apply to both map and list. Skill and play time apply to games only.
      </Text>
      <Text style={[styles.label, { color: colors.text }]}>Show</Text>
      {options('openOnly', [
        { value: false, label: 'Courts and games' },
        { value: true, label: 'Open games only' },
      ])}
      <Text style={[styles.label, { color: colors.text }]}>Sport</Text>
      {options('sport', [
        { value: 'all', label: 'Both sports' },
        { value: 'tennis', label: 'Tennis' },
        { value: 'pickleball', label: 'Pickleball' },
      ])}
      <Text style={{ color: colors.secondary }}>
        Courts without a listed sport appear under Both sports.
      </Text>
      <Text style={[styles.label, { color: colors.text }]}>Skill level · games</Text>
      {options('skill', [
        { value: 'any', label: 'Any level' },
        { value: 'beginner', label: 'Beginner' },
        { value: 'casual', label: 'Casual' },
        { value: 'intermediate', label: 'Intermediate' },
        { value: 'advanced', label: 'Advanced' },
        { value: 'competitive', label: 'Competitive' },
      ])}
      <Text style={{ color: colors.secondary }}>
        Games welcoming all levels are always included.
      </Text>
      <Text style={[styles.label, { color: colors.text }]}>Play time · games</Text>
      {options('time', [
        { value: 'any', label: 'Any upcoming time' },
        { value: 'today', label: 'Today' },
        { value: 'week', label: 'Next 7 days' },
        { value: 'evening', label: 'Evenings · after 5 pm' },
      ])}
      <Text style={{ color: colors.secondary }}>Times use your device’s time zone.</Text>
      <Button
        mode="text"
        textColor={colors.accent}
        onPress={() => onChange({ ...DEFAULT_FILTERS })}
      >
        Reset filters
      </Button>
      <Button
        mode="contained"
        buttonColor={colors.action}
        textColor="#FFFFFF"
        contentStyle={styles.action}
        onPress={onClose}
      >
        Show results
      </Button>
    </MapSheet>
  );
}
const styles = StyleSheet.create({
  label: { fontSize: 16, fontWeight: '700' },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  action: { minHeight: 48 },
});
