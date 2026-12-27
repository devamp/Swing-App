import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Theme from '../theme';
import BrandButton from './BrandButton';

type Props = {
  onCreateMatch: () => void;
  onExploreMap: () => void;
};

export default function NearbyMatchesEmpty({ onCreateMatch, onExploreMap }: Props) {
  return (
    <View style={styles.card}>
      <Image
        source={require('../../assets/both-sport.png')}
        resizeMode="contain"
        accessible={false}
        style={styles.artwork}
      />
      <Text accessibilityRole="header" style={styles.title}>
        Be the first on court.
      </Text>
      <Text style={styles.copy}>
        No open matches nearby. Create a match so local players can join you.
      </Text>
      <BrandButton label="Create a match" onPress={onCreateMatch} />
      <Pressable
        accessibilityRole="button"
        onPress={onExploreMap}
        style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}
      >
        <Text style={styles.link}>Explore the map</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 10,
    borderRadius: 20,
    backgroundColor: Theme.WARM_WHITE,
    borderWidth: 1,
    borderColor: Theme.PRIMARY_BORDER,
  },
  artwork: { width: 88, height: 88, marginBottom: 10 },
  title: { ...Theme.styles.brandTitle, fontSize: 24, lineHeight: 30, textAlign: 'center' },
  copy: {
    marginTop: 8,
    marginBottom: 22,
    maxWidth: 320,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    color: Theme.SUB_TEXT_COLOR,
  },
  secondary: { minHeight: 48, marginTop: 6, justifyContent: 'center' },
  pressed: { opacity: 0.75 },
  link: { fontSize: 15, fontWeight: '700', color: Theme.PRIMARY, textAlign: 'center' },
});
