import { useCallback, useEffect, useRef, useState } from 'react';
import MaterialCommunityIcons from '@react-native-vector-icons/material-design-icons/static';
import {
  ActivityIndicator,
  AppState,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { getLocationName, requestSearchLocation } from '../../../services/onboardingLocation';
import Constants from '../../../constants';
import Theme from '../../../theme';
import type { SearchCriteria } from './OnboardingFlowTypes';

type OnboardingChooseLocationProps = {
  searchCriteria: SearchCriteria | null;
  setSearchCriteria: (criteria: SearchCriteria | null) => void;
  locationName: string | null;
  setLocationName: (name: string | null) => void;
};

export function OnboardingChooseLocation({
  searchCriteria,
  setSearchCriteria,
  locationName,
  setLocationName,
}: OnboardingChooseLocationProps) {
  const locationRequest = useRef(0);
  const [isRequestingLocation, setIsRequestingLocation] = useState(false);
  const [permissionMessage, setPermissionMessage] = useState('');

  const waitingForSettings = useRef(false);
  const selectedCurrent = searchCriteria?.type === 'Current';
  const highlightCurrent = selectedCurrent || isRequestingLocation;

  const selectCurrentLocation = useCallback(
    async (returning = false) => {
      const request = ++locationRequest.current;
      const isActive = () => request === locationRequest.current;
      waitingForSettings.current = false;
      setIsRequestingLocation(true);
      setSearchCriteria(null);
      setLocationName(null);
      setPermissionMessage('');

      try {
        const result = await requestSearchLocation(isActive, returning);
        if (!isActive() || result === 'cancelled') return;
        if (typeof result !== 'string') {
          setSearchCriteria(result);
          // A place name is optional. Enable Continue as soon as the GPS fix is ready.
          void getLocationName(result).then((name) => {
            if (isActive()) setLocationName(name);
          });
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
    },
    [setSearchCriteria, setLocationName],
  );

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

  return (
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
        accessibilityValue={selectedCurrent && locationName ? { text: locationName } : undefined}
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
                ? (locationName ?? 'Using your current location')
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
  );
}

const styles = StyleSheet.create({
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
});
