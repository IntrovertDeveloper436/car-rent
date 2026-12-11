"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
} from "firebase/auth";
import {
  getFirebaseAuth,
  googleProvider,
  isFirebaseConfigured,
} from "@/lib/firebase";
import type { PublicUser } from "@/types/models";

interface AuthContextValue {
  user: User | null;
  profile: PublicUser | null;
  syncWarning: string | null;
  loading: boolean;
  configured: boolean;
  signInWithEmail: (
    email: string,
    password: string
  ) => Promise<PublicUser | null>;
  signUpWithEmail: (
    email: string,
    password: string,
    name: string,
    phone?: string
  ) => Promise<PublicUser | null>;
  signInWithGoogle: () => Promise<PublicUser | null>;
  signInAdminWithCredentials: (
    email: string,
    password: string
  ) => Promise<PublicUser>;
  sendPasswordReset: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<PublicUser | null>;
  getIdToken: () => Promise<string | null>;
  authFetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function mapFirebaseError(error: unknown): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof (error as { code: unknown }).code === "string"
  ) {
    const code = (error as { code: string }).code;
    switch (code) {
      case "auth/invalid-credential":
      case "auth/wrong-password":
      case "auth/user-not-found":
        return "Invalid email or password.";
      case "auth/email-already-in-use":
        return "An account with this email already exists.";
      case "auth/weak-password":
        return "Password should be at least 6 characters.";
      case "auth/invalid-email":
        return "Please enter a valid email address.";
      case "auth/popup-closed-by-user":
        return "Google sign-in popup was closed before completing.";
      case "auth/popup-blocked":
        return "Popup was blocked by the browser. Please allow popups for this site.";
      case "auth/operation-not-allowed":
        return "This sign-in provider is not enabled in your Firebase Console.";
      default:
        break;
    }
  }

  return error instanceof Error
    ? error.message
    : "Authentication failed. Please try again.";
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const configured = isFirebaseConfigured();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<PublicUser | null>(null);
  const [syncWarning, setSyncWarning] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const syncUserToMongo = useCallback(
    async (
      firebaseUser: User,
      overrides?: { name?: string; phone?: string }
    ): Promise<PublicUser | null> => {
      try {
        const token = await firebaseUser.getIdToken();
        const res = await fetch("/api/auth/sync", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: overrides?.name || firebaseUser.displayName,
            phone: overrides?.phone || "",
            photoURL: firebaseUser.photoURL,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          setSyncWarning(
            data.error || "Could not sync profile to MongoDB yet."
          );
          setProfile(null);
          return null;
        }

        const syncedUser: PublicUser | null = data.user ?? null;
        setProfile(syncedUser);
        setSyncWarning(null);
        return syncedUser;
      } catch {
        setSyncWarning("Could not reach /api/auth/sync.");
        return null;
      }
    },
    []
  );

  const checkAdminCookieSession = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data.user) {
          setProfile(data.user);
          setSyncWarning(null);
          return true;
        }
      }
    } catch {
      // No admin cookie session active.
    }
    return false;
  }, []);

  useEffect(() => {
    let active = true;

    if (!configured) {
      fetch("/api/admin/auth/me", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (active && data?.user) {
            setProfile(data.user);
            setSyncWarning(null);
          }
        })
        .catch(() => {})
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }

    const auth = getFirebaseAuth();
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (!active) return;
      setUser(nextUser);
      if (nextUser) {
        await syncUserToMongo(nextUser);
      } else {
        const hasAdminSession = await checkAdminCookieSession();
        if (!hasAdminSession && active) {
          setProfile(null);
          setSyncWarning(null);
        }
      }
      if (active) setLoading(false);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [configured, syncUserToMongo, checkAdminCookieSession]);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      try {
        const auth = getFirebaseAuth();
        const cred = await signInWithEmailAndPassword(auth, email, password);
        return await syncUserToMongo(cred.user);
      } catch (err) {
        throw new Error(mapFirebaseError(err));
      }
    },
    [syncUserToMongo]
  );

  const signUpWithEmail = useCallback(
    async (email: string, password: string, name: string, phone = "") => {
      try {
        const auth = getFirebaseAuth();
        const cred = await createUserWithEmailAndPassword(
          auth,
          email,
          password
        );
        const trimmedName = name.trim();
        if (trimmedName) {
          await updateProfile(cred.user, { displayName: trimmedName });
        }
        return await syncUserToMongo(cred.user, {
          name: trimmedName,
          phone: phone.trim(),
        });
      } catch (err) {
        throw new Error(mapFirebaseError(err));
      }
    },
    [syncUserToMongo]
  );

  const signInWithGoogle = useCallback(async () => {
    try {
      const auth = getFirebaseAuth();
      const cred = await signInWithPopup(auth, googleProvider);
      return await syncUserToMongo(cred.user);
    } catch (err) {
      throw new Error(mapFirebaseError(err));
    }
  }, [syncUserToMongo]);

  const signInAdminWithCredentials = useCallback(
    async (email: string, password: string): Promise<PublicUser> => {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.user) {
        throw new Error(data.error || "Invalid administrator credentials.");
      }
      setProfile(data.user);
      setSyncWarning(null);
      return data.user as PublicUser;
    },
    []
  );

  const sendPasswordReset = useCallback(async (email: string) => {
    try {
      const auth = getFirebaseAuth();
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err) {
      throw new Error(mapFirebaseError(err));
    }
  }, []);

  const signOut = useCallback(async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" }).catch(() => {});
    if (configured) {
      const auth = getFirebaseAuth();
      await firebaseSignOut(auth);
    }
    setUser(null);
    setProfile(null);
    setSyncWarning(null);
  }, [configured]);

  const getIdToken = useCallback(async () => {
    if (!user) return null;
    return user.getIdToken();
  }, [user]);

  const refreshProfile = useCallback(async (): Promise<PublicUser | null> => {
    if (user) {
      const token = await user.getIdToken();
      const res = await fetch("/api/users/me", {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (!res.ok) return null;
      const data = await res.json();
      setProfile(data.user ?? null);
      return data.user ?? null;
    }

    const res = await fetch("/api/admin/auth/me", { cache: "no-store" });
    if (!res.ok) return null;
    const data = await res.json();
    setProfile(data.user ?? null);
    return data.user ?? null;
  }, [user]);

  const authFetch = useCallback(
    async (input: RequestInfo | URL, init: RequestInit = {}) => {
      const token = user ? await user.getIdToken() : null;
      const headers = new Headers(init.headers);
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }
      return fetch(input, { ...init, headers });
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        syncWarning,
        loading,
        configured,
        signInWithEmail,
        signUpWithEmail,
        signInWithGoogle,
        signInAdminWithCredentials,
        sendPasswordReset,
        signOut,
        refreshProfile,
        getIdToken,
        authFetch,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return ctx;
}
