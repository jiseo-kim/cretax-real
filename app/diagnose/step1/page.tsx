"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useDiagnoseStore } from "@/store/diagnoseStore";
import PlatformSelector from "@/components/PlatformSelector";
import ProgressBar from "@/components/ProgressBar";
import Disclaimer from "@/components/Disclaimer";
import type { Platform } from "@/lib/types";

export default function Step1Page() {
  const router = useRouter();
  const { platforms, togglePlatform, setStep } = useDiagnoseStore();

  const handleNext = () => {
    setStep(2);
    router.push("/diagnose/step2");
  };

  return (
    <div className="flex flex-col min-h-screen bg-white">
      {/* 헤더 */}
      <header className="sticky top-0 z-50 bg-white border-b border-gray-100 px-5 py-4">
        <div className="flex items-center justify-between mb-3">
          <Link
            href="/connect"
            className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 transition-colors"
            aria-label="나가기"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
            <span>나가기</span>
          </Link>
          <span className="text-sm font-semibold text-gray-400">1/4</span>
        </div>
        <ProgressBar current={1} total={4} />
      </header>

      <main className="flex-1 px-5 py-8 flex flex-col gap-6">
        {/* 질문 */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            어디서 수익이 생기나요?
          </h1>
          <p className="text-sm text-gray-500">복수 선택 가능해요</p>
        </div>

        {/* 플랫폼 선택 */}
        <PlatformSelector
          selected={platforms}
          onToggle={(platform: Platform) => togglePlatform(platform)}
        />
      </main>

      {/* 하단 고정 버튼 */}
      <div className="sticky bottom-0 bg-white border-t border-gray-100 px-5 py-4">
        <button
          onClick={handleNext}
          disabled={platforms.length === 0}
          aria-label="다음 단계로 이동"
          className={`
            w-full py-4 rounded-lg font-bold text-base transition-all active:scale-[0.98]
            ${
              platforms.length > 0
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
