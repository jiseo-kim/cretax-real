"use client";

import { useState } from "react";
import Link from "next/link";
import { useDiagnoseStore } from "@/store/diagnoseStore";
import Disclaimer from "@/components/Disclaimer";
import type { BizType } from "@/lib/types";

const BIZ_TYPE_LABEL: Record<BizType, string> = {
  unregistered: "무등록 프리랜서",
  exempt: "면세사업자",
  taxable: "과세사업자",
  unknown: "확인 필요",
};

interface GuideSection {
  title: string;
  items: {
    label: string;
    sublabel?: string;
    actionLabel?: string;
    actionUrl?: string;
  }[];
}

const PREP_ITEMS: GuideSection = {
  title: "사전 준비",
  items: [
    {
      label: "홈택스 회원가입·공동인증서 준비",
      sublabel: "공동인증서(구 공인인증서) 또는 간편인증(카카오·네이버) 사용 가능",
    },
    {
      label: "애드센스 지급 내역 다운로드",
      sublabel: "Google AdSense → 결제 → 거래 내역",
      actionLabel: "다운로드 방법 보기",
      actionUrl: "https://support.google.com/adsense/answer/1709871",
    },
    {
      label: "원천징수영수증 수령",
      sublabel: "협찬사로부터 받거나 홈택스에서 조회",
    },
    {
      label: "경비 영수증·카드내역 준비",
      sublabel: "업무 관련 장비·소프트웨어·스튜디오 비용",
    },
  ],
};

const FILING_STEPS: GuideSection["items"] = [
  {
    label: "홈택스 로그인",
    sublabel: "홈택스.go.kr → 신고납부 메뉴",
    actionLabel: "홈택스 바로가기",
    actionUrl: "https://www.hometax.go.kr",
  },
  {
    label: "종합소득세 신고 선택",
    sublabel: "신고납부 → 세금신고 → 종합소득세",
  },
  {
    label: "수입금액 입력",
    sublabel: "플랫폼별 수익을 사업소득 또는 기타소득으로 입력",
  },
  {
    label: "단순경비율 선택",
    sublabel: "업종코드에 맞는 단순경비율 적용 여부 확인",
  },
  {
    label: "공제 항목 입력",
    sublabel: "노란우산공제, IRP 납입액, 인적공제 등",
  },
  {
    label: "최종 세액 확인",
    sublabel: "산출세액 - 공제 = 납부세액 확인",
  },
  {
    label: "신고서 제출",
    sublabel: "제출 완료 후 납부 기한(5월 31일) 내 납부",
  },
];

