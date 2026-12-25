import { Database } from '../firebase';
import {
  collection,
  doc,
  getDocs,
  getDocsFromServer,
  onSnapshot,
  serverTimestamp,
  type Transaction,
  Timestamp,
  query,
  type DocumentReference,
  increment,
  where,
  getDoc,
  runTransaction,
  arrayUnion,
  or,
  arrayRemove,
} from 'firebase/firestore';
import { CreateMatchParams, DBMatch, FoundMatch } from './types';
import type { OnboardingMatchPreferencesParams } from '../../navigation/screens/onboarding/OnboardingFlowTypes';
import { isValidSearchPreferences } from '../../navigation/screens/onboarding/onboardingPreferences';
import { hasCoordinates, selectNearbyMatches } from './nearbyMatches';
import type { Sport } from '../../types';
import { getSportRating, ratingFields, validRating, type SharedRating } from '../ratings';
import { authService } from '../authService';
import { SwingBadRequestError, SwingError, SwingNotFoundError } from '../errorService';

const discoverableMatchesQuery = () =>
  query(collection(Database, 'Matches'), where('startsAt', '>=', Timestamp.now()));

// Read only after explicit consent, in the same transaction as membership.
async function readSharedRating(
  transaction: Transaction,
  userRef: DocumentReference,
  sport: Sport,
): Promise<SharedRating> {
  const user = (await transaction.get(userRef)).data();
  const rating = getSportRating(user?.onboardingPreferences, sport);
  if (!rating) throw new SwingBadRequestError('Save a rating for this sport before sharing it.');
  const name = typeof user?.username === 'string' ? user.username.trim() : '';
  return { ...rating, name: name || 'Player' };
}

