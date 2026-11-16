import type { ReactNode } from 'react';
import { Screen } from 'react-native-screens';
import { usesNativeTabs } from './nativeTabs';

// UIKit finds the scroll view through the first child of each nested view.
// Wrap scrolling content directly so backgrounds and headers cannot hide it
// from the bottom-edge mask configuration.
export function TabScrollContent({ children }: { children: ReactNode }) {
  if (!usesNativeTabs) return <>{children}</>;

  return (
    <Screen
      activityState={2}
      style={{ flex: 1, width: '100%' }}
      scrollEdgeEffects={{
        bottom: 'hidden',
        top: 'automatic',
        left: 'automatic',
        right: 'automatic',
      }}
    >
      {children}
    </Screen>
  );
}
