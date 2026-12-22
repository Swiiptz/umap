import { createContext, use, useEffect, useState, type ReactNode } from "react";
import { backendKind } from "../config";
import type { Backend, Unsubscribe } from "./backend";

export const BackendContext = createContext<Backend | null>(null);

async function loadBackend(): Promise<Backend> {
  if (backendKind === "firebase") {
    const { createFirebaseBackend } = await import("./firebaseBackend");
    return createFirebaseBackend();
  }
  const { createMockBackend } = await import("./mockBackend");
  return createMockBackend();
}

/** Charge le backend choisi (mock en dev, Firebase en prod) sans embarquer l'autre. */
export function BackendProvider({ fallback, children }: { fallback: ReactNode; children: ReactNode }) {
  const [backend, setBackend] = useState<Backend | null>(null);

  useEffect(() => {
    let alive = true;
    loadBackend().then((b) => alive && setBackend(b));
    return () => {
      alive = false;
    };
  }, []);

  if (!backend) return fallback;
  return <BackendContext value={backend}>{children}</BackendContext>;
}

export function useBackend(): Backend {
  const backend = use(BackendContext);
  if (!backend) throw new Error("useBackend doit être utilisé sous <BackendProvider>.");
  return backend;
}

/** Abonnement temps réel à un document. `undefined` = chargement en cours. */
export function useDoc<T>(path: string | null): T | null | undefined {
  const backend = useBackend();
  const [state, setState] = useState<{ path: string | null; data: T | null | undefined }>({
    path,
    data: undefined,
  });

  useEffect(() => {
    if (!path) return;
    const unsub: Unsubscribe = backend.subscribeDoc<T>(path, (data) => setState({ path, data }));
    return () => unsub();
  }, [backend, path]);

  return state.path === path ? state.data : undefined;
}
