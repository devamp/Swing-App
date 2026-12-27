import MaterialCommunityIcons from '@react-native-vector-icons/material-design-icons/static';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Theme from '../theme';

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  inverse?: boolean;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
};

export default function BrandButton({
  label,
  onPress,
  disabled = false,
  loading = false,
  inverse = false,
  compact = false,
  style,
  accessibilityHint,
}: Props) {
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        inverse && styles.inverse,
        compact && styles.compact,
        style,
        disabled && !loading && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.label, inverse && styles.inverseLabel, compact && styles.compactLabel]}>
        {label}
      </Text>
      <View style={[styles.arrow, inverse && styles.inverseArrow]} aria-hidden>
        {loading ? (
          <ActivityIndicator color={Theme.GOLD} />
        ) : (
          <MaterialCommunityIcons name="arrow-right" size={21} color={Theme.GOLD} />
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignSelf: 'stretch',
    backgroundColor: Theme.PRIMARY,
    borderRadius: 40,
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 24,
    paddingRight: 14,
    paddingVertical: 14,
    gap: 12,
  },
  inverse: { backgroundColor: Theme.IVORY },
  compact: {
    alignSelf: 'center',
    maxWidth: '100%',
    minHeight: 48,
    paddingVertical: 8,
    paddingLeft: 16,
    paddingRight: 8,
    gap: 8,
  },
  label: { color: Theme.IVORY, fontSize: 17, fontWeight: '700', flexShrink: 1 },
  inverseLabel: { color: Theme.PRIMARY },
  compactLabel: { fontSize: 15 },
  arrow: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Theme.EVERGREEN,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inverseArrow: { backgroundColor: Theme.PRIMARY },
  disabled: { opacity: 0.45 },
  pressed: { opacity: 0.75 },
});
