import { useCallback, useState } from "react";

type Value = boolean | number;
type Widen<T extends Value> = T extends boolean ? boolean : number;

/** Une valeur d'un autre type ou hors bornes (ancienne version, stockage modifié) laisse place au réglage d'origine. */
export function readPreference<T extends Value>(raw: string | null, initial: T, range?: [number, number]): Widen<T> {
  try {
    const value: unknown = JSON.parse(raw ?? "null");
    if (typeof value !== typeof initial) return initial as Widen<T>;
    if (typeof value === "number" && range && !(value >= range[0] && value <= range[1])) return initial as Widen<T>;
    return value as Widen<T>;
  } catch { return initial as Widen<T>; }
}

/** Réglage d'affichage propre à l'appareil, gardé d'une carte à l'autre. */
export function usePreference<T extends Value>(name: string, initial: T, range?: [number, number]) {
  const key = "umbra-map-pref-" + name;
  const [value, setValue] = useState<Widen<T>>(() => {
    try { return readPreference(localStorage.getItem(key), initial, range); }
    catch { return initial as Widen<T>; }
  });
  const save = useCallback((next: Widen<T>) => {
    setValue(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* Stockage facultatif. */ }
  }, [key]);
  return [value, save] as const;
}
