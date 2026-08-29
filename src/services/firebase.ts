import { initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";

export const firebaseConfig = {
  apiKey: "AIzaSyDAJ2WgIaGF0d2VxawtAOxTI-h2oYEALGE",
  authDomain: "tedberry-1.firebaseapp.com",
  projectId: "tedberry-1",
  storageBucket: "tedberry-1.firebasestorage.app",
  messagingSenderId: "204715430302",
  appId: "1:204715430302:web:9af2547d68e4d134a7c68f",
};

let app: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;
let demo = import.meta.env.VITE_DEMO === "1";

function init(): void {
  if (app || demo) return;
  try {
    app = initializeApp(firebaseConfig);
    authInstance = getAuth(app);
    dbInstance = getFirestore(app);
  } catch (e) {
    console.warn("Firebase unavailable — running in demo mode.", e);
    demo = true;
  }
}
init();

/** True when Firebase could not start; the app falls back to seeded local data. */
export const isDemo = (): boolean => demo;

/** Force demo mode — used when the first Firestore read fails outright. */
export function enterDemoMode(reason?: unknown): void {
  if (!demo) console.warn("Falling back to demo mode.", reason);
  demo = true;
}

export const auth = (): Auth => {
  if (!authInstance) throw new Error("Firebase Auth unavailable (demo mode)");
  return authInstance;
};

export const db = (): Firestore => {
  if (!dbInstance) throw new Error("Firestore unavailable (demo mode)");
  return dbInstance;
};

/** Race a Firestore call against a deadline so a stalled read never blocks the UI. */
export function withTimeout<T>(p: Promise<T>, ms: number, fallback: T): Promise<T> {
  return Promise.race([
    p,
    new Promise<T>((resolve) => setTimeout(() => resolve(fallback), ms)),
  ]);
}
