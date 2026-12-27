import { useNavigation } from '@react-navigation/native';
import MaterialCommunityIcons from '@react-native-vector-icons/material-design-icons/static';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Theme from '../../../theme';

type Props = {
  step: 1 | 2 | 3 | 4 | 5;
  title: string;
  description: string;
  onBack?: () => void;
};

export function OnboardingHeader({ step, title, description, onBack }: Props) {
  const navigation = useNavigation();
  return (
    <View>
      <View style={styles.row}>
        {(onBack || navigation.canGoBack()) && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            style={({ pressed }) => [Theme.styles.brandBackButton, pressed && styles.pressed]}
            onPress={onBack ?? (() => navigation.goBack())}
          >
            <MaterialCommunityIcons name="arrow-left" size={22} color={Theme.PRIMARY} />
          </Pressable>
        )}
        <Text
          accessibilityLabel={`Step ${step} of 5`}
          style={[Theme.styles.brandEyebrow, styles.step]}
        >
          Step {step} of 5
        </Text>
        <View style={styles.progress}>
          {[1, 2, 3, 4, 5].map((index) => (
            <View key={index} style={[styles.segment, index <= step && styles.filled]} />
          ))}
        </View>
      </View>
      {step === 4 && <Text style={[Theme.styles.brandEyebrow, styles.optional]}>Optional</Text>}
      <Text accessibilityRole="header" style={Theme.styles.brandTitle}>
        {title}
      </Text>
      <Text style={styles.description}>{description}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 28 },
  pressed: { opacity: 0.75 },
  step: { color: Theme.PRIMARY, flexShrink: 1, letterSpacing: 1.4 },
  progress: { flex: 1, minWidth: 70, flexDirection: 'row', gap: 5 },
  segment: { height: 4, borderRadius: 2, flex: 1, backgroundColor: Theme.PRIMARY_BORDER },
  filled: { backgroundColor: Theme.PRIMARY },
  optional: { color: Theme.PRIMARY, marginBottom: 8 },
  description: { color: Theme.SUB_TEXT_COLOR, fontSize: 16, lineHeight: 23, marginTop: 10 },
});
