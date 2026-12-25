/** Small things remembered between visits: days of use, the one-time tip, when a rating was asked. */
import AsyncStorage from '@react-native-async-storage/async-storage';

import { dayKey } from '@/lib/format';

import { createStore } from './store';

export type Habits = { days: number; lastDay: string; tipSeen: boolean; ratedAt: number; loaded: boolean };
const KEY = 'seri.habits';
export const habitsStore = createStore<Habits>({ days: 0, lastDay: '', tipSeen: false, ratedAt: 0, loaded: false });

function change(next: Partial<Habits>) {
  habitsStore.set(next);
  const { loaded: _, ...kept } = habitsStore.get();
  AsyncStorage.setItem(KEY, JSON.stringify(kept)).catch(() => {});
}

export async function loadHabits(now = Date.now()) {
  try {
    habitsStore.set(JSON.parse((await AsyncStorage.getItem(KEY)) ?? '{}') as Partial<Habits>);
  } catch {
    // Unreadable: starts over.
  }
  const { days, lastDay } = habitsStore.get();
  const today = dayKey(now);
  if (lastDay !== today) change({ days: days + 1, lastDay: today });
  habitsStore.set({ loaded: true });
}

export const tipDone = () => change({ tipSeen: true });

/** True at most once in four months, and only for someone who came back on three different days. */
export function timeToAskRating(now = Date.now()): boolean {
  const { days, ratedAt } = habitsStore.get();
  if (days < 3 || now - ratedAt < 120 * 86_400_000) return false;
  change({ ratedAt: now });
  return true;
}
