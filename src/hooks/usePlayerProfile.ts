import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { Timestamp } from 'firebase/firestore';
import type { OnboardingMatchPreferencesParams } from '../navigation/screens/onboarding/OnboardingFlowTypes';
import { authService } from '../services/authService';
import { userService } from '../services/userService';
import { SwingBadRequestError, SwingNotFoundError } from '../services/errorService';
import type {
  PlayerProfile,
  PlayerProfileUpdate,
  PreferredGameType,
  ProfileSkillLevel,
  ProfileSport,
} from '../types';

export type UserDocument = {
  username?: string;
  createdAt?: Timestamp;
  onboardingPreferences?: OnboardingMatchPreferencesParams;
  profile?: PlayerProfile;
};

export const SPORTS: ProfileSport[] = ['Tennis', 'Pickleball'];

function normalizeSkillLevel(value?: string): ProfileSkillLevel | undefined {
  if (value === 'Intermediate' || value === 'Advanced' || value === 'Beginner') return value;
  if (value === 'Competitive') return 'Advanced';
  if (value === 'Casual') return 'Beginner';
  return undefined;
}

function getLegacySports(preferences?: OnboardingMatchPreferencesParams) {
  const sports: Partial<Record<ProfileSport, ProfileSkillLevel>> = {};
  if (!preferences) return sports;

  const skill = normalizeSkillLevel(preferences.skillLevel);
  if (!skill) return sports;
  if (preferences.selectedSport === 'Tennis' || preferences.selectedSport === 'Both') {
    sports.Tennis = skill;
  }
  if (preferences.selectedSport === 'Pickleball' || preferences.selectedSport === 'Both') {
    sports.Pickleball = skill;
  }
  return sports;
}

function getLegacyGameType(preferences?: OnboardingMatchPreferencesParams): PreferredGameType {
  const singles = preferences?.playStyles?.includes('Singles');
  const doubles = preferences?.playStyles?.includes('Doubles');
  if (singles && doubles) return 'Both';
  if (doubles) return 'Doubles';
  return 'Singles';
}

function getInitialForm(user: UserDocument, authDisplayName?: string | null): PlayerProfileUpdate {
  return {
    displayName: user.username || authDisplayName || '',
    location: user.profile?.location || '',
    availabilityStatus: user.profile?.availabilityStatus || '',
    sports: user.profile?.sports || getLegacySports(user.onboardingPreferences),
    preferredGameType:
      user.profile?.preferredGameType || getLegacyGameType(user.onboardingPreferences),
    playStyle: user.profile?.playStyle || 'Casual',
    typicalAvailability:
      user.profile?.typicalAvailability || user.onboardingPreferences?.availability || [],
  };
}

export function usePlayerProfile() {
  const authUser = authService.getCurrentUser();
  const userId = authUser?.uid;
  const profileQueryKey = useMemo(() => ['profile', userId] as const, [userId]);
  const profileQuery = useQuery({
    queryKey: profileQueryKey,
    enabled: Boolean(userId),
    queryFn: async () => {
      if (!userId) throw new SwingBadRequestError('Please sign in to view your profile.');
      const loadedUser = await userService.getUserById(userId);
      if (!loadedUser) throw new SwingNotFoundError('Your profile could not be found.');
      return loadedUser as UserDocument;
    },
  });

  const user = profileQuery.data;
  const initialForm = useMemo(
    () => getInitialForm(user || {}, authUser?.displayName),
    [authUser?.displayName, user],
  );

  return { authUser, userId, profileQueryKey, profileQuery, initialForm };
}
