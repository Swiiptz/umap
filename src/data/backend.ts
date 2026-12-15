/**
 * Contrat commun aux deux backends : Firebase (prod) et le faux Firebase en mémoire (dev).
 * Les chemins suivent la structure Firestore existante, par exemple
 * "shared/unlocked", "characters/{uid}" ou "realms/{zone}/pins".
 */

export type Unsubscribe = () => void;

export interface SessionUser {
  uid: string;
  email: string;
}

export interface DocSnapshot<T> {
  id: string;
  data: T;
}

export interface Backend {
  /** "mock" ou "firebase" : affiché discrètement en dev pour savoir où l'on écrit. */
  readonly kind: "mock" | "firebase";

  onAuthChange(callback: (user: SessionUser | null) => void): Unsubscribe;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;

  getDoc<T>(path: string): Promise<T | null>;
  setDoc<T extends object>(path: string, data: T, options?: { merge?: boolean }): Promise<void>;
  /** Fusion atomique pour les opérations à plusieurs auteurs (royaumes et XP). */
  modifyDoc<T extends object>(path: string | string[], patch: (data: T | null, path: string) => Partial<T>): Promise<void>;
  deleteDoc(path: string): Promise<void>;
  listCollection<T>(path: string): Promise<DocSnapshot<T>[]>;

  subscribeDoc<T>(path: string, callback: (data: T | null) => void): Unsubscribe;
  subscribeCollection<T>(path: string, callback: (docs: DocSnapshot<T>[]) => void): Unsubscribe;
}

export class AuthError extends Error {}
