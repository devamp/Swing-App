import type { ProfileSkillLevel } from '../../../types';

export type SportPreference = 'Tennis' | 'Pickleball' | 'Both';

export type SearchCriteria =
  | {
      type: 'Current';
      label: 'Current location';
      latitude?: number;
      longitude?: number;
    }
  | {
      type: 'Manual';
      label: string;
      latitude?: number;
      longitude?: number;
    };

export type SkillLevel = ProfileSkillLevel | 'All levels';

export type AvailabilityPreference = 'Morning' | 'Afternoon' | 'Evening' | 'Weekend';

export type PlayStyle = 'Singles' | 'Doubles';

export type OnboardingMatchPreferencesParams = {
  selectedSport: SportPreference;
  searchCriteria: SearchCriteria;
  skillLevel: ProfileSkillLevel;
  ustaRating?: number;
  utrRating?: number;
  duprRating?: number;
  availability?: AvailabilityPreference[];
  playStyles: PlayStyle[];
};

export type MatchDetails = {
  matchName?: string;
  courtType?: 'Indoor' | 'Outdoor';
  distance?: string;
  gameType: string;
  hostRating?: string;
  latitude: number;
  longitude: number;
  playersJoined: number;
  playersNeeded: number;
  playDate: string;
  playTime: string;
  skillLevel: string;
  locationName?: string;
};

export type OnboardingMatchedPlayerDetails = {
  id: string;
  name: string;
  sport: 'Tennis' | 'Pickleball';
  matchDetails: MatchDetails;
};
