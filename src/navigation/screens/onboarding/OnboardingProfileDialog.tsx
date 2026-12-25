import MaterialCommunityIcons from '@react-native-vector-icons/material-design-icons/static';
import { Image, Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { Dialog, Portal } from 'react-native-paper';
import Theme from '../../../theme';
import type { OnboardingMatchedPlayerDetails } from './OnboardingFlowTypes';

type Props = {
  visible: boolean;
  onDismiss: () => void;
  onCreateProfile: () => void;
  sport: OnboardingMatchedPlayerDetails['sport'];
};

export default function OnboardingProfileDialog({
  visible,
  onDismiss,
  onCreateProfile,
  sport,
}: Props) {
  return (
    <Portal>
      <Dialog visible={visible} onDismiss={onDismiss} style={styles.dialog}>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          <Image
            source={require('../../../../assets/swing-logo.png')}
            resizeMode="contain"
            style={styles.logo}
            accessible={false}
          />
          <Text style={styles.title} accessibilityRole="header">
            Create your Swing profile
          </Text>
          <Text style={styles.description}>
            Save your play preferences and join {sport.toLowerCase()} matches with players near you.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={onCreateProfile}
            style={({ pressed }) => [styles.action, pressed && styles.pressed]}
          >
            <Text style={styles.actionLabel}>Create profile</Text>
            <MaterialCommunityIcons name="arrow-right" size={20} color={'#DFF599'} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={onDismiss}
            style={({ pressed }) => [styles.secondaryAction, pressed && styles.pressed]}
          >
            <Text style={styles.secondaryLabel}>Maybe later</Text>
          </Pressable>
        </ScrollView>
      </Dialog>
    </Portal>
  );
}

const styles = StyleSheet.create({
  dialog: {
    backgroundColor: Theme.SURFACE,
    borderRadius: 26,
    flexShrink: 1,
    alignSelf: 'center',
    width: '85%',
    maxWidth: 380,
  },
  scroll: { marginTop: 0, flexGrow: 0, borderRadius: 26, overflow: 'hidden' },
  content: { paddingHorizontal: 22, paddingTop: 20, paddingBottom: 10 },
  logo: { width: 104, height: 104, alignSelf: 'center', marginBottom: 12 },
  title: {
    color: Theme.PRIMARY,
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.6,
  },
  description: {
    color: Theme.SUB_TEXT_COLOR,
    fontSize: 15,
    lineHeight: 21,
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 22,
  },
  action: {
    maxWidth: '100%',
    minHeight: 48,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: Theme.PRIMARY,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  actionLabel: {
    flexShrink: 1,
    color: '#DFF599',
    fontWeight: '800',
    fontSize: 15,
    textAlign: 'center',
  },
  pressed: { opacity: 0.78 },
  secondaryAction: { marginTop: 4, minHeight: 46, justifyContent: 'center' },
  secondaryLabel: { color: Theme.PRIMARY, fontSize: 14, fontWeight: '600', textAlign: 'center' },
});