export default function GuidePage() {
  const { bizType, platforms, incomeTypes, annualIncome } = useDiagnoseStore();

  const [prepChecks, setPrepChecks] = useState(
    PREP_ITEMS.items.map(() => false)
  );
  const [stepChecks, setStepChecks] = useState(FILING_STEPS.map(() => false));

  const allDone = prepChecks.every(Boolean) && stepChecks.every(Boolean);

  const togglePrep = (i: number) =>
    setPrepChecks((prev) => prev.map((v, j) => (j === i ? !v : v)));
  const toggleStep = (i: number) =>
    setStepChecks((prev) => prev.map((v, j) => (j === i ? !v : v)));

  const filingType = bizType ?? "unknown";
  const totalProgress =
    [...prepChecks, ...stepChecks].filter(Boolean).length;
  const totalItems = prepChecks.length + stepChecks.length;
  const progressPct = Math.round((totalProgress / totalItems) * 100);

  return (
    <div className="flex flex-col min-h-screen bg-white">
      {/* 헤더 */}
      <header className="sticky top-0 z-50 bg-white border-b border-gray-100 px-5 py-4 flex items-center justify-between">
        <Link
          href="/result"
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 transition-colors"
          aria-label="결과 대시보드로"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
          </svg>
          <span>결과보기</span>
        </Link>
        <span className="text-base font-bold text-gray-900">홈택스 준비 가이드</span>
      </header>

      <main className="flex-1 px-5 py-6 flex flex-col gap-6">
        {/* 타이틀 */}
        <div>
          <h1 className="text-xl font-bold text-gray-900 mb-2">
            {BIZ_TYPE_LABEL[filingType as BizType]} 종합소득세
            <br />
            신고 전 준비 가이드
          </h1>
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-50 border border-red-200 rounded-md">
            <span className="text-xs font-semibold text-red-600">
              신고 기한: 2026. 5. 31
            </span>
          </div>
        </div>

        {/* 진행 프로그레스 */}
        <div>
          <div className="flex justify-between text-sm mb-2">
            <span className="font-semibold text-gray-600">진행 상황</span>
            <span className="font-bold text-gray-900 tabular-nums">
              {totalProgress}/{totalItems} 완료
            </span>
          </div>
          <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-gray-900 rounded-full transition-all duration-300"
              style={{ width: `${progressPct}%` }}
              role="progressbar"
              aria-valuenow={totalProgress}
              aria-valuemax={totalItems}
              aria-label="신고 가이드 진행 상황"
            />
          </div>
        </div>

        {/* 진단 요약 */}
        {(platforms.length > 0 || annualIncome > 0) && (
          <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
            <p className="text-xs font-semibold text-gray-500 mb-2">내 진단 결과</p>
            <div className="space-y-1">
              {annualIncome > 0 && (
                <p className="text-sm text-gray-800">
                  수입: <span className="font-bold tabular-nums">{annualIncome.toLocaleString()}만 원</span>
                </p>
              )}
              {incomeTypes.length > 0 && (
                <p className="text-sm text-gray-800">
                  수익 유형: <span className="font-bold">{incomeTypes.length}개 항목</span>
                </p>
              )}
            </div>
          </div>
        )}

        {/* 사전 준비 섹션 */}
        <section>
          <h2 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-3">
            사전 준비
          </h2>
          <div className="space-y-2">
            {PREP_ITEMS.items.map((item, idx) => (
              <div key={idx}>
                <div
                  role="checkbox"
                  aria-checked={prepChecks[idx]}
                  aria-label={item.label}
                  onClick={() => togglePrep(idx)}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === " " || e.key === "Enter") togglePrep(idx);
                  }}
                  className={`flex items-start gap-3 p-4 rounded-lg border transition-all cursor-pointer ${
                    prepChecks[idx]
                      ? "border-gray-900 bg-gray-50"
                      : "border-gray-200 bg-white"
                  }`}
                >
                  <div
                    className={`w-6 h-6 rounded-md border-2 flex-shrink-0 flex items-center justify-center mt-0.5 transition-colors ${
                      prepChecks[idx]
                        ? "bg-gray-900 border-gray-900"
                        : "border-gray-300 bg-white"
                    }`}
                    aria-hidden="true"
                  >
                    {prepChecks[idx] && (
                      <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium ${prepChecks[idx] ? "text-gray-700 line-through" : "text-gray-800"}`}>
                      {item.label}
                    </p>
                    {item.sublabel && (
                      <p className="text-xs text-gray-500 mt-0.5">{item.sublabel}</p>
                    )}
                    {item.actionLabel && item.actionUrl && (
                      <a
                        href={item.actionUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="text-xs text-gray-900 underline mt-1 inline-block"
                      >
                        {item.actionLabel}
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 신고 단계 섹션 */}
        <section>
          <h2 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-3">
            신고 단계
          </h2>
          <div className="space-y-2">
            {FILING_STEPS.map((item, idx) => (
              <div
                key={idx}
                role="checkbox"
                aria-checked={stepChecks[idx]}
                aria-label={`Step ${idx + 1}. ${item.label}`}
                onClick={() => toggleStep(idx)}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === " " || e.key === "Enter") toggleStep(idx);
                }}
                className={`flex items-start gap-3 p-4 rounded-lg border transition-all cursor-pointer ${
                  stepChecks[idx]
                    ? "border-gray-900 bg-gray-50"
                    : "border-gray-200 bg-white"
                }`}
              >
                {/* 스텝 번호 */}
                <div
                  className={`w-6 h-6 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-bold mt-0.5 transition-colors ${
                    stepChecks[idx]
                      ? "bg-gray-900 text-white"
                      : "bg-gray-100 text-gray-500"
                  }`}
                  aria-hidden="true"
                >
                  {stepChecks[idx] ? (
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    idx + 1
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium ${stepChecks[idx] ? "text-gray-700 line-through" : "text-gray-800"}`}>
                    {item.label}
                  </p>
                  {item.sublabel && (
                    <p className="text-xs text-gray-500 mt-0.5">{item.sublabel}</p>
                  )}
                  {item.actionLabel && item.actionUrl && (
                    <a
                      href={item.actionUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="text-xs text-gray-900 underline mt-1 inline-block"
                    >
                      {item.actionLabel}
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 완료 메시지 */}
        {allDone && (
          <div className="p-6 bg-gray-50 border border-gray-200 rounded-lg text-center">
            <p className="text-xl font-bold text-gray-900 mb-1">
              준비 체크 완료
            </p>
            <p className="text-sm text-gray-600 mb-4">
              모든 준비 항목을 확인했습니다. 실제 제출 전 홈택스 입력값을 다시 검토하세요.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => {
                  if (navigator.share) {
                    navigator.share({
                      title: "크리택스",
                      text: "크리택스로 5분 만에 세금 신고 완료!",
                      url: window.location.origin,
                    });
                  }
                }}
                className="flex-1 py-3 bg-white border border-gray-300 text-gray-800 font-bold rounded-lg text-sm"
              >
                공유하기
              </button>
              <Link
                href="/"
                className="flex-1 py-3 bg-gray-900 text-white font-bold rounded-lg text-sm text-center"
              >
                처음으로
              </Link>
            </div>
          </div>
        )}
      </main>

      <Disclaimer />
    </div>
  );
}
