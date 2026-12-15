import { initializeApp } from "firebase/app";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
} from "firebase/auth";
import {
  collection,
  deleteDoc as fbDeleteDoc,
  doc,
  getDoc as fbGetDoc,
  getDocs,
  getFirestore,
  onSnapshot,
  runTransaction,
  setDoc as fbSetDoc,
} from "firebase/firestore";
import { firebaseConfig } from "../config";
import { AuthError, type Backend, type DocSnapshot } from "./backend";

/** Backend de production : la vraie base Firestore de la campagne. */
export function createFirebaseBackend(): Backend {
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);

  return {
    kind: "firebase",

    onAuthChange(callback) {
      return onAuthStateChanged(auth, (user) =>
        callback(user ? { uid: user.uid, email: user.email ?? "" } : null),
      );
    },
    async signIn(email, password) {
      try {
        await signInWithEmailAndPassword(auth, email, password);
      } catch {
        throw new AuthError("Connexion refusée : vérifie l'email et le mot de passe.");
      }
    },
    async signOut() {
      await fbSignOut(auth);
    },

    async getDoc<T>(path: string) {
      const snap = await fbGetDoc(doc(db, path));
      return snap.exists() ? (snap.data() as T) : null;
    },
    async setDoc(path, data, options) {
      await fbSetDoc(doc(db, path), data, { merge: options?.merge ?? false });
    },
    async modifyDoc<T extends object>(path: string | string[], patch: (data: T | null, path: string) => Partial<T>) {
      const refs = (Array.isArray(path) ? path : [path]).map(key => doc(db, key));
      await runTransaction(db, async tx => {
        const snaps = await Promise.all(refs.map(ref => tx.get(ref)));
        for (const snap of snaps) {
          tx.set(snap.ref, patch(snap.exists() ? snap.data() as T : null, snap.ref.path), { merge: true });
        }
      });
    },
    async deleteDoc(path) {
      await fbDeleteDoc(doc(db, path));
    },
    async listCollection<T>(path: string) {
      const snap = await getDocs(collection(db, path));
      return snap.docs.map((d): DocSnapshot<T> => ({ id: d.id, data: d.data() as T }));
    },

    subscribeDoc<T>(path: string, callback: (data: T | null) => void) {
      return onSnapshot(
        doc(db, path),
        (snap) => callback(snap.exists() ? (snap.data() as T) : null),
        (err) => console.error(`Abonnement refusé ou perdu : ${path}`, err),
      );
    },
    subscribeCollection<T>(path: string, callback: (docs: DocSnapshot<T>[]) => void) {
      return onSnapshot(
        collection(db, path),
        (snap) => callback(snap.docs.map((d) => ({ id: d.id, data: d.data() as T }))),
        (err) => console.error(`Abonnement refusé ou perdu : ${path}`, err),
      );
    },
  };
}
