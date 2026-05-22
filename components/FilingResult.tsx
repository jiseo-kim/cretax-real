"use client";

import { useState } from "react";
import { calculateTax, formatManWon } from "@/lib/types";
import type { OcrFileResult, UploadedFileInfo } from "./AiAnalysis";
import SavingsTipCard from "./SavingsTipCard";
import type { SavingsTip } from "@/lib/types";

type Tab = "tax" | "method" | "ledger" | "savings" | "guide";

export interface PlatformIncome {
  platform: string;
  amount: number; // 원 단위
}

interface FilingResultProps {
  income: number;           // 만원 단위
  platforms: string[];
  isWorker: boolean;
  ocrResults: OcrFileResult[];
  platformIncomes?: PlatformIncome[];
  uploadedFiles?: UploadedFileInfo[];
}

const SAVINGS_TIPS: SavingsTip[] = [
  {
    id: "yellow_umbrella",
    title: "노란우산공제",
    description: "월 30만 원 납입 시 연 360만 원 소득공제. 사업·근로소득 합산과세를 줄이는 1순위 항목입니다.",
    legalBasis: "소득세법 제59조의3",
    estimatedSaving: 54,
    priority: "required",
    actionLabel: "가입 방법 보기",
    actionUrl: "https://www.8899.or.kr",
  },
  {
    id: "irp",
    title: "IRP / 연금저축",
    description: "연 최대 900만 원까지 납입액의 16.5%(종합소득 4천만 원 이하) 세액공제. 은퇴 준비와 절세를 동시에.",
    legalBasis: "소득세법 제59조의3",
    estimatedSaving: 148,
    priority: "recommended",
    actionLabel: "IRP 개설하기",
  },
  {
    id: "w8ben",
    title: "W-8BEN 제출 (유튜버)",
    description: "애드센스 수익 원천징수 시 한국·미국 조세조약으로 세율이 낮아질 수 있습니다. 외국납부세액공제도 확인하세요.",
    legalBasis: "소득세법 제57조 (외국납부세액공제)",
    estimatedSaving: 36,
    priority: "required",
    actionLabel: "AdSense에서 제출",
    actionUrl: "https://adsense.google.com",
  },
  {
    id: "equipment_expense",
    title: "장비·소프트웨어 경비",
    description: "카메라, 편집 PC, 어도비 CC, 스튜디오 임차료 등 업무 직접 관련 비용은 필요경비로 공제 가능합니다.",
    legalBasis: "소득세법 제27조 (필요경비)",
    estimatedSaving: 30,
    priority: "recommended",
    actionLabel: "경비 항목 확인",
  },
];

const HOMETAX_STEPS = [
  { id: "login", step: 1, title: "홈택스 접속 · 로그인", detail: "hometax.go.kr → 공동인증서 또는 카카오·네이버 간편인증", path: "홈택스 > 로그인", actionUrl: "https://www.hometax.go.kr", actionLabel: "홈택스 바로가기" },
  { id: "menu", step: 2, title: "종합소득세 신고 메뉴 진입", detail: "상단 메뉴 [신고/납부] → [세금신고] → [종합소득세] → [일반신고서]", path: "신고/납부 > 세금신고 > 종합소득세" },
  { id: "income_type", step: 3, title: "소득 종류 선택", detail: "사업소득(크리에이터 수익) 체크. 직장 병행 시 근로소득도 함께 체크 → 합산 신고.", path: "신고서 작성 > 소득구분" },
  { id: "biz_code", step: 4, title: "업종코드 입력", detail: "940306 (1인 미디어 창작자) 권장. SOOP·치지직 전업이면 921505(광고대행업) 검토.", path: "사업소득 > 업종코드", highlight: true },
  { id: "revenue", step: 5, title: "수입금액 입력", detail: null, path: "사업소득 > 수입금액", highlight: true },
  { id: "expense", step: 6, title: "필요경비 계산 방법 선택", detail: "단순경비율: 수입 × 64.1% 자동 계산 (증빙 없이 간단). 기준경비율 또는 간편장부: 실제 증빙 경비를 직접 입력.", path: "사업소득 > 소득금액 계산", highlight: true },
  { id: "deduction", step: 7, title: "소득공제 입력", detail: "노란우산공제 납입액 → [중소기업·소상공인공제] 란에 직접 입력.", path: "공제감면 > 소득공제" },
  { id: "tax_credit", step: 8, title: "세액공제 입력", detail: "IRP·연금저축 납입액 → [연금계좌세액공제] 란. 소득 4천만 원 이하 시 공제율 16.5%.", path: "공제감면 > 세액공제" },
  { id: "withholding", step: 9, title: "기납부세액(원천징수) 입력", detail: "3.3% 원천징수된 금액 합산 → [기납부세액] 란. 홈택스 '지급명세서 조회'에서 자동 불러오기 가능.", path: "기납부세액 > 원천징수세액" },
  { id: "submit", step: 10, title: "최종 확인 · 신고서 제출", detail: "납부세액이 0 이하면 환급. 납부할 세액은 6월 1일까지 납부(5/31 일요일로 연장, 지연 시 가산세 0.025%/일 발생).", path: "신고서 제출 > 최종 확인" },
];

