import MaterialCommunityIcons from '@react-native-vector-icons/material-design-icons/static';
import { useNavigation } from '@react-navigation/native';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { ActivityIndicator, Button } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import GlassSurface from '../../components/GlassSurface';
import MyMatchCard from '../../components/MyMatchCard';
import MyMatchTabs from '../../components/MyMatchTabs';
import type { MyMatch } from '../../data/myMatches';
import { useMyMatches } from '../../hooks/useMyMatches';
import { useMapAccessibility } from '../../hooks/usePlayMapAppearance';
import { authService } from '../../services/authService';
import Theme from '../../theme';

const sections = [
  {
    key: 'upcoming',
    title: 'Next on court',
    empty: 'No upcoming matches',
    hint: 'Matches you host or join will appear here.',
  },
  {
    key: 'hosted',
    title: 'You’re hosting',
    empty: 'You’re not hosting any matches',
    hint: 'Create a match to get a game on the calendar.',
  },
] as const;

export function MyMatches() {
  const navigation = useNavigation();
  const [selected, setSelected] = useState(0);
  const userId = authService.getCurrentUser()?.uid;
  const query = useMyMatches(userId);
  const { width } = useWindowDimensions();
  const { reduceMotion } = useMapAccessibility();
  const position = useRef(new Animated.Value(0)).current;
  const translateX = useMemo(() => Animated.multiply(position, -width), [position, width]);

  useEffect(() => {
    const animation = Animated.timing(position, {
      toValue: selected,
      duration: reduceMotion ? 0 : 230,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [selected, position, reduceMotion]);

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() =>
            navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Home')
          }
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}
        >
          <GlassSurface pointerEvents="none" style={styles.backSurface} />
          <MaterialCommunityIcons name="arrow-left" size={23} color={Theme.PRIMARY} />
        </Pressable>
        <Text style={styles.headerTitle} accessibilityRole="header">
          My Matches
        </Text>
      </View>
      <View style={styles.tabs}>
        <MyMatchTabs selected={selected} onSelect={setSelected} />
      </View>
      {/* Each tab keeps its own native scroll view and refresh control. */}
      <Animated.View
        style={[
          styles.pages,
          {
            width: width * sections.length,
            transform: [{ translateX }],
          },
        ]}
      >
        {sections.map((section, index) => (
          <View
            key={section.key}
            style={{ width }}
            pointerEvents={index === selected ? 'auto' : 'none'}
            accessibilityElementsHidden={index !== selected}
            importantForAccessibility={index === selected ? 'auto' : 'no-hide-descendants'}
          >
            <MatchList
              section={section}
              matches={query[section.key]}
              signedIn={Boolean(userId)}
              loading={query.isLoading}
              failed={query.isError}
              refetch={query.refetch}
              active={selected === index}
            />
          </View>
        ))}
      </Animated.View>
    </SafeAreaView>
  );
}

const MatchRow = memo(function MatchRow({ item }: { item: MyMatch }) {
  const navigation = useNavigation();
  return (
    <MyMatchCard
      item={item}
      onPress={() => navigation.navigate('MatchDetail', { matchId: item.match.id })}
    />
  );
});

const renderMatch = ({ item }: { item: MyMatch }) => <MatchRow item={item} />;
const matchKey = (item: MyMatch) => item.match.id;

function MatchList({
  section,
  matches,
  signedIn,
  loading,
  failed,
  refetch,
  active,
}: {
  section: (typeof sections)[number];
  matches: MyMatch[];
  signedIn: boolean;
  loading: boolean;
  failed: boolean;
  refetch: ReturnType<typeof useMyMatches>['refetch'];
  active: boolean;
}) {
  const navigation = useNavigation();
  const [refreshing, setRefreshing] = useState(false);
  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refetch({ cancelRefetch: false });
    } finally {
      setRefreshing(false);
    }
  }, [refetch]);
  const hosting = section.key === 'hosted';
  const error = (
    <View style={styles.error}>
      <Text accessibilityRole="alert" style={styles.message}>
        {matches.length ? 'Couldn’t refresh your matches.' : 'Couldn’t load your matches.'}
      </Text>
      <Button disabled={refreshing} onPress={refresh}>
        Try again
      </Button>
    </View>
  );

  return (
    <FlatList
      data={matches}
      renderItem={renderMatch}
      keyExtractor={matchKey}
      initialNumToRender={4}
      windowSize={5}
      showsVerticalScrollIndicator={false}
      scrollsToTop={active}
      alwaysBounceVertical
      contentContainerStyle={[styles.list, !matches.length && styles.emptyList]}
      refreshControl={
        signedIn ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={Theme.PRIMARY}
            colors={[Theme.PRIMARY]}
          />
        ) : undefined
      }
      ListHeaderComponent={
        matches.length ? (
          <>
            {failed && error}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle} accessibilityRole="header">
                {section.title}
              </Text>
              <Text style={styles.count}>{matches.length}</Text>
            </View>
          </>
        ) : null
      }
      ListEmptyComponent={
        !signedIn ? (
          <Text style={styles.message}>Sign in to see your matches.</Text>
        ) : loading ? (
          <ActivityIndicator color={Theme.PRIMARY} accessibilityLabel="Loading your matches" />
        ) : failed ? (
          error
        ) : (
          <View style={styles.empty}>
            <Image
              accessible={false}
              source={require('../../../assets/icon.png')}
              style={styles.art}
              resizeMode="contain"
            />
            <Text accessibilityRole="header" style={styles.emptyTitle}>
              {section.empty}
            </Text>
            <Text style={styles.hint}>{section.hint}</Text>
            <Button
              mode="contained"
              buttonColor={Theme.PRIMARY}
              contentStyle={styles.action}
              onPress={() =>
                hosting
                  ? navigation.navigate('CreateMatch')
                  : navigation.navigate('Home', { screen: 'FindMatches' })
              }
            >
              {hosting ? 'Create a match' : 'Find a match'}
            </Button>
          </View>
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Theme.BACKGROUND, overflow: 'hidden' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  backSurface: {
    ...StyleSheet.absoluteFill,
    borderRadius: 22,
    backgroundColor: Theme.SURFACE,
    borderWidth: 1,
    borderColor: Theme.PRIMARY_BORDER,
  },
  pressed: { transform: [{ scale: 0.95 }] },
  headerTitle: {
    flex: 1,
    color: Theme.PRIMARY,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  tabs: { paddingHorizontal: 20, marginTop: 20, marginBottom: 6 },
  pages: { flex: 1, flexDirection: 'row' },
  list: { padding: 20, paddingBottom: 28, gap: 14 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sectionTitle: {
    flexShrink: 1,
    color: Theme.PRIMARY,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  count: {
    minWidth: 28,
    padding: 5,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: Theme.PRIMARY_LIGHT,
    textAlign: 'center',
    color: Theme.PRIMARY,
    fontSize: 13,
    fontWeight: '700',
  },
  emptyList: { flexGrow: 1, justifyContent: 'center', paddingBottom: 84 },
  empty: { alignItems: 'center' },
  art: { width: '70%', maxWidth: 200, height: 128, marginBottom: 18 },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.5,
    color: Theme.PRIMARY,
    textAlign: 'center',
  },
  hint: {
    color: Theme.SUB_TEXT_COLOR,
    fontSize: 14,
    textAlign: 'center',
    maxWidth: 270,
    marginTop: 8,
    marginBottom: 22,
  },
  action: { minHeight: 46, paddingHorizontal: 12 },
  error: { alignItems: 'center', gap: 6 },
  message: { color: Theme.PRIMARY, fontSize: 16, fontWeight: '600', textAlign: 'center' },
});
