"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Disclaimer from "@/components/Disclaimer";
import ReceiptUpload from "@/components/ReceiptUpload";
import AiAnalysis, { type UploadedFileInfo, type OcrFileResult } from "@/components/AiAnalysis";
import FilingResult from "@/components/FilingResult";
import CretaxLogo from "@/components/CretaxLogo";
import { createClient } from "@/lib/supabase/client";
import { calculateTax, formatWon } from "@/lib/types";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Dependent {
  name: string;
  age: number;
  income: number;
  isDisabled: boolean;
}

interface PlatformIncome {
  platform: string;
  amount: number;
}

type FilingType = "E형(단순경비율)" | "D형(기준경비율/간편장부)" | "F/G형(모두채움)";

// ─── Constants ────────────────────────────────────────────────────────────────

const PLATFORMS = ["유튜브", "인스타그램", "숲(SOOP)", "치지직", "틱톡", "네이버 블로그", "기타"];
const BUSINESS_TYPES = ["개인(프리랜서)", "개인사업자", "법인사업자"] as const;
const REVENUE_TYPES = ["광고 수익", "협찬/브랜드딜", "굿즈/디지털 상품", "후원/멤버십", "기타"] as const;
type BusinessType = typeof BUSINESS_TYPES[number] | "";

const FLOW_TITLES = [
  "채널·상황 확인",
  "수입 입력",
  "인적공제",
  "증빙 자료 업로드",
  "AI 분석",
  "신고 결과",
];

const UPLOAD_LIBRARY = [
  {
    platforms: ["유튜브", "인스타그램", "숲(SOOP)", "치지직", "틱톡", "네이버 블로그", "기타"],
    group: "수익",
    items: ["정산서 캡처", "입금 계좌 캡처", "협찬 계약서"],
  },
  {
    platforms: ["유튜브", "인스타그램", "숲(SOOP)", "치지직", "틱톡", "네이버 블로그", "기타"],
    group: "비용",
    items: ["카드 사용 내역서", "편집자·썸네일러 송금 내역", "스튜디오 대여 영수증"],
  },
  {
    platforms: ["유튜브", "인스타그램", "틱톡"],
    group: "영상·콘텐츠 증빙",
    items: ["촬영 장비 구매 영수증", "협찬 콘텐츠 캡처", "편집 프로그램 구독 영수증"],
  },
  {
    platforms: ["숲(SOOP)", "치지직", "틱톡"],
    group: "방송 증빙",
    items: ["방송 다시보기 날짜", "리액션 소품 구매 내역", "팬 소통 비용 메모"],
  },
  {
    platforms: ["네이버 블로그"],
    group: "원고·리뷰 증빙",
    items: ["원고료 정산서", "제품 리뷰 캡처", "체험단 계약 내역"],
  },
  {
    platforms: ["유튜브", "인스타그램", "숲(SOOP)", "치지직", "틱톡", "네이버 블로그", "기타"],
    group: "절세",
    items: ["월세 이체 내역", "보장성 보험료 납입 증명서", "노란우산 납입 확인서"],
  },
];

// ─── Filing type logic ────────────────────────────────────────────────────────

// totalIncome은 원(₩) 단위
function determineFilingType(
  totalIncome: number,
  isNewBusiness: boolean,
  isWorker: boolean
): { type: FilingType; reason: string; rate?: number } {
  // 신규사업자도 해당연도 수입 2,400만원 초과 시 기준경비율 적용 (소득세법 시행령 제143조)
  const canUseSimplified =
    totalIncome < 48_000_000 || (isNewBusiness && totalIncome < 24_000_000);

  if (canUseSimplified) {
    return {
      type: "E형(단순경비율)",
      reason:
        isNewBusiness && totalIncome < 24_000_000
          ? "신규사업자(수입 2,400만원 미만)는 단순경비율(64.1%)을 적용할 수 있어요. (소득세법 시행령 제143조)"
          : "수입 4,800만원 미만 크리에이터는 단순경비율(64.1%) 적용 대상이에요.",
      rate: 64.1,
    };
  }
  if (isWorker && totalIncome < 75_000_000) {
    return {
      type: "F/G형(모두채움)",
      reason: "근로소득이 있는 경우 모두채움 신고서를 먼저 확인해보세요. 별도 계산 없이 간편하게 신고할 수 있어요.",
    };
  }
  if (totalIncome < 75_000_000) {
    return {
      type: "D형(기준경비율/간편장부)",
      reason: "수입 4,800만원~7,500만원 구간은 기준경비율 또는 간편장부 중 유리한 방식을 선택할 수 있어요.",
    };
  }
  return {
    type: "D형(기준경비율/간편장부)",
    reason: "수입 7,500만원 이상은 간편장부(또는 복식부기) 기장 의무가 있어요. 세무사 상담을 권장해요.",
  };
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function FilingPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center"><p className="text-gray-500 text-sm">불러오는 중…</p></div>}>
      <FilingFlow />
    </Suspense>
  );
}

