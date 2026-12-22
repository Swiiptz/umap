/** Configuration publique du projet Firebase (déjà publique dans l'ancien site). */
export const firebaseConfig = {
  apiKey: "AIzaSyCsN-mEZWfxzkNckNDYackhn2cYu-VSFXQ",
  authDomain: "umap-50aa5.firebaseapp.com",
  projectId: "umap-50aa5",
  storageBucket: "umap-50aa5.firebasestorage.app",
  messagingSenderId: "1081078775679",
  appId: "1:1081078775679:web:aeac0b5d98de5b7b7e244a",
};

/** Compte du Meneur de Jeu en production (repris de l'ancienne page des fiches). */
export const GM_UID = "9TFsaR8KUsSnxNlxsCVqXWrMuwK2";

export type BackendKind = "mock" | "firebase";

export const backendKind: BackendKind =
  import.meta.env.VITE_BACKEND === "firebase" ? "firebase" : "mock";
