import type { StaticScreenProps } from '@react-navigation/core';
import { useNavigation } from '@react-navigation/native';
import MaterialCommunityIcons from '@react-native-vector-icons/material-design-icons/static';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Theme from '../../../theme';
import type {
  OnboardingMatchedPlayerDetails,
  OnboardingMatchPreferencesParams,
} from './OnboardingFlowTypes';
import OnboardingMatchFacts from './OnboardingMatchFacts';
import OnboardingProfileDialog from './OnboardingProfileDialog';
import OnboardingMatchLocation from './OnboardingMatchLocation';

export type OnboardingPlayerDetailsParams = OnboardingMatchedPlayerDetails;

type OnboardingPlayerDetailsProps = StaticScreenProps<
  OnboardingPlayerDetailsParams & OnboardingMatchPreferencesParams
>;

export function OnboardingPlayerDetails({ route }: OnboardingPlayerDetailsProps) {
  const navigation = useNavigation();
  const { id: _id, name, sport, matchDetails, ...preferences } = route.params;
  const { locationName, matchName, playersNeeded, playDate, playTime } = matchDetails;
  const [isDialogVisible, setIsDialogVisible] = useState(false);
  const hideDialog = () => setIsDialogVisible(false);
  const handleSignUpClick = () => {
    hideDialog();
    navigation.navigate('SignUp', preferences);
  };

  return (
    <>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View>
            <View style={styles.topRow}>
              <Pressable
                onPress={() => navigation.goBack()}
                accessibilityRole="button"
                accessibilityLabel="Go back"
                hitSlop={10}
                style={[Theme.styles.backButton, styles.backButton]}
              >
                <MaterialCommunityIcons name="arrow-left" size={23} color={Theme.PRIMARY} />
              </Pressable>
              <View style={styles.sportBadge}>
                <MaterialCommunityIcons
                  name={sport === 'Tennis' ? 'tennis' : 'table-tennis'}
                  size={15}
                  color={Theme.PRIMARY}
                />
                <Text style={styles.sportText}>{sport}</Text>
              </View>
            </View>
            <Text style={styles.title} accessibilityRole="header">
              {locationName || 'Match details'}
            </Text>
            {matchName ? <Text style={styles.matchName}>{matchName}</Text> : null}
            <View style={styles.schedule}>
              <View style={styles.scheduleItem}>
                <MaterialCommunityIcons
                  name="calendar-blank-outline"
                  size={16}
                  color={Theme.PRIMARY}
                />
                <Text style={styles.scheduleText}>{playDate}</Text>
              </View>
              <View style={styles.scheduleItem}>
                <MaterialCommunityIcons name="clock-outline" size={16} color={Theme.PRIMARY} />
                <Text style={styles.scheduleText}>{playTime}</Text>
              </View>
            </View>
          </View>

          <OnboardingMatchLocation
            sport={sport}
            matchDetails={matchDetails}
            searchCriteria={preferences.searchCriteria}
          />

          <OnboardingMatchFacts matchDetails={matchDetails} name={name} />
        </ScrollView>
      </SafeAreaView>

      <SafeAreaView
        edges={{ left: 'additive', right: 'additive', bottom: 'maximum' }}
        style={styles.stickyFooter}
      >
        <View style={styles.footerCopy}>
          <Text style={styles.footerTitle}>Ready to play?</Text>
          <Text style={styles.footerSubtitle}>
            {playersNeeded} {playersNeeded === 1 ? 'spot' : 'spots'} open
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityHint="Opens the Swing profile invitation"
          onPress={() => setIsDialogVisible(true)}
          style={({ pressed }) => [styles.action, pressed && styles.pressed]}
        >
          <Text style={styles.actionLabel}>I'm interested</Text>
          <MaterialCommunityIcons name="arrow-right" size={19} color={Theme.PRIMARY} />
        </Pressable>
      </SafeAreaView>

      <OnboardingProfileDialog
        visible={isDialogVisible}
        sport={sport}
        onDismiss={hideDialog}
        onCreateProfile={handleSignUpClick}
      />
    </>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Theme.BACKGROUND },
  scrollContent: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 20, gap: 16 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 12,
  },
  backButton: { marginBottom: 0 },
  sportBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#E0F2E5',
  },
  sportText: { color: Theme.PRIMARY, fontSize: 12, fontWeight: '700', flexShrink: 1 },
  title: {
    color: Theme.PRIMARY,
    fontSize: 25,
    lineHeight: 30,
    letterSpacing: -0.6,
    fontWeight: '800',
  },
  matchName: {
    color: Theme.SUB_TEXT_COLOR,
    fontSize: 14,
    lineHeight: 19,
    marginTop: 4,
  },
  schedule: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  scheduleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: '100%',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Theme.PRIMARY_BORDER,
    backgroundColor: Theme.SURFACE,
  },
  scheduleText: { color: Theme.PRIMARY, fontSize: 13, fontWeight: '600', flexShrink: 1 },
  stickyFooter: {
    backgroundColor: Theme.PRIMARY,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  footerCopy: { gap: 3, maxWidth: '100%' },
  footerTitle: { color: Theme.SURFACE, fontSize: 16, fontWeight: '800', letterSpacing: -0.3 },
  footerSubtitle: { color: Theme.ON_PRIMARY_MUTED, fontSize: 13 },
  action: {
    maxWidth: '100%',
    minHeight: 48,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: '#DFF599',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  actionLabel: {
    flexShrink: 1,
    color: Theme.PRIMARY,
    fontWeight: '800',
    fontSize: 15,
    textAlign: 'center',
  },
  pressed: { opacity: 0.78 },
});