function FilingFlow() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isResume = searchParams.get("resume") === "true";

  const [step, setStep] = useState(isResume ? 6 : 1);
  const [userId, setUserId] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Step 1
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);
  const [selectedTheme, setSelectedTheme] = useState("");
  const [isWorker, setIsWorker] = useState(false);
  const [hasBusiness, setHasBusiness] = useState(false);
  const [isNewBusiness, setIsNewBusiness] = useState(false);
  // Step 1 — 추가 정보
  const [activityName, setActivityName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [businessType, setBusinessType] = useState<BusinessType>("");
  const [businessNumber, setBusinessNumber] = useState("");
  const [revenueType, setRevenueType] = useState("");

  // Step 2
  const [platformIncomes, setPlatformIncomes] = useState<PlatformIncome[]>([]);
  const [otherIncome, setOtherIncome] = useState(0);

  // Step 3
  const [isDisabled, setIsDisabled] = useState(false);
  const [hasSpouse, setHasSpouse] = useState(false);
  const [isHouseholder, setIsHouseholder] = useState(false);
  const [isNewlyMarried, setIsNewlyMarried] = useState(false);
  const [dependents, setDependents] = useState<Dependent[]>([]);
  const [dependentForm, setDependentForm] = useState({ name: "", age: "", income: "", isDisabled: false });

  // Steps 4-6
  const [allUploadedFiles, setAllUploadedFiles] = useState<UploadedFileInfo[]>([]);
  const [analysisResults, setAnalysisResults] = useState<OcrFileResult[]>([]);

  const totalIncome = useMemo(
    () => platformIncomes.reduce((sum, p) => sum + p.amount, 0) + otherIncome,
    [platformIncomes, otherIncome]
  );

  const filingInfo = useMemo(
    () => determineFilingType(totalIncome, isNewBusiness, isWorker),
    [totalIncome, isNewBusiness, isWorker]
  );

  const eligibleDependents = useMemo(
    () =>
      dependents.filter(
        (d) => (d.age >= 60 || d.age < 20 || d.isDisabled) && d.income <= 100
      ),
    [dependents]
  );

  // 인적공제 합계 (원 단위, 소득세법 제50조·제51조)
  const deductionSummary = useMemo(() => {
    let total = 1_500_000; // 본인 기본공제
    if (isDisabled) total += 2_000_000; // 장애인 추가공제
    if (hasSpouse) total += 1_500_000; // 배우자 기본공제
    if (isNewlyMarried) total += 500_000; // 혼인세액공제 (조세특례제한법 제93조의3)
    total += eligibleDependents.length * 1_500_000; // 부양가족 기본공제
    // 장애인 부양가족 추가공제 200만원 (소득세법 제51조 제1항 제2호)
    total += eligibleDependents.filter((d) => d.isDisabled).length * 2_000_000;
    return total;
  }, [isDisabled, hasSpouse, isNewlyMarried, eligibleDependents]);

  // Load user + session
  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(async ({ data }) => {
      const uid = data.user?.id ?? null;
      setUserId(uid);
      if (!uid) return;

      const { data: session } = await supabase
        .from("filing_sessions")
        .select("*")
        .eq("user_id", uid)
        .eq("year", 2025)
        .maybeSingle();

      if (session) {
        setSessionId(session.id);
        if (isResume) {
          restoreSession(session.form_data);
          setStep(session.status === "completed" ? 6 : session.current_step);
        }
      }
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function restoreSession(data: Record<string, unknown>) {
    if (data.selectedPlatforms) setSelectedPlatforms(data.selectedPlatforms as string[]);
    if (data.selectedTheme) setSelectedTheme(data.selectedTheme as string);
    if (data.isWorker !== undefined) setIsWorker(data.isWorker as boolean);
    if (data.hasBusiness !== undefined) setHasBusiness(data.hasBusiness as boolean);
    if (data.isNewBusiness !== undefined) setIsNewBusiness(data.isNewBusiness as boolean);
    if (data.activityName) setActivityName(data.activityName as string);
    if (data.contactEmail) setContactEmail(data.contactEmail as string);
    if (data.businessType) setBusinessType(data.businessType as BusinessType);
    if (data.businessNumber) setBusinessNumber(data.businessNumber as string);
    if (data.revenueType) setRevenueType(data.revenueType as string);
    if (data.platformIncomes) setPlatformIncomes(data.platformIncomes as PlatformIncome[]);
    if (data.otherIncome) setOtherIncome(data.otherIncome as number);
    if (data.isDisabled !== undefined) setIsDisabled(data.isDisabled as boolean);
    if (data.hasSpouse !== undefined) setHasSpouse(data.hasSpouse as boolean);
    if (data.isHouseholder !== undefined) setIsHouseholder(data.isHouseholder as boolean);
    if (data.isNewlyMarried !== undefined) setIsNewlyMarried(data.isNewlyMarried as boolean);
    if (data.dependents) setDependents(data.dependents as Dependent[]);
  }

  const saveSession = useCallback(
    (nextStep: number, status: "in_progress" | "completed" = "in_progress") => {
      if (!userId) return Promise.resolve();
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);

      const supabase = createClient();
      const incomeManwon = Math.round(totalIncome / 10000);
      const taxCalc = calculateTax(incomeManwon);
      const formData = {
        selectedPlatforms,
        selectedTheme,
        isWorker,
        hasBusiness,
        isNewBusiness,
        activityName,
        contactEmail,
        businessType,
        businessNumber,
        revenueType,
        platformIncomes,
        otherIncome,
        isDisabled,
        hasSpouse,
        isHouseholder,
        isNewlyMarried,
        dependents,
        income: totalIncome,
        incomeManwon,
        filingType: filingInfo.type,
        estimatedTax: taxCalc.estimatedTax,
      };
      const payload = {
        user_id: userId,
        year: 2025,
        status,
        current_step: nextStep,
        form_data: formData,
        updated_at: new Date().toISOString(),
      };

      const doSave = async () => {
        if (sessionId) {
          await supabase.from("filing_sessions").update(payload).eq("id", sessionId);
        } else {
          const { data } = await supabase
            .from("filing_sessions")
            .insert(payload)
            .select("id")
            .single();
          if (data?.id) setSessionId(data.id);
        }
      };

      // completed 상태는 즉시 저장 (debounce 없이)
      if (status === "completed") {
        return doSave();
      }

      return new Promise<void>((resolve) => {
        saveTimeoutRef.current = setTimeout(() => { doSave().then(resolve); }, 500);
      });
    },
    [
      userId, sessionId, selectedPlatforms, selectedTheme, isWorker,
      hasBusiness, isNewBusiness, activityName, contactEmail, businessType,
      businessNumber, revenueType, platformIncomes, otherIncome,
      isDisabled, hasSpouse, isHouseholder, isNewlyMarried, dependents,
      totalIncome, filingInfo.type,
    ]
  );

  const [stepError, setStepError] = useState("");
  const [done, setDone] = useState(false);
  const [surveyDone, setSurveyDone] = useState(false);
  const [surveyRating, setSurveyRating] = useState<"good" | "bad" | null>(null);
  const [surveyText, setSurveyText] = useState("");
  const [surveySubmitted, setSurveySubmitted] = useState(false);
  const [analysisComplete, setAnalysisComplete] = useState(false);
  const [showBasicInfo, setShowBasicInfo] = useState(false);
  const [adsenseRevenue, setAdsenseRevenue] = useState<number | null>(null);
  const [adsenseError, setAdsenseError] = useState("");

  const handleAdsenseConnect = () => {
    setAdsenseError("");
    const popup = window.open(
      "/api/adsense/connect",
      "adsense_connect",
      "width=600,height=700,left=100,top=100"
    );
    if (!popup) {
      setAdsenseError("팝업이 차단되었어요. 브라우저에서 팝업을 허용해 주세요.");
      return;
    }
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type !== "adsense_result") return;
      window.removeEventListener("message", onMessage);
      const revenue = event.data.revenue as number | null;
      if (revenue !== null && revenue >= 0) {
        setAdsenseRevenue(revenue);
        setPlatformIncomes((curr) =>
          curr.map((pi) => (pi.platform === "유튜브" ? { ...pi, amount: revenue } : pi))
        );
      } else {
        const errMap: Record<string, string> = {
          cancelled: "연동을 취소했어요.",
          not_configured: "서비스 설정이 필요해요. 관리자에게 문의해 주세요.",
          no_account: "연결된 애드센스 계정이 없어요.",
          report_failed: "수익 조회에 실패했어요. 다시 시도해 주세요.",
        };
        setAdsenseError(errMap[event.data.error] ?? "연동에 실패했어요. 다시 시도해 주세요.");
      }
    };
    window.addEventListener("message", onMessage);
  };

  const validate = (): boolean => {
    if (step === 1 && selectedPlatforms.length === 0) {
      setStepError("활동 채널을 하나 이상 선택해 주세요.");
      return false;
    }
    if (step === 2 && totalIncome === 0) {
      setStepError("수입금액을 입력해 주세요.");
      return false;
    }
    setStepError("");
    return true;
  };

  const scrollTop = () => window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });

  const goNext = async () => {
    if (!validate()) return;
    if (step === 6) {
      await saveSession(6, "completed");
      setDone(true);
      scrollTop();
      return;
    }
    const next = Math.min(6, step + 1);
    setStep(next);
    saveSession(next, "in_progress");
    scrollTop();
  };

  const goPrev = () => {
    setStepError("");
    setStep((c) => Math.max(1, c - 1));
    scrollTop();
  };

  const togglePlatform = (platform: string) => {
    setSelectedPlatforms((curr) => {
      const next = curr.includes(platform)
        ? curr.filter((p) => p !== platform)
        : [...curr, platform];
      setPlatformIncomes((prev) => {
        const kept = prev.filter((pi) => next.includes(pi.platform));
        const added = next
          .filter((p) => !prev.some((pi) => pi.platform === p))
          .map((p) => ({ platform: p, amount: 0 }));
        return [...kept, ...added];
      });
      return next;
    });
  };

  const handleFileUploaded = (info: UploadedFileInfo) => {
    setAllUploadedFiles((prev) => [...prev, info]);
    setAnalysisComplete(false);
  };
  const handleFileDeleted = (path: string) => {
    setAllUploadedFiles((prev) => prev.filter((f) => f.path !== path));
    setAnalysisComplete(false);
  };

  const addDependent = () => {
    const name = dependentForm.name.trim();
    const age = Number(dependentForm.age);
    const inc = Number(dependentForm.income);
    if (!name || Number.isNaN(age) || Number.isNaN(inc)) return;
    setDependents((curr) => [...curr, { name, age, income: inc, isDisabled: dependentForm.isDisabled }]);
    setDependentForm({ name: "", age: "", income: "", isDisabled: false });
  };

  const filteredUploadCategories = UPLOAD_LIBRARY.filter((cat) =>
    cat.platforms.some((p) => selectedPlatforms.includes(p))
  );

  const submitSurvey = (rating: "good" | "bad" | null) => {
    setSurveyRating(rating);
    setSurveySubmitted(true);
    // fire-and-forget: 저장 실패해도 UX 차단하지 않음
    if (userId) {
      const supabase = createClient();
      supabase.from("survey_feedback").insert({
        user_id: userId,
        rating,
        feedback_text: surveyText.trim() || null,
      });
    }
    setTimeout(() => setSurveyDone(true), 1800);
  };

  // 설문 화면
  if (done && !surveyDone) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-white px-5 text-center">
        {!surveySubmitted ? (
          <>
            <p className="text-3xl mb-2">🙌</p>
            <h2 className="text-2xl font-bold text-gray-950">어떠셨나요?</h2>
            <p className="mt-2 text-sm text-gray-400">크리택스 사용 경험을 솔직하게 알려주세요</p>

            <div className="mt-8 flex gap-3 w-full max-w-xs">
              <button
                type="button"
                onClick={() => submitSurvey("good")}
                className="flex-1 flex flex-col items-center gap-1 rounded-2xl border-2 border-[#32E7A9] bg-[#32E7A9] py-5 text-sm font-bold text-[#1A202C] hover:bg-[#00C57D] transition-colors"
              >
                <span className="text-2xl">😊</span>
                편해요
              </button>
              <button
                type="button"
                onClick={() => setSurveyRating("bad")}
                className={`flex-1 flex flex-col items-center gap-1 rounded-2xl border-2 py-5 text-sm font-bold transition-colors ${
                  surveyRating === "bad"
                    ? "border-gray-800 bg-gray-100 text-gray-800"
                    : "border-gray-200 text-gray-600 hover:border-gray-400"
                }`}
              >
                <span className="text-2xl">😔</span>
                불편해요
              </button>
            </div>

            <div className="mt-4 w-full max-w-xs">
              <textarea
                value={surveyText}
                onChange={(e) => setSurveyText(e.target.value)}
                placeholder="이런 점이 개선되면 좋겠어요"
                rows={3}
                className="w-full rounded-2xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-gray-400 resize-none"
              />
              {(surveyRating === "bad" || surveyText.trim()) && (
                <button
                  type="button"
                  onClick={() => submitSurvey(surveyRating)}
                  className="mt-2 w-full rounded-xl bg-gray-950 py-3 text-sm font-bold text-white"
                >
                  보내기
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setSurveyDone(true)}
              className="mt-5 text-xs text-gray-400 underline underline-offset-2"
            >
              건너뛰기
            </button>
          </>
        ) : (
          <>
            <div className="w-16 h-16 rounded-full bg-[#32E7A9] flex items-center justify-center mb-5">
              <svg className="w-8 h-8 text-[#1A202C]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-xl font-bold text-gray-950">감사합니다!</h2>
            <p className="mt-2 text-sm text-gray-500">피드백을 통해 개선할게요</p>
          </>
        )}
      </div>
    );
  }

  // 완료 화면
  if (done && surveyDone) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-white px-5 text-center">
        <div className="w-16 h-16 rounded-full bg-[#32E7A9] flex items-center justify-center mb-6">
          <svg className="w-8 h-8 text-[#1A202C]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h1 className="text-2xl font-bold text-gray-950">신고 준비 완료!</h1>
        <p className="mt-3 text-sm leading-7 text-gray-500">
          크리택스 AI가 분석한 절세 결과를 바탕으로<br />
          이제 홈택스에서 직접 신고하면 됩니다.
        </p>
        <div className="mt-8 w-full max-w-xs space-y-3">
          <a
            href="https://www.hometax.go.kr"
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center rounded-xl bg-[#32E7A9] border border-[#00C57D] py-3 text-sm font-bold text-[#1A202C]"
          >
            홈택스 바로가기
          </a>
          <button
            type="button"
            onClick={() => { setDone(false); setSurveyDone(false); setSurveySubmitted(false); setSurveyRating(null); setSurveyText(""); setStep(6); }}
            className="w-full rounded-xl border border-gray-300 py-3 text-sm font-bold text-gray-700"
          >
            결과 다시 보기
          </button>
          <button
            type="button"
            onClick={() => { router.push("/connect"); router.refresh(); }}
            className="flex w-full items-center justify-center rounded-xl bg-gray-950 py-3 text-sm font-bold text-white"
          >
            홈으로 돌아가기
          </button>
        </div>
        <p className="mt-8 text-xs text-gray-400 leading-5">
          본 서비스는 참고용이며 법적 효력이 없습니다.<br />
          정확한 신고를 위해 국세상담센터(126) 문의를 권장합니다.
        </p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="sticky top-0 z-50 flex items-center justify-between border-b border-gray-100 bg-white px-5 py-3">
        <Link
          href="/connect"
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
          </svg>
          <span className="text-xs">홈</span>
        </Link>
        <CretaxLogo size="sm" />
        <span className="text-xs text-gray-400 font-medium">{step}/6</span>
      </header>

      <main className="flex-1 px-5 py-6">
        {/* Progress */}
        <section className="mb-6">
          <div className="mb-4 grid grid-cols-6 gap-1">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => { if (n <= step) { setStepError(""); setStep(n); } }}
                disabled={n > step}
                className={`h-1.5 rounded-full transition-colors ${step >= n ? "bg-[#1A202C]" : "bg-gray-200"}`}
                aria-label={`${n}단계로 이동`}
              />
            ))}
          </div>
          <h1 className="text-2xl font-bold leading-8 text-gray-950">{FLOW_TITLES[step - 1]}</h1>
          <p className="mt-2 text-sm leading-6 text-gray-500">
            필요한 것만 묻고, 복잡한 판단은 크리택스가 먼저 정리해드릴게요.
          </p>
        </section>

        {/* ── Step 1: 채널·상황 확인 ─────────────────────────────────────── */}
        {step === 1 && (
          <section className="space-y-5">
            <Panel title="어디에서 활동하고 계세요?">
              <PillChoiceGroup items={PLATFORMS} values={selectedPlatforms} onToggle={togglePlatform} />
              <p className="mt-3 text-xs text-gray-500">여러 채널을 운영 중이면 모두 선택하세요.</p>
            </Panel>

            {selectedPlatforms.length > 0 && (
              <section className="rounded-2xl border border-gray-100 p-5">
                <button
                  type="button"
                  onClick={() => setShowBasicInfo((v) => !v)}
                  className="flex w-full items-center justify-between"
                >
                  <div>
                    <h2 className="text-base font-bold text-gray-800 text-left">기본 정보 입력 <span className="text-gray-400 font-normal text-sm">(선택)</span></h2>
                    {!showBasicInfo && <p className="text-xs text-gray-400 mt-0.5 text-left">채널명·사업자 정보로 더 정확한 결과를 받아볼 수 있어요</p>}
                  </div>
                  <svg className={`w-5 h-5 text-gray-400 flex-shrink-0 transition-transform ${showBasicInfo ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {showBasicInfo && (
                  <div className="mt-4 space-y-4">
                    <label className="block">
                      <span className="text-sm font-semibold text-gray-700">활동명 (채널명 또는 닉네임)</span>
                      <input
                        value={activityName}
                        onChange={(e) => setActivityName(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-3 text-sm outline-none focus:border-gray-950"
                        placeholder="예: 크리택스TV, @cretax"
                      />
                    </label>

                    <label className="block">
                      <span className="text-sm font-semibold text-gray-700">대표 이메일</span>
                      <input
                        type="email"
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-3 text-sm outline-none focus:border-gray-950"
                        placeholder="you@example.com"
                      />
                    </label>

                    <div>
                      <span className="text-sm font-semibold text-gray-700">사업자 유형</span>
                      <div className="mt-1.5 flex flex-wrap gap-2">
                        {BUSINESS_TYPES.map((type) => (
                          <button
                            key={type}
                            type="button"
                            onClick={() => {
                              setBusinessType(type);
                              setHasBusiness(type !== "개인(프리랜서)");
                            }}
                            className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                              businessType === type
                                ? "border-[#1A202C] bg-[#1A202C] text-white"
                                : "border-gray-200 bg-white text-gray-700 hover:border-gray-400"
                            }`}
                          >
                            {type}
                          </button>
                        ))}
                      </div>
                    </div>

                    {(businessType === "개인사업자" || businessType === "법인사업자") && (
                      <label className="block">
                        <span className="text-sm font-semibold text-gray-700">사업자 등록번호</span>
                        <input
                          value={businessNumber}
                          onChange={(e) => setBusinessNumber(e.target.value)}
                          className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-3 text-sm outline-none focus:border-gray-950"
                          placeholder="000-00-00000"
                        />
                      </label>
                    )}

                    <label className="block">
                      <span className="text-sm font-semibold text-gray-700">주요 수익 유형</span>
                      <select
                        value={revenueType}
                        onChange={(e) => setRevenueType(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-3 text-sm outline-none focus:border-gray-950 bg-white appearance-none"
                      >
                        <option value="">선택하세요</option>
                        {REVENUE_TYPES.map((t) => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                )}
              </section>
            )}

            {/* AdSense 자동 연동 — 유튜브 선택 시 표시 */}
            {selectedPlatforms.includes("유튜브") && (
              <section className="rounded-2xl border border-gray-100 bg-gray-50 p-5 opacity-60">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-bold text-gray-800">구글 애드센스 수익 자동 연동</h2>
                      <span className="text-[10px] font-bold text-gray-500 bg-gray-200 px-2 py-0.5 rounded-full">준비 중</span>
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">곧 출시 예정이에요. 지금은 수입 입력 단계에서 직접 입력해주세요.</p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled
                  className="mt-3 inline-flex items-center gap-2 rounded-xl bg-gray-300 px-4 py-2.5 text-sm font-bold text-gray-500 cursor-not-allowed"
                >
                  애드센스 연동하기
                </button>
              </section>
            )}

            <Panel title="현재 상황을 알려주세요">
              <div className="space-y-2">
                <ToggleRow label="직장(근로소득)도 있어요" value={isWorker} onChange={setIsWorker} />
                <ToggleRow label="사업자 등록이 있어요" value={hasBusiness} onChange={setHasBusiness} />
                {!hasBusiness && (
                  <div className="ml-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-800 leading-5">
                    등록 없이도 신고는 가능해요. 단, 사업자 등록을 하면 <strong>노란우산공제(연 최대 600만원 소득공제)</strong> 가입 자격이 생기고, 장비 구입 시 부가세 환급도 받을 수 있어요.
                    <a
                      href="https://www.hometax.go.kr"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block mt-1 font-semibold underline underline-offset-2"
                    >
                      홈택스에서 무료 등록 →
                    </a>
                  </div>
                )}
                <ToggleRow
                  label="올해 처음 신고해요 (신규사업자)"
                  value={isNewBusiness}
                  onChange={setIsNewBusiness}
                />
              </div>
              <div className="mt-3 rounded-xl bg-gray-50 p-3 text-xs text-gray-600 leading-5">
                신규사업자이거나 전년도 수입이 4,800만원 미만이면 <strong>단순경비율(64.1%)</strong>을 적용할 수 있어요.
              </div>
            </Panel>
          </section>
        )}

        {/* ── Step 2: 수입 입력 ──────────────────────────────────────────── */}
        {step === 2 && (
          <section className="space-y-5">
            <Panel title="채널별 2025년 수입을 입력해주세요">
              {selectedPlatforms.length === 0 ? (
                <p className="text-sm text-gray-500">1단계에서 채널을 먼저 선택해주세요.</p>
              ) : (
                <div className="space-y-3">
                  {platformIncomes.map((pi, idx) => {
                    const isYoutubeAutoFilled = pi.platform === "유튜브" && adsenseRevenue !== null && pi.amount === adsenseRevenue;
                    return (
                      <label key={pi.platform} className="block">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-gray-700">{pi.platform} 수입</span>
                          {isYoutubeAutoFilled && (
                            <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                              애드센스 자동입력
                            </span>
                          )}
                        </div>
                        <div className="relative mt-1.5">
                          <input
                            type="number"
                            min={0}
                            value={pi.amount || ""}
                            onChange={(e) => {
                              const val = Number(e.target.value) || 0;
                              setPlatformIncomes((curr) => {
                                const next = [...curr];
                                next[idx] = { ...next[idx], amount: val };
                                return next;
                              });
                              if (pi.platform === "유튜브") setAdsenseRevenue(null);
                            }}
                            className={`w-full rounded-lg border px-3 py-3 pr-10 text-sm outline-none focus:border-gray-950 ${isYoutubeAutoFilled ? "border-emerald-300 bg-emerald-50/30" : "border-gray-300"}`}
                            placeholder="예: 36000000"
                          />
                          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">원</span>
                        </div>
                        {pi.amount > 0 && (
                          <p className="mt-1 text-xs text-gray-400">{formatWon(pi.amount)}</p>
                        )}
                        {isYoutubeAutoFilled && (
                          <p className="mt-1 text-[11px] text-emerald-600">
                            수정하면 자동입력이 해제됩니다.
                          </p>
                        )}
                      </label>
                    );
                  })}
                  {isWorker && (
                    <label className="block">
                      <span className="text-sm font-semibold text-gray-700">기타 수입 / 근로외 소득</span>
                      <div className="relative mt-1.5">
                        <input
                          type="number"
                          min={0}
                          value={otherIncome || ""}
                          onChange={(e) => setOtherIncome(Number(e.target.value) || 0)}
                          className="w-full rounded-lg border border-gray-300 px-3 py-3 pr-10 text-sm outline-none focus:border-gray-950"
                          placeholder="예: 0"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">원</span>
                      </div>
                    </label>
                  )}
                </div>
              )}
            </Panel>

            {totalIncome > 0 && (
              <Panel title="신고 유형 자동 판단">
                <div className="rounded-xl bg-[#1A202C] p-4 text-white">
                  <p className="text-xs font-semibold text-gray-400">연 수입 합계</p>
                  <p className="mt-1 text-2xl font-bold">{formatWon(totalIncome)}</p>
                  <div className="mt-3 border-t border-gray-700 pt-3">
                    <p className="text-xs font-bold text-[#32E7A9]">{filingInfo.type}</p>
                    <p className="mt-1 text-xs text-gray-300 leading-5">{filingInfo.reason}</p>
                    {filingInfo.rate && (
                      <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#32E7A9] px-2.5 py-0.5">
                        <span className="text-xs font-bold text-[#1A202C]">경비율 {filingInfo.rate}%</span>
                      </div>
                    )}
                  </div>
                </div>
                {totalIncome >= 48_000_000 && (
                  <div className="mt-3 rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800 leading-5">
                    <strong>간편장부 vs 기준경비율 비교 TIP</strong><br />
                    실제 지출 증빙이 충분하면 간편장부가 유리할 수 있어요. 증빙 자료를 4단계에서 업로드하면 크리택스가 비교해드려요.
                  </div>
                )}
              </Panel>
            )}
          </section>
        )}

        {/* ── Step 3: 인적공제 ───────────────────────────────────────────── */}
        {step === 3 && (
          <section className="space-y-5">
            <Panel title="본인 공제 항목">
              <div className="space-y-2">
                <ToggleRow label="장애인 공제 (본인)" value={isDisabled} onChange={setIsDisabled} />
                <ToggleRow label="세대주 여부" value={isHouseholder} onChange={setIsHouseholder} />
                <ToggleRow
                  label="2025년 혼인신고를 했어요"
                  value={isNewlyMarried}
                  onChange={setIsNewlyMarried}
                />
                {isNewlyMarried && (
                  <div className="rounded-xl bg-[#32E7A9]/20 border border-[#32E7A9] p-3 text-xs text-gray-700 leading-5">
                    혼인세액공제 <strong>50만원</strong>이 적용돼요 (2025년 신설, 생애 1회).
                  </div>
                )}
              </div>
            </Panel>

            <Panel title="배우자 공제">
              <ToggleRow
                label="배우자가 있어요 (연 소득 100만원 이하)"
                value={hasSpouse}
                onChange={setHasSpouse}
              />
              {hasSpouse && (
                <p className="mt-2 text-xs text-gray-500">배우자 기본공제 150만원이 적용돼요.</p>
              )}
            </Panel>

            <Panel title="부양가족 공제">
              <p className="mb-3 text-sm text-gray-600 leading-6">
                만 20세 이하 자녀, 만 60세 이상 부모·조부모 (연 소득 100만원 이하)를 입력하세요.
              </p>
              <div className="rounded-xl bg-gray-50 p-3 space-y-2">
                <input
                  value={dependentForm.name}
                  onChange={(e) => setDependentForm((c) => ({ ...c, name: e.target.value }))}
                  className="w-full rounded-lg border border-gray-300 px-3 py-3 text-sm outline-none focus:border-gray-950"
                  placeholder="이름"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    value={dependentForm.age}
                    onChange={(e) => setDependentForm((c) => ({ ...c, age: e.target.value }))}
                    className="rounded-lg border border-gray-300 px-3 py-3 text-sm outline-none focus:border-gray-950"
                    placeholder="나이"
                  />
                  <input
                    type="number"
                    value={dependentForm.income}
                    onChange={(e) => setDependentForm((c) => ({ ...c, income: e.target.value }))}
                    className="rounded-lg border border-gray-300 px-3 py-3 text-sm outline-none focus:border-gray-950"
                    placeholder="연 소득(만원)"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setDependentForm((c) => ({ ...c, isDisabled: !c.isDisabled }))}
                  className={`w-full rounded-lg border px-3 py-2 text-sm text-left ${
                    dependentForm.isDisabled
                      ? "border-[#1A202C] bg-[#1A202C] text-white"
                      : "border-gray-300 text-gray-600"
                  }`}
                >
                  장애인 여부: {dependentForm.isDisabled ? "해당" : "해당 없음"}
                </button>
                <button
                  type="button"
                  onClick={addDependent}
                  className="w-full rounded-lg bg-[#32E7A9] border border-[#00C57D] px-3 py-3 text-sm font-bold text-[#1A202C]"
                >
                  부양가족 추가
                </button>
              </div>

              {dependents.length > 0 && (
                <div className="mt-4 divide-y divide-gray-100">
                  {dependents.map((d, idx) => {
                    const eligible =
                      (d.age >= 60 || d.age < 20 || d.isDisabled) && d.income <= 100;
                    return (
                      <div key={`${d.name}-${idx}`} className="flex items-center justify-between py-3">
                        <div>
                          <p className="text-sm font-bold text-gray-900">{d.name}</p>
                          <p className="text-xs text-gray-500">
                            만 {d.age}세 · 연 소득 {d.income}만원
                            {d.isDisabled ? " · 장애인" : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-sm font-bold ${
                              eligible ? "text-green-700" : "text-red-600"
                            }`}
                          >
                            {eligible ? "공제 가능" : "공제 제외"}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setDependents((curr) => curr.filter((_, i) => i !== idx))
                            }
                            className="text-gray-400 hover:text-gray-700"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Panel>

            <div className="rounded-xl bg-[#1A202C] p-4 text-white">
              <p className="text-xs font-semibold text-gray-400">예상 인적공제 합계</p>
              <p className="mt-1 text-2xl font-bold">{formatWon(deductionSummary)}</p>
              <p className="mt-1 text-xs text-gray-400 leading-5">
                본인 150만 {isDisabled ? "+ 장애인 200만 " : ""}
                {hasSpouse ? "+ 배우자 150만 " : ""}
                {isNewlyMarried ? "+ 혼인세액 50만 " : ""}
                {eligibleDependents.length > 0
                  ? `+ 부양가족 ${eligibleDependents.length}명`
                  : ""}
              </p>
            </div>
          </section>
        )}

        {/* ── Step 4: 증빙 자료 업로드 ──────────────────────────────────── */}
        {step === 4 && (
          <section className="space-y-4">
            <Panel title="채널별 증빙 자료를 올려주세요">
              {selectedPlatforms.length === 0 ? (
                <p className="text-sm text-gray-500">1단계에서 활동 채널을 먼저 선택해 주세요.</p>
              ) : !userId ? (
                <p className="text-sm text-gray-500">로그인 정보를 확인하는 중…</p>
              ) : (
                <>
                  <p className="mb-4 text-sm leading-6 text-gray-600">
                    선택한 채널: <span className="font-semibold">{selectedPlatforms.join(", ")}</span>
                    <br />
                    JPG · PNG · PDF (최대 10MB)
                  </p>
                  <div className="space-y-4">
                    {filteredUploadCategories.map((cat) => (
                      <div key={cat.group} className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                        <p className="mb-3 text-sm font-bold text-gray-900">{cat.group}</p>
                        <div className="space-y-2">
                          {cat.items.map((item) => (
                            <ReceiptUpload
                              key={item}
                              label={item}
                              userId={userId}
                              category={cat.group}
                              onUpload={handleFileUploaded}
                              onDelete={handleFileDeleted}
                            />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </Panel>
          </section>
        )}

        {/* ── Step 5: AI 분석 ────────────────────────────────────────────── */}
        {step === 5 && (
          <section>
            <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mx-auto">
                <svg className="w-6 h-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
              </div>
              <div>
                <div className="flex items-center justify-center gap-2 mb-1">
                  <p className="text-sm font-bold text-gray-800">AI 증빙 분석</p>
                  <span className="text-[10px] font-bold text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">준비 중</span>
                </div>
                <p className="text-xs text-gray-400 leading-5">
                  업로드한 영수증·정산서를 AI가 자동으로 읽어<br />경비를 분류해주는 기능을 준비하고 있어요.
                </p>
              </div>
              <p className="text-xs text-gray-400">아래 다음 버튼을 눌러 결과 화면으로 이동하세요.</p>
            </div>
          </section>
        )}

        {/* ── Step 6: 신고 결과 ──────────────────────────────────────────── */}
        {step === 6 && (
          <section>
            <FilingResult
              income={Math.round(totalIncome / 10000)}
              platforms={selectedPlatforms}
              isWorker={isWorker}
              ocrResults={analysisResults}
              platformIncomes={platformIncomes}
              uploadedFiles={allUploadedFiles}
            />
          </section>
        )}

        {/* ── Step error ─────────────────────────────────────────────────── */}
        {stepError && (
          <p className="mt-4 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm font-semibold text-red-700">
            {stepError}
          </p>
        )}

        {/* ── Navigation ────────────────────────────────────────────────── */}
        <div className="mt-6 flex gap-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={goPrev}
              className="flex-1 rounded-xl border border-gray-300 px-4 py-3 text-sm font-bold text-gray-800"
            >
              이전
            </button>
          ) : (
            <Link
              href="/connect"
              className="flex-1 rounded-xl border border-gray-300 px-4 py-3 text-center text-sm font-bold text-gray-800"
            >
              홈으로
            </Link>
          )}
          <button
            type="button"
            onClick={goNext}
            disabled={step === 5 && allUploadedFiles.length > 0 && !analysisComplete}
            className={`flex-1 rounded-xl bg-[#32E7A9] border border-[#00C57D] px-4 py-3 text-sm font-bold text-[#1A202C] transition-opacity ${step === 5 && allUploadedFiles.length > 0 && !analysisComplete ? "opacity-40 cursor-not-allowed" : ""}`}
          >
            {step === 5 && allUploadedFiles.length > 0 && !analysisComplete ? "분석 중…" : step === 6 ? "완료" : "다음"}
          </button>
        </div>
      </main>

      <Disclaimer />
    </div>
  );
}

// ─── UI helpers ───────────────────────────────────────────────────────────────

function PillChoiceGroup({
  items,
  values,
  onToggle,
}: {
  items: string[];
  values: string[];
  onToggle: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item) => {
        const selected = values.includes(item);
        return (
          <button
            key={item}
            type="button"
            onClick={() => onToggle(item)}
            className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
              selected
                ? "border-[#1A202C] bg-[#1A202C] text-white"
                : "border-gray-200 bg-white text-gray-700 hover:border-gray-400"
            }`}
          >
            {item}
          </button>
        );
      })}
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-gray-100 p-5">
      <h2 className="text-xl font-bold leading-7 text-gray-950">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function ChoiceGrid({
  items,
  value,
  onChange,
}: {
  items: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {items.map((item) => (
        <button
          key={item}
          type="button"
          onClick={() => onChange(item)}
          className={`rounded-xl border px-3 py-3 text-sm font-bold ${
            value === item
              ? "border-[#1A202C] bg-[#1A202C] text-white"
              : "border-gray-200 text-gray-700"
          }`}
        >
          {item}
        </button>
      ))}
    </div>
  );
}

function MultiChoiceGrid({
  items,
  values,
  onToggle,
}: {
  items: string[];
  values: string[];
  onToggle: (v: string) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {items.map((item) => {
        const selected = values.includes(item);
        return (
          <button
            key={item}
            type="button"
            onClick={() => onToggle(item)}
            className={`rounded-xl border px-3 py-3 text-sm font-bold ${
              selected
                ? "border-[#1A202C] bg-[#1A202C] text-white"
                : "border-gray-200 text-gray-700"
            }`}
          >
            {item}
          </button>
        );
      })}
    </div>
  );
}

function ToggleRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!value)}
      className="flex w-full items-center justify-between rounded-xl border border-gray-100 px-3 py-3 text-sm"
    >
      <span className="font-semibold text-gray-800">{label}</span>
      <span
        className={`rounded-full px-3 py-1 text-xs font-bold ${
          value ? "bg-[#32E7A9] text-[#1A202C]" : "bg-gray-100 text-gray-500"
        }`}
      >
        {value ? "예" : "아니오"}
      </span>
    </button>
  );
}
