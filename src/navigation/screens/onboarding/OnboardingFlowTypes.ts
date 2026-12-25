import type { DBMatch } from '../../../services/matchService/types';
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

export type OnboardingSportParams = {
  selectedSport: SportPreference;
};

export type OnboardingLocationParams = OnboardingSportParams & {
  searchCriteria: SearchCriteria;
};

export type OnboardingMatchPreferencesParams = OnboardingLocationParams & {
  skillLevel: ProfileSkillLevel;
  ustaRating?: number;
  utrRating?: number;
  duprRating?: number;
  availability?: AvailabilityPreference[];
  playStyles: PlayStyle[];
};

export type MatchDetails = {
  courtType?: 'Indoor' | 'Outdoor';
  distance: string;
  gameType?: PlayStyle | 'Open Play';
  userId: string;
  ratings?: DBMatch['ratings'];
  latitude: number;
  longitude: number;
  numPlayers: number;
  playDate?: string;
  playerStatus?: 'Confirmed' | 'Pending';
  skillLevel: SkillLevel;
  members?: string[];
  locationName?: string;
  playTime?: string;
};

export type OnboardingMatchedPlayerDetails = {
  id: string;
  name: string;
  sport: 'Tennis' | 'Pickleball';
  matchDetails: MatchDetails;
};
