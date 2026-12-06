import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { UserProfile, UserRole } from '@/types';
import {
  loginUser,
  fetchCurrentUserProfile,
  setAuthToken,
  getAuthToken,
  AUTH_TOKEN_KEY,
  type DirectLoginPayload,
} from '@/services/api';

export interface MockAuthContextValue {
  user: UserProfile | null;
  isAuthenticated: boolean;
  loginWithCredentials: (
    payload: DirectLoginPayload,
    rememberMe?: boolean
  ) => Promise<UserProfile>;
  logout: () => void;
  setUserProfile: (profile: UserProfile | null) => void;
}

export const MockAuthContext = createContext<MockAuthContextValue | undefined>(undefined);

const STORAGE_KEY = 'dermai.clinical.auth.user';

let memoryUserProfile: UserProfile | null = null;

function safeReadStorage(store: Storage | undefined, key: string): string | null {
  if (!store) return null;
  try {
    return store.getItem(key);
  } catch {
    return null;
  }
}

function safeWriteStorage(store: Storage | undefined, key: string, value: string): void {
  if (!store) return;
  try {
    store.setItem(key, value);
  } catch {
    // Ignore storage access errors in restricted mobile contexts
  }
}

function safeRemoveStorage(store: Storage | undefined, key: string): void {
  if (!store) return;
  try {
    store.removeItem(key);
  } catch {
    // Ignore storage access errors
  }
}

function normalizeUserRole(rawRole?: string): UserRole {
  const cleaned = (rawRole || 'patient').trim().toLowerCase();
  if (cleaned === 'doctor' || cleaned === 'clinician') return 'clinician';
  if (cleaned === 'admin' || cleaned === 'administrator') return 'admin';
  if (cleaned === 'researcher') return 'researcher';
  if (cleaned === 'ml_engineer') return 'ml_engineer';
  return 'patient';
}

function mapUserProfile(rawUser: Partial<UserProfile> & { id: string; name: string; email: string; role: string }): UserProfile {
  const nameParts = (rawUser.name || 'User').split(' ').filter(Boolean);
  const initials = nameParts.map((n) => n[0]).join('').substring(0, 2).toUpperCase() || 'U';
  return {
    id: rawUser.id,
    name: rawUser.name,
    email: rawUser.email,
    role: normalizeUserRole(rawUser.role),
    avatarInitials: initials,
    status: rawUser.status || 'active',
    email_verified: rawUser.email_verified ?? true,
    dob: rawUser.dob,
    age: rawUser.age,
    gender: rawUser.gender,
    contact: rawUser.contact || rawUser.mobile,
    mobile: rawUser.mobile || rawUser.contact,
    medical_history: rawUser.medical_history,
    allergies: rawUser.allergies,
    sun_sensitivity: rawUser.sun_sensitivity,
    specialty: rawUser.specialty,
    medical_registration_number: rawUser.medical_registration_number,
    qualification: rawUser.qualification,
    experience_years: rawUser.experience_years,
    created_at: rawUser.created_at,
  };
}

function loadSession(): UserProfile | null {
  try {
    const token = getAuthToken();
    if (!token) {
      memoryUserProfile = null;
      if (typeof window !== 'undefined') {
        safeRemoveStorage(window.localStorage, STORAGE_KEY);
        safeRemoveStorage(window.sessionStorage, STORAGE_KEY);
      }
      return null;
    }

    if (memoryUserProfile && memoryUserProfile.id && memoryUserProfile.role) {
      return memoryUserProfile;
    }

    if (typeof window === 'undefined') return null;

    const raw =
      safeReadStorage(window.localStorage, STORAGE_KEY) ||
      safeReadStorage(window.sessionStorage, STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw);
    if (parsed && parsed.id && parsed.role) {
      const normalized = {
        ...parsed,
        role: normalizeUserRole(parsed.role),
      } as UserProfile;
      memoryUserProfile = normalized;
      return normalized;
    }
    return null;
  } catch {
    return null;
  }
}

export function MockAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(() => loadSession());

  const persist = useCallback((u: UserProfile | null, rememberMe = true) => {
    memoryUserProfile = u;
    if (typeof window !== 'undefined') {
      safeRemoveStorage(window.localStorage, STORAGE_KEY);
      safeRemoveStorage(window.sessionStorage, STORAGE_KEY);
    }
    if (u) {
      const serialized = JSON.stringify(u);
      if (typeof window !== 'undefined') {
        if (rememberMe) {
          safeWriteStorage(window.localStorage, STORAGE_KEY, serialized);
          safeWriteStorage(window.sessionStorage, STORAGE_KEY, serialized);
        } else {
          safeWriteStorage(window.sessionStorage, STORAGE_KEY, serialized);
        }
      }
    } else {
      setAuthToken(null);
    }
    setUser(u);
  }, []);

  // Validate active token against backend /auth/me on mount so stale sessions never show old data
  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      if (user) persist(null);
      return;
    }
    let cancelled = false;
    fetchCurrentUserProfile()
      .then((fresh) => {
        if (!cancelled) {
          const mapped = mapUserProfile(fresh);
          const inLocal =
            typeof window === 'undefined' ||
            Boolean(safeReadStorage(window.localStorage, STORAGE_KEY)) ||
            !safeReadStorage(window.sessionStorage, STORAGE_KEY);
          persist(mapped, inLocal);
        }
      })
      .catch((err) => {
        // Only clear session if backend explicitly rejected auth (401/403), keep offline resilience otherwise
        if (!cancelled && err instanceof Error && /401|403|Authentication required|expired|pending|rejected/i.test(err.message)) {
          persist(null);
        }
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Synchronize auth state across tabs and mobile bfcache / app-switch resume events
  useEffect(() => {
    const syncSession = () => {
      const synced = loadSession();
      setUser(synced);
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === STORAGE_KEY || e.key === AUTH_TOKEN_KEY) {
        if (e.key === AUTH_TOKEN_KEY && e.newValue === null) {
          setAuthToken(null);
        }
        if (e.newValue === null) {
          memoryUserProfile = null;
        }
        syncSession();
      }
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        syncSession();
      }
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('pageshow', syncSession);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('pageshow', syncSession);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  const loginWithCredentials = useCallback(
    async (
      payload: DirectLoginPayload,
      rememberMe = true
    ): Promise<UserProfile> => {
      const res = await loginUser(payload, rememberMe);
      if (!getAuthToken()) {
        setAuthToken(res.token ?? null, rememberMe);
      }
      const profile = mapUserProfile({
        ...res.user,
        age: res.user.age ?? payload.age,
      });
      persist(profile, rememberMe);
      return profile;
    },
    [persist],
  );

  const logout = useCallback(() => {
    persist(null);
  }, [persist]);

  const value = useMemo<MockAuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user && getAuthToken()),
      loginWithCredentials,
      logout,
      setUserProfile: (profile: UserProfile | null) => persist(profile, true),
    }),
    [user, loginWithCredentials, logout, persist],
  );

  return (
    <MockAuthContext.Provider value={value}>
      {children}
    </MockAuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(MockAuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export { MockAuthProvider as AuthProvider, MockAuthContext as AuthContext };
