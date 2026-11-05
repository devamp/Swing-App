import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';
import Theme from '../theme';

export function useMapAccessibility() {
  // Start with solid surfaces and no motion until preferences have been read.
  const [reduceTransparency, setTransparency] = useState(true);
  const [increaseContrast, setContrast] = useState(true);
  const [reduceMotion, setMotion] = useState(true);
  useEffect(() => {
    let active = true;
    const load = async () => {
      const values = await Promise.allSettled([
        Platform.OS === 'ios'
          ? AccessibilityInfo.isReduceTransparencyEnabled()
          : Promise.resolve(false),
        Platform.OS === 'ios'
          ? AccessibilityInfo.isDarkerSystemColorsEnabled()
          : Platform.OS === 'android'
            ? AccessibilityInfo.isHighTextContrastEnabled()
            : Promise.resolve(false),
        AccessibilityInfo.isReduceMotionEnabled(),
      ]);
      if (!active) return;
      if (values[0].status === 'fulfilled') setTransparency(values[0].value);
      if (values[1].status === 'fulfilled') setContrast(values[1].value);
      if (values[2].status === 'fulfilled') setMotion(values[2].value);
    };
    void load();
    const subscriptions = [
      AccessibilityInfo.addEventListener('reduceTransparencyChanged', setTransparency),
      AccessibilityInfo.addEventListener(
        Platform.OS === 'android' ? 'highTextContrastChanged' : 'darkerSystemColorsChanged',
        setContrast,
      ),
      AccessibilityInfo.addEventListener('reduceMotionChanged', setMotion),
    ];
    return () => {
      active = false;
      subscriptions.forEach((subscription) => subscription.remove());
    };
  }, []);
  return { reduceTransparency, increaseContrast, reduceMotion };
}
export function usePlayMapColors() {
  return {
    background: Theme.BACKGROUND,
    surface: Theme.SURFACE,
    text: '#152B25',
    secondary: Theme.SUB_TEXT_COLOR,
    accent: Theme.PRIMARY,
    soft: Theme.PRIMARY_LIGHT,
    border: Theme.PRIMARY_BORDER,
    action: Theme.PRIMARY,
  };
}
export type PlayMapColors = ReturnType<typeof usePlayMapColors>;
