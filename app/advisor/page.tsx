"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import Disclaimer from "@/components/Disclaimer";
import { useDiagnoseStore } from "@/store/diagnoseStore";
import type { AdvisorAnswer } from "@/lib/taxKnowledge";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  answer?: AdvisorAnswer;
}

const SAMPLE_QUESTIONS = [
  "프리랜서인데 카메라와 편집 PC를 경비로 넣을 수 있나요?",
  "유튜브 애드센스 수익이 있는데 W-8BEN과 외국납부세액공제를 확인해야 하나요?",
  "홈택스에서 종합소득세 신고 전에 어떤 자료를 먼저 봐야 하나요?",
];

const TOPIC_LABEL: Record<AdvisorAnswer["intent"], string> = {
  filing: "신고 대상",
  expense: "경비",
  deduction: "소득공제",
  credit: "세액공제",
  vat: "부가세",
  hometax: "홈택스",
  risk: "운영 리스크",
  privacy: "개인정보",
};

export default function AdvisorPage() {
  const { annualIncome, bizType, incomeTypes } = useDiagnoseStore();
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [question, setQuestion] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content:
        "소득 유형, 경비, 공제, 홈택스 절차를 근거 기반으로 점검합니다. 최종 신고 판단이 아니라 신고 전 확인 항목을 정리합니다.",
    },
  ]);

  const profile = useMemo(
    () => ({
      incomeType: incomeTypes.join(", "),
      annualIncome,
      hasBusinessRegistration:
        bizType === "unknown" || bizType === null ? null : bizType !== "unregistered",
      hasEvidence: null,
    }),
    [annualIncome, bizType, incomeTypes]
  );

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setAuthReady(true);
      return;
    }

    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
      setAuthReady(true);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  if (!authReady) {
    return (
      <div className="flex min-h-screen flex-col bg-white">
        <main className="flex flex-1 items-center justify-center px-5">
          <p className="text-sm text-gray-500">로그인 상태를 확인하는 중입니다.</p>
        </main>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col bg-white">
        <header className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <Link href="/" className="text-lg font-bold text-gray-950">
            크리택스
          </Link>
          <Link href="/" className="text-sm font-medium text-gray-500 hover:text-gray-950">
            홈
          </Link>
        </header>
        <main className="flex flex-1 flex-col justify-center px-5 py-10">
          <div className="mx-auto w-full max-w-sm rounded-lg border border-gray-200 p-5">
            <h1 className="text-xl font-bold text-gray-950">로그인이 필요합니다</h1>
            <p className="mt-2 text-sm leading-6 text-gray-600">
              상담 기록과 신고 전 점검 내용을 계정 기준으로 관리하려면 Supabase 로그인이 필요합니다.
            </p>
            <Link
              href="/login?next=/advisor"
              className="mt-5 flex w-full items-center justify-center rounded-lg bg-gray-950 px-4 py-3 text-sm font-semibold text-white"
            >
              로그인하기
            </Link>
          </div>
        </main>
        <Disclaimer />
      </div>
    );
  }

  const askAdvisor = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;

    setMessages((prev) => [...prev, { role: "user", content: trimmed }]);
    setQuestion("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: trimmed, profile }),
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "답변을 생성하지 못했습니다.");
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.answer.conclusion,
          answer: data.answer,
        },
      ]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            error instanceof Error
              ? error.message
              : "상담 답변을 생성하지 못했습니다.",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    askAdvisor(question);
  };

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="sticky top-0 z-50 flex items-center justify-between border-b border-gray-200 bg-white px-5 py-4">
        <Link href="/" className="text-lg font-bold text-gray-950">
          크리택스
        </Link>
        <Link href="/result" className="text-sm font-medium text-gray-500 hover:text-gray-950">
          점검 결과
        </Link>
      </header>

      <main className="flex-1 px-5 py-6">
        <section className="mb-6">
          <p className="text-sm font-semibold text-gray-500">신고 보조 AI</p>
          <h1 className="mt-1 text-2xl font-bold text-gray-950">
            근거 기반 세무 상담 보조
          </h1>
          <p className="mt-2 text-sm leading-6 text-gray-600">
            RAG 검색, 룰엔진, 계산기 흐름을 분리해 답변합니다. 세액 확정이나 신고 대행이
            아니라 확인할 근거와 다음 행동을 정리합니다.
          </p>
        </section>

        <section className="mb-5 grid gap-3 border-y border-gray-200 py-4">
          <div className="grid grid-cols-3 gap-2 text-sm">
            <div>
              <p className="text-xs text-gray-400">사용자</p>
              <p className="mt-1 truncate font-semibold text-gray-900">{user.user_metadata?.name || user.email}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400">연 수입</p>
              <p className="mt-1 font-semibold text-gray-900 tabular-nums">
                {annualIncome.toLocaleString()}만 원
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-400">사업자</p>
              <p className="mt-1 font-semibold text-gray-900">
                {bizType === "unknown" || !bizType ? "확인 필요" : bizType}
              </p>
            </div>
          </div>
        </section>

        <section className="space-y-3">
          {messages.map((message, index) => (
            <article
              key={`${message.role}-${index}`}
              className={`rounded-lg border p-4 ${
                message.role === "user"
                  ? "border-gray-900 bg-gray-50"
                  : "border-gray-200 bg-white"
              }`}
            >
              <p className="mb-2 text-xs font-semibold text-gray-400">
                {message.role === "user" ? "질문" : "답변"}
              </p>
              <p className="text-sm leading-6 text-gray-800">{message.content}</p>

              {message.answer && <AnswerDetails answer={message.answer} />}
            </article>
          ))}
        </section>

        <section className="mt-5">
          <div className="mb-3 flex flex-wrap gap-2">
            {SAMPLE_QUESTIONS.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => askAdvisor(sample)}
                className="rounded-lg border border-gray-200 px-3 py-2 text-left text-xs leading-5 text-gray-600 hover:border-gray-950 hover:text-gray-950"
              >
                {sample}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="rounded-lg border border-gray-200 p-3">
            <label className="block">
              <span className="text-xs font-semibold text-gray-500">질문 입력</span>
              <textarea
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                className="mt-2 min-h-[96px] w-full resize-none rounded-lg border border-gray-300 px-3 py-3 text-sm leading-6 outline-none focus:border-gray-950"
                placeholder="예: 프리랜서 장비 구입비를 필요경비로 넣어도 되나요?"
              />
            </label>
            <button
              type="submit"
              disabled={isLoading}
              className="mt-3 w-full rounded-lg bg-gray-950 px-4 py-3 text-sm font-semibold text-white disabled:bg-gray-300"
            >
              {isLoading ? "근거 검색 중" : "근거 기반 답변 생성"}
            </button>
          </form>
        </section>

        <section className="mt-6 rounded-lg border border-gray-200 p-4">
          <h2 className="text-base font-bold text-gray-950">지식베이스 운영 상태</h2>
          <div className="mt-4 space-y-3 text-sm text-gray-700">
            <div className="flex justify-between gap-4">
              <span>공식 문서 저장소</span>
              <span className="font-semibold">국세청·홈택스 우선</span>
            </div>
            <div className="flex justify-between gap-4">
              <span>검색 구조</span>
              <span className="font-semibold">키워드 + 의미 점수 + 최신성</span>
            </div>
            <div className="flex justify-between gap-4">
              <span>답변 제어</span>
              <span className="font-semibold">근거 없으면 확인 필요</span>
            </div>
            <div className="flex justify-between gap-4">
              <span>민감정보</span>
              <span className="font-semibold">주민번호·계좌 패턴 마스킹</span>
            </div>
          </div>
        </section>
      </main>

      <Disclaimer />
    </div>
  );
}

