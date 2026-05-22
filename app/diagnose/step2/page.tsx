"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useDiagnoseStore } from "@/store/diagnoseStore";
import ProgressBar from "@/components/ProgressBar";
import Disclaimer from "@/components/Disclaimer";
import type { IncomeType, Platform } from "@/lib/types";
import { INCOME_TYPE_INFO, PLATFORM_INFO } from "@/lib/types";

interface TooltipState {
  id: IncomeType | null;
  title: string;
  content: string;
}

export default function Step2Page() {
  const router = useRouter();
  const { platforms, incomeTypes, toggleIncomeType, setStep } = useDiagnoseStore();
  const [tooltip, setTooltip] = useState<TooltipState>({ id: null, title: "", content: "" });

  // 선택된 플랫폼 + 공통 항목 필터링
  const filteredItems = INCOME_TYPE_INFO.filter(
    (info) =>
      info.platform === "common" ||
      platforms.includes(info.platform as Platform)
  );

  // 플랫폼별 섹션 그룹화
  const sections: { platform: Platform | "common"; label: string; items: typeof filteredItems }[] =
    [];

  // 플랫폼 순서대로 섹션 생성
  platforms.forEach((p) => {
    const items = filteredItems.filter((i) => i.platform === p);
    if (items.length > 0) {
      sections.push({
        platform: p,
        label: PLATFORM_INFO[p].label + " 수익",
        items,
      });
    }
  });

  // 공통 항목 (협찬 등)
  const commonItems = filteredItems.filter((i) => i.platform === "common");
  if (commonItems.length > 0) {
    sections.push({ platform: "common", label: "기타 수익", items: commonItems });
  }

  const openTooltip = (id: IncomeType, label: string, tooltipText: string) => {
    setTooltip({ id, title: label, content: tooltipText });
  };

  const closeTooltip = () => {
    setTooltip({ id: null, title: "", content: "" });
  };

  const handleNext = () => {
    setStep(3);
    router.push("/diagnose/step3");
  };

  return (
    <div className="flex flex-col min-h-screen bg-white">
      {/* 헤더 */}
      <header className="sticky top-0 z-50 bg-white border-b border-gray-100 px-5 py-4">
        <div className="flex items-center justify-between mb-3">
          <Link
            href="/diagnose/step1"
            className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 transition-colors"
            aria-label="이전 단계로"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
            </svg>
            <span>뒤로</span>
          </Link>
          <span className="text-sm font-semibold text-gray-400">2/4</span>
        </div>
        <ProgressBar current={2} total={4} />
      </header>

      <main className="flex-1 px-5 py-8 flex flex-col gap-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            어떤 수익이 있나요?
          </h1>
          <p className="text-sm text-gray-500">해당되는 항목을 모두 선택해주세요</p>
        </div>

        {/* 수익 유형 섹션 */}
        <div className="space-y-6">
          {sections.map(({ platform, label, items }) => (
            <div key={platform}>
              {/* 섹션 헤더 */}
              <div className="flex items-center gap-2 mb-3">
                <div className="h-px flex-1 bg-gray-200" />
                <span className="text-xs font-semibold text-gray-400 whitespace-nowrap">
                  {label}
                </span>
                <div className="h-px flex-1 bg-gray-200" />
              </div>

              <div className="space-y-2">
                {items.map((item) => {
                  const isChecked = incomeTypes.includes(item.id);
                  return (
                    <div key={item.id}>
                      {/* 체크박스 행 */}
                      <div
                        className={`flex items-center gap-3 p-4 rounded-lg border transition-all ${
                          isChecked ? "border-gray-900 bg-gray-50" : "border-gray-200 bg-white"
                        }`}
                        role="checkbox"
                        aria-checked={isChecked}
                        aria-label={item.label}
                        onClick={() => toggleIncomeType(item.id)}
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === " " || e.key === "Enter") toggleIncomeType(item.id);
                        }}
                      >
                        {/* 체크박스 */}
                        <div
                          className={`w-6 h-6 rounded-md border-2 flex-shrink-0 flex items-center justify-center transition-colors ${
                            isChecked ? "bg-gray-900 border-gray-900" : "border-gray-300 bg-white"
                          }`}
                          aria-hidden="true"
                        >
                          {isChecked && (
                            <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                            </svg>
                          )}
                        </div>

                        {/* 라벨 + 뱃지 */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`text-base ${isChecked ? "font-semibold text-gray-900" : "text-gray-800"}`}>
                              {item.label}
                            </span>
                            {/* 부가세 과세 뱃지 */}
                            {item.hasVat && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-yellow-100 text-yellow-800 border border-yellow-200">
                                부가세 확인
                              </span>
                            )}
                          </div>
                          {/* 툴팁 트리거 */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              openTooltip(item.id, item.label, item.tooltip);
                            }}
                            className="text-xs text-gray-400 underline decoration-dotted mt-0.5 hover:text-gray-600"
                            aria-label={`${item.label} 설명 보기`}
                          >
                            설명 보기
                          </button>
                        </div>
                      </div>

                      {/* 협찬 현물 선택 시 인라인 안내 */}
                      {isChecked &&
                        (item.id === "instagram_sponsor_product" || item.id === "sponsor_product") && (
                          <div className="mt-1 p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-xs text-yellow-800">
                            공짜라도 시가 기준으로 수입에 포함됩니다 (소득세법 제24조)
                          </div>
                        )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </main>

      {/* 하단 고정 버튼 */}
      <div className="sticky bottom-0 bg-white border-t border-gray-100 px-5 py-4">
        <button
          onClick={handleNext}
          disabled={incomeTypes.length === 0}
          aria-label="다음 단계로 이동"
          className={`
            w-full py-4 rounded-lg font-bold text-base transition-all active:scale-[0.98]
            ${
              incomeTypes.length > 0
                ? "bg-[#32E7A9] text-[#1A202C] border border-[#00C57D]"
                : "bg-gray-200 text-gray-400 cursor-not-allowed"
            }
          `}
        >
          다음
        </button>
      </div>

      <Disclaimer />

      {/* 툴팁 Bottom Sheet */}
      {tooltip.id && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={tooltip.title}>
          {/* 백드롭 */}
          <div
            className="absolute inset-0 bg-black/40"
            onClick={closeTooltip}
          />
          {/* 시트 */}
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[520px] bg-white rounded-t-lg px-5 py-6 max-h-[50vh] overflow-y-auto">
            {/* 핸들 */}
            <div className="w-8 h-1 bg-gray-200 rounded-full mx-auto mb-5" aria-hidden="true" />
            <div className="flex items-start justify-between mb-3">
              <h2 className="text-base font-bold text-gray-900">{tooltip.title}란?</h2>
              <button
                onClick={closeTooltip}
                className="px-2 py-1 text-sm font-medium text-gray-500 hover:text-gray-900"
                aria-label="닫기"
              >
                닫기
              </button>
            </div>
            <p className="text-[15px] text-gray-600 leading-relaxed">{tooltip.content}</p>
          </div>
        </div>
      )}
    </div>
  );
}
