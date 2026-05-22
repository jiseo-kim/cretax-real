"use client";

import { useState } from "react";
import Link from "next/link";
import { LedgerSection } from "@/components/FilingResult";

// ── Types ─────────────────────────────────────────────────────────────────────

export interface FileItem {
  name: string;
  path: string;
  size: number;
  created_at: string;
  category: string;
  publicUrl: string;
}

export interface FilingSession {
  status: string;
  current_step: number;
  updated_at: string;
  form_data: {
    income?: number;
    filingType?: string;
    estimatedTax?: number;
    platformIncomes?: { platform: string; amount: number }[];
  };
}

// ── Constants ─────────────────────────────────────────────────────────────────

const DOCUMENT_CATEGORIES = [
  "세금계산서",
  "계산서",
  "신용카드 매출전표",
  "현금영수증",
  "영수증",
  "계약서",
  "협찬 내역",
  "외주 계약",
  "원천징수영수증",
];

// ── Helpers ───────────────────────────────────────────────────────────────────

function fileSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
}

function formatDate(dateStr: string) {
  if (!dateStr) return "";
  return new Date(dateStr).toLocaleDateString("ko-KR", { month: "short", day: "numeric" });
}

// ── File Row ──────────────────────────────────────────────────────────────────

function FileRow({ file }: { file: FileItem }) {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const isImage = ["jpg", "jpeg", "png", "webp", "gif"].includes(ext);

  return (
    <a
      href={file.publicUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors"
    >
      <div className="w-9 h-9 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0 overflow-hidden">
        {isImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={file.publicUrl} alt={file.name} className="w-full h-full object-cover" />
        ) : (
          <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-800 truncate">{file.name}</p>
        <p className="text-xs text-gray-400 mt-0.5">{fileSize(file.size)} · {formatDate(file.created_at)}</p>
      </div>
      <svg className="w-4 h-4 text-gray-300 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
      </svg>
    </a>
  );
}

// ── Main Dashboard ─────────────────────────────────────────────────────────────

export default function ReceiptsDashboard({
  filingSession,
  files,
}: {
  filingSession: FilingSession | null;
  files: FileItem[];
}) {
  const [openCategory, setOpenCategory] = useState<string | null>(null);

  // 파일을 카테고리별로 분류
  const categorized: Record<string, FileItem[]> = {};
  for (const file of files) {
    const cat = DOCUMENT_CATEGORIES.includes(file.category) ? file.category : "기타";
    (categorized[cat] ??= []).push(file);
  }

  // 기타 카테고리가 있을 때만 추가
  const displayCategories = [
    ...DOCUMENT_CATEGORIES,
    ...(categorized["기타"]?.length ? ["기타"] : []),
  ];

  return (
    <main className="flex-1 px-5 py-6 space-y-6 max-w-lg mx-auto w-full">

      {/* ── 장부 내역 ── */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <p className="text-lg font-bold text-gray-950">장부 내역</p>
          {filingSession?.form_data.filingType && (
            <span className="text-xs font-bold text-[#32E7A9] bg-[#1A202C] px-2.5 py-1 rounded-full">
              {filingSession.form_data.filingType}
            </span>
          )}
        </div>

        {filingSession ? (
          <>
            <LedgerSection
              platformIncomes={filingSession.form_data.platformIncomes ?? []}
              ocrResults={[]}
            />
            <div className="mt-1.5 flex justify-end">
              <Link
                href="/filing?resume=true"
                className="text-xs font-semibold text-gray-400 underline underline-offset-2"
              >
                수정
              </Link>
            </div>
          </>
        ) : (
          <div className="rounded-2xl border border-gray-200 bg-white p-6 text-center">
            <p className="text-sm text-gray-500">신고 내역이 없어요</p>
            <Link
              href="/filing"
              className="mt-3 inline-flex items-center gap-1 rounded-xl bg-[#1A202C] px-4 py-2.5 text-sm font-bold text-[#32E7A9]"
            >
              신고 시작하기
            </Link>
          </div>
        )}
      </div>

      {/* ── 자료 보관함 ── */}
      <div>
        <p className="text-lg font-bold text-gray-950 mb-3">자료 보관함</p>
        <div className="space-y-2">
          {displayCategories.map((cat) => {
            const catFiles = categorized[cat] ?? [];
            const isOpen = openCategory === cat;

            return (
              <div key={cat} className="rounded-2xl border border-gray-200 bg-white overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenCategory(isOpen ? null : cat)}
                  className="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-50 transition-colors"
                >
                  <span className="text-sm font-semibold text-gray-800">{cat}</span>
                  <span className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                    catFiles.length > 0
                      ? "bg-[#1A202C] text-[#32E7A9]"
                      : "bg-gray-100 text-gray-400"
                  }`}>
                    {catFiles.length}
                  </span>
                </button>

                {isOpen && (
                  <div className="border-t border-gray-100">
                    {catFiles.length > 0 ? (
                      <div className="divide-y divide-gray-100">
                        {catFiles.map((file) => (
                          <FileRow key={file.path} file={file} />
                        ))}
                      </div>
                    ) : (
                      <p className="px-5 py-4 text-xs text-gray-400">
                        업로드된 파일이 없어요. 신고 4단계에서 파일을 업로드하세요.
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <p className="text-[10px] text-gray-400 text-center leading-5 pb-4">
        본 서비스는 참고용이며 법적 효력이 없습니다.<br />
        정확한 신고를 위해 세무사 상담 또는 국세상담센터(126) 문의를 권장합니다.
      </p>
    </main>
  );
}
