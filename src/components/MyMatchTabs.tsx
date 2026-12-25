import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { useMapAccessibility } from '../hooks/usePlayMapAppearance';
import Theme from '../theme';
import GlassSurface from './GlassSurface';

const labels = ['Upcoming', 'Hosted'];
const inset = 4;

type Props = {
  selected: number;
  onSelect: (index: number) => void;
};

export default function MyMatchTabs({ selected, onSelect }: Props) {
  const { reduceMotion } = useMapAccessibility();
  const [width, setWidth] = useState(0);
  const rail = useRef<View>(null);
  const position = useRef(new Animated.Value(0)).current;
  const segment = Math.max(0, (width - inset * 2) / labels.length);

  useEffect(() => {
    const target = selected * segment;
    if (reduceMotion) {
      position.setValue(target);
      return;
    }
    const animation = Animated.timing(position, {
      toValue: target,
      duration: 210,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [position, reduceMotion, segment, selected]);

  // Leave taps to Pressable and commit a drag on release.
  const drag = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponderCapture: (_, { dx, dy }) =>
          Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy),
        onPanResponderRelease: ({ nativeEvent: { pageX } }) => {
          rail.current?.measureInWindow((left, _, railWidth) => {
            if (railWidth <= inset * 2) return;
            const fraction = (pageX - left - inset) / (railWidth - inset * 2);
            const index = Math.max(
              0,
              Math.min(labels.length - 1, Math.floor(fraction * labels.length)),
            );
            if (index !== selected) onSelect(index);
          });
        },
      }),
    [onSelect, selected],
  );

  return (
    <View
      ref={rail}
      onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
      style={styles.rail}
      {...drag.panHandlers}
    >
      <GlassSurface pointerEvents="none" style={[StyleSheet.absoluteFill, styles.track]} />
      {segment > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[styles.thumb, { width: segment, transform: [{ translateX: position }] }]}
        >
          <GlassSurface style={styles.highlight} />
        </Animated.View>
      )}
      {labels.map((label, index) => (
        <Pressable
          key={label}
          accessibilityRole="tab"
          accessibilityLabel={label + ' matches'}
          accessibilityState={{ selected: index === selected }}
          onPress={() => index !== selected && onSelect(index)}
          style={styles.tab}
        >
          <Text
            adjustsFontSizeToFit
            numberOfLines={1}
            style={[styles.text, selected === index && styles.active]}
          >
            {label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  rail: {
    flexDirection: 'row',
    padding: inset,
    borderRadius: 40,
  },
  track: {
    borderRadius: 40,
    backgroundColor: '#E5ECE8',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Theme.PRIMARY_BORDER,
  },
  thumb: {
    position: 'absolute',
    top: inset,
    left: inset,
    bottom: inset,
    shadowColor: Theme.PRIMARY,
    shadowOpacity: 0.15,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
  },
  highlight: {
    flex: 1,
    borderRadius: 36,
    backgroundColor: Theme.SURFACE,
    borderWidth: 1,
    borderColor: '#FFFFFFDB',
    elevation: 2,
  },
  tab: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 4,
    paddingVertical: 6,
  },
  text: {
    textAlign: 'center',
    color: Theme.SUB_TEXT_COLOR,
    fontWeight: '500',
    fontSize: 14,
  },
  active: { color: Theme.PRIMARY, fontWeight: '700' },
});
