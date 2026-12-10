import { createContext, use, useEffect, useState, type ReactNode } from "react";
import { GM_UID } from "../config";
import type { SessionUser } from "../data/backend";
import { useBackend } from "../data/BackendProvider";

export type Role = "mj" | "joueur";

export interface Session {
  user: SessionUser;
  role: Role;
  signOut(): Promise<void>;
}

type SessionState =
  | { status: "loading" }
  | { status: "signed-out" }
  | { status: "signed-in"; session: Session };

const SessionContext = createContext<SessionState>({ status: "loading" });

export function SessionProvider({ children }: { children: ReactNode }) {
  const backend = useBackend();
  const [state, setState] = useState<SessionState>({ status: "loading" });

  useEffect(
    () =>
      backend.onAuthChange((user) =>
        setState(
          user
            ? {
                status: "signed-in",
                session: { user, role: user.uid === GM_UID ? "mj" : "joueur", signOut: () => backend.signOut() },
              }
            : { status: "signed-out" },
        ),
      ),
    [backend],
  );

  return <SessionContext value={state}>{children}</SessionContext>;
}

export function useSessionState(): SessionState {
  return use(SessionContext);
}

/** Session courante, à utiliser seulement sous une route protégée. */
export function useSession(): Session {
  const state = use(SessionContext);
  if (state.status !== "signed-in") throw new Error("Aucune session active.");
  return state.session;
}
