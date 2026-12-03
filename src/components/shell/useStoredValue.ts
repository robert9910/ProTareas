"use client";

import { useCallback, useSyncExternalStore } from "react";

// Valor en localStorage sin desajustes de hidratación: en el servidor y
// en la hidratación se usa `null`; después, el valor real del navegador.
const EVENT = "pt:storage";

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENT, cb);
  };
}

export function useStoredValue(key: string): [string | null, (v: string) => void, boolean] {
  const value = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    () => null
  );
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);

  const set = useCallback(
    (v: string) => {
      try {
        localStorage.setItem(key, v);
      } catch {}
      window.dispatchEvent(new Event(EVENT));
    },
    [key]
  );

  return [value, set, hydrated];
}
