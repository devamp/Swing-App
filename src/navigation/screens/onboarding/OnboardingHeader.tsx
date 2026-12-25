import { useNavigation } from '@react-navigation/native';
import { StyleSheet, Text, View } from 'react-native';
import { IconButton } from 'react-native-paper';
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
          <IconButton
            icon="arrow-left"
            accessibilityLabel="Back"
            iconColor={Theme.PRIMARY}
            style={styles.back}
            onPress={onBack ?? (() => navigation.goBack())}
          />
        )}
        <Text style={styles.step}>Step {step} of 5</Text>
        {[1, 2, 3, 4, 5].map((index) => (
          <View key={index} style={[styles.segment, index <= step && styles.filled]} />
        ))}
      </View>
      <Text accessibilityRole="header" style={Theme.styles.screenHeader}>
        {title}
      </Text>
      <Text style={Theme.styles.subtext}>{description}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 16 },
  back: { margin: 0, marginLeft: -10 },
  step: { color: Theme.PRIMARY, fontSize: 14, fontWeight: '700', marginRight: 10 },
  segment: { height: 5, borderRadius: 3, flex: 1, backgroundColor: Theme.PRIMARY_BORDER },
  filled: { backgroundColor: Theme.PRIMARY },
});