class MatchService {
  async createMatch(createMatchParams: CreateMatchParams): Promise<string> {
    try {
      const authUser = authService.getCurrentUser();
      if (!authUser) throw new SwingBadRequestError('Please sign in to continue.');

      const { uid, displayName } = authUser;
      const { sport, location, startsAt, skillLevel, gameType, playersNeeded, note, matchName } =
        createMatchParams;

      if (!Number.isFinite(startsAt.getTime())) {
        throw new SwingBadRequestError('Choose a valid match start time.');
      }
      if (startsAt.getTime() <= Date.now()) {
        throw new SwingBadRequestError('Choose a match start time in the future.');
      }

      if (sport !== 'tennis' && sport !== 'pickleball')
        throw new SwingBadRequestError('Choose tennis or pickleball.');
      if (!['any', 'beginner', 'intermediate', 'advanced'].includes(skillLevel))
        throw new SwingBadRequestError('Choose a valid skill level.');
      if (!['Singles', 'Doubles', 'Open Play'].includes(gameType))
        throw new SwingBadRequestError('Choose Singles, Doubles or Open Play.');

      if (!Number.isInteger(playersNeeded) || playersNeeded < 1 || playersNeeded > 8)
        throw new SwingBadRequestError('Choose between 1 and 8 open spots.');

      const submitted = createMatchParams.rating;
      if (submitted !== undefined && (!submitted || !validRating(submitted, sport)))
        throw new SwingBadRequestError('Enter a valid rating for this sport.');

      // Create match
      const matchRef = doc(collection(Database, 'Matches'));

      const newMatchDetails: DBMatch = {
        id: matchRef.id,
        userId: uid,
        sport,
        matchCourtLocation: location,
        startsAt: Timestamp.fromDate(startsAt),
        skillLevel,
        gameType,
        playersNeeded,
        note: note.trim(),
        matchName: matchName.trim() || `${authUser.displayName}'s Match`,
        members: [],
        hostName: displayName ?? '?',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const userRef = doc(Database, 'Users', uid);
      await runTransaction(Database, async (transaction) => {
        const profile = (await transaction.get(userRef)).data();
        if (!profile) throw new SwingBadRequestError('Your profile could not be found.');
        const saved = getSportRating(profile.onboardingPreferences, sport);
        if (
          saved &&
          submitted &&
          (saved.system !== submitted.system || saved.value !== submitted.value)
        ) {
          throw new SwingBadRequestError(
            'Your profile rating changed. Refresh before creating the match.',
          );
        }

        const rating = saved ?? submitted;
        const name = typeof profile.username === 'string' ? profile.username.trim() : '';
        transaction.set(matchRef, {
          ...newMatchDetails,
          ...(rating && {
            ratings: {
              [uid]: {
                system: rating.system,
                value: rating.value,
                name: name || displayName || 'Player',
              },
            },
          }),
        });
        transaction.update(userRef, {
          'profile.matchActivity.hosted': increment(1),
          ...(!saved &&
            submitted && {
              [`onboardingPreferences.${ratingFields[submitted.system]}`]: submitted.value,
              updatedAt: serverTimestamp(),
            }),
        });
      });
      return matchRef.id;
    } catch (error) {
      console.error('Error creating match: ', error);
      throw SwingError.parse(error);
    }
  }

  async getMatchDetailsById(matchId: string): Promise<FoundMatch | null> {
    try {
      const ref = doc(Database, 'Matches', matchId);
      const dbMatch = await getDoc(ref);

      if (dbMatch.exists()) {
        return {
          ...(dbMatch.data() as Omit<FoundMatch, 'id'>),
          id: dbMatch.id,
        };
      }

      console.log(`Could not find match by id: ${matchId}`);
      return null;
    } catch (error) {
      console.error('Error getting match by id: ', error);
      throw SwingError.parse(error);
    }
  }

  async getUpcomingMatchForUser(userId: string): Promise<FoundMatch | null> {
    try {
      const matchesQuery = query(
        collection(Database, 'Matches'),
        or(where('userId', '==', userId), where('members', 'array-contains', userId)),
      );
      const querySnapshot = await getDocs(matchesQuery);
      const now = Date.now();

      const upcomingMatches = querySnapshot.docs
        .map((matchDocument) => ({
          ...(matchDocument.data() as Omit<FoundMatch, 'id'>),
          id: matchDocument.id,
        }))
        .filter((match) => match.startsAt.toMillis() >= now)
        .sort(
          (firstMatch, secondMatch) =>
            firstMatch.startsAt.toMillis() - secondMatch.startsAt.toMillis(),
        );

      return upcomingMatches[0] ?? null;
    } catch (error) {
      console.error('Error finding upcoming match: ', error);
      throw SwingError.parse(error);
    }
  }

  async getDiscoverableMatches(): Promise<FoundMatch[]> {
    // Sort by distance before limiting the Dashboard preview. A fixed first page
    // can otherwise report no results while nearby matches exist on later pages.
    const snapshot = await getDocsFromServer(discoverableMatchesQuery());
    return snapshot.docs.map((document) => ({
      ...(document.data() as Omit<FoundMatch, 'id'>),
      id: document.id,
    }));
  }

  async getMatchesForUser(userId: string): Promise<FoundMatch[]> {
    try {
      if (!userId) throw new SwingBadRequestError('Please sign in to view your matches.');
      const snapshot = await getDocsFromServer(
        query(
          collection(Database, 'Matches'),
          or(where('userId', '==', userId), where('members', 'array-contains', userId)),
        ),
      );
      return snapshot.docs
        .map((matchDocument) => ({
          ...(matchDocument.data() as Omit<FoundMatch, 'id'>),
          id: matchDocument.id,
        }))
        .sort((first, second) => first.startsAt.toMillis() - second.startsAt.toMillis());
    } catch (error) {
      console.error('Error getting user matches: ', error);
      throw SwingError.parse(error);
    }
  }

  async findOnboardingMatches(params: OnboardingMatchPreferencesParams): Promise<FoundMatch[]> {
    try {
      if (!isValidSearchPreferences(params) || !hasCoordinates(params.searchCriteria)) {
        throw new SwingBadRequestError('Check your search preferences and try again.');
      }

      const { selectedSport, skillLevel, playStyles, searchCriteria } = params;
      const sport = selectedSport.toLowerCase();
      const skill = skillLevel.toLowerCase();
      // Like PlayMap, include games whose hosts welcome players at any level.
      const candidates = (await this.getDiscoverableMatches()).filter(
        (match) =>
          (match.sport === 'tennis' || match.sport === 'pickleball') &&
          (selectedSport === 'Both' || match.sport === sport) &&
          (match.skillLevel === 'any' || match.skillLevel === skill) &&
          (match.gameType === 'Open Play' ||
            ((match.gameType === 'Singles' || match.gameType === 'Doubles') &&
              playStyles.includes(match.gameType))),
      );

      return selectNearbyMatches(
        candidates,
        searchCriteria,
        authService.getCurrentUser()?.uid ?? '',
      );
    } catch (error) {
      throw SwingError.parse(error);
    }
  }

  async deleteMatchById(matchId: string): Promise<void> {
    try {
      const authUser = authService.getCurrentUser();
      if (!authUser) throw new SwingBadRequestError('Please sign in to continue.');

      const ref = doc(Database, 'Matches', matchId);
      await runTransaction(Database, async (transaction) => {
        const dbMatch = await transaction.get(ref);
        // Already removed: do not decrement the host's count again.
        if (!dbMatch.exists()) return;
        if (dbMatch.data().userId !== authUser.uid) {
          throw new SwingBadRequestError('You can only delete matches you host.');
        }

        const userRef = doc(Database, 'Users', authUser.uid);
        transaction.update(userRef, {
          'profile.matchActivity.hosted': increment(-1),
        });

        dbMatch.data().members.forEach((memberId: string) => {
          const userRef = doc(Database, 'Users', memberId);
          transaction.update(userRef, {
            'profile.matchActivity.joined': increment(-1),
          });
        });

        transaction.delete(ref);
      });
    } catch (error) {
      console.error('Error deleting match by id: ', error);
      throw SwingError.parse(error);
    }
  }

  async joinMatch(userId: string, matchId: string, shareRating = false) {
    try {
      if (!userId || authService.getCurrentUser()?.uid !== userId)
        throw new SwingBadRequestError('Please sign in before joining a match.');
      await runTransaction(Database, async (transaction) => {
        const matchRef = doc(Database, 'Matches', matchId);

        const dbMatch = await transaction.get(matchRef);
        if (!dbMatch.exists())
          throw new SwingNotFoundError(
            'This match is no longer available. Please choose another match.',
          );

        const {
          userId: hostId,
          sport,
          ratings,
          startsAt,
          members,
          playersNeeded,
        }: DBMatch = dbMatch.data() as DBMatch;

        // Reject host join
        if (hostId === userId) throw new SwingBadRequestError('You’re already hosting this match.');

        // Pre-checks
        if (!startsAt || !Number.isFinite(startsAt.toMillis()))
          throw new SwingBadRequestError('This match is no longer available.');
        if (startsAt <= Timestamp.now())
          throw new SwingBadRequestError(
            'This match has already started. Please choose another match.',
          );
        if (members.includes(userId))
          throw new SwingBadRequestError('You’ve already joined this match.');
        if (!Number.isInteger(playersNeeded) || playersNeeded <= 0)
          throw new SwingBadRequestError('This match is full. Please choose another match.');

        // Create membership and decrement open spot
        const userRef = doc(Database, 'Users', userId);

        const rating =
          shareRating === true ? await readSharedRating(transaction, userRef, sport) : null;

        const nextRatings = { ...ratings };
        if (rating) nextRatings[userId] = rating;
        else delete nextRatings[userId];

        transaction.update(matchRef, {
          ...((rating || ratings?.[userId]) && { ratings: nextRatings }),
          members: arrayUnion(userId),
          playersNeeded: increment(-1),
        });
        transaction.update(userRef, {
          'profile.matchActivity.joined': increment(1),
        });
      });
    } catch (error) {
      console.error(`Error joining match ${matchId}: `, error);
      throw SwingError.parse(error);
    }
  }

  async leaveMatch(userId: string, matchId: string): Promise<void> {
    try {
      if (!userId || authService.getCurrentUser()?.uid !== userId)
        throw new SwingBadRequestError('Please sign in before leaving a match.');
      await runTransaction(Database, async (transaction) => {
        const matchRef = doc(Database, 'Matches', matchId);

        const dbMatch = await transaction.get(matchRef);
        if (!dbMatch.exists()) throw new SwingNotFoundError('This match is no longer available.');

        const { startsAt, members, ratings } = dbMatch.data() as DBMatch;

        // Pre-checks
        if (startsAt <= Timestamp.now())
          throw new SwingBadRequestError('Cannot leave a match that has already started.');
        if (!members.includes(userId))
          throw new SwingBadRequestError('Cannot leave a match of which you are not a member.');

        const userRef = doc(Database, 'Users', userId);
        const remainingRatings = { ...ratings };
        delete remainingRatings[userId];

        transaction.update(matchRef, {
          ...(ratings?.[userId] && { ratings: remainingRatings }),
          members: arrayRemove(userId),
          playersNeeded: increment(1),
        });
        // Remove joined count from user
        transaction.update(userRef, {
          'profile.matchActivity.joined': increment(-1),
        });
      });
    } catch (error) {
      console.error(`Error leaving match ${matchId}: `, error);
      throw SwingError.parse(error);
    }
  }

  subscribeToDiscoverableMatchChanges(onChange: () => void, onError: (error: Error) => void) {
    return onSnapshot(
      discoverableMatchesQuery(),
      { includeMetadataChanges: true },
      (snapshot) => {
        // Wait for server confirmation rather than refreshing from a cached snapshot.
        if (!snapshot.metadata.fromCache) onChange();
      },
      onError,
    );
  }

  // PlayMap consumes snapshots directly: no extra fetch on every membership change.
  subscribeToPlayMapGames(
    onData: (matches: FoundMatch[], fromCache: boolean) => void,
    onError: (error: Error) => void,
  ) {
    return onSnapshot(
      discoverableMatchesQuery(),
      { includeMetadataChanges: true },
      (snapshot) =>
        onData(
          snapshot.docs.map((document) => ({
            ...(document.data() as Omit<FoundMatch, 'id'>),
            id: document.id,
          })),
          snapshot.metadata.fromCache,
        ),
      onError,
    );
  }

  subscribeToMatch(
    matchId: string,
    onData: (match: FoundMatch | null) => void,
    onError: (error: Error) => void,
  ) {
    return onSnapshot(
      doc(Database, 'Matches', matchId),
      { includeMetadataChanges: true },
      (snapshot) => {
        if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) return;
        onData(snapshot.exists() ? ({ ...snapshot.data(), id: snapshot.id } as FoundMatch) : null);
      },
      onError,
    );
  }
}

export const matchService = new MatchService();