// ── 세무 리스크 계산 ─────────────────────────────────────────────────────────

function computeTaxRisk(platforms: string[], uploadedFiles: UploadedFileInfo[], income: number) {
  const risks: { label: string; level: "high" | "medium" | "low"; desc: string }[] = [];

  const cashPlatforms = ["숲(SOOP)", "치지직"].filter((p) => platforms.includes(p));
  const hasSponsorPlatform = platforms.includes("인스타그램") || platforms.includes("유튜브");
  const hasSponsorship = uploadedFiles.some(
    (f) => f.category === "수익" || f.label.includes("협찬") || f.label.includes("계약")
  );

  if (cashPlatforms.length > 0) {
    risks.push({
      label: "현금입금 과다",
      level: "high",
      desc: `${cashPlatforms.join("·")} 수익(별풍선·치즈)은 원천징수 없이 지급돼 신고 누락 시 가산세 위험이 있어요.`,
    });
  }
  if (uploadedFiles.length < 3 && income >= 1500) {
    risks.push({
      label: "증빙 부족",
      level: "medium",
      desc: "업로드된 증빙 자료가 적어요. 필요경비 인정을 위해 영수증·정산서를 더 준비해야 해요.",
    });
  }
  if (hasSponsorPlatform && !hasSponsorship && income >= 1000) {
    risks.push({
      label: "협찬소득 누락 가능성",
      level: "medium",
      desc: "협찬·브랜드딜 수익은 별도 신고 대상이에요. 계좌이체 내역과 계약서를 확인해주세요.",
    });
  }

  const score = Math.max(40,
    100
    - risks.filter((r) => r.level === "high").length * 30
    - risks.filter((r) => r.level === "medium").length * 15
  );
  return { risks, score };
}

// ── 장부 데이터 빌드 ──────────────────────────────────────────────────────────

interface LedgerEntry {
  date: string;
  type: "income" | "expense";
  merchant: string;
  category: string;
  amount: number; // 원
  evidence: string;
}

function parseWon(str: string): number {
  return parseFloat(str.replace(/[^0-9.]/g, "")) || 0;
}

function getEvidenceLabel(file: UploadedFileInfo): string {
  if (file.mimeType.includes("pdf")) return "PDF";
  if (file.label.includes("계약")) return "계약서";
  if (file.label.includes("카드")) return "카드";
  if (file.label.includes("세금")) return "세금계산서";
  return "영수증";
}

function buildLedger(platformIncomes: PlatformIncome[], ocrResults: OcrFileResult[]): LedgerEntry[] {
  const entries: LedgerEntry[] = [];
  for (const pi of platformIncomes) {
    if (pi.amount > 0) {
      entries.push({ date: "2025", type: "income", merchant: pi.platform, category: "수익", amount: pi.amount, evidence: "-" });
    }
  }
  for (const r of ocrResults) {
    const amount = r.amount ? parseWon(r.amount) : 0;
    entries.push({
      date: r.date || "-",
      type: "expense",
      merchant: r.merchant || r.file.label,
      category: r.file.category,
      amount,
      evidence: getEvidenceLabel(r.file),
    });
  }
  return entries;
}

