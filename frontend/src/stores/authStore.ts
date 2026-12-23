import { create } from 'zustand';
import type { UserProfileResponse } from '@/types';

export interface AuthState {
  readonly accessToken: string | null;
  readonly user: UserProfileResponse | null;
  readonly isAuthenticated: boolean;
  readonly skipNextRedirect: boolean;
  readonly countryCode: 'US' | 'IN' | 'GB';
  setSession: (accessToken: string, user?: UserProfileResponse | null) => void;
  setUser: (user: UserProfileResponse | null) => void;
  setCountryCode: (countryCode: 'US' | 'IN' | 'GB') => void;
  clearSession: (explicitLogout?: boolean) => void;
}

/**
 * In-memory authentication store (ADR-004).
 * Access JWT is kept strictly in JS memory (never localStorage) to prevent XSS theft.
 */
export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  user: null,
  isAuthenticated: false,
  skipNextRedirect: false,
  countryCode: 'US',
  setSession: (accessToken, user) =>
    set((state) => {
      const nextUser = user !== undefined ? user : state.user;
      const profileCountry = nextUser?.country_code;
      const syncedCountry =
        profileCountry === 'US' || profileCountry === 'IN' || profileCountry === 'GB'
          ? profileCountry
          : state.countryCode;
      return {
        accessToken,
        user: nextUser,
        isAuthenticated: true,
        skipNextRedirect: false,
        countryCode: syncedCountry,
      };
    }),
  setUser: (user) =>
    set(() => ({
      user,
      isAuthenticated: user !== null,
    })),
  setCountryCode: (countryCode) => set(() => ({ countryCode })),
  clearSession: (explicitLogout = false) =>
    set(() => ({
      accessToken: null,
      user: null,
      isAuthenticated: false,
      skipNextRedirect: explicitLogout,
    })),
}));
