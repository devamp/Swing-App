import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import MaterialCommunityIcons from '@react-native-vector-icons/material-design-icons/static';
import Theme from '../../../theme';

type Props = {
  title: string;
  description?: string;
  selected: boolean;
  busy?: boolean;
  leading?: ReactNode;
  onPress: () => void;
};

export function OnboardingChoice({
  title,
  description,
  selected,
  busy = false,
  leading,
  onPress,
}: Props) {
  const highlighted = selected || busy;
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected, busy, disabled: busy }}
      accessibilityLabel={description ? `${title}. ${description}` : title}
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        highlighted && styles.selected,
        pressed && styles.pressed,
      ]}
    >
      {leading}
      <View style={styles.copy}>
        <Text style={[styles.title, highlighted && styles.selectedTitle]}>{title}</Text>
        {description && (
          <Text style={[styles.description, highlighted && styles.selectedDescription]}>
            {description}
          </Text>
        )}
      </View>
      {busy ? (
        <ActivityIndicator color={Theme.GOLD} />
      ) : (
        <MaterialCommunityIcons
          name={selected ? 'check-circle' : 'circle-outline'}
          size={24}
          color={selected ? Theme.GOLD : '#71877E'}
        />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 92,
    padding: 16,
    backgroundColor: Theme.WARM_WHITE,
    borderWidth: 1,
    borderColor: Theme.PRIMARY_BORDER,
    borderRadius: 20,
  },
  selected: { backgroundColor: Theme.PRIMARY, borderColor: Theme.PRIMARY },
  pressed: { opacity: 0.78 },
  copy: { flex: 1, gap: 4 },
  title: { color: Theme.PRIMARY, fontWeight: '800', fontSize: 18, letterSpacing: -0.35 },
  selectedTitle: { color: Theme.IVORY },
  description: { color: Theme.SUB_TEXT_COLOR, fontSize: 14, lineHeight: 20 },
  selectedDescription: { color: Theme.ON_PRIMARY_MUTED },
});
