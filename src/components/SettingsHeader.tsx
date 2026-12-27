import { Pressable, StyleSheet, Text, View } from 'react-native';
import MaterialCommunityIcons from '@react-native-vector-icons/material-design-icons/static';
import Theme from '../theme';

type Props = {
  title: string;
  backLabel: string;
  onBack: () => void;
  disabled?: boolean;
};

export function SettingsHeader({ title, backLabel, onBack, disabled }: Props) {
  return (
    <View style={styles.header}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={backLabel}
        disabled={disabled}
        onPress={onBack}
        style={({ pressed }) => [styles.back, (pressed || disabled) && styles.dimmed]}
      >
        <MaterialCommunityIcons name="arrow-left" size={22} color={Theme.PRIMARY} />
      </Pressable>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 6,
  },
  back: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E4EDDC',
  },
  title: {
    fontWeight: '700',
    fontSize: 25,
    letterSpacing: -0.8,
    color: Theme.PRIMARY,
    flex: 1,
  },
  dimmed: { opacity: 0.65 },
});