function AnswerDetails({ answer }: { answer: AdvisorAnswer }) {
  return (
    <div className="mt-4 space-y-4 border-t border-gray-200 pt-4">
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <p className="text-xs text-gray-400">분류</p>
          <p className="mt-1 font-semibold text-gray-900">{TOPIC_LABEL[answer.intent]}</p>
        </div>
        <div>
          <p className="text-xs text-gray-400">신뢰도</p>
          <p className="mt-1 font-semibold text-gray-900">{answer.confidence}</p>
        </div>
      </div>

      <DetailBlock title="룰엔진 1차 판정">
        {answer.ruleChecks.map((check) => (
          <li key={check.id}>
            <span className="font-semibold text-gray-900">{check.label}</span>
            <span className="text-gray-600">: {check.reason}</span>
            <span className="text-gray-400"> ({check.lawRef})</span>
          </li>
        ))}
      </DetailBlock>

      <DetailBlock title="가능성 있는 공제·경비 항목">
        {answer.possibleItems.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </DetailBlock>

      <DetailBlock title="확인해야 할 입력·증빙">
        {answer.requiredEvidence.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </DetailBlock>

      <DetailBlock title="홈택스에서 할 일">
        {answer.hometaxActions.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </DetailBlock>

      <DetailBlock title="불확실한 부분">
        {answer.uncertainties.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </DetailBlock>

      <div>
        <h3 className="text-sm font-bold text-gray-950">근거 문서</h3>
        <div className="mt-2 divide-y divide-gray-200 border-y border-gray-200">
          {answer.sources.map((source) => (
            <div key={source.id} className="py-3">
              <p className="text-sm font-semibold text-gray-900">{source.title}</p>
              <p className="mt-1 text-xs leading-5 text-gray-500">
                {source.source} · {source.lawRef} · 최신 반영일 {source.updatedAt}
              </p>
            </div>
          ))}
        </div>
      </div>

      <p className="rounded-lg bg-gray-50 p-3 text-xs leading-5 text-gray-500">
        {answer.disclaimer}
      </p>
    </div>
  );
}

function DetailBlock({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h3 className="text-sm font-bold text-gray-950">{title}</h3>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-gray-700">
        {children}
      </ul>
    </div>
  );
}
