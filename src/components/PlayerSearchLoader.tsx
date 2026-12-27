import { useEffect, useRef } from 'react';
import { Animated, Easing, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialCommunityIcons from '@react-native-vector-icons/material-design-icons/static';

import Theme from '../theme';
import CourtBackground from './CourtBackground';

type PulseRingProps = {
  delay: number;
};

function PulseRing({ delay }: PulseRingProps) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(progress, {
          toValue: 1,
          duration: 2200,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(progress, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ]),
    );

    animation.start();

    return () => animation.stop();
  }, [delay, progress]);

  const scale = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.45, 2.6],
  });

  const opacity = progress.interpolate({
    inputRange: [0, 0.2, 1],
    outputRange: [0, 0.45, 0],
  });

  return (
    <Animated.View
      style={[
        styles.pulseRing,
        {
          opacity,
          transform: [{ scale }],
        },
      ]}
    />
  );
}

export default function PlayerSearchLoader({ reduceMotion }: { reduceMotion: boolean }) {
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <CourtBackground variant="search" />
      <View style={styles.radar} aria-hidden>
        {!reduceMotion && (
          <>
            <PulseRing delay={0} />
            <PulseRing delay={800} />
          </>
        )}
        <View style={styles.center}>
          <MaterialCommunityIcons name="map-marker-outline" size={42} color={Theme.GOLD} />
        </View>
      </View>
      <Text style={styles.title} accessibilityRole="progressbar" accessibilityLiveRegion="polite">
        Finding your next match<Text style={styles.period}>.</Text>
      </Text>
      <Text style={styles.subtitle}>Looking for games near you.</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.EVERGREEN,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  radar: { height: 196, alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  pulseRing: {
    position: 'absolute',
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 1,
    borderColor: Theme.GOLD,
  },
  center: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.PRIMARY,
    borderColor: Theme.GOLD,
    borderWidth: 1,
  },
  title: { ...Theme.styles.brandTitle, maxWidth: 300, textAlign: 'center', color: Theme.IVORY },
  period: { color: Theme.GOLD },
  subtitle: {
    marginTop: 12,
    textAlign: 'center',
    color: Theme.ON_PRIMARY_MUTED,
    fontSize: 16,
    lineHeight: 22,
  },
});
