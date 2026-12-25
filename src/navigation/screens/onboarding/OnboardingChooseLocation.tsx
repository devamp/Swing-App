import type { StaticScreenProps } from '@react-navigation/core';
import MaterialCommunityIcons from '@react-native-vector-icons/material-design-icons/static';
import { useNavigation } from '@react-navigation/native';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Button } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { requestSearchLocation } from '../../../services/onboardingLocation';
import { hasCoordinates } from '../../../services/matchService/nearbyMatches';
import { OnboardingHeader } from './OnboardingHeader';
import Constants from '../../../constants';
import Theme from '../../../theme';
import type { OnboardingSportParams, SearchCriteria } from './OnboardingFlowTypes';

type OnboardingChooseLocationProps = StaticScreenProps<OnboardingSportParams>;

export function OnboardingChooseLocation({ route }: OnboardingChooseLocationProps) {
  const navigation = useNavigation();
  const [searchCriteria, setSearchCriteria] = useState<SearchCriteria | null>(null);
  const locationRequest = useRef(0);
  const [isRequestingLocation, setIsRequestingLocation] = useState(false);
  const [permissionMessage, setPermissionMessage] = useState('');

  const waitingForSettings = useRef(false);
  const selectedCurrent = searchCriteria?.type === 'Current';
  const highlightCurrent = selectedCurrent || isRequestingLocation;

  const selectCurrentLocation = useCallback(async (returning = false) => {
    const request = ++locationRequest.current;
    const isActive = () => request === locationRequest.current;
    waitingForSettings.current = false;
    setIsRequestingLocation(true);
    setSearchCriteria(null);
    setPermissionMessage('');

    try {
      const result = await requestSearchLocation(isActive, returning);
      if (!isActive() || result === 'cancelled') return;
      if (typeof result !== 'string') {
        setSearchCriteria(result);
      } else if (result === 'disabled') {
        setPermissionMessage('Turn on Location Services and try again, or choose Portland, OR.');
      } else if (result === 'denied' && Platform.OS !== 'web') {
        setPermissionMessage('Tap Use current location to try again, or choose Portland, OR.');
      } else if (Platform.OS === 'web') {
        setPermissionMessage(
          'Allow location in your browser settings and try again, or choose Portland, OR.',
        );
      } else if (result === 'settings') {
        waitingForSettings.current = true;
        setPermissionMessage('Allow location for Swing in Settings, then return here.');
        await Linking.openSettings();
      } else {
        setPermissionMessage(
          'Tap Use current location again to open Settings, or choose Portland, OR.',
        );
      }
    } catch {
      if (!isActive()) return;
      waitingForSettings.current = false;
      setPermissionMessage('Couldn’t get your location. Try again or choose Portland, OR.');
    } finally {
      if (isActive()) setIsRequestingLocation(false);
    }
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active' && waitingForSettings.current) void selectCurrentLocation(true);
    });
    return () => {
      subscription.remove();
      locationRequest.current++;
    };
  }, [selectCurrentLocation]);

  const setPortlandLocation = () => {
    waitingForSettings.current = false;
    // A delayed GPS response must not overwrite a later manual selection.
    locationRequest.current++;
    setIsRequestingLocation(false);
    setPermissionMessage('');
    setSearchCriteria({ type: 'Manual', ...Constants.PORTLAND_CENTER });
  };

  const handleContinue = () => {
    if (!searchCriteria || !hasCoordinates(searchCriteria)) return;

    navigation.navigate('OnboardingSkillAvailability', {
      ...route.params,
      searchCriteria,
    });
  };

  return (
    <SafeAreaView style={Theme.styles.appContainer}>
      <ScrollView
        style={Theme.styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <OnboardingHeader
          step={2}
          title="Where do you want to play?"
          description="Swing uses your chosen location to show the closest matches first. It stays on this device."
        />

        <View style={styles.section}>
          <Pressable
            onPress={() => void selectCurrentLocation()}
            style={[styles.optionButton, highlightCurrent && styles.selectedOptionButton]}
            disabled={isRequestingLocation}
            accessibilityRole="radio"
            accessibilityState={{
              checked: selectedCurrent,
              busy: isRequestingLocation,
              disabled: isRequestingLocation,
            }}
            accessibilityLabel="Use current location"
            accessibilityHint="Allow Swing to find matches closest to you."
          >
            <MaterialCommunityIcons
              name="map-marker-radius-outline"
              size={24}
              color={highlightCurrent ? Theme.SURFACE : Theme.PRIMARY}
            />
            <View style={styles.optionText}>
              <Text style={[styles.optionTitle, highlightCurrent && styles.selectedOptionText]}>
                Use current location
              </Text>
              <Text style={[styles.optionCopy, highlightCurrent && styles.selectedOptionText]}>
                {isRequestingLocation
                  ? 'Finding your location…'
                  : selectedCurrent
                    ? 'Location found. Ready to continue.'
                    : 'Allow location access to find matches near you.'}
              </Text>
            </View>
            {isRequestingLocation ? (
              <ActivityIndicator color={Theme.SURFACE} />
            ) : selectedCurrent ? (
              <MaterialCommunityIcons name="check-circle" size={22} color={Theme.SURFACE} />
            ) : null}
          </Pressable>

          {permissionMessage ? (
            <Text accessibilityRole="alert" style={styles.permissionMessage}>
              {permissionMessage}
            </Text>
          ) : null}

          <View style={styles.dividerRow}>
            <View style={styles.divider} />
            <Text style={styles.dividerText}>OR</Text>
            <View style={styles.divider} />
          </View>

          <Pressable
            onPress={setPortlandLocation}
            style={[
              styles.optionButton,
              searchCriteria?.type === 'Manual' && styles.selectedOptionButton,
            ]}
            accessibilityRole="radio"
            accessibilityState={{
              checked: searchCriteria?.type === 'Manual',
            }}
            accessibilityLabel="Portland, Oregon"
            accessibilityHint="Use the city center without location access."
          >
            <MaterialCommunityIcons
              name="city-variant-outline"
              size={24}
              color={searchCriteria?.type === 'Manual' ? Theme.SURFACE : Theme.PRIMARY}
            />

            <View style={styles.optionText}>
              <Text
                style={[
                  styles.optionTitle,
                  searchCriteria?.type === 'Manual' && styles.selectedOptionText,
                ]}
              >
                Portland, OR
              </Text>

              <Text
                style={[
                  styles.optionCopy,
                  searchCriteria?.type === 'Manual' && styles.selectedOptionText,
                ]}
              >
                Use the city center without location access.
              </Text>
            </View>

            {searchCriteria?.type === 'Manual' && (
              <MaterialCommunityIcons name="check-circle" size={22} color={Theme.SURFACE} />
            )}
          </Pressable>
        </View>

        <Button
          mode="contained"
          icon="chevron-right"
          buttonColor={Theme.PRIMARY}
          textColor={Theme.SURFACE}
          style={[styles.continueButton, !searchCriteria && styles.disabledButton]}
          contentStyle={styles.continueButtonContent}
          labelStyle={styles.continueButtonText}
          onPress={handleContinue}
          disabled={!searchCriteria}
        >
          Continue
        </Button>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 30,
    gap: 20,
  },
  section: {
    gap: 12,
  },
  optionButton: {
    width: '100%',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Theme.SECONDARY,
    minHeight: 76,
    backgroundColor: Theme.SURFACE,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  selectedOptionButton: {
    backgroundColor: Theme.PRIMARY,
    borderColor: Theme.PRIMARY,
  },
  optionText: {
    flex: 1,
    gap: 3,
  },
  optionTitle: {
    color: Theme.TEXT,
    fontSize: 14,
    fontWeight: '800',
  },
  optionCopy: {
    color: Theme.SUB_TEXT_COLOR,
    fontSize: 12,
    lineHeight: 19,
    fontWeight: '500',
  },
  selectedOptionText: {
    color: Theme.SURFACE,
  },
  permissionMessage: {
    color: Theme.PRIMARY,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: Theme.SECONDARY,
  },
  dividerText: {
    color: Theme.SUB_TEXT_COLOR,
    fontSize: 12,
    fontWeight: '800',
  },
  continueButton: {
    marginTop: 6,
    borderRadius: 16,
  },
  continueButtonContent: {
    minHeight: 52,
    flexDirection: 'row-reverse',
  },
  disabledButton: {
    backgroundColor: Theme.SECONDARY,
  },
  continueButtonText: {
    color: Theme.SURFACE,
    fontSize: 16,
    fontWeight: '800',
  },
});
