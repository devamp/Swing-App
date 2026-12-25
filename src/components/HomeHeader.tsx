import MaterialCommunityIcons from '@react-native-vector-icons/material-design-icons/static';
import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import type { HomeHeroId } from '../hooks/useHomeHero';
import Theme from '../theme';
import { getPlayerInitials } from '../utils';

const heroes = {
  play: {
    title: 'Make time',
    prefix: 'for ',
    accent: 'play.',
    subtitle: 'A little competition.\nA lot of connection.',
    button: 'Find your next match',
    label: 'Find your next match on the Play Map',
    background: Theme.PRIMARY,
    highlight: '#DDF49B',
    image: null,
  },
  explore: {
    title: 'Your court',
    prefix: '',
    accent: 'awaits.',
    subtitle: 'Discover matches\nhappening around you.',
    button: 'Explore the map',
    label: 'Explore the Play Map',
    background: '#153955',
    highlight: '#A8EFDE',
    image: require('../../assets/hero/explore.png'),
  },
  create: {
    title: 'Bring people',
    prefix: '',
    accent: 'together.',
    subtitle: 'Pick a court. Set a time.\nStart a match.',
    button: 'Create a match',
    label: 'Create a match',
    background: '#482C46',
    highlight: '#FFBE9F',
    image: require('../../assets/hero/create.png'),
  },
  join: {
    title: 'Better',
    prefix: '',
    accent: 'together.',
    subtitle: 'Meet new players.\nMake new connections.',
    button: 'Join a match',
    label: 'Join a match by browsing open games on the Play Map',
    background: '#104942',
    highlight: '#DDF49B',
    image: require('../../assets/hero/join.png'),
  },
} satisfies Record<HomeHeroId, object>;

type HomeHeaderProps = {
  heroId: HomeHeroId | undefined;
  onCreateMatch: () => void;
  onJoinMatch: () => void;
  userName: string;
  onOpenProfile: () => void;
  onFindMatch: () => void;
};

export default function HomeHeader({
  heroId,
  userName,
  onOpenProfile,
  onFindMatch,
  onCreateMatch,
  onJoinMatch,
}: HomeHeaderProps) {
  const { width, fontScale } = useWindowDimensions();
  const hero = heroId && heroes[heroId];
  const compact = width / fontScale < 375;
  const largeText = width / fontScale < 330;
  const titleSize = (compact ? 32 : 38) - (heroId === 'create' ? 5 : 0);
  const onPress =
    heroId === 'create' ? onCreateMatch : heroId === 'join' ? onJoinMatch : onFindMatch;
  const displayName = userName.trim() || 'Player';
  const firstName = displayName.split(/\s+/)[0];

  return (
    <View style={styles.container}>
      <View style={styles.greetingRow}>
        <View style={styles.greetingCopy}>
          <Text numberOfLines={1} adjustsFontSizeToFit style={styles.eyebrow}>
            YOUR COURTSIDE CLUB
          </Text>
          <Text accessibilityRole="header" style={styles.greeting}>
            Hey, {firstName}.
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Open profile for ${displayName}`}
          onPress={onOpenProfile}
          style={({ pressed }) => [styles.avatar, pressed && styles.pressed]}
        >
          <Text maxFontSizeMultiplier={1.5} style={styles.initials}>
            {getPlayerInitials(displayName)}
          </Text>
        </Pressable>
      </View>

      {hero ? (
        <View style={[styles.hero, { backgroundColor: hero.background }]}>
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={styles.artwork}
          >
            {hero.image ? (
              <Image
                source={hero.image}
                resizeMode="contain"
                fadeDuration={0}
                style={[
                  styles.illustration,
                  compact && styles.compactArt,
                  largeText && styles.muted,
                ]}
              />
            ) : (
              <>
                <View style={styles.court}>
                  <View style={styles.singlesLines} />
                  <View style={styles.serviceLines} />
                  <View style={styles.centerLine} />
                  <View style={styles.net} />
                </View>
                <View style={styles.ball}>
                  <MaterialCommunityIcons name="tennis-ball" size={30} color="#DDF49B" />
                </View>
              </>
            )}
          </View>

          <Text accessibilityRole="header" style={[styles.headline, { fontSize: titleSize }]}>
            {hero.title}
            {'\n'}
            {hero.prefix}
            <Text style={{ color: hero.highlight }}>{hero.accent}</Text>
          </Text>
          <Text style={styles.subtitle}>{hero.subtitle}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hero.label}
            onPress={onPress}
            style={({ pressed }) => [
              styles.findMatchButton,
              { backgroundColor: hero.highlight },
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.findMatchLabel, { color: hero.background }]}>{hero.button}</Text>
            <MaterialCommunityIcons name="arrow-top-right" size={20} color={hero.background} />
          </Pressable>
        </View>
      ) : (
        <View style={styles.hero} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 20 },
  greetingRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  greetingCopy: { flex: 1, minWidth: 0, gap: 5 },
  eyebrow: { fontSize: 10, fontWeight: '700', letterSpacing: 1.8, color: '#607570' },
  greeting: {
    fontSize: 25,
    lineHeight: 31,
    fontWeight: '700',
    letterSpacing: -0.8,
    color: Theme.PRIMARY,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#E4EDDC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: { fontSize: 16, fontWeight: '700', color: Theme.PRIMARY },
  hero: {
    backgroundColor: Theme.PRIMARY,
    minHeight: 244,
    borderRadius: 24,
    overflow: 'hidden',
    padding: 22,
    alignItems: 'flex-start',
  },
  headline: {
    lineHeight: 41,
    fontWeight: '800',
    letterSpacing: -1.6,
    color: '#FFFFFF',
  },
  illustration: { position: 'absolute', right: 0, top: '3%', width: '42%', height: '88%' },
  compactArt: { width: '38%' },
  muted: { opacity: 0.13 },
  subtitle: { marginTop: 12, fontSize: 14, lineHeight: 20, color: '#FFFFFFD9' },
  findMatchButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
    maxWidth: '100%',
    minHeight: 46,
    marginTop: 20,
    paddingHorizontal: 17,
    paddingVertical: 12,
    borderRadius: 23,
  },
  findMatchLabel: {
    flexShrink: 1,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
  artwork: { ...StyleSheet.absoluteFill, pointerEvents: 'none' },
  court: {
    position: 'absolute',
    width: 250,
    height: 480,
    right: -48,
    top: -112,
    borderWidth: 1,
    borderColor: '#FFFFFF24',
    backgroundColor: '#FFFFFF06',
    transform: [{ rotate: '20deg' }],
  },
  singlesLines: {
    ...StyleSheet.absoluteFill,
    left: 32,
    right: 32,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: '#FFFFFF24',
  },
  serviceLines: {
    position: 'absolute',
    left: 32,
    right: 32,
    top: '25%',
    bottom: '25%',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#FFFFFF24',
  },
  centerLine: {
    position: 'absolute',
    left: '50%',
    top: '25%',
    bottom: '25%',
    borderLeftWidth: 1,
    borderColor: '#FFFFFF24',
  },
  net: {
    position: 'absolute',
    top: '50%',
    left: -4,
    right: -4,
    borderTopWidth: 2,
    borderColor: '#FFFFFF38',
  },
  ball: { position: 'absolute', right: 20, bottom: 26, transform: [{ rotate: '-24deg' }] },
  pressed: { opacity: 0.75 },
});
