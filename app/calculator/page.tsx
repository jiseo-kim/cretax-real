"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useDiagnoseStore } from "@/store/diagnoseStore";
import ExpenseChecklist from "@/components/ExpenseChecklist";
import Disclaimer from "@/components/Disclaimer";
import { INCOME_TYPE_INFO, PLATFORM_INFO } from "@/lib/types";
import type { Platform } from "@/lib/types";

const SIMPLIFIED_EXPENSE_RATE = 64.1; // %

export default function CalculatorPage() {
  const { platforms, incomeTypes, annualIncome } = useDiagnoseStore();

  // 플랫폼별 수입 상태
  const [incomeItems, setIncomeItems] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    incomeTypes.forEach((type) => {
      init[type] = 0;
    });
    return init;
  });

  const [actualExpense, setActualExpense] = useState(0);
  const [showExpenseChecklist, setShowExpenseChecklist] = useState(false);

  // 총 수입 계산
  const totalIncome = useMemo(() => {
    const sum = Object.values(incomeItems).reduce((a, b) => a + b, 0);
    return sum > 0 ? sum : annualIncome;
  }, [incomeItems, annualIncome]);

  const simplifiedExpense = Math.round(totalIncome * (SIMPLIFIED_EXPENSE_RATE / 100));
  const betterMethod =
    simplifiedExpense >= actualExpense ? "simplified" : "actual";
  const chosenExpense = betterMethod === "simplified" ? simplifiedExpense : actualExpense;
  const taxableIncome = Math.max(0, totalIncome - chosenExpense);

  // 세율 계산
  let taxRate = 6;
  let grossTax = 0;
  const inc = taxableIncome;
  if (inc <= 1400) {
    taxRate = 6;
    grossTax = inc * 0.06;
  } else if (inc <= 5000) {
    taxRate = 15;
    grossTax = 1400 * 0.06 + (inc - 1400) * 0.15;
  } else if (inc <= 8800) {
    taxRate = 24;
    grossTax = 1400 * 0.06 + 3600 * 0.15 + (inc - 5000) * 0.24;
  } else if (inc <= 15000) {
    taxRate = 35;
    grossTax = 1400 * 0.06 + 3600 * 0.15 + 3800 * 0.24 + (inc - 8800) * 0.35;
  } else {
    taxRate = 38;
    grossTax =
      1400 * 0.06 + 3600 * 0.15 + 3800 * 0.24 + 6200 * 0.35 + (inc - 15000) * 0.38;
  }
  grossTax = Math.round(grossTax);

  const updateIncomeItem = (id: string, value: number) => {
    setIncomeItems((prev) => ({ ...prev, [id]: value }));
  };

  // 수입 항목 — 진단에서 선택된 항목 기반
  const incomeItemsToShow = incomeTypes.length > 0
    ? INCOME_TYPE_INFO.filter((info) => incomeTypes.includes(info.id))
    : INCOME_TYPE_INFO.slice(0, 4);

  return (
    <div className="flex flex-col min-h-screen bg-white">
      {/* 헤더 */}
      <header className="sticky top-0 z-50 bg-white border-b border-gray-100 px-5 py-4 flex items-center justify-between">
        <Link
          href="/result"
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 transition-colors"
          aria-label="결과 대시보드로 돌아가기"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
          </svg>
          <span>대시보드</span>
        </Link>
        <span className="text-base font-bold text-gray-900">신고 전 계산</span>
      </header>

      <main className="flex-1 px-5 py-6 flex flex-col gap-6">
        {/* 수입 입력 */}
        <section>
          <h2 className="text-lg font-bold text-gray-900 mb-4">수입 입력</h2>

          <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
            {/* 헤더 행 */}
            <div className="flex px-4 py-2 bg-gray-50 border-b border-gray-200">
              <span className="flex-1 text-xs font-semibold text-gray-400">플랫폼</span>
              <span className="w-32 text-right text-xs font-semibold text-gray-400">금액 (만 원)</span>
            </div>

            {/* 수입 항목들 */}
            <div className="divide-y divide-gray-100">
              {incomeItemsToShow.map((info) => {
                const platformInfo =
                  info.platform !== "common"
                    ? PLATFORM_INFO[info.platform as Platform]
                    : null;
                return (
                  <div key={info.id} className="flex items-center px-4 py-3 gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm text-gray-800 truncate">{info.label}</span>
                        {info.hasVat && (
                          <span className="text-xs bg-yellow-100 text-yellow-800 px-1.5 py-0.5 rounded font-semibold flex-shrink-0">
                            부가세 확인
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <input
                        type="number"
                        value={incomeItems[info.id] ?? 0}
                        onChange={(e) =>
                          updateIncomeItem(info.id, parseInt(e.target.value, 10) || 0)
                        }
                        aria-label={`${info.label} 수입 금액`}
                        className="w-24 text-right text-sm font-semibold tabular-nums border border-gray-200 rounded-lg px-2 py-1.5 focus:border-gray-900 focus:outline-none"
                        min={0}
                      />
                      <span className="text-xs text-gray-400">만</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 합계 */}
            <div className="flex items-center px-4 py-3 bg-gray-50 border-t border-gray-200">
              <span className="flex-1 text-sm font-semibold text-gray-700">총 수입</span>
              <span className="text-base font-bold tabular-nums text-gray-900">
                {totalIncome.toLocaleString()}만 원
              </span>
            </div>
          </div>
        </section>

        {/* 경비 입력 */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900">경비 입력</h2>
            <button
              onClick={() => setShowExpenseChecklist((v) => !v)}
              className="text-sm font-semibold text-gray-500 underline"
            >
              {showExpenseChecklist ? "접기" : "펼치기"}
            </button>
          </div>

          {showExpenseChecklist && (
            <ExpenseChecklist
              onChange={(total) => setActualExpense(total)}
            />
          )}

          {!showExpenseChecklist && (
            <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
              <p className="text-sm text-gray-500 text-center">
                증빙 가능한 경비를 입력하면 신고 전 검토에 도움이 됩니다
              </p>
              <button
                onClick={() => setShowExpenseChecklist(true)}
                className="w-full mt-3 py-2.5 border border-dashed border-gray-300 rounded-lg text-sm text-gray-500 hover:border-gray-500 transition-colors"
              >
                경비 항목 추가
              </button>
            </div>
          )}
        </section>

        {/* 계산 결과 */}
        <section>
          <h2 className="text-lg font-bold text-gray-900 mb-4">계산 결과</h2>

          <div className="bg-white border border-gray-200 rounded-lg p-5 space-y-3">
            {/* 경비율 비교 */}
            <div className="p-3 rounded-lg bg-gray-50 border border-gray-200">
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-600">실제 경비</span>
                <span className="font-semibold tabular-nums">{actualExpense.toLocaleString()}만 원</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">단순경비율 {SIMPLIFIED_EXPENSE_RATE}%</span>
                <span className="font-semibold tabular-nums">{simplifiedExpense.toLocaleString()}만 원</span>
              </div>
              <div className="mt-2 pt-2 border-t border-gray-200 flex items-center gap-2">
                <span
                  className={`text-xs font-bold px-2 py-1 rounded-md ${
                    betterMethod === "simplified"
                      ? "bg-green-100 text-green-700"
                      : "bg-blue-100 text-blue-700"
                  }`}
                >
                  {betterMethod === "simplified" ? "단순경비율 기준 검토" : "실제 경비 기준 검토"}
                </span>
              </div>
            </div>

            <div className="h-px bg-gray-100" />

            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">과세 소득</span>
              <span className="text-sm font-bold tabular-nums">{taxableIncome.toLocaleString()}만 원</span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">예상 세율</span>
              <span className="text-sm font-bold tabular-nums">{taxRate}%</span>
            </div>

            <div className="h-px bg-gray-100" />

            <div className="flex justify-between items-center">
              <span className="text-base font-semibold text-gray-800">산출 세액</span>
              <span className="text-lg font-bold tabular-nums text-gray-900">
                {grossTax.toLocaleString()}만 원
              </span>
            </div>

            <p className="text-[11px] text-gray-400">
              * 공제 항목 미적용 기준의 참고 계산입니다. 노란우산공제·IRP 등은 별도 확인이 필요합니다.
            </p>
          </div>
        </section>

        {/* CTA */}
        <Link
          href="/result"
          className="w-full flex items-center justify-center gap-2 bg-gray-900 text-white font-bold py-4 rounded-lg active:scale-[0.98] transition-transform"
        >
          신고 전 점검 결과 보기
        </Link>
      </main>

      <Disclaimer />
    </div>
  );
}
