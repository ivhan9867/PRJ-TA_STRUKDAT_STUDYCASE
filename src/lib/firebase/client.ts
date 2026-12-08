import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type Auth,
  type User,
} from "firebase/auth";
import type { UserRole } from "@/data/surabayaSeed";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? "",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? "",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "",
};

export const missingFirebaseKeys: string[] = [
  !firebaseConfig.apiKey ? "NEXT_PUBLIC_FIREBASE_API_KEY" : "",
  !firebaseConfig.authDomain ? "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN" : "",
  !firebaseConfig.projectId ? "NEXT_PUBLIC_FIREBASE_PROJECT_ID" : "",
  !firebaseConfig.appId ? "NEXT_PUBLIC_FIREBASE_APP_ID" : "",
].filter(Boolean);

export const isFirebaseConfigured = missingFirebaseKeys.length === 0;

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;

export function getFirebaseAuth(): Auth | null {
  if (!isFirebaseConfigured || typeof window === "undefined") return null;
  if (cachedAuth) return cachedAuth;
  cachedApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  cachedAuth = getAuth(cachedApp);
  return cachedAuth;
}

const ALLOWED_SELF_ROLES: ReadonlySet<UserRole> = new Set([
  "public",
  "operator_rs",
  "operator_pmi",
]);

export function resolveFirebaseUserRole(
  email: string | null | undefined,
  fallbackRole: UserRole = "public"
): UserRole {
  const safeFallback: UserRole = ALLOWED_SELF_ROLES.has(fallbackRole) ? fallbackRole : "public";
  const normalized = (email ?? "").trim().toLowerCase();
  if (!normalized) return safeFallback;

  const configuredAdmins = (process.env.NEXT_PUBLIC_SUPERADMIN_EMAILS ?? "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

  if (configuredAdmins.includes(normalized)) {
    return "super_admin";
  }

  if (typeof window !== "undefined") {
    const savedRole = localStorage.getItem(`suramed_role_${normalized}`) as UserRole | null;
    if (savedRole && ALLOWED_SELF_ROLES.has(savedRole)) return savedRole;
  }

  return safeFallback;
}

export function waitForFirebaseAuthUser(timeoutMs = 4500): Promise<User | null> {
  const auth = getFirebaseAuth();
  if (!auth) return Promise.resolve(null);
  if (auth.currentUser) return Promise.resolve(auth.currentUser);

  return new Promise((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      unsubscribe();
      resolve(auth.currentUser ?? null);
    }, timeoutMs);

    const unsubscribe = onAuthStateChanged(
      auth,
      (user) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        unsubscribe();
        resolve(user);
      },
      () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        unsubscribe();
        resolve(null);
      }
    );
  });
}

export function saveUserRolePreference(email: string, role: UserRole): void {
  if (typeof window === "undefined") return;
  const normalized = email.trim().toLowerCase();
  if (!normalized) return;
  localStorage.setItem(`suramed_role_${normalized}`, role);
}

export async function signInWithFirebaseGoogle(): Promise<User> {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error("Firebase belum dikonfigurasi.");
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signInWithFirebaseEmail(email: string, password: string): Promise<User> {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error("Firebase belum dikonfigurasi.");
  }
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function registerWithFirebaseEmail(
  fullName: string,
  email: string,
  password: string,
  role: UserRole
): Promise<User> {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error("Firebase belum dikonfigurasi.");
  }
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (fullName.trim()) {
    await updateProfile(cred.user, { displayName: fullName.trim() }).catch(() => {});
  }
  saveUserRolePreference(email, role);
  return cred.user;
}

export async function signOutFirebase(): Promise<void> {
  const auth = getFirebaseAuth();
  if (!auth) return;
  await signOut(auth).catch(() => {});
}

export function formatFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code?: string }).code)
      : "";

  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Email atau kata sandi belum sesuai. Periksa kembali atau lanjutkan dengan Google.";
    case "auth/email-already-in-use":
      return "Alamat email ini sudah terdaftar. Silakan masuk menggunakan akun Anda.";
    case "auth/weak-password":
      return "Kata sandi terlalu singkat. Gunakan minimal 6 karakter.";
    case "auth/invalid-email":
      return "Format alamat email belum valid.";
    case "auth/popup-closed-by-user":
      return "Jendela login Google ditutup sebelum proses selesai.";
    case "auth/popup-blocked":
      return "Popup login Google diblokir oleh browser. Mohon izinkan popup lalu coba lagi.";
    case "auth/unauthorized-domain":
      return "Domain situs ini belum terdaftar di Firebase Authentication → Authorized domains.";
    default:
      return "Gagal terhubung ke layanan autentikasi. Silakan coba beberapa saat lagi.";
  }
}
