"use client";

import { useEffect, useRef, useState } from "react";
import { CretaxIcon } from "./CretaxLogo";

export interface UploadedFileInfo {
  label: string;
  category: string;
  name: string;
  path: string;
  mimeType: string;
}

export interface OcrFileResult {
  file: UploadedFileInfo;
  amount: string | null;
  date: string | null;
  merchant: string | null;
  memo: string | null;
  error?: string;
}

interface AiAnalysisProps {
  files: UploadedFileInfo[];
  onComplete?: (results: OcrFileResult[]) => void;
}

type StepStatus = "pending" | "active" | "done";

interface AnalysisStep {
  id: string;
  label: string;
  status: StepStatus;
}

const INITIAL_STEPS: AnalysisStep[] = [
  { id: "collect", label: "업로드 파일 수집 확인", status: "pending" },
  { id: "ocr", label: "이미지에서 텍스트 추출 (OCR)", status: "pending" },
  { id: "parse", label: "금액·날짜·가맹점명 파싱", status: "pending" },
  { id: "classify", label: "절세 적용 가능 경비 분류", status: "pending" },
  { id: "report", label: "분석 리포트 생성", status: "pending" },
];

const THINKING_PHRASES = [
  "생각 중입니다",
  "분석하고 있어요",
  "계산 중입니다",
  "검토하고 있어요",
];

const TOOL_LABELS: Record<string, string> = {
  collect: "파일 스캐너",
  ocr: "OCR 엔진",
  parse: "금액 파서",
  classify: "절세 분류기",
  report: "리포트 생성기",
};

