import type { PropsWithChildren } from 'react';
import { View, type ViewProps } from 'react-native';

export type GlassSurfaceProps = PropsWithChildren<ViewProps>;

// Android and web retain the same shape, colors, and sliding interaction.
export default function GlassSurface(props: GlassSurfaceProps) {
  return <View {...props} />;
}
