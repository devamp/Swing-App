import { useEffect, useMemo, useRef } from 'react';
import { Animated, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import Theme from '../../../theme';

const systems = ['USTA', 'UTR'] as const;
export type TennisSystem = (typeof systems)[number];

type Props = {
  value: TennisSystem;
  warmSurface?: boolean;
  onChange: (system: TennisSystem) => void;
};

export function TennisRatingSlider({ value, onChange, warmSurface = false }: Props) {
  const position = useRef(new Animated.Value(value === 'USTA' ? 0 : 1)).current;
  const halfWidth = useRef(0);
  const selected = value === 'USTA' ? 0 : 1;
  const slideTo = useMemo(
    () => (toValue: number) => {
      Animated.timing(position, { toValue, duration: 150, useNativeDriver: false }).start();
    },
    [position],
  );
  useEffect(() => slideTo(selected), [selected, slideTo]);

  const pan = useMemo(() => {
    const progress = (dx: number) => selected + dx / Math.max(halfWidth.current, 1);
    return PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, { dx, dy }) =>
        Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy),
      onPanResponderMove: (_, { dx }) => position.setValue(progress(dx)),
      onPanResponderRelease: (_, { dx }) => {
        const next = progress(dx) >= 0.5 ? 1 : 0;
        if (next === selected) slideTo(selected);
        else onChange(systems[next]);
      },
      onPanResponderTerminate: () => slideTo(selected),
    });
  }, [onChange, position, selected, slideTo]);

  return (
    <View style={[styles.track, warmSurface && styles.warmTrack]}>
      <View
        style={styles.row}
        onLayout={({ nativeEvent }) => {
          halfWidth.current = nativeEvent.layout.width / 2;
        }}
        {...pan.panHandlers}
      >
        <Animated.View
          pointerEvents="none"
          style={[
            styles.thumb,
            warmSurface && styles.pill,
            {
              left: position.interpolate({
                inputRange: [0, 1],
                outputRange: ['0%', '50%'],
                extrapolate: 'clamp',
              }),
            },
          ]}
        />
        {systems.map((system) => (
          <Pressable
            key={system}
            accessibilityRole="radio"
            accessibilityState={{ checked: system === value }}
            accessibilityLabel={system + ' tennis rating'}
            onPress={() => onChange(system)}
            style={styles.option}
          >
            <Text style={[styles.text, system === value && styles.active]}>{system}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { backgroundColor: Theme.PRIMARY_BORDER, borderRadius: 16, padding: 4 },
  warmTrack: {
    backgroundColor: Theme.WARM_WHITE,
    borderWidth: 1,
    borderColor: Theme.PRIMARY_BORDER,
    borderRadius: 28,
  },
  pill: { borderRadius: 24 },
  row: { flexDirection: 'row' },
  thumb: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: '50%',
    borderRadius: 12,
    backgroundColor: Theme.PRIMARY,
  },
  option: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  text: { color: Theme.PRIMARY, fontWeight: '700', fontSize: 16 },
  active: { color: Theme.SURFACE },
});
