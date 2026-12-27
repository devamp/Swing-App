import { useCallback, useEffect, useRef, useState } from 'react';
import MaterialCommunityIcons from '@react-native-vector-icons/material-design-icons/static';
import { AppState, Linking, Platform, StyleSheet, Text, View } from 'react-native';
import { getLocationName, requestSearchLocation } from '../../../services/onboardingLocation';
import Constants from '../../../constants';
import Theme from '../../../theme';
import { OnboardingChoice } from './OnboardingChoice';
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

  const selectedManual = searchCriteria?.type === 'Manual';

  return (
    <View style={styles.section}>
      <OnboardingChoice
        title="Use current location"
        description={
          isRequestingLocation
            ? 'Finding your location…'
            : selectedCurrent
              ? (locationName ?? 'Using your current location')
              : 'Allow location access to find matches near you.'
        }
        selected={selectedCurrent}
        busy={isRequestingLocation}
        onPress={() => void selectCurrentLocation()}
        leading={
          <MaterialCommunityIcons
            name="map-marker-radius-outline"
            size={24}
            color={highlightCurrent ? Theme.GOLD : Theme.PRIMARY}
          />
        }
      />
      {permissionMessage ? (
        <Text accessibilityRole="alert" style={styles.permissionMessage}>
          {permissionMessage}
        </Text>
      ) : null}
      <OnboardingChoice
        title="Portland, OR"
        description="Use the city center without location access."
        selected={selectedManual}
        onPress={setPortlandLocation}
        leading={
          <MaterialCommunityIcons
            name="city-variant-outline"
            size={24}
            color={selectedManual ? Theme.GOLD : Theme.PRIMARY}
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 12 },
  permissionMessage: { color: Theme.DANGER, fontSize: 14, lineHeight: 20 },
});
