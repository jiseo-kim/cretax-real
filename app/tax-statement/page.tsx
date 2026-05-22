"use client";

import { useState } from "react";
import Link from "next/link";
import { useDiagnoseStore } from "@/store/diagnoseStore";
import { calculateTax, formatManWon } from "@/lib/types";
import Disclaimer from "@/components/Disclaimer";

interface StatementItem {
  label: string;
  amount: number;
  sign: "+" | "-";
  sub?: { label: string; amount: number }[];
  highlight?: string;
}

export default function TaxStatementPage() {
  const { annualIncome, platforms, bizType } = useDiagnoseStore();
  const calc = calculateTax(annualIncome);

  const [yellowUmbrella, setYellowUmbrella] = useState(0);
  const [irp, setIrp] = useState(0);
  const [basicDeduction] = useState(150); // 본인 기본공제 150만원
  const [withholding, setWithholding] = useState(
    Math.round(annualIncome * 10000 * 0.033 / 10000)
  );

  // 소득금액 계산
  const simpleExpenseRate = 0.641;
  const grossIncome = annualIncome * 10000;
  const expense = Math.round(grossIncome * simpleExpenseRate);
  const businessIncome = grossIncome - expense;

  // 소득공제
  const totalDeduction = (basicDeduction + yellowUmbrella) * 10000;
  const taxBase = Math.max(0, businessIncome - totalDeduction);

  // 산출세액 (8구간 누진세율, 소득세법 제55조)
  const getTax = (base: number): number => {
    if (base <= 14000000) return Math.round(base * 0.06);
    if (base <= 50000000) return Math.round(840000 + (base - 14000000) * 0.15);
    if (base <= 88000000) return Math.round(6240000 + (base - 50000000) * 0.24);
    if (base <= 150000000) return Math.round(15360000 + (base - 88000000) * 0.35);
    if (base <= 300000000) return Math.round(37060000 + (base - 150000000) * 0.38);
    if (base <= 500000000) return Math.round(94060000 + (base - 300000000) * 0.40);
    if (base <= 1000000000) return Math.round(174060000 + (base - 500000000) * 0.42);
    return Math.round(384060000 + (base - 1000000000) * 0.45);
  };

  const grossTax = getTax(taxBase);
  const irpCredit = Math.round(Math.min(irp * 10000, 9000000) * 0.165);
  const totalCredit = irpCredit;
  const withholdingWon = withholding * 10000;
  const finalTax = grossTax - totalCredit - withholdingWon;
  const isRefund = finalTax < 0;
  const finalAmount = Math.abs(finalTax);

  const items: StatementItem[] = [
    {
      label: "종합소득금액 (번 돈)",
      amount: businessIncome,
      sign: "+",
      sub: platforms.map((p) => ({
        label:
          p === "youtube" ? "유튜브 애드센스"
          : p === "instagram" ? "인스타그램 수익"
          : p === "soop" ? "SOOP 별풍선/구독"
          : p === "chzzk" ? "치지직 치즈/구독"
          : p === "x" ? "X Ads Revenue"
          : "기타 수익",
        amount: Math.round(businessIncome / Math.max(platforms.length, 1)),
      })),
    },
    {
      label: "소득공제금액 (위로 뺀 돈)",
      amount: totalDeduction,
      sign: "-",
      sub: [
        { label: "본인 기본공제", amount: basicDeduction * 10000 },
        ...(yellowUmbrella > 0 ? [{ label: "노란우산공제", amount: yellowUmbrella * 10000 }] : []),
      ],
    },
    {
      label: "세액공제/감면금액 (세금 자체를 깎음)",
      amount: totalCredit,
      sign: "-",
      highlight: bizType === "unregistered" ? "★ 청년 창업 감면 대상인지 검토 필요" : undefined,
      sub: [
        ...(irpCredit > 0 ? [{ label: "IRP·연금계좌 세액공제", amount: irpCredit }] : []),
      ],
    },
    {
      label: "기납부세액 (이미 낸 돈)",
      amount: withholdingWon,
      sign: "-",
      sub: withholding > 0
        ? [{ label: "3.3% 원천징수 세액 (통상)", amount: withholdingWon }]
        : [],
    },
    {
      label: "가산세 (패널티)",
      amount: 0,
      sign: "+",
    },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-white">
      <header className="sticky top-0 z-50 bg-white border-b border-gray-100 px-5 py-4 flex items-center justify-between">
        <Link href="/result" className="flex items-center gap-1.5 text-sm text-gray-500">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
          </svg>
          뒤로
        </Link>
        <span className="text-sm font-bold text-gray-900">종합소득세 정산서</span>
        <div className="w-14" />
      </header>

      <main className="flex-1 px-5 py-6 space-y-6">
        {/* 타이틀 */}
        <div className="text-center">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest">2025년 귀속</p>
          <h1 className="mt-1 text-xl font-bold text-[#1A202C]">종합소득세 최종 정산서</h1>
          <p className="mt-1 text-sm text-gray-500">
            {bizType === "exempt" ? "면세사업자 (940306)" : bizType === "taxable" ? "과세사업자" : "무등록 프리랜서"} 기준
          </p>
        </div>

        {/* 입력 조정 */}
        <div className="bg-[#F0FDF4] border border-[#32E7A9] rounded-xl p-4 space-y-3">
          <p className="text-xs font-bold text-[#1A202C] uppercase tracking-wide">공제 항목 입력</p>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-gray-800">노란우산공제 납입액</p>
              <p className="text-xs text-gray-500">연 최대 500만 원 소득공제</p>
            </div>
            <div className="flex items-center gap-1">
              <input
                type="number"
                value={yellowUmbrella || ""}
                onChange={(e) => setYellowUmbrella(Number(e.target.value) || 0)}
                placeholder="0"
                className="w-20 text-right text-sm font-bold border border-gray-300 rounded-lg px-2 py-1.5 focus:border-[#1A202C] outline-none"
              />
              <span className="text-sm text-gray-500">만 원</span>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-gray-800">IRP 납입액</p>
              <p className="text-xs text-gray-500">연 900만 원 한도, 세액공제 16.5%</p>
            </div>
            <div className="flex items-center gap-1">
              <input
                type="number"
                value={irp || ""}
                onChange={(e) => setIrp(Math.min(Number(e.target.value) || 0, 900))}
                placeholder="0"
                className="w-20 text-right text-sm font-bold border border-gray-300 rounded-lg px-2 py-1.5 focus:border-[#1A202C] outline-none"
              />
              <span className="text-sm text-gray-500">만 원</span>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-gray-800">원천징수 기납부세액</p>
              <p className="text-xs text-gray-500">3.3% 원천징수된 경우 (통상)</p>
            </div>
            <div className="flex items-center gap-1">
              <input
                type="number"
                value={withholding || ""}
                onChange={(e) => setWithholding(Number(e.target.value) || 0)}
                placeholder="0"
                className="w-20 text-right text-sm font-bold border border-gray-300 rounded-lg px-2 py-1.5 focus:border-[#1A202C] outline-none"
              />
              <span className="text-sm text-gray-500">만 원</span>
            </div>
          </div>
        </div>

        {/* 정산 내역 */}
        <div className="border border-gray-200 rounded-xl overflow-hidden">
          <div className="bg-[#1A202C] px-5 py-3">
            <p className="text-xs font-bold text-[#32E7A9] uppercase tracking-widest text-center">
              2026년도 종합소득세 최종 정산서
            </p>
          </div>

          <div className="divide-y divide-gray-100">
            {items.map((item, idx) => (
              <div key={idx} className="px-5 py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-gray-800">
                      {idx + 1}. {item.label}
                    </p>
                    {item.highlight && (
                      <p className="mt-1 text-xs font-bold text-[#32E7A9] bg-[#1A202C] inline-block px-2 py-0.5 rounded">
                        {item.highlight}
                      </p>
                    )}
                    {item.sub && item.sub.length > 0 && (
                      <div className="mt-2 space-y-1">
                        {item.sub.map((s, si) => (
                          <div key={si} className="flex items-center justify-between">
                            <span className="text-xs text-gray-400">└ {s.label}</span>
                            <span className="text-xs tabular-nums text-gray-500">
                              {s.amount.toLocaleString()}원
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="text-right flex-shrink-0">
                    <span className={`text-base font-bold tabular-nums ${
                      item.sign === "+" ? "text-[#1A202C]" : "text-gray-700"
                    }`}>
                      {item.sign} {item.amount.toLocaleString()}원
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* 구분선 */}
          <div className="border-t-2 border-[#1A202C] mx-5" />

          {/* 최종 결과 */}
          <div className={`px-5 py-5 ${isRefund ? "bg-[#F0FDF4]" : "bg-red-50"}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-base font-bold text-[#1A202C]">최종 결과</p>
                <p className="text-xs text-gray-500 mt-0.5">
                  {isRefund ? "환급 예정액 (참고용)" : "납부 예정액 (참고용)"}
                </p>
              </div>
              <div className="text-right">
                <p className={`text-2xl font-black tabular-nums ${isRefund ? "text-[#1A202C]" : "text-red-600"}`}>
                  {isRefund ? "+" : ""}
                  {isRefund
                    ? `${(finalAmount / 10000).toLocaleString()}만 원`
                    : `${(finalAmount / 10000).toLocaleString()}만 원`}
                </p>
                <p className={`text-sm font-bold mt-0.5 ${isRefund ? "text-green-600" : "text-red-500"}`}>
                  {isRefund ? "환급" : "납부"} 받으십니다
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 세율 정보 */}
        <div className="bg-gray-50 rounded-xl p-4 space-y-2">
          <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">계산 근거</p>
          <div className="flex justify-between text-xs text-gray-600">
            <span>연 수입</span>
            <span className="tabular-nums font-semibold">{formatManWon(annualIncome)}</span>
          </div>
          <div className="flex justify-between text-xs text-gray-600">
            <span>단순경비율 (매년 변동, 국세청 고시 확인 필요)</span>
            <span className="tabular-nums font-semibold">약 64.1%</span>
          </div>
          <div className="flex justify-between text-xs text-gray-600">
            <span>사업소득금액</span>
            <span className="tabular-nums font-semibold">{(businessIncome / 10000).toFixed(0)}만 원</span>
          </div>
          <div className="flex justify-between text-xs text-gray-600">
            <span>과세표준</span>
            <span className="tabular-nums font-semibold">{(taxBase / 10000).toFixed(0)}만 원</span>
          </div>
          <div className="flex justify-between text-xs text-gray-600">
            <span>산출세액 (소득세법 제55조)</span>
            <span className="tabular-nums font-semibold">{grossTax.toLocaleString()}원</span>
          </div>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
          <p className="text-xs leading-5 text-amber-800">
            이 정산서는 <strong>참고용 추정치</strong>입니다. 실제 세액은 소득 유형, 공제 항목, 사업자 등록 여부,
            경비율 적용 기준에 따라 달라집니다. 최종 신고 전 홈택스 또는 세무사에게 확인하세요.
          </p>
        </div>

        <Link
          href="/guide"
          className="w-full flex items-center justify-center gap-2 bg-[#32E7A9] border border-[#00C57D] text-[#1A202C] font-bold py-4 rounded-xl active:scale-[0.98] transition-transform"
        >
          홈택스 신고 가이드로 이동
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
          </svg>
        </Link>
      </main>

      <Disclaimer />
    </div>
  );
}
