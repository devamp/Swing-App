import { StyleSheet, Text, View } from 'react-native';
import { TextInput } from 'react-native-paper';
import type { Rating } from '../services/ratings';
import Theme from '../theme';

const fields = {
  USTA: { label: 'USTA (NTRP)', hint: 'Enter 1.5 to 7.0 in steps of 0.5.', placeholder: '3.5' },
  UTR: {
    label: 'UTR',
    hint: 'Enter 1.00 to 16.50 with up to 2 decimal places.',
    placeholder: '7.25',
  },
  DUPR: {
    label: 'DUPR · Pickleball',
    hint: 'Enter 2.000 to 8.000 with up to 3 decimal places.',
    placeholder: '3.750',
  },
};

export function RatingField({
  system,
  invalid,
  warmSurface = false,
  ...input
}: {
  system: Rating['system'];
  invalid: boolean;
  disabled?: boolean;
  warmSurface?: boolean;
  value: string;
  onChangeText: (value: string) => void;
}) {
  const { label, hint, placeholder } = fields[system];
  return (
    <View style={styles.copy}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...input}
        placeholder={placeholder}
        mode="outlined"
        keyboardType="decimal-pad"
        accessibilityLabel={label}
        accessibilityHint={hint}
        error={invalid}
        style={warmSurface ? styles.warmInput : styles.input}
        outlineColor={warmSurface ? Theme.PRIMARY_BORDER : undefined}
        activeOutlineColor={warmSurface ? Theme.PRIMARY : undefined}
        textColor={warmSurface ? Theme.EVERGREEN : undefined}
        outlineStyle={styles.outline}
      />
      <Text accessibilityLiveRegion="polite" style={[styles.hint, invalid && styles.error]}>
        {invalid ? 'Invalid rating. ' : ''}
        {hint}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  copy: { gap: 5 },
  label: { color: Theme.PRIMARY, fontWeight: '800', fontSize: 18 },
  hint: { color: Theme.SUB_TEXT_COLOR, fontSize: 14, lineHeight: 20 },
  error: { color: Theme.DANGER, fontWeight: '600' },
  input: { backgroundColor: Theme.SURFACE },
  warmInput: { backgroundColor: Theme.WARM_WHITE },
  outline: { borderRadius: 16 },
});