// ── 메인 컴포넌트 ─────────────────────────────────────────────────────────────

export default function FilingResult({ income, platforms, isWorker, ocrResults, platformIncomes = [], uploadedFiles = [] }: FilingResultProps) {
  const [tab, setTab] = useState<Tab>("tax");
  const [guideChecks, setGuideChecks] = useState<boolean[]>(HOMETAX_STEPS.map(() => false));

  const taxCalc = calculateTax(income);
  const { risks, score } = computeTaxRisk(platforms, uploadedFiles, income);

  const ocrAmountSum = ocrResults.reduce((sum, r) => {
    if (!r.amount) return sum;
    return sum + parseWon(r.amount) / 10000;
  }, 0);
  const ocrExpenseManwon = Math.round(ocrAmountSum);
  const ocrTaxSaving = Math.round(ocrExpenseManwon * (taxCalc.taxRate / 100));

  const hasYoutube = platforms.includes("유튜브");
  const relevantTips = SAVINGS_TIPS.filter((t) => t.id !== "w8ben" || hasYoutube);
  const totalEstimatedSaving = relevantTips.reduce((s, t) => s + t.estimatedSaving, 0);

  const toggleCheck = (i: number) => setGuideChecks((prev) => prev.map((v, j) => (j === i ? !v : v)));
  const checkedCount = guideChecks.filter(Boolean).length;

  const TABS: { id: Tab; label: string }[] = [
    { id: "tax", label: "세금 계산서" },
    { id: "method", label: "신고 방식" },
    { id: "ledger", label: "장부 내역" },
    { id: "savings", label: "절세 항목" },
    { id: "guide", label: "홈택스 가이드" },
  ];

  return (
    <div className="space-y-0">
      {/* 세무 리스크 카드 */}
      {risks.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 mb-5 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold text-amber-900">세무 안정도</p>
            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${score >= 70 ? "bg-green-100 text-green-700" : score >= 50 ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-700"}`}>
              {score}점
            </span>
          </div>
          <div className="h-1.5 bg-amber-200 rounded-full overflow-hidden">
            <div className={`h-full rounded-full transition-all ${score >= 70 ? "bg-green-500" : score >= 50 ? "bg-amber-500" : "bg-red-500"}`} style={{ width: `${score}%` }} />
          </div>
          <div className="space-y-1.5 pt-1">
            {risks.map((r) => (
              <div key={r.label} className="flex items-start gap-2">
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded mt-0.5 flex-shrink-0 ${r.level === "high" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"}`}>
                  {r.level === "high" ? "높음" : "중간"}
                </span>
                <div>
                  <p className="text-xs font-semibold text-amber-900">{r.label}</p>
                  <p className="text-xs text-amber-700 leading-4">{r.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 상단 요약 배너 */}
      <div className="rounded-xl bg-[#32E7A9]/40 border border-[#00C57D] p-5 mb-5">
        <p className="text-xs font-semibold text-gray-400">크리택스 AI 분석 결과</p>
        <div className="mt-3 flex items-end justify-between">
          <div>
            <p className="text-xs text-gray-700">수입</p>
            <p className="text-xl font-bold text-black">{formatManWon(income)}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-700">예상 절세 가능액</p>
            <p className="text-xl font-bold text-[#FF001E]">최대 {(totalEstimatedSaving + ocrTaxSaving).toLocaleString()}만 원</p>
          </div>
        </div>
        {income === 0 && (
          <p className="mt-2 text-xs text-amber-400">2단계에서 수입금액을 입력하면 정확한 계산이 됩니다.</p>
        )}
      </div>

      {/* 탭 (가로 스크롤) */}
      <div className="flex border-b border-gray-200 mb-5 overflow-x-auto" style={{ scrollbarWidth: "none", marginBottom:"20px" }}>
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex-shrink-0 px-3 py-2.5 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${tab === id ? "border-[#32E7A9] text-[#1A202C]" : "border-transparent text-gray-400"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ── 세금 계산서 탭 ── */}
      {tab === "tax" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-gray-200 p-5 space-y-3">
            <p className="text-sm font-bold text-gray-500 mb-1">단순경비율 기준</p>
            <TaxRow label="총 수입" value={formatManWon(income)} />
            <TaxRow label={`필요경비 (단순경비율 ${taxCalc.simplifiedExpenseRate}%)`} value={`- ${formatManWon(taxCalc.simplifiedExpense)}`} />
            <TaxRow label="과세 대상 소득" value={formatManWon(taxCalc.taxableIncome)} divider />
            <TaxRow label={`세율 (${taxCalc.taxRate}%)`} value="" />
            <TaxRow label="산출세액" value={`${taxCalc.grossTax.toLocaleString()}만 원`} strong />
          </div>

          {ocrResults.length > 0 && (
            <div className="rounded-xl border border-[#32E7A9] bg-green-50 p-5 space-y-3">
              <p className="text-sm font-bold text-gray-700">AI가 찾은 추가 경비 반영 시</p>
              {ocrResults.filter((r) => r.amount).map((r, i) => (
                <TaxRow key={i} label={r.merchant ?? r.file.label} value={`- ${r.amount}`} />
              ))}
              <TaxRow label="경비 반영 절세액 (추정)" value={`약 ${ocrTaxSaving.toLocaleString()}만 원`} strong divider />
            </div>
          )}

          <div className="rounded-xl border border-gray-200 p-5 space-y-3">
            <p className="text-sm font-bold text-gray-500 mb-1">절세 후 비교</p>
            <TaxRow label="절세 전 (모두채움 그대로)" value={`${taxCalc.grossTax.toLocaleString()}만 원`} />
            <TaxRow label="공제·경비 반영 후" value={`약 ${taxCalc.estimatedTax.toLocaleString()}만 원`} strong />
            <TaxRow label="절세 가능액 (참고)" value={`최대 ${(taxCalc.grossTax - taxCalc.estimatedTax + ocrTaxSaving).toLocaleString()}만 원`} strong highlight />
          </div>

          <p className="text-xs text-gray-400 leading-5">
            * 단순경비율 64.1%는 국세청 고시 기준(소득세법 시행령 제143조). 실제 세액은 공제 항목·신고 유형·기납부세액에 따라 달라집니다.
          </p>
        </div>
      )}

      {/* ── 신고 방식 탭 ── */}
      {tab === "method" && (
        <FilingMethodSection income={income} ocrResults={ocrResults} />
      )}

      {/* ── 장부 내역 탭 ── */}
      {tab === "ledger" && (
        <LedgerSection platformIncomes={platformIncomes} ocrResults={ocrResults} />
      )}

      {/* ── 절세 항목 탭 ── */}
      {tab === "savings" && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-gray-50 border border-gray-200">
            <p className="text-xs text-gray-500">참고 절세 후보 합산</p>
            <p className="text-xl font-bold text-gray-950 mt-1">최대 {totalEstimatedSaving.toLocaleString()}만 원</p>
            {isWorker && (
              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-2 py-1 mt-2">
                직장인 N잡러: 근로소득과 사업소득을 합산해 신고하면 세율 구간이 올라갈 수 있습니다. 공제 최대 활용이 더 중요합니다.
              </p>
            )}
          </div>
          {relevantTips.map((tip, i) => (
            <SavingsTipCard key={tip.id} tip={tip} index={i + 1} />
          ))}
          {ocrResults.length > 0 && ocrResults.some((r) => r.amount) && (
            <div className="rounded-xl border border-gray-200 p-5">
              <p className="text-sm font-bold text-gray-900 mb-3">AI OCR로 찾은 경비 후보</p>
              <div className="space-y-2">
                {ocrResults.filter((r) => r.amount).map((r, i) => (
                  <div key={i} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                    <div>
                      <p className="text-sm font-medium text-gray-800">{r.merchant ?? r.file.label}</p>
                      {r.date && <p className="text-xs text-gray-400">{r.date}</p>}
                    </div>
                    <p className="text-sm font-bold text-gray-900 tabular-nums">{r.amount}</p>
                  </div>
                ))}
              </div>
              <p className="text-xs text-gray-400 mt-3">* 업무 관련성이 있는 경비만 신고 시 반영 가능합니다.</p>
            </div>
          )}
        </div>
      )}

      {/* ── 홈택스 가이드 탭 ── */}
      {tab === "guide" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold text-gray-900">홈택스 입력 체크리스트</p>
            <span className="text-xs font-semibold text-gray-500">{checkedCount}/{HOMETAX_STEPS.length} 완료</span>
          </div>
          <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
            <div className="h-full bg-[#32E7A9] transition-all duration-500" style={{ width: `${(checkedCount / HOMETAX_STEPS.length) * 100}%` }} />
          </div>
          <div className="space-y-2">
            {HOMETAX_STEPS.map((s, i) => {
              const checked = guideChecks[i];
              const detail = s.id === "revenue"
                ? income > 0
                  ? `[수입금액] 란에 ${income.toLocaleString()}만 원 입력. 환율 적용 달러 수익은 원화 환산 후 입력.`
                  : "[수입금액] 란에 연간 크리에이터 수입 합계를 입력하세요."
                : s.id === "expense" && income > 0
                  ? `단순경비율 선택 시 자동 계산: ${taxCalc.simplifiedExpense.toLocaleString()}만 원. OCR 경비${ocrExpenseManwon > 0 ? ` (${ocrExpenseManwon.toLocaleString()}만 원)` : ""}가 단순경비율보다 크면 기준경비율 방식이 유리합니다.`
                  : s.detail;
              return (
                <div key={s.id} onClick={() => toggleCheck(i)} role="checkbox" aria-checked={checked} tabIndex={0}
                  onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") toggleCheck(i); }}
                  className={`rounded-xl border p-4 cursor-pointer transition-all ${checked ? "border-[#1A202C] bg-gray-50" : s.highlight ? "border-[#32E7A9] bg-green-50" : "border-gray-200 bg-white"}`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`w-6 h-6 rounded-full border-2 flex-shrink-0 flex items-center justify-center mt-0.5 transition-colors ${checked ? "bg-[#1A202C] border-[#1A202C]" : "border-gray-300"}`}>
                      {checked ? (
                        <svg className="w-3.5 h-3.5 text-[#32E7A9]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      ) : (
                        <span className="text-[10px] font-bold text-gray-400">{s.step}</span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className={`text-sm font-semibold ${checked ? "line-through text-gray-400" : "text-gray-900"}`}>{s.title}</p>
                        {s.highlight && !checked && <span className="text-[10px] font-bold text-green-700 bg-green-100 px-1.5 py-0.5 rounded">핵심</span>}
                      </div>
                      <p className="text-xs text-gray-400 mt-0.5">{s.path}</p>
                      {detail && <p className="text-xs text-gray-600 mt-1.5 leading-5">{detail}</p>}
                      {s.actionUrl && (
                        <a href={s.actionUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="text-xs font-semibold text-[#1A202C] underline mt-1 inline-block">
                          {s.actionLabel}
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          {checkedCount === HOMETAX_STEPS.length && (
            <div className="rounded-xl bg-[#1A202C] p-5 text-center">
              <p className="text-base font-bold text-[#32E7A9]">신고 준비 완료</p>
              <p className="text-sm text-gray-300 mt-1">홈택스에서 신고서를 제출하고, 납부세액을 6월 1일까지 납부하세요.</p>
            </div>
          )}

          {/* 홈택스 입력 값 복붙 */}
          <div className="rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
              <p className="text-sm font-bold text-gray-900">홈택스 입력 값</p>
              <p className="text-xs text-gray-500 mt-0.5">버튼을 눌러 복사한 뒤 홈택스에 그대로 붙여넣으세요</p>
            </div>
            <div className="divide-y divide-gray-100 bg-white">
              <CopyRow label="업종코드 (1인 미디어 창작자)" value="940306" display="940306" />
              {income > 0 && (
                <CopyRow
                  label="수입금액 (원 단위)"
                  value={(income * 10000).toString()}
                  display={`${(income * 10000).toLocaleString()} 원`}
                />
              )}
              {income > 0 && (
                <CopyRow
                  label="단순경비율 필요경비 (원 단위)"
                  value={(taxCalc.simplifiedExpense * 10000).toString()}
                  display={`${(taxCalc.simplifiedExpense * 10000).toLocaleString()} 원`}
                />
              )}
              {income > 0 && (
                <CopyRow
                  label="과세 소득금액 (원 단위)"
                  value={(taxCalc.taxableIncome * 10000).toString()}
                  display={`${(taxCalc.taxableIncome * 10000).toLocaleString()} 원`}
                />
              )}
            </div>
            <div className="px-4 py-2.5 bg-gray-50 border-t border-gray-100">
              <p className="text-[10px] text-gray-400">단순경비율 선택 시 홈택스가 필요경비를 자동 계산합니다. 수입금액만 입력해도 됩니다.</p>
            </div>
          </div>

          <p className="text-xs text-gray-400 leading-5">본 가이드는 참고용입니다. 정확한 신고를 위해 세무사 상담 또는 국세상담센터(126) 문의를 권장합니다.</p>
        </div>
      )}
    </div>
  );
}

// ── 신고 방식 비교 섹션 ────────────────────────────────────────────────────────

function FilingMethodSection({ income, ocrResults }: { income: number; ocrResults: OcrFileResult[] }) {
  const simplifiedExpense = Math.round(income * 0.641);
  const simplifiedTaxable = income - simplifiedExpense;

  const actualExpenseManwon = Math.round(ocrResults.reduce((sum, r) => {
    if (!r.amount) return sum;
    return sum + parseWon(r.amount) / 10000;
  }, 0));

  const bookkeepingTaxable = Math.max(0, income - actualExpenseManwon);
  const recommended = actualExpenseManwon > simplifiedExpense ? "간편장부" : "경비율(단순경비율)";

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
        <p className="text-sm font-bold text-gray-800 mb-1">세금 계산 방식</p>
        <p className="text-xs text-gray-600 leading-6">
          매출 규모와 준비된 지출 증빙에 따라 계산 방식을 다르게 적용할 수 있어요.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {/* 경비율 */}
        <div className={`rounded-xl border p-4 space-y-3 ${recommended === "경비율(단순경비율)" ? "border-[#32E7A9] bg-green-50" : "border-gray-200"}`}>
          <div>
            <p className="text-sm font-bold text-gray-900">경비율</p>
            <p className="text-xs text-gray-500 leading-5 mt-1">
              수입의 일정 비율만큼을 비용으로 계산해요. 증빙 없이 간단하게 신고할 수 있어요.
            </p>
          </div>
          <div className="space-y-1 text-xs border-t border-gray-200 pt-2">
            <div className="flex justify-between">
              <span className="text-gray-500">경비율</span>
              <span className="font-bold">64.1%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">인정 경비</span>
              <span className="font-bold text-right">{formatManWon(simplifiedExpense)}</span>
            </div>
            <div className="flex justify-between pt-1 border-t border-gray-100">
              <span className="text-gray-700 font-semibold">과세 소득</span>
              <span className="font-bold">{formatManWon(simplifiedTaxable)}</span>
            </div>
          </div>
          {recommended === "경비율(단순경비율)" && (
            <div className="text-center">
              <span className="text-xs font-bold text-green-700 bg-green-100 px-2 py-0.5 rounded-full">추천</span>
            </div>
          )}
        </div>

        {/* 간편장부 */}
        <div className={`rounded-xl border p-4 space-y-3 ${recommended === "간편장부" ? "border-[#32E7A9] bg-green-50" : "border-gray-200"}`}>
          <div>
            <p className="text-sm font-bold text-gray-900">간편장부</p>
            <p className="text-xs text-gray-500 leading-5 mt-1">
              실제로 쓴 비용을 기준으로 계산해요. 적자 시 세금을 내지 않거나 다음 해로 넘길 수 있어요.
            </p>
          </div>
          <div className="space-y-1 text-xs border-t border-gray-200 pt-2">
            <div className="flex justify-between">
              <span className="text-gray-500">인식된 경비</span>
              <span className="font-bold text-right">{actualExpenseManwon > 0 ? formatManWon(actualExpenseManwon) : "입력 필요"}</span>
            </div>
            <div className="flex justify-between pt-1 border-t border-gray-100">
              <span className="text-gray-700 font-semibold">과세 소득</span>
              <span className="font-bold">{actualExpenseManwon > 0 ? formatManWon(bookkeepingTaxable) : "-"}</span>
            </div>
          </div>
          {recommended === "간편장부" && (
            <div className="text-center">
              <span className="text-xs font-bold text-green-700 bg-green-100 px-2 py-0.5 rounded-full">추천</span>
            </div>
          )}
        </div>
      </div>

      <div className="rounded-xl bg-[#1A202C] p-4">
        <p className="text-xs text-gray-400">내 상황 기준 추천</p>
        <p className="text-base font-bold text-[#32E7A9] mt-1">{recommended}</p>
        <p className="text-xs text-gray-300 mt-1 leading-5">
          {recommended === "간편장부"
            ? `AI가 인식한 경비(${formatManWon(actualExpenseManwon)})가 단순경비율 경비(${formatManWon(simplifiedExpense)})보다 많아 간편장부가 더 유리해요.`
            : income >= 4800
              ? `현재 업로드된 증빙 경비(${formatManWon(actualExpenseManwon)})가 단순경비율(${formatManWon(simplifiedExpense)})보다 적어요. 더 많은 영수증을 업로드하면 간편장부가 유리할 수 있어요.`
              : `수입 4,800만원 미만이면 단순경비율(64.1%)이 간단하고 유리합니다.`}
        </p>
      </div>

      <div className="rounded-xl border border-gray-200 p-4 space-y-2">
        <p className="text-xs font-bold text-gray-700">주의사항</p>
        <ul className="space-y-1">
          {[
            "간편장부는 수입 4,800만원 이상 사업자에게 장부 기장 의무 부여 (소득세법 제160조)",
            "경비율은 실제 지출과 무관하게 일정 비율을 인정받는 방식",
            "두 방식 중 더 낮은 과세소득이 나오는 방식을 선택하는 것이 유리",
          ].map((t, i) => (
            <li key={i} className="flex items-start gap-1.5 text-xs text-gray-600 leading-5">
              <span className="text-gray-400 mt-0.5">•</span>
              {t}
            </li>
          ))}
        </ul>
      </div>

      <p className="text-xs text-gray-400 leading-5">* 실제 절세 효과는 개인 상황에 따라 다를 수 있어요. 세무사 상담을 권장합니다.</p>
    </div>
  );
}

// ── 장부 내역 섹션 ────────────────────────────────────────────────────────────

export function LedgerSection({ platformIncomes, ocrResults }: { platformIncomes: PlatformIncome[]; ocrResults: OcrFileResult[] }) {
  const entries = buildLedger(platformIncomes, ocrResults);

  let balance = 0;
  const withBalance = entries.map((e) => {
    if (e.type === "income") balance += e.amount;
    else balance -= e.amount;
    return { ...e, balance };
  });

  const totalIncome = entries.filter((e) => e.type === "income").reduce((s, e) => s + e.amount, 0);
  const totalExpense = entries.filter((e) => e.type === "expense").reduce((s, e) => s + e.amount, 0);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-gray-200 bg-white p-3">
          <p className="text-xs text-gray-400">총 수입</p>
          <p className="text-sm font-bold text-green-600">{totalIncome > 0 ? totalIncome.toLocaleString() + "원" : "-"}</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-3">
          <p className="text-xs text-gray-400">총 지출 (증빙)</p>
          <p className="text-sm font-bold text-red-500">{totalExpense > 0 ? totalExpense.toLocaleString() + "원" : "-"}</p>
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 overflow-hidden">
        {withBalance.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm text-gray-400">수입 또는 증빙 자료를 입력하면</p>
            <p className="text-sm text-gray-400">장부 내역이 표시됩니다.</p>
          </div>
        ) : (
          <div className="overflow-x-auto" style={{ scrollbarWidth: "none" }}>
            <table className="w-full text-xs min-w-[560px]">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-3 py-2.5 text-left text-gray-500 font-medium whitespace-nowrap">거래일</th>
                  <th className="px-3 py-2.5 text-left text-gray-500 font-medium">구분</th>
                  <th className="px-3 py-2.5 text-left text-gray-500 font-medium whitespace-nowrap">거래처/항목</th>
                  <th className="px-3 py-2.5 text-left text-gray-500 font-medium">카테고리</th>
                  <th className="px-3 py-2.5 text-right text-gray-500 font-medium whitespace-nowrap">수입(원)</th>
                  <th className="px-3 py-2.5 text-right text-gray-500 font-medium whitespace-nowrap">지출(원)</th>
                  <th className="px-3 py-2.5 text-right text-gray-500 font-medium whitespace-nowrap">잔액(원)</th>
                  <th className="px-3 py-2.5 text-center text-gray-500 font-medium">증빙</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {withBalance.map((e, i) => (
                  <tr key={i} className="bg-white hover:bg-gray-50 transition-colors">
                    <td className="px-3 py-2.5 text-gray-500 whitespace-nowrap">{e.date}</td>
                    <td className="px-3 py-2.5">
                      <span className={`font-semibold ${e.type === "income" ? "text-green-600" : "text-red-500"}`}>
                        {e.type === "income" ? "수입" : "지출"}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 font-medium text-gray-800 max-w-[100px] truncate">{e.merchant}</td>
                    <td className="px-3 py-2.5 text-gray-500 whitespace-nowrap">{e.category}</td>
                    <td className="px-3 py-2.5 text-right text-green-600 tabular-nums whitespace-nowrap">
                      {e.type === "income" && e.amount > 0 ? e.amount.toLocaleString() : "-"}
                    </td>
                    <td className="px-3 py-2.5 text-right text-red-500 tabular-nums whitespace-nowrap">
                      {e.type === "expense" && e.amount > 0 ? e.amount.toLocaleString() : "-"}
                    </td>
                    <td className="px-3 py-2.5 text-right text-gray-700 tabular-nums whitespace-nowrap">
                      {e.balance.toLocaleString()}
                    </td>
                    <td className="px-3 py-2.5 text-center text-gray-500">{e.evidence}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-gray-50 border-t border-gray-200 font-semibold">
                  <td className="px-3 py-2.5 text-gray-600" colSpan={4}>합계</td>
                  <td className="px-3 py-2.5 text-right text-green-600 tabular-nums whitespace-nowrap">
                    {totalIncome > 0 ? totalIncome.toLocaleString() : "-"}
                  </td>
                  <td className="px-3 py-2.5 text-right text-red-500 tabular-nums whitespace-nowrap">
                    {totalExpense > 0 ? totalExpense.toLocaleString() : "-"}
                  </td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      <p className="text-xs text-gray-400 leading-5">
        * 증빙 자료 업로드 후 AI 분석 완료 시 지출 내역이 자동 입력됩니다. 본 장부는 참고용입니다.
      </p>
    </div>
  );
}

// ── CopyRow ───────────────────────────────────────────────────────────────────

function CopyRow({ label, value, display }: { label: string; value: string; display: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // 구형 브라우저 fallback
    }
  };

  return (
    <div className="flex items-center justify-between px-4 py-3">
      <div>
        <p className="text-[11px] text-gray-400">{label}</p>
        <p className="text-sm font-bold text-gray-900 tabular-nums">{display}</p>
      </div>
      <button
        type="button"
        onClick={handleCopy}
        className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-all ${
          copied ? "bg-[#32E7A9] text-[#1A202C]" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
        }`}
      >
        {copied ? "복사됨 ✓" : "복사"}
      </button>
    </div>
  );
}

// ── TaxRow ────────────────────────────────────────────────────────────────────

function TaxRow({ label, value, strong, divider, highlight }: { label: string; value: string; strong?: boolean; divider?: boolean; highlight?: boolean }) {
  return (
    <div className={`flex items-center justify-between ${divider ? "border-t border-gray-200 pt-3 mt-1" : ""}`}>
      <span className={`text-sm ${strong ? "font-bold text-gray-900" : "text-gray-600"}`}>{label}</span>
      <span className={`text-sm tabular-nums ${highlight ? "font-bold text-[#1A202C] bg-[#32E7A9] px-2 py-0.5 rounded" : strong ? "font-bold text-gray-900" : "text-gray-700"}`}>
        {value}
      </span>
    </div>
  );
}
