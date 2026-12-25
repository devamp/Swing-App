import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery } from '@tanstack/react-query';

const heroes = ['play', 'explore', 'create', 'join'] as const;
export type HomeHeroId = (typeof heroes)[number];

async function selectHero(userId: string): Promise<HomeHeroId> {
  const key = `swing:homeHero:${userId}`;
  const previous = await AsyncStorage.getItem(key).catch(() => null);
  const choices = heroes.filter((hero) => hero !== previous);
  const hero = choices[Math.floor(Math.random() * choices.length)];

  // A failed write only affects repeat prevention on the next launch.
  void AsyncStorage.setItem(key, hero).catch(() => {});
  return hero;
}

export function useHomeHero(userId: string | undefined): HomeHeroId | undefined {
  // App's module-level QueryClient lives for one launch, including tab remounts.
  return useQuery({
    queryKey: ['homeHero', userId],
    enabled: Boolean(userId),
    queryFn: () => selectHero(userId!),
    staleTime: 'static',
    gcTime: Infinity,
    networkMode: 'always',
  }).data;
}
