"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

interface UserProfile {
  name: string;
  email: string;
}

interface AuthStore {
  user: UserProfile | null;
  isLoggedIn: boolean;
  login: (email: string, name?: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      user: null,
      isLoggedIn: false,
      login: (email, name) =>
        set({
          user: {
            email,
            name: name?.trim() || email.split("@")[0] || "사용자",
          },
          isLoggedIn: true,
        }),
      logout: () => set({ user: null, isLoggedIn: false }),
    }),
    {
      name: "creator-tax-auth",
    }
  )
);
