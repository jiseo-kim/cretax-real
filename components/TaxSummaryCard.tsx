"use client";

import AnimNumber from "./AnimNumber";
import type { TaxCalculation } from "@/lib/types";

interface TaxSummaryCardProps {
  calc: TaxCalculation;
  label?: string;
}

export default function TaxSummaryCard({ calc, label = "참고 세액 계산" }: TaxSummaryCardProps) {
  return (
    <div
      className="bg-white border border-gray-200 rounded-lg p-5"
      aria-live="polite"
      aria-label="실시간 세금 계산 결과"
    >
      <h3 className="text-sm font-semibold text-gray-500 mb-4">{label}</h3>

      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <span className="text-sm text-gray-600">산출세액</span>
          <span className="text-base font-bold text-gray-900 tabular-nums">
            약{" "}
            <AnimNumber
              value={calc.grossTax}
              suffix="만 원"
              className="text-base font-bold text-gray-900"
            />
          </span>
        </div>

        <div className="flex justify-between items-center">
          <span className="text-sm text-gray-600">절세 가능</span>
          <span className="text-base font-bold text-gray-900 tabular-nums">
            참고{" "}
            <AnimNumber
              value={calc.maxSavings}
              suffix="만 원"
              className="text-base font-bold text-gray-900"
            />
          </span>
        </div>

        <div className="h-px bg-gray-100 my-1" />

        <div className="flex justify-between items-center">
          <span className="text-sm font-semibold text-gray-800">최종 예상</span>
          <span className="text-xl font-bold text-gray-900 tabular-nums">
            약{" "}
            <AnimNumber
              value={calc.estimatedTax}
              suffix="만 원"
              className="text-xl font-bold text-gray-900"
            />
          </span>
        </div>
      </div>

      <p className="text-[11px] text-gray-400 mt-3">
        * 단순경비율({calc.simplifiedExpenseRate}%) 기준 추정값이며 실제와 다를 수 있습니다.
      </p>
    </div>
  );
}
