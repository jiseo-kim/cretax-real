"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useDiagnoseStore } from "@/store/diagnoseStore";
import ProgressBar from "@/components/ProgressBar";
import TaxSummaryCard from "@/components/TaxSummaryCard";
import Disclaimer from "@/components/Disclaimer";
import { calculateTax } from "@/lib/types";

const SLIDER_MAX = 15000; // 만 원 (1억 5천만)
const SLIDER_MARKS = [0, 2400, 5000, 10000];

export default function Step4Page() {
  const router = useRouter();
  const { annualIncome, setAnnualIncome, setStep } = useDiagnoseStore();

  const [inputValue, setInputValue] = useState(annualIncome.toString());
  const [debouncedIncome, setDebouncedIncome] = useState(annualIncome);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const taxCalc = calculateTax(debouncedIncome);

  // debounce 처리
  const handleIncomeChange = useCallback(
    (value: number) => {
      setAnnualIncome(value);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        setDebouncedIncome(value);
      }, 300);
    },
    [setAnnualIncome]
  );

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value, 10);
    setInputValue(val.toString());
    handleIncomeChange(val);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^0-9]/g, "");
    setInputValue(raw);
    const val = parseInt(raw, 10) || 0;
    handleIncomeChange(val);
  };

  const handleInputBlur = () => {
    const val = parseInt(inputValue, 10) || 0;
    setInputValue(val.toString());
    setAnnualIncome(val);
    setDebouncedIncome(val);
  };

  // 초기 동기화
  useEffect(() => {
    setInputValue(annualIncome.toString());
    setDebouncedIncome(annualIncome);
  }, []);

  // cleanup
  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const handleResult = () => {
    setStep(4);
    router.push("/result");
  };

  const currentIncome = parseInt(inputValue, 10) || 0;

  return (
    <div className="flex flex-col min-h-screen bg-white">
      {/* 헤더 */}
      <header className="sticky top-0 z-50 bg-white border-b border-gray-100 px-5 py-4">
        <div className="flex items-center justify-between mb-3">
          <Link
            href="/diagnose/step3"
            className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 transition-colors"
            aria-label="이전 단계로"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
            </svg>
            <span>뒤로</span>
          </Link>
          <span className="text-sm font-semibold text-gray-400">4/4</span>
        </div>
        <ProgressBar current={4} total={4} />
      </header>

      <main className="flex-1 px-5 py-8 flex flex-col gap-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            작년 한 해 수입이<br />얼마 정도였나요?
          </h1>
          <p className="text-sm text-gray-500">대략적인 금액도 괜찮아요</p>
        </div>

        {/* 숫자 입력 */}
        <div>
          <div className="relative">
            <input
              type="text"
              inputMode="numeric"
              value={inputValue}
              onChange={handleInputChange}
              onBlur={handleInputBlur}
              aria-label="연간 수입 입력 (만 원)"
              className="w-full text-3xl font-bold tabular-nums text-right border-b-2 border-gray-200 focus:border-gray-900 outline-none py-3 pr-16 bg-transparent transition-colors"
              placeholder="0"
            />
            <span className="absolute right-0 top-1/2 -translate-y-1/2 text-base font-semibold text-gray-500">
              만 원
            </span>
          </div>
        </div>

        {/* 슬라이더 */}
        <div>
          <input
            type="range"
            min={0}
            max={SLIDER_MAX}
            step={100}
            value={currentIncome}
            onChange={handleSliderChange}
            aria-label="연간 수입 슬라이더"
            aria-valuenow={currentIncome}
            aria-valuemin={0}
            aria-valuemax={SLIDER_MAX}
            className="slider w-full"
          />
          {/* 눈금 */}
          <div className="flex justify-between mt-1">
            {SLIDER_MARKS.map((mark) => (
              <span key={mark} className="text-xs text-gray-400 tabular-nums">
                {mark === 0 ? "0" : mark >= 10000 ? `${mark / 10000}억` : `${mark / 100}백만`}
              </span>
            ))}
            <span className="text-xs text-gray-400">1억+</span>
          </div>
        </div>

        {/* 세금 미리보기 카드 */}
        <TaxSummaryCard calc={taxCalc} />

        {/* 신고 의무 판단 */}
        <div className="p-4 rounded-lg bg-gray-50 border border-gray-200">
          <div className="flex items-center gap-2">
            {currentIncome >= 100 ? (
              <>
                <span className="text-sm font-semibold text-gray-900">
                  종합소득세 신고 여부를 검토해야 합니다
                </span>
              </>
            ) : (
              <>
                <span className="text-sm font-semibold text-gray-600">
                  수입이 100만 원 미만이면 신고 의무가 없을 수 있어요
                </span>
              </>
            )}
          </div>
          {currentIncome >= 100 && currentIncome < 2400 && (
            <p className="text-xs text-gray-500 mt-2">
              연 2,400만 원 미만 — 단순경비율 적용 가능 (소득세법 제80조)
            </p>
          )}
          {currentIncome >= 2400 && (
            <p className="text-xs text-gray-500 mt-2">
              연 2,400만 원 이상 — 사업자 등록 여부 검토 (소득세법 제168조)
            </p>
          )}
        </div>
      </main>

      {/* 하단 고정 버튼 */}
      <div className="sticky bottom-0 bg-white border-t border-gray-100 px-5 py-4">
        <button
          onClick={handleResult}
          aria-label="결과 보기"
          className="w-full py-4 bg-[#32E7A9] text-[#1A202C] border border-[#00C57D] rounded-lg font-bold text-base active:scale-[0.98] transition-transform"
        >
          결과 보기
        </button>
      </div>

      <Disclaimer />
    </div>
  );
}
