import AsyncStorage from '@react-native-async-storage/async-storage';

import { configStore } from './config';
import { createStore } from './store';

export type Theme = 'system' | 'light' | 'dark';
/** `pinned` is null until the user changes it; the shop's own board is shown meanwhile. */
export type Prefs = { theme: Theme; pinned: string[] | null; loaded: boolean };

export const MAX_PINNED = 5;
const KEY = 'seri.prefs';
export const prefsStore = createStore<Prefs>({ theme: 'system', pinned: null, loaded: false });

export async function loadPrefs() {
  try {
    const p = JSON.parse((await AsyncStorage.getItem(KEY)) ?? '{}') as Partial<Prefs>;
    prefsStore.set({
      theme: p.theme === 'light' || p.theme === 'dark' ? p.theme : 'system',
      pinned: Array.isArray(p.pinned) ? p.pinned.filter(c => typeof c === 'string') : null,
    });
  } catch {
    // Unreadable settings: defaults stay.
  }
  prefsStore.set({ loaded: true });
}

function change(next: Partial<Prefs>) {
  prefsStore.set(next);
  const { theme, pinned } = prefsStore.get();
  AsyncStorage.setItem(KEY, JSON.stringify({ theme, pinned })).catch(() => {});
}

export const setTheme = (theme: Theme) => change({ theme });

/** Moves a pinned product one place up (-1) or down (1). */
export function movePin(code: string, by: -1 | 1) {
  const now = [...(prefsStore.get().pinned ?? configStore.get().pinned)];
  const from = now.indexOf(code), to = from + by;
  if (from < 0 || to < 0 || to >= now.length) return;
  [now[from], now[to]] = [now[to]!, now[from]!];
  change({ pinned: now });
}

/** Puts the list back as it was before an unpin ("Geri al"). */
export const restorePins = (pinned: string[]) => change({ pinned });
export const pinsNow = () => prefsStore.get().pinned ?? configStore.get().pinned;

/** Returns what happened, so the screen can answer the tap. */
export function togglePin(code: string): 'pinned' | 'unpinned' | 'full' {
  const now = prefsStore.get().pinned ?? configStore.get().pinned;
  if (now.includes(code)) {
    change({ pinned: now.filter(c => c !== code) });
    return 'unpinned';
  }
  if (now.length >= MAX_PINNED) return 'full';
  change({ pinned: [...now, code] });
  return 'pinned';
}
