"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Platform, IncomeType, BizType } from "@/lib/types";

interface DiagnoseStore {
  step: 1 | 2 | 3 | 4;
  platforms: Platform[];
  incomeTypes: IncomeType[];
  bizType: BizType | null;
  annualIncome: number; // 만 원

  setStep: (step: 1 | 2 | 3 | 4) => void;
  togglePlatform: (platform: Platform) => void;
  toggleIncomeType: (incomeType: IncomeType) => void;
  setBizType: (bizType: BizType) => void;
  setAnnualIncome: (income: number) => void;
  reset: () => void;
}

const initialState = {
  step: 1 as const,
  platforms: [] as Platform[],
  incomeTypes: [] as IncomeType[],
  bizType: null as BizType | null,
  annualIncome: 2000,
};

export const useDiagnoseStore = create<DiagnoseStore>()(
  persist(
    (set) => ({
      ...initialState,

      setStep: (step) => set({ step }),

      togglePlatform: (platform) =>
        set((state) => ({
          platforms: state.platforms.includes(platform)
            ? state.platforms.filter((p) => p !== platform)
            : [...state.platforms, platform],
        })),

      toggleIncomeType: (incomeType) =>
        set((state) => ({
          incomeTypes: state.incomeTypes.includes(incomeType)
            ? state.incomeTypes.filter((t) => t !== incomeType)
            : [...state.incomeTypes, incomeType],
        })),

      setBizType: (bizType) => set({ bizType }),

      setAnnualIncome: (annualIncome) => set({ annualIncome }),

      reset: () => set(initialState),
    }),
    {
      name: "creator-tax-diagnose",
    }
  )
);
