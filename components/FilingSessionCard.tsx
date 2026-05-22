"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

interface FilingSession {
  id: string;
  user_id: string;
  year: number;
  status: "in_progress" | "completed";
  current_step: number;
  form_data: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

interface Props {
  session: FilingSession | null;
}

const STEP_LABELS = ["채널·상황", "수입 입력", "인적공제", "자료 업로드", "AI 분석", "신고 결과"];

// ── 신고 전 ──────────────────────────────────────────────────────────────────
function NoSessionCard() {
  return (
    <div className="rounded-2xl bg-white border border-gray-200 overflow-hidden">
      {/* 상단 상태 바 */}
      <div className="flex items-center justify-between px-5 pt-5 pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-500">
            신고 전
          </span>
          <p className="mt-2 text-xl font-bold text-gray-950">종합소득세 신고</p>
          <p className="text-sm text-gray-400 mt-0.5">아직 신고를 시작하지 않았어요</p>
        </div>
      </div>

      {/* 통계 그리드 */}
      <div className="grid grid-cols-3 border-t border-gray-100">
        {[
          { label: "신고 마감", value: "5월 31일" },
          { label: "신고 유형", value: "자동 판단" },
          { label: "예상 절세", value: "최대 확인" },
        ].map(({ label, value }) => (
          <div key={label} className="flex flex-col items-center py-4 border-r border-gray-100 last:border-r-0">
            <p className="text-xs text-gray-400">{label}</p>
            <p className="mt-1 text-sm font-bold text-gray-800">{value}</p>
          </div>
        ))}
      </div>

      {/* 절세 힌트 */}
      <div className="mx-4 mb-4 mt-3 rounded-xl bg-[#32E7A9]/20 px-4 py-3">
        <p className="text-xs text-gray-700 leading-5">
          크리에이터 단순경비율 <strong>64.1%</strong> 적용 시 세금이 크게 줄 수 있어요.
          10분이면 절세 포인트를 확인할 수 있어요.
        </p>
      </div>

      {/* CTA */}
      <div className="px-4 pb-5">
        <Link
          href="/filing"
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#32E7A9] border border-[#00C57D] py-3.5 text-sm font-bold text-[#1A202C] hover:bg-[#00C57D] transition-colors"
        >
          신고 시작하기
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
          </svg>
        </Link>
      </div>
    </div>
  );
}

// ── 진행 중 ──────────────────────────────────────────────────────────────────
function InProgressCard({ session, onReset }: { session: FilingSession; onReset: () => void }) {
  const [showConfirm, setShowConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const router = useRouter();

  const handleReset = async () => {
    setIsDeleting(true);
    const supabase = createClient();
    await supabase.from("filing_sessions").delete().eq("id", session.id);
    router.refresh();
  };

  const stepLabel = STEP_LABELS[session.current_step - 1] ?? "신고 중";
  const pct = Math.round((session.current_step / 6) * 100);

  return (
    <div className="rounded-2xl bg-white border border-gray-200 overflow-hidden">
      <div className="px-5 pt-5 pb-4">
        <div className="flex items-center justify-between mb-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-700">
            진행 중
          </span>
          <span className="text-xs font-semibold text-gray-400">{session.current_step}/6단계</span>
        </div>
        <p className="text-xl font-bold text-gray-950">종합소득세 신고</p>
        <p className="text-sm text-gray-400 mt-0.5">현재 · {stepLabel}</p>

        {/* 진행 바 */}
        <div className="mt-4">
          <div className="flex justify-between text-[10px] text-gray-400 mb-1.5">
            <span>시작</span>
            <span>{pct}% 완료</span>
          </div>
          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-2 bg-[#1A202C] rounded-full transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="mt-2 flex gap-1">
            {STEP_LABELS.map((label, i) => (
              <div key={label} className="flex-1 text-center">
                <div className={`h-1 rounded-full ${i < session.current_step ? "bg-[#1A202C]" : "bg-gray-200"}`} />
                <p className={`mt-1 text-[9px] leading-tight ${i < session.current_step ? "text-gray-700 font-semibold" : "text-gray-300"}`}>
                  {label.split("·")[0]}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-gray-100 px-4 py-4 space-y-2">
        <div className="flex gap-2">
          <Link
            href="/filing?resume=true"
            className="flex-1 flex items-center justify-center rounded-xl bg-[#32E7A9] border border-[#00C57D] py-3 text-sm font-bold text-[#1A202C] hover:bg-[#00C57D] transition-colors"
          >
            이어서 신고하기
          </Link>
          <button
            type="button"
            onClick={() => setShowConfirm(true)}
            className="rounded-xl border border-gray-200 px-4 py-3 text-sm font-bold text-gray-500 hover:bg-gray-50"
          >
            처음부터
          </button>
        </div>
        <Link
          href="/receipts"
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-gray-200 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          업로드한 증빙자료 보기
        </Link>
      </div>

      {showConfirm && (
        <div className="mx-4 mb-4 rounded-xl border border-red-200 bg-red-50 p-4 space-y-3">
          <p className="text-sm font-semibold text-red-800">이전 입력 내용이 모두 삭제됩니다. 계속할까요?</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleReset}
              disabled={isDeleting}
              className="flex-1 rounded-lg bg-red-600 py-2 text-sm font-bold text-white disabled:opacity-50"
            >
              {isDeleting ? "삭제 중…" : "삭제하고 처음부터"}
            </button>
            <button
              type="button"
              onClick={() => setShowConfirm(false)}
              className="flex-1 rounded-lg border border-gray-300 py-2 text-sm font-bold text-gray-700"
            >
              취소
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── 완료 ─────────────────────────────────────────────────────────────────────
function CompletedCard({ session, onReset }: { session: FilingSession; onReset: () => void }) {
  const [showConfirm, setShowConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const router = useRouter();

  const handleReset = async () => {
    setIsDeleting(true);
    const supabase = createClient();
    await supabase.from("filing_sessions").delete().eq("id", session.id);
    router.refresh();
  };

  const formData = session.form_data as {
    income?: number;
    incomeManwon?: number;
    platforms?: string[];
    filingType?: string;
    estimatedTax?: number;
  };

  const incomeDisplay = formData.income
    ? formData.income >= 10_000_000
      ? `${Math.round(formData.income / 10_000).toLocaleString()}만원`
      : `${formData.income.toLocaleString()}원`
    : formData.incomeManwon
      ? `${formData.incomeManwon.toLocaleString()}만원`
      : "-";

  return (
    <div className="rounded-2xl bg-white border border-gray-200 overflow-hidden">
      <div className="px-5 pt-5 pb-4">
        <div className="flex items-center justify-between mb-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#32E7A9]/40 px-2.5 py-1 text-xs font-semibold text-[#1A202C]">
            신고 준비 완료
          </span>
          <span className="text-xs text-gray-400">2025년</span>
        </div>
        <p className="text-xl font-bold text-gray-950">종합소득세 신고</p>
      </div>

      {/* 결과 통계 */}
      <div className="grid grid-cols-3 border-t border-gray-100">
        {[
          { label: "연 수입", value: incomeDisplay },
          { label: "예상 납부세액", value: formData.estimatedTax ? `${formData.estimatedTax.toLocaleString()}만원` : "-" },
          { label: "신고 유형", value: formData.filingType?.split("(")[0] ?? "-" },
        ].map(({ label, value }) => (
          <div key={label} className="flex flex-col items-center py-4 border-r border-gray-100 last:border-r-0">
            <p className="text-xs text-gray-400">{label}</p>
            <p className="mt-1 text-sm font-bold text-gray-800">{value}</p>
          </div>
        ))}
      </div>

      <div className="border-t border-gray-100 px-4 py-4 space-y-2">
        <div className="flex gap-2">
          <Link
            href="/filing?resume=true"
            className="flex-1 flex items-center justify-center rounded-xl bg-[#1A202C] py-3 text-sm font-bold text-white hover:bg-gray-800 transition-colors"
          >
            결과 보기
          </Link>
          <button
            type="button"
            onClick={() => setShowConfirm(true)}
            className="rounded-xl border border-gray-200 px-4 py-3 text-sm font-bold text-gray-500 hover:bg-gray-50"
          >
            다시 계산
          </button>
        </div>
        {/* <Link
          href="/receipts"
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-gray-200 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          업로드한 증빙자료 보기
        </Link> */}
      </div>

      {showConfirm && (
        <div className="mx-4 mb-4 rounded-xl border border-red-200 bg-red-50 p-4 space-y-3">
          <p className="text-sm font-semibold text-red-800">이전 입력 내용이 모두 삭제됩니다. 계속할까요?</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleReset}
              disabled={isDeleting}
              className="flex-1 rounded-lg bg-red-600 py-2 text-sm font-bold text-white disabled:opacity-50"
            >
              {isDeleting ? "삭제 중…" : "삭제하고 처음부터"}
            </button>
            <button
              type="button"
              onClick={() => setShowConfirm(false)}
              className="flex-1 rounded-lg border border-gray-300 py-2 text-sm font-bold text-gray-700"
            >
              취소
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── 메인 export ───────────────────────────────────────────────────────────────
export default function FilingSessionCard({ session }: Props) {
  const router = useRouter();

  if (!session) return <NoSessionCard />;
  if (session.status === "completed") return <CompletedCard session={session} onReset={() => router.refresh()} />;
  return <InProgressCard session={session} onReset={() => router.refresh()} />;
}
