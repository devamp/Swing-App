import AsyncStorage from '@react-native-async-storage/async-storage';
import { getSavedSearchCenter } from './matchService/nearbyMatches';
import { SwingBadRequestError, SwingError } from './errorService';
import { OnboardingMatchPreferencesParams } from '../navigation/screens/onboarding/OnboardingFlowTypes';
import { SignUpCredentials, User } from '../types';
import { Auth, Database, Storage } from './firebase';
import type { Sport } from '../types';
import {
  getSportRating,
  ratingFields,
  validRating,
  type Rating,
  type RatingChanges,
} from './ratings';
import {
  deleteDoc,
  deleteField,
  doc,
  runTransaction,
  setDoc,
  getDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { deleteObject, ref } from 'firebase/storage';
import type { PlayerProfileUpdate } from '../types';

const locationKey = (userId: string) => 'swing:searchLocation:' + userId;

class UserService {
  async createUser(
    { id, username, email }: Omit<SignUpCredentials, 'password'> & { id: string },
    userPreferences: OnboardingMatchPreferencesParams,
  ): Promise<void> {
    try {
      // Other players can fetch Users documents. Keep the search point off Firestore.
      const { searchCriteria, ...preferences } = userPreferences;
      const newUserData: User = {
        username,
        email,
        onboardingPreferences: preferences,
        profile: {
          matchActivity: {
            completed: 0,
            joined: 0,
            hosted: 0,
          },
        },
        isClaimed: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      await setDoc(doc(Database, 'Users', id), newUserData);
      // If device storage is unavailable, Home can ask for a new location.
      await AsyncStorage.setItem(locationKey(id), JSON.stringify(searchCriteria)).catch(() => {
        console.warn('Could not save the search location on this device.');
      });
    } catch (error) {
      console.error('Error adding document: ', error);
      throw SwingError.parse(error);
    }
  }

  async getSearchCenter(userId: string) {
    if (Auth.currentUser?.uid !== userId) return null;
    const stored = await AsyncStorage.getItem(locationKey(userId));
    if (!stored) return null;
    try {
      return getSavedSearchCenter(JSON.parse(stored));
    } catch {
      return null;
    }
  }

  async getUserById(userId: string) {
    try {
      const ref = doc(Database, 'Users', userId);
      const dbUser = await getDoc(ref);

      if (dbUser.exists()) {
        return dbUser.data();
      }

      console.log(`Could not find user by id: ${userId}`);
    } catch (error) {
      console.error('Error getting user by id: ', error);
      throw SwingError.parse(error);
    }
  }

  async addRating(userId: string, sport: Sport, rating: Rating): Promise<void> {
    if (!userId || Auth.currentUser?.uid !== userId || !validRating(rating, sport)) {
      throw new SwingBadRequestError('Check your account and rating before saving.');
    }
    const userRef = doc(Database, 'Users', userId);
    try {
      await runTransaction(Database, async (transaction) => {
        const snapshot = await transaction.get(userRef);
        if (!snapshot.exists()) throw new SwingBadRequestError('Your profile could not be found.');
        if (getSportRating(snapshot.data().onboardingPreferences, sport)) {
          throw new SwingBadRequestError('Your profile already has a rating for this sport.');
        }
        transaction.update(userRef, {
          [`onboardingPreferences.${ratingFields[rating.system]}`]: rating.value,
          updatedAt: serverTimestamp(),
        });
      });
    } catch (error) {
      throw SwingError.parse(error);
    }
  }

  async updateProfile(
    userId: string,
    profile: PlayerProfileUpdate,
    ratings: RatingChanges = {},
  ): Promise<void> {
    if (!userId || Auth.currentUser?.uid !== userId)
      throw new SwingBadRequestError('Please sign in to save your profile.');
    const preferences: Record<string, number | ReturnType<typeof deleteField>> = {};
    for (const system of ['USTA', 'UTR', 'DUPR'] as const) {
      const value = ratings[system];
      if (value === undefined) continue;
      if (
        value !== null &&
        !validRating({ system, value }, system === 'DUPR' ? 'pickleball' : 'tennis')
      ) {
        throw new SwingBadRequestError('Check your rating before saving.');
      }
      preferences[ratingFields[system]] = value ?? deleteField();
    }
    const { displayName, ...profileFields } = profile;

    try {
      await setDoc(
        doc(Database, 'Users', userId),
        {
          username: displayName,
          profile: profileFields,
          ...(Object.keys(preferences).length ? { onboardingPreferences: preferences } : {}),
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
    } catch (error) {
      console.error('Error updating profile: ', error);
      throw SwingError.parse(error);
    }
  }

  async deleteUserById(userId: string): Promise<void> {
    try {
      await deleteObject(ref(Storage, `profilePhotos/${userId}/avatar.jpg`));
    } catch (error: unknown) {
      if ((error as { code?: string }).code !== 'storage/object-not-found')
        throw SwingError.parse(error);
    }
    await AsyncStorage.removeItem(locationKey(userId));
    await deleteDoc(doc(Database, 'Users', userId));
  }
}

export const userService = new UserService();
