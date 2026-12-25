import { MatchRatings, ratingsAccessibilitySuffix } from '../MatchRatings';
import MaterialCommunityIcons from '@react-native-vector-icons/material-design-icons/static';
import { StyleSheet, Text, View } from 'react-native';
import {
  courtAmenities,
  gameStatus,
  gameStatusLabel,
  type PlayMapResult,
} from '../../data/playMap';
import { formatSkillLevel } from '../MatchCards';
import type { PlayMapColors } from '../../hooks/usePlayMapAppearance';

export function sportLabel(sports: PlayMapResult['sports']) {
  return sports.length
    ? sports.map((sport) => (sport === 'tennis' ? 'Tennis' : 'Pickleball')).join(' & ')
    : 'Sport not listed';
}
export function gameDate(startsAt: number) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(new Date(startsAt));
}
export function resultAccessibilityLabel(result: PlayMapResult, userId?: string) {
  const location = `about ${result.distance.toFixed(1)} miles from search center`;
  return result.kind === 'court'
    ? `${result.court.name}, court, ${sportLabel(result.sports)}, ${location}`
    : `${result.game.matchName}, ${sportLabel(result.sports)} game at ${result.game.matchCourtLocation.name}, ${gameDate(result.game.startsAt.toMillis())}, ${formatSkillLevel(result.game.skillLevel || 'any')}, ${gameStatusLabel(result.game, userId)}, ${location}${ratingsAccessibilitySuffix(result.game)}`;
}
export function ResultIcon({ result, colors }: { result: PlayMapResult; colors: PlayMapColors }) {
  return (
    <View
      style={[
        styles.icon,
        { backgroundColor: colors.soft, borderRadius: result.kind === 'court' ? 10 : 24 },
      ]}
    >
      <MaterialCommunityIcons
        name={
          result.sports[0] === 'tennis'
            ? 'tennis'
            : result.sports[0] === 'pickleball'
              ? 'table-tennis'
              : 'map-marker-outline'
        }
        size={24}
        color={colors.accent}
      />
      {result.sports.length > 1 ? (
        <MaterialCommunityIcons name="table-tennis" size={16} color={colors.accent} />
      ) : null}
    </View>
  );
}
export default function ResultSummary({
  result,
  colors,
  userId,
  unavailable = false,
}: {
  result: PlayMapResult;
  colors: PlayMapColors;
  userId?: string;
  unavailable?: boolean;
}) {
  return (
    <View style={styles.summary}>
      <View style={styles.row}>
        <ResultIcon result={result} colors={colors} />
        <View style={styles.copy}>
          <Text style={[styles.eyebrow, { color: colors.accent }]}>
            {result.kind === 'court' ? 'COURT' : 'GAME'} · {sportLabel(result.sports)}
          </Text>
          <Text style={[styles.title, { color: colors.text }]}>
            {result.kind === 'court'
              ? result.court.name
              : result.game.matchName || `${sportLabel(result.sports)} game`}
          </Text>
        </View>
      </View>
      <Text style={[styles.body, { color: colors.secondary }]}>
        About {result.distance < 0.1 ? '<0.1' : result.distance.toFixed(1)} mi from search center
      </Text>
      {result.kind === 'court' ? (
        <>
          {result.court.address ? (
            <Text style={[styles.body, { color: colors.secondary }]}>{result.court.address}</Text>
          ) : null}
          {courtAmenities(result.court).length ? (
            <Text style={[styles.body, { color: colors.text }]}>
              {courtAmenities(result.court).join(' · ')}
            </Text>
          ) : null}
        </>
      ) : (
        <>
          <Text style={[styles.body, { color: colors.text }]}>
            {result.game.matchCourtLocation.name}
          </Text>
          <Text style={[styles.body, { color: colors.text }]}>
            {gameDate(result.game.startsAt.toMillis())}
          </Text>
          <Text style={[styles.body, { color: colors.secondary }]}>
            {formatSkillLevel(result.game.skillLevel || 'any')}
          </Text>
          <MatchRatings match={result.game} color={colors.accent} backgroundColor={colors.soft} />
          {['joined', 'hosting'].includes(gameStatus(result.game, userId)) &&
          Number.isFinite(result.game.playersNeeded) &&
          result.game.playersNeeded >= 0 ? (
            <Text style={[styles.body, { color: colors.secondary }]}>
              {result.game.playersNeeded} open player{' '}
              {result.game.playersNeeded === 1 ? 'spot' : 'spots'}
            </Text>
          ) : null}
          <Text
            accessibilityLiveRegion="polite"
            style={[styles.status, { color: colors.accent, backgroundColor: colors.soft }]}
          >
            {unavailable ? 'Unavailable' : gameStatusLabel(result.game, userId)}
          </Text>
        </>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  summary: { gap: 5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  copy: { flex: 1, minWidth: 0 },
  icon: {
    minWidth: 44,
    minHeight: 44,
    padding: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyebrow: { fontSize: 12, fontWeight: '700', marginBottom: 3 },
  title: { fontSize: 18, fontWeight: '800' },
  body: { fontSize: 14, lineHeight: 20 },
  status: {
    fontSize: 14,
    fontWeight: '700',
    padding: 7,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginTop: 3,
  },
});
