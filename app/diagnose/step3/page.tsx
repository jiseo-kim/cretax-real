"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useDiagnoseStore } from "@/store/diagnoseStore";
import ProgressBar from "@/components/ProgressBar";
import Disclaimer from "@/components/Disclaimer";
import type { BizType } from "@/lib/types";

const BIZ_OPTIONS: {
  value: BizType;
  label: string;
  sublabel: string;
  tag: string;
  tagColor: string;
  hint?: string;
}[] = [
  {
    value: "unregistered",
    label: "아니요, 등록 안 했어요",
    sublabel: "개인 이름으로 활동 중",
    tag: "무등록 프리랜서",
    tagColor: "bg-gray-100 text-gray-600",
  },
  {
    value: "exempt",
    label: "네, 면세사업자예요",
    sublabel: "업종코드 940306",
    tag: "면세사업자",
    tagColor: "bg-green-100 text-green-700",
  },
  {
    value: "taxable",
    label: "네, 과세사업자예요",
    sublabel: "업종코드 921505 등",
    tag: "과세사업자",
    tagColor: "bg-blue-100 text-blue-700",
  },
  {
    value: "unknown",
    label: "잘 모르겠어요",
    sublabel: "수입 규모를 기준으로 확인",
    tag: "확인 필요",
    tagColor: "bg-yellow-100 text-yellow-700",
    hint: "수입 규모와 활동 방식에 따라 등록 여부를 검토하세요. 최종 판단은 홈택스 안내 또는 전문가 확인이 필요합니다.",
  },
];

export default function Step3Page() {
  const router = useRouter();
  const { bizType, setBizType, setStep } = useDiagnoseStore();

  const handleNext = () => {
    setStep(4);
    router.push("/diagnose/step4");
  };

  return (
    <div className="flex flex-col min-h-screen bg-white">
      {/* 헤더 */}
      <header className="sticky top-0 z-50 bg-white border-b border-gray-100 px-5 py-4">
        <div className="flex items-center justify-between mb-3">
          <Link
            href="/diagnose/step2"
            className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 transition-colors"
            aria-label="이전 단계로"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
            </svg>
            <span>뒤로</span>
          </Link>
          <span className="text-sm font-semibold text-gray-400">3/4</span>
        </div>
        <ProgressBar current={3} total={4} />
      </header>

      <main className="flex-1 px-5 py-8 flex flex-col gap-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            사업자 등록을<br />하셨나요?
          </h1>
          <p className="text-sm text-gray-500">세금 계산 방식이 달라져요</p>
        </div>

        {/* 라디오 옵션 */}
        <div className="space-y-3" role="radiogroup" aria-label="사업자 유형 선택">
          {BIZ_OPTIONS.map((option) => {
            const isSelected = bizType === option.value;
            return (
              <div key={option.value}>
                <button
                  role="radio"
                  aria-checked={isSelected}
                  aria-label={option.label}
                  onClick={() => setBizType(option.value)}
                  className={`
                    w-full flex items-center gap-4 p-4 rounded-lg border transition-all text-left
                    ${
                      isSelected
                        ? "border-gray-900 bg-gray-50"
                        : "border-gray-200 bg-white hover:border-gray-400"
                    }
                  `}
                >
                  {/* 라디오 인디케이터 */}
                  <div
                    className={`w-6 h-6 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-colors ${
                      isSelected ? "border-gray-900" : "border-gray-300"
                    }`}
                    aria-hidden="true"
                  >
                    {isSelected && (
                      <div className="w-2.5 h-2.5 bg-gray-900 rounded-full" />
                    )}
                  </div>

                  {/* 텍스트 */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-base font-semibold ${isSelected ? "text-gray-900" : "text-gray-800"}`}>
                        {option.label}
                      </span>
                    </div>
                    <p className="text-sm text-gray-500 mt-0.5">{option.sublabel}</p>
                  </div>

                  {/* 태그 */}
                  <span className={`text-xs font-semibold px-2 py-1 rounded-md flex-shrink-0 ${option.tagColor}`}>
                    {option.tag}
                  </span>
                </button>

                {/* 선택 시 안내 */}
                {isSelected && option.hint && (
                  <div className="mt-1 p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-xs text-yellow-800">
                    {option.hint}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </main>

      {/* 하단 고정 버튼 */}
      <div className="sticky bottom-0 bg-white border-t border-gray-100 px-5 py-4">
        <button
          onClick={handleNext}
          disabled={!bizType}
          aria-label="다음 단계로 이동"
          className={`
            w-full py-4 rounded-lg font-bold text-base transition-all active:scale-[0.98]
            ${
              bizType
                ? "bg-[#32E7A9] text-[#1A202C] border border-[#00C57D]"
                : "bg-gray-200 text-gray-400 cursor-not-allowed"
            }
          `}
        >
          다음
        </button>
      </div>

      <Disclaimer />
    </div>
  );
}
