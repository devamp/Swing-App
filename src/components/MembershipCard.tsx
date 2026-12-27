import { useEffect, useState } from 'react';
import { useReduceMotion } from '../hooks/useReduceMotion';
import {
  Animated,
  Easing,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Theme from '../theme';
import type { ProfileSport } from '../types';
import { getPlayerInitials } from '../utils';

type Props = {
  name: string;
  location?: string;
  photo?: string | null;
  sports: ProfileSport[];
  createdAt?: Date;
};

export function MembershipCard({ name, location, photo, sports, createdAt }: Props) {
  const [showBack, setShowBack] = useState(false);
  const [turn] = useState(() => new Animated.Value(0));
  const reduceMotion = useReduceMotion();

  useEffect(() => {
    const toValue = showBack ? 1 : 0;
    if (reduceMotion) {
      turn.setValue(toValue);
      return;
    }
    const flip = Animated.timing(turn, {
      toValue,
      duration: 520,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: true,
    });
    flip.start();
    return () => flip.stop();
  }, [reduceMotion, showBack, turn]);

  const [failedPhoto, setFailedPhoto] = useState<string>();
  const { width, fontScale } = useWindowDimensions();
  const stacked = width / fontScale < 335;
  const since =
    createdAt && Number.isFinite(createdAt.getTime())
      ? createdAt.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
      : undefined;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        showBack
          ? 'Swing logo, back of membership card'
          : ['Swing Club', name, location, since && 'Member since ' + since, ...sports]
              .filter(Boolean)
              .join(', ')
      }
      accessibilityHint={
        showBack ? 'Flip to show membership details' : 'Flip to show the Swing logo'
      }
      onPress={() => setShowBack((back) => !back)}
    >
      <Animated.View
        accessibilityElementsHidden={showBack}
        importantForAccessibility={showBack ? 'no-hide-descendants' : 'auto'}
        aria-hidden={showBack}
        style={[styles.card, faceStyle(turn, false)]}
      >
        <View style={styles.court} accessible={false}>
          <View style={styles.serviceBox} />
          <View style={styles.centerLine} />
        </View>
        <View style={styles.brand}>
          <View style={styles.wordmark}>
            <Text style={styles.swing}>SWING</Text>
            <Text style={styles.club}>CLUB</Text>
          </View>
          <Image
            source={require('../../assets/club/crest.png')}
            style={styles.crest}
            accessible={false}
          />
        </View>
        <View style={[styles.identity, width / fontScale < 300 && styles.stacked]}>
          <View style={styles.frame}>
            {photo && photo !== failedPhoto ? (
              <Image
                source={{ uri: photo }}
                onError={() => setFailedPhoto(photo)}
                style={styles.photo}
                accessible={false}
              />
            ) : (
              <Text accessible={false} maxFontSizeMultiplier={1.15} style={styles.initials}>
                {getPlayerInitials(name)}
              </Text>
            )}
          </View>
          <View style={styles.details}>
            <Text accessibilityRole="header" style={styles.name}>
              {name}
            </Text>
            {!!location && <Text style={styles.city}>{location}</Text>}
          </View>
        </View>
        <View style={[styles.footer, stacked && styles.stacked]}>
          {since && (
            <View style={styles.field}>
              <Text style={styles.label}>MEMBER SINCE</Text>
              <Text style={styles.value}>{since}</Text>
            </View>
          )}
          {!!sports.length && (
            <View style={styles.field}>
              <Text style={styles.label}>{sports.length === 1 ? 'SPORT' : 'SPORTS'}</Text>
              <Text style={styles.value}>{sports.join(' · ')}</Text>
            </View>
          )}
        </View>
      </Animated.View>
      <Animated.View
        aria-hidden={!showBack}
        importantForAccessibility={!showBack ? 'no-hide-descendants' : 'auto'}
        style={[styles.card, styles.back, faceStyle(turn, true)]}
      >
        <View style={styles.trim}>
          <Image
            source={require('../../assets/swing-logo.png')}
            resizeMode="contain"
            tintColor={gold}
            style={styles.logo}
            accessible={false}
          />
        </View>
      </Animated.View>
    </Pressable>
  );
}

// The front determines the card height. Switch visibility edge-on to avoid mirrored text.
function faceStyle(turn: Animated.Value, back: boolean) {
  return {
    opacity: turn.interpolate({
      inputRange: [0.499, 0.501],
      outputRange: back ? [0, 1] : [1, 0],
      extrapolate: 'clamp',
    }),
    transform: [
      { perspective: 1100 },
      {
        rotateY: turn.interpolate({
          inputRange: [0, 1],
          outputRange: back ? ['-180deg', '0deg'] : ['0deg', '180deg'],
        }),
      },
      { scale: turn.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0.94, 1] }) },
    ],
  };
}

const { GOLD: gold, IVORY: ivory } = Theme;
const styles = StyleSheet.create({
  card: {
    backfaceVisibility: 'hidden',
    borderRadius: 24,
    backgroundColor: '#103B32',
    overflow: 'hidden',
    padding: 22,
    paddingTop: 14,
    gap: 18,
  },
  back: {
    ...StyleSheet.absoluteFill,
    padding: 10,
    paddingTop: 10,
  },
  trim: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: `${gold}80`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: { width: '64%', height: '74%', maxHeight: 184 },
  court: {
    position: 'absolute',
    width: 240,
    height: 460,
    right: -105,
    top: -78,
    transform: [{ rotate: '26deg' }],
    borderColor: `${gold}26`,
    borderWidth: 1,
    paddingHorizontal: 24,
  },
  serviceBox: { flex: 1, borderColor: `${gold}26`, borderLeftWidth: 1, borderRightWidth: 1 },
  centerLine: {
    position: 'absolute',
    left: 24,
    right: 24,
    top: '25%',
    height: '50%',
    borderColor: `${gold}26`,
    borderTopWidth: 1,
    borderBottomWidth: 1,
  },
  brand: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  wordmark: { flexShrink: 1 },
  swing: { fontWeight: '800', fontSize: 24, letterSpacing: 2.5, marginBottom: 4, color: ivory },
  club: { fontSize: 9, fontWeight: '600', letterSpacing: 1.9, color: gold },
  crest: { width: 64, height: 64 },
  identity: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingBottom: 4 },
  frame: {
    height: 66,
    width: 66,
    borderRadius: 33,
    borderColor: gold,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photo: { height: 58, width: 58, borderRadius: 29 },
  initials: { fontWeight: '700', fontSize: 23, color: ivory },
  details: { flexShrink: 1, gap: 4 },
  name: { fontWeight: '700', fontSize: 22, letterSpacing: -0.6, color: ivory },
  city: { fontSize: 14, lineHeight: 20, color: '#D1E1D6' },
  footer: {
    flexDirection: 'row',
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: `${gold}59`,
    paddingTop: 16,
  },
  field: { flexGrow: 1, flexShrink: 1, gap: 6 },
  label: { fontSize: 10, fontWeight: '600', letterSpacing: 1.4, color: gold },
  value: { fontSize: 14, fontWeight: '500', color: ivory },
  stacked: { flexDirection: 'column', alignItems: 'flex-start' },
});
