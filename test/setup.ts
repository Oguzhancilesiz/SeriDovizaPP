import { vi } from 'vitest';

const kept = new Map<string, string>();
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: { getItem: async (k: string) => kept.get(k) ?? null, setItem: async (k: string, v: string) => void kept.set(k, v) },
}));
vi.mock('react-native', () => ({ Platform: { OS: 'ios' } }));
