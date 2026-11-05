import { requireOptionalNativeModule } from 'expo';
import type { ComponentType } from 'react';
import { View } from 'react-native';
import type { GlassViewProps } from 'expo-glass-effect';
import { useMapAccessibility } from '../hooks/usePlayMapAppearance';
import type { GlassSurfaceProps } from './GlassSurface';

// Existing development clients may not contain the new native module yet.
const nativeGlass = requireOptionalNativeModule('ExpoGlassEffect');
const glass: typeof import('expo-glass-effect') | null = nativeGlass
  ? require('expo-glass-effect')
  : null;
const NativeGlassView: ComponentType<GlassViewProps> | null =
  glass?.isLiquidGlassAvailable() && glass.isGlassEffectAPIAvailable() ? glass.GlassView : null;

export default function GlassSurface(props: GlassSurfaceProps) {
  const { reduceTransparency, increaseContrast } = useMapAccessibility();
  return NativeGlassView && !reduceTransparency && !increaseContrast ? (
    <NativeGlassView
      {...props}
      style={[props.style, { backgroundColor: 'transparent' }]}
      glassEffectStyle="regular"
      colorScheme="light"
      isInteractive
    />
  ) : (
    <View {...props} />
  );
}