export default function AiAnalysis({ files, onComplete }: AiAnalysisProps) {
  const [steps, setSteps] = useState<AnalysisStep[]>(INITIAL_STEPS);
  const [activeStep, setActiveStep] = useState("");
  const [statusText, setStatusText] = useState("");
  const [thinkingIdx, setThinkingIdx] = useState(0);
  const [results, setResults] = useState<OcrFileResult[]>([]);
  const [done, setDone] = useState(false);
  const started = useRef(false);

  // 생각 중 텍스트 순환
  useEffect(() => {
    if (done) return;
    const t = setInterval(
      () => setThinkingIdx((i) => (i + 1) % THINKING_PHRASES.length),
      1800
    );
    return () => clearInterval(t);
  }, [done]);

  const setStep = (id: string, status: StepStatus) => {
    setActiveStep(status === "active" ? id : "");
    setSteps((prev) =>
      prev.map((s) => (s.id === id ? { ...s, status } : s))
    );
  };

  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    (async () => {
      // Step 1: collect
      setStep("collect", "active");
      setStatusText(`총 ${files.length}개 파일 확인 중...`);
      await sleep(900);
      setStep("collect", "done");

      // Step 2: OCR
      setStep("ocr", "active");
      const ocred: OcrFileResult[] = [];

      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        setStatusText(`총 ${files.length}개 중 ${i + 1}번째 이미지 분석 중...`);
        // 파일 간 1.2초 딜레이 (OpenAI 분당 요청 한도 방지)
        if (i > 0) await sleep(1200);
        try {
          const res = await fetch("/api/ocr", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ path: f.path, mimeType: f.mimeType }),
          });
          const data = await res.json();
          ocred.push({
            file: f,
            amount: data.amount ?? null,
            date: data.date ?? null,
            merchant: data.merchant ?? null,
            memo: data.memo ?? null,
            error: res.ok ? undefined : data.error,
          });
        } catch {
          ocred.push({ file: f, amount: null, date: null, merchant: null, memo: null, error: "네트워크 오류" });
        }
      }
      setStep("ocr", "done");

      // Step 3: parse
      setStep("parse", "active");
      setStatusText("금액·날짜·가맹점 정보 정리 중...");
      await sleep(1000);
      setStep("parse", "done");

      // Step 4: classify
      setStep("classify", "active");
      setStatusText("경비 항목 분류 및 절세 가능 여부 검토 중...");
      await sleep(1200);
      setStep("classify", "done");

      // Step 5: report
      setStep("report", "active");
      setStatusText("분석 리포트를 생성하고 있어요...");
      await sleep(800);
      setStep("report", "done");

      setResults(ocred);
      setDone(true);
      setStatusText("분석 완료");
      onComplete?.(ocred);
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentStepObj = steps.find((s) => s.id === activeStep);

  return (
    <div className="space-y-6">
      {/* 에이전트 헤더 */}
      <div className="flex items-center gap-2.5">
        <CretaxIcon size={32} />
        <div>
          <p className="text-base font-bold text-gray-950">크리택스 AI</p>
          <p className="text-xs text-gray-500">
            {done
              ? "분석이 완료되었습니다"
              : "업로드하신 자료를 분석하고 있어요"}
          </p>
        </div>
      </div>

      {/* 세로 타임라인 */}
      <div className="space-y-0">
        {steps.map((step, i) => {
          const isLast = i === steps.length - 1;
          return (
            <div key={step.id} className="flex gap-3">
              {/* 아이콘 + 연결선 */}
              <div className="flex flex-col items-center">
                <div
                  className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all duration-500 ${
                    step.status === "done"
                      ? "bg-[#1A202C] border-[#1A202C]"
                      : step.status === "active"
                      ? "border-[#32E7A9] bg-white animate-pulse"
                      : "border-gray-200 bg-white"
                  }`}
                >
                  {step.status === "done" && (
                    <svg className="w-3.5 h-3.5 text-[#32E7A9]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                  {step.status === "active" && (
                    <div className="w-2 h-2 rounded-full bg-[#32E7A9]" />
                  )}
                </div>
                {!isLast && (
                  <div
                    className={`w-px flex-1 my-1 transition-all duration-700 ${
                      step.status === "done" ? "border-l-2 border-[#1A202C]" : "border-l-2 border-dashed border-gray-200"
                    }`}
                    style={{ minHeight: 20 }}
                  />
                )}
              </div>

              {/* 라벨 */}
              <div className="pb-5 pt-0.5 flex-1">
                <p
                  className={`text-sm font-medium transition-colors duration-300 ${
                    step.status === "done"
                      ? "text-gray-950"
                      : step.status === "active"
                      ? "text-gray-800"
                      : "text-gray-400"
                  }`}
                >
                  {step.label}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* 하단 상태 카드 */}
      {!done && currentStepObj && (
        <div className="rounded-xl border border-gray-200 bg-white p-4 flex items-start gap-3">
          {/* 도구 아이콘 */}
          <div className="w-10 h-10 rounded-lg bg-[#1A202C] flex items-center justify-center flex-shrink-0">
            <span className="text-[#32E7A9] text-base">
              {currentStepObj.id === "collect" && "📂"}
              {currentStepObj.id === "ocr" && "🔍"}
              {currentStepObj.id === "parse" && "💰"}
              {currentStepObj.id === "classify" && "🗂"}
              {currentStepObj.id === "report" && "📊"}
            </span>
          </div>

          {/* 상태 텍스트 */}
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-gray-500 mb-0.5">
              {TOOL_LABELS[currentStepObj.id] ?? "분석 도구"}
            </p>
            <p className="text-sm font-medium text-gray-800 leading-snug">
              {statusText}
            </p>
            {/* 생각 중 + 구체 애니메이션 */}
            <div className="flex items-center gap-2 mt-2">
              <ThinkingSphere />
              <span className="text-xs text-gray-500">
                {THINKING_PHRASES[thinkingIdx]}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 완료 후 결과 */}
      {done && results.length > 0 && (
        <div className="space-y-3">
          <p className="text-sm font-bold text-gray-700">분석 결과</p>
          {results.map((r, i) => (
            <div key={i} className="rounded-xl border border-gray-100 bg-gray-50 p-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-semibold text-gray-500 truncate">{r.file.label}</p>
                <span className="text-xs text-gray-400 truncate max-w-[120px]">{r.file.name}</span>
              </div>
              {r.error ? (
                <p className="text-xs text-amber-600">{r.error}</p>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {r.merchant && <ResultChip icon="🏪" label="가맹점" value={r.merchant} />}
                  {r.amount && <ResultChip icon="💰" label="금액" value={r.amount} />}
                  {r.date && <ResultChip icon="📅" label="날짜" value={r.date} />}
                  {r.memo && (
                    <div className="col-span-2">
                      <ResultChip icon="📝" label="메모" value={r.memo} />
                    </div>
                  )}
                  {!r.merchant && !r.amount && !r.date && (
                    <p className="col-span-2 text-xs text-gray-400">추출 정보 없음</p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {done && files.length === 0 && (
        <div className="rounded-xl border border-amber-100 bg-amber-50 p-4 text-sm text-amber-700">
          분석할 파일이 없습니다. 4단계에서 증빙 자료를 업로드해 주세요.
        </div>
      )}
    </div>
  );
}

function ThinkingSphere() {
  return (
    <div
      className="w-4 h-4 rounded-full flex-shrink-0"
      style={{
        background:
          "radial-gradient(circle at 35% 35%, #a8edea, #3b82f6 50%, #1d4ed8 100%)",
        animation: "sphere-pulse 2s ease-in-out infinite",
        boxShadow: "0 0 8px 2px rgba(59,130,246,0.35)",
      }}
    />
  );
}

function ResultChip({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div className="flex items-start gap-1.5">
      <span className="text-sm">{icon}</span>
      <div>
        <p className="text-[10px] text-gray-400">{label}</p>
        <p className="text-xs font-semibold text-gray-800">{value}</p>
      </div>
    </div>
  );
}
