/** A value outside React that components subscribe to; a selector keeps re-renders to what actually changed. */
import { useSyncExternalStore } from 'react';

export type Store<T> = { get: () => T; set: (next: Partial<T>) => void; subscribe: (fn: () => void) => () => void };

export function createStore<T extends object>(initial: T): Store<T> {
  let state = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => state,
    set: next => {
      state = { ...state, ...next };
      listeners.forEach(fn => fn());
    },
    subscribe: fn => {
      listeners.add(fn);
      return () => void listeners.delete(fn);
    },
  };
}

/** `select` must return a stable value (primitive or an object kept in the store). */
export function useStore<T extends object, R>(store: Store<T>, select: (s: T) => R): R {
  const read = () => select(store.get());
  return useSyncExternalStore(store.subscribe, read, read);
}
