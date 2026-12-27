import { useIsFocused, useNavigation } from '@react-navigation/native';
import {
  Animated,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import BrandButton from '../../components/BrandButton';
import { BallTrails, useLandingEntrance } from '../../components/LandingMotion';
import Theme from '../../theme';

export function Landing() {
  const { progress, opacity } = useLandingEntrance();
  const navigation = useNavigation();
  const focused = useIsFocused();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const headlineSize = Math.min((width - 48) * 0.134, 62);

  const heroWidth = Math.min(width * 0.9, height * 0.44, 500);
  return (
    <View style={styles.screen}>
      {focused && <StatusBar barStyle="light-content" />}
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 12 }]}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View style={[styles.brand, { paddingTop: insets.top + 8 }]}>
          <Image
            source={require('../../../assets/swing-logo.png')}
            style={styles.logo}
            accessible
            accessibilityLabel="Swing"
          />
        </View>
        {/* Reserve space for the players, excluding the blank upper and lower margins. */}
        <View style={[styles.artwork, { minHeight: heroWidth * 0.72 }]}>
          <Animated.View style={[styles.photo, { width: heroWidth, opacity }]} pointerEvents="none">
            <Image
              source={
                Platform.OS === 'web'
                  ? require('../../../assets/hero/athletes.svg')
                  : require('../../../assets/hero/athletes.png')
              }
              style={styles.image}
              resizeMode="contain"
              accessible={false}
            />
            <BallTrails progress={progress} />
          </Animated.View>
        </View>
        <View style={styles.panel}>
          <View style={styles.sports}>
            <View style={styles.rule} />
            <Text style={styles.kicker}>TENNIS / PICKLEBALL</Text>
          </View>
          <Animated.Text
            accessibilityRole="header"
            style={[
              styles.title,
              { opacity, fontSize: headlineSize, lineHeight: headlineSize * 1.04 },
            ]}
          >
            Your next{'\n'}match awaits<Text style={styles.period}>.</Text>
          </Animated.Text>
          <BrandButton
            inverse
            label="Find Players Near Me"
            onPress={() => navigation.navigate('Onboarding')}
          />
          <Pressable
            accessibilityRole="button"
            onPress={() => navigation.navigate('Login')}
            style={({ pressed }) => [styles.login, pressed && styles.pressed]}
          >
            <Text style={styles.loginText}>Log in</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Theme.EVERGREEN },
  content: { flexGrow: 1, alignItems: 'center' },
  artwork: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', marginTop: 12 },
  photo: { position: 'absolute', aspectRatio: 2 / 3, transform: [{ translateY: '4%' }] },
  image: { width: '100%', height: '100%' },
  brand: { width: '100%', maxWidth: 540, paddingLeft: 14, zIndex: 1 },
  logo: { width: 64, height: 64, tintColor: Theme.SURFACE },
  panel: { width: '100%', maxWidth: 540, paddingHorizontal: 24, paddingTop: 20 },
  sports: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  rule: { width: 30, height: 2, backgroundColor: Theme.GOLD },
  kicker: { ...Theme.styles.brandEyebrow, flexShrink: 1 },
  title: { color: Theme.IVORY, fontWeight: '800', letterSpacing: -2, marginBottom: 32 },
  period: { color: Theme.GOLD },
  login: { minHeight: 48, marginTop: 10, alignItems: 'center', justifyContent: 'center' },
  loginText: { color: Theme.IVORY, fontSize: 16, fontWeight: '600' },
  pressed: { opacity: 0.75 },
});
