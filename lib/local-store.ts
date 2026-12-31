"use client";

import { useSyncExternalStore } from "react";

// a value kept in this browser's localStorage and shared by every component.
// `parse` receives whatever was stored, so it must reject data it does not recognise.
export function createLocalStore<T>(
  key: string,
  empty: T,
  parse: (stored: unknown) => T
) {
  const listeners = new Set<() => void>();
  let cachedRaw: string | null = null;
  let cachedValue = empty;

  function get(): T {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(key);
    } catch {
      return cachedValue; // storage is blocked in this browser
    }
    // react needs the same object back while nothing has changed
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      try {
        cachedValue = raw === null ? empty : parse(JSON.parse(raw));
      } catch {
        cachedValue = empty;
      }
    }
    return cachedValue;
  }

  // throws if the browser refuses to store the value
  function set(value: T): void {
    localStorage.setItem(key, JSON.stringify(value));
    listeners.forEach((listener) => listener());
  }

  function subscribe(listener: () => void): () => void {
    listeners.add(listener);
    window.addEventListener("storage", listener); // changes made in other tabs
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", listener);
    };
  }

  const useValue = () => useSyncExternalStore(subscribe, get, () => empty);

  return { get, set, useValue };
}

const noSubscription = () => () => {};

// false on the server and during hydration, when localStorage cannot be read yet
export function useIsHydrated(): boolean {
  return useSyncExternalStore(
    noSubscription,
    () => true,
    () => false
  );
}
