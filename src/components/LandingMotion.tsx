import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet } from 'react-native';

export function useLandingEntrance() {
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    let active = true;
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: 950,
      easing: Easing.linear,
      isInteraction: false,
      useNativeDriver: true,
    });

    const finish = () => {
      if (active) progress.setValue(1);
    };
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (reduced) => {
      if (reduced) finish();
    });
    AccessibilityInfo.isReduceMotionEnabled().then((reduced) => {
      if (!active) return;
      if (reduced) finish();
      else animation.start();
    }, finish);
    return () => {
      active = false;
      subscription.remove();
      animation.stop();
    };
  }, [progress]);

  const opacity = progress.interpolate({
    inputRange: [0, 0.45, 1],
    outputRange: [0.65, 1, 1],
  });
  return { progress, opacity };
}

// Sample the two printed arcs in the illustration's 1024 × 1536 coordinate space.
const trails = [
  [
    [499, 570],
    [522, 563],
    [544, 553],
    [565, 540],
    [584, 521],
  ],
  [
    [289, 939],
    [319, 916],
    [349, 901],
    [380, 890],
    [411, 885],
  ],
];

export function BallTrails({ progress }: { progress: Animated.Value }) {
  return trails.map((points, trail) =>
    points.map(([x, y], index) => {
      const start = 0.19 + trail * 0.29 + index * 0.065;
      const opacity = progress.interpolate({
        inputRange: [start, start + 0.09, start + 0.24],
        outputRange: [0, 0.95, 0],
        extrapolate: 'clamp',
      });
      return (
        <Animated.View
          key={x}
          style={[
            styles.glint,
            { left: `${(x / 1024) * 100}%`, top: `${(y / 1536) * 100}%`, opacity },
          ]}
        />
      );
    }),
  );
}

const styles = StyleSheet.create({
  glint: {
    position: 'absolute',
    width: '2%',
    aspectRatio: 1,
    transform: [{ translateX: '-50%' }, { translateY: '-50%' }],
    borderRadius: 20,
    backgroundColor: '#FFFBD8',
  },
});
