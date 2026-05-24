"use client";

import { useState, useEffect, useRef, ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ChevronDown } from "lucide-react";
import CretaxLogo from "@/components/CretaxLogo";
import Disclaimer from "@/components/Disclaimer";

function Reveal({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { el.classList.add("visible"); observer.disconnect(); } },
      { threshold: 0.12 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={ref} className={`reveal ${className}`} style={delay ? { transitionDelay: `${delay}ms` } : undefined}>
      {children}
    </div>
  );
}

// 2026년 5월 31일이 일요일이므로 법정으로 6월 1일까지 연장
const DEADLINE = new Date("2026-06-01T23:59:59+09:00");

function getRemaining() {
  const diff = Math.max(0, DEADLINE.getTime() - Date.now());
  return {
    days:    Math.floor(diff / 86400000),
    hours:   Math.floor((diff % 86400000) / 3600000),
    minutes: Math.floor((diff % 3600000) / 60000),
    seconds: Math.floor((diff % 60000) / 1000),
  };
}

const REFUND_ROWS = [
  { revenue: "2,000만원", withheld: "66만원", tax: "약 11만원", result: "+55만원 환급", positive: true },
  { revenue: "3,000만원", withheld: "99만원", tax: "약 49만원", result: "+50만원 환급", positive: true },
  { revenue: "5,000만원", withheld: "165만원", tax: "약 174만원", result: "9만원 추가납부", positive: false },
  { revenue: "7,500만원", withheld: "248만원", tax: "약 357만원", result: "109만원 추가납부", positive: false },
  { revenue: "1억원",    withheld: "330만원", tax: "약 590만원", result: "260만원 추가납부", positive: false },
];

const FAQS = [
  {
    q: "3.3% 원천징수만 했는데 신고를 꼭 해야 하나요?",
    a: "네, 꼭 하셔야 합니다. 3.3%는 임시로 미리 낸 세금이고, 실제 세액은 신고를 통해 확정됩니다. 연 매출 3,000만원이면 99만원을 냈지만 실제 세금은 약 49만원 — 신고하면 50만원을 돌려받을 수 있습니다.",
  },
  {
    q: "신고 안 하면 어떻게 되나요?",
    a: "무신고 가산세 20%가 부과됩니다. 환급 대상이어도 신고하지 않으면 돌려받을 수 없고, 추후 가산세까지 추징될 수 있습니다. 소득세법 제70조에 따라 5월 1일~6월 1일이 신고 의무 기간입니다.",
  },
  {
    q: "사업자등록 없이도 신고할 수 있나요?",
    a: "네, 가능합니다. 사업자등록 없이 3.3% 원천징수로 활동한 경우에도 종합소득세를 신고할 수 있습니다. 매출이 늘거나 거래처가 사업자등록을 요구할 때 등록을 검토하시면 됩니다.",
  },
  {
    q: "비용(경비)으로 인정받을 수 있는 항목이 뭔가요?",
    a: "노트북·소프트웨어·장비 구매비, 통신비·인터넷·전기료(업무 사용분), 교통비, 교육·도서비, 국민연금·건강보험료가 대표적입니다. 영수증·카드 내역을 보관해두시면 됩니다.",
  },
];

function WaitlistModal({ onClose }: { onClose: () => void }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "duplicate" | "error">("idle");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("loading");
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) { setStatus("error"); return; }
      const next = data.duplicate ? "duplicate" : "done";
      setStatus(next);
      localStorage.setItem("waitlist_shown", "1");
      if (next === "done") setTimeout(onClose, 2200);
    } catch {
      setStatus("error");
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm animate-fadeIn"
        onClick={onClose}
      />
      {/* Centering wrapper */}
      <div className="fixed inset-0 z-50 flex items-center justify-center px-5 pointer-events-none">
      {/* Modal */}
      <div className="w-full max-w-sm rounded-3xl bg-white px-6 py-7 shadow-2xl animate-slideUp pointer-events-auto">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-gray-400 hover:bg-gray-200 transition-colors"
          aria-label="닫기"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <span className="inline-block rounded-full bg-[#32E7A9] px-3 py-1 text-[11px] font-bold text-[#1A202C]">
          베타 서비스 오픈 🎉
        </span>

        <h2 className="mt-4 text-xl font-bold leading-tight text-gray-950">
          다음 기능 출시 알림을<br />먼저 받아보세요
        </h2>

        <div className="mt-4 flex items-start gap-3 rounded-2xl bg-gray-50 px-4 py-3.5">
          <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-[#1A202C]">
            <svg className="w-5 h-5 text-[#32E7A9]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-bold text-gray-900">거래내역·영수증 관리 대시보드</p>
            <p className="mt-0.5 text-xs leading-5 text-gray-500">
              카드 내역·영수증을 한 곳에서 관리하고<br />경비 항목을 자동으로 분류해드려요.
            </p>
          </div>
        </div>

        {status === "done" ? (
          <div className="mt-5 rounded-2xl bg-[#32E7A9]/10 border border-[#32E7A9]/30 px-5 py-4 text-center">
            <p className="text-base font-bold text-gray-950">등록 완료! 🙌</p>
            <p className="mt-1 text-sm text-gray-500">출시되면 가장 먼저 알려드릴게요</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-2.5">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="이메일 주소 입력"
              className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-gray-950"
            />
            <button
              type="submit"
              disabled={status === "loading"}
              className="w-full rounded-xl bg-[#1A202C] py-3 text-sm font-bold text-[#32E7A9] disabled:opacity-50 transition-opacity"
            >
              {status === "loading" ? "등록 중…" : "알림 신청하기"}
            </button>
            {status === "duplicate" && (
              <p className="text-center text-xs text-gray-500">이미 등록된 이메일이에요 — 출시 시 알려드릴게요!</p>
            )}
            {status === "error" && (
              <p className="text-center text-xs text-red-500">등록에 실패했어요. 다시 시도해주세요.</p>
            )}
            <p className="text-center text-[11px] text-gray-400">스팸 없이 출시 소식만 보내드려요.</p>
          </form>
        )}
      </div>
      </div>
    </>
  );
}

export default function HomePage() {
  const [visible, setVisible] = useState(false);
  const [remaining, setRemaining] = useState(getRemaining);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [showModal, setShowModal] = useState(false);
  const faqRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 50);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const id = setInterval(() => setRemaining(getRemaining()), 1000);
    return () => clearInterval(id);
  }, []);

  // FAQ 섹션이 뷰포트에 들어올 때 팝업 — 이미 봤으면 다시 표시 안 함
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (localStorage.getItem("waitlist_shown")) return;
    const el = faqRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShowModal(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handleCloseModal = () => {
    setShowModal(false);
    localStorage.setItem("waitlist_shown", "1");
  };

  return (
    <div className="min-h-screen bg-white">
      {showModal && <WaitlistModal onClose={handleCloseModal} />}

      {/* ── Nav ── */}
      <nav className="sticky top-0 z-50 border-b border-gray-100 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-lg items-center justify-between px-5">
          <Link href="/"><CretaxLogo size="sm" /></Link>
          <Link
            href="/connect"
            className="rounded-full bg-[#1A202C] px-4 py-2 text-xs font-bold text-[#32E7A9]"
          >
            무료 시작
          </Link>
        </div>
      </nav>

      <main>
        {/* ── Hero ── */}
        <section className="px-5 pt-14 pb-16 bg-[#F4F4F6]">
          <div className="mx-auto max-w-lg">
            <div className={visible ? "fade-in" : "opacity-0"}>
              <h1 className="text-[2.6rem] font-bold leading-[1.18] tracking-tight text-gray-950">
                크리에이터·프리랜서<br />
                종합소득세 신고,<br />
                <span className="text-gray-400">혼자 하기 어려우셨죠?</span>
              </h1>

              <div className="mt-8 space-y-0.5 text-[15px] leading-[1.9] text-gray-400">
                <p>신고 대상인지도 모르겠고,</p>
                <p>홈택스는 복잡하고,</p>
                <p>세무사 맡기기엔 부담돼서.</p>
              </div>

              <div className="mt-6 space-y-0.5 text-[15px] leading-[1.9] text-gray-600">
                <p>그래서 수입만 입력하면</p>
                <p>AI가 신고 유형부터 절세 포인트까지 알려주는</p>
                <p className="font-semibold text-gray-950">크리택스를 만들었습니다.</p>
              </div>

              <p className="mt-8 text-xs text-gray-400 tracking-wide">
                공동인증서 없이 &nbsp;·&nbsp; 수임료 없이 &nbsp;·&nbsp; 10분 완성
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/connect"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1A202C] px-6 py-3.5 text-sm font-bold text-[#32E7A9] hover:bg-gray-800 transition-colors"
                >
                  무료로 시작하기
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/guide"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-6 py-3.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  절세 가이드 보기
                </Link>
              </div>
            </div>

            <div className={`mt-14 ${visible ? "fade-in delay-200" : "opacity-0"}`}>
              <Image
                src="/app-mockup.png"
                alt="cretax 앱 화면"
                width={960}
                height={640}
                className="w-full object-contain"
                priority
              />
            </div>
          </div>
        </section>

        {/* ── Countdown ── */}
        <section className="w-full bg-[#0F1117] py-8 px-5">
          <p className="text-center text-[10px] font-semibold tracking-[0.18em] text-gray-500 uppercase mb-1">
            종합소득세 신고 마감까지
          </p>
          <p className="text-center text-[10px] text-gray-600 mb-5">
            2026년은 5/31이 일요일 → 6월 1일(월)까지 연장
          </p>
          <div className="flex items-end justify-center">
            {[
              { value: remaining.days,    unit: "일" },
              { value: remaining.hours,   unit: "시" },
              { value: remaining.minutes, unit: "분" },
              { value: remaining.seconds, unit: "초" },
            ].map(({ value, unit }, i) => (
              <div key={unit} className="flex items-end">
                <div className="flex flex-col items-center w-[72px]">
                  <span className="text-5xl font-bold tabular-nums text-white leading-none tracking-tight">
                    {String(value).padStart(2, "0")}
                  </span>
                  <span className="mt-2 text-[11px] font-medium text-gray-500">{unit}</span>
                </div>
                {i < 3 && (
                  <span className="text-3xl font-bold text-gray-700 mb-4 mx-0.5 leading-none">:</span>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* ── 공감 섹션 (Pain points) ── */}
        <section className="bg-gray-50 px-5 py-16">
          <div className="mx-auto max-w-lg">
            <Reveal>
              <p className="text-[10px] font-semibold tracking-[0.18em] text-gray-400 uppercase mb-4">Why it's hard</p>
              <h2 className="text-2xl font-bold leading-tight text-gray-950">
                많은 크리에이터들이<br />같은 고민을 하고 있어요
              </h2>
            </Reveal>
            <div className="mt-10 space-y-3">
              {[
                {
                  num: "01",
                  title: "신고 대상인지 몰랐어요",
                  desc: "애드센스, 협찬, 후원 수입이 일정 기준을 넘으면 신고 의무가 생깁니다. 대부분 모르고 지나칩니다.",
                },
                {
                  num: "02",
                  title: "홈택스가 너무 복잡해요",
                  desc: "어떤 항목에 무엇을 적어야 할지, 어떤 경비를 넣어야 할지 알 수가 없어요.",
                },
                {
                  num: "03",
                  title: "세무사 비용이 부담돼요",
                  desc: "수임료가 20~50만원인데, 납부 세금보다 수수료가 더 많을 수도 있어서 망설여집니다.",
                },
              ].map(({ num, title, desc }, i) => (
                <Reveal key={num} delay={i * 100}>
                  <div className="flex gap-5 rounded-2xl border border-gray-200 bg-white px-5 py-5">
                    <span className="text-xs font-bold text-gray-300 tabular-nums pt-0.5 w-5 flex-shrink-0">
                      {num}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-gray-900">{title}</p>
                      <p className="mt-1 text-sm leading-6 text-gray-500">{desc}</p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ── How it works ── */}
        <section className="bg-white px-5 py-16">
          <div className="mx-auto max-w-lg">
            <Reveal>
              <p className="text-[10px] font-semibold tracking-[0.18em] text-gray-400 uppercase mb-4">How it works</p>
              <h2 className="text-2xl font-bold leading-tight text-gray-950">
                딱 3단계면<br />신고가 끝납니다
              </h2>
            </Reveal>
            <div className="mt-10 space-y-0">
              {[
                {
                  step: "1",
                  title: "수입 입력",
                  desc: "플랫폼을 선택하고 수입 금액만 입력하세요. 유튜브, 인스타그램, 방송 플랫폼 모두 지원합니다.",
                },
                {
                  step: "2",
                  title: "AI 자동 분석",
                  desc: "업로드한 증빙 자료를 AI가 읽어 신고 유형과 절세 항목을 자동으로 찾아드립니다.",
                },
                {
                  step: "3",
                  title: "신고 완성",
                  desc: "단계별 체크리스트를 따라 홈택스에서 신고를 완료하면 됩니다.",
                },
              ].map(({ step, title, desc }, i) => (
                <Reveal key={step} delay={i * 120}>
                  <div className="flex gap-5">
                    <div className="flex flex-col items-center">
                      <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-[#1A202C] text-sm font-bold text-[#32E7A9]">
                        {step}
                      </div>
                      {i < 2 && <div className="w-px flex-1 bg-gray-100 my-2" />}
                    </div>
                    <div className="pb-8 flex-1">
                      <p className="text-sm font-bold text-gray-950 leading-none mt-1">{title}</p>
                      <p className="mt-2 text-sm leading-6 text-gray-500">{desc}</p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ── 환급 시뮬레이션 ── */}
        <section className="bg-gray-50 px-5 py-16">
          <div className="mx-auto max-w-lg">
            <Reveal>
              <p className="text-[10px] font-semibold tracking-[0.18em] text-gray-400 uppercase mb-4">환급 시뮬레이션</p>
              <h2 className="text-2xl font-bold leading-tight text-gray-950">
                내 수입이면<br />얼마나 돌려받을까요?
              </h2>
              <p className="mt-3 text-sm leading-6 text-gray-500">
                크리에이터 업종코드(940306), 단순경비율 64.1% 적용 기준.
                인적공제·노란우산 추가 시 환급액이 더 늘어납니다.
              </p>
            </Reveal>

            <Reveal delay={100}>
              <div className="mt-8 rounded-2xl border border-gray-200 bg-white overflow-hidden shadow-sm">
                <div className="grid grid-cols-4 bg-gray-50 px-4 py-2.5 text-[10px] font-semibold text-gray-400 uppercase tracking-wide border-b border-gray-100">
                  <span>연 매출</span>
                  <span className="text-right">원천징수(3.3%)</span>
                  <span className="text-right">실제 세금</span>
                  <span className="text-right">결과</span>
                </div>
                {REFUND_ROWS.map((row, i) => (
                  <div
                    key={row.revenue}
                    className={`grid grid-cols-4 items-center px-4 py-3.5 text-xs ${i < REFUND_ROWS.length - 1 ? "border-b border-gray-100" : ""}`}
                  >
                    <span className="font-semibold text-gray-900">{row.revenue}</span>
                    <span className="text-right text-gray-500 tabular-nums">{row.withheld}</span>
                    <span className="text-right text-gray-500 tabular-nums">{row.tax}</span>
                    <span className={`text-right font-bold tabular-nums ${row.positive ? "text-[#059669]" : "text-gray-500"}`}>
                      {row.result}
                    </span>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-[11px] text-gray-400 px-1">* 소득세법 제64조 단순경비율 기준, 본인 인적공제만 적용</p>
            </Reveal>

            <Reveal delay={200}>
              <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold text-gray-400 mb-4">놓치기 쉬운 추가 절세 항목</p>
                <div className="space-y-3">
                  {[
                    "노란우산공제 — 연 최대 600만원 소득공제 (소득세법 제51조의3)",
                    "국민연금·건강보험료 — 납부액 전액 소득공제",
                    "사업용 신용카드 등록 — 장비·소프트웨어·통신비 자동 경비 인정",
                    "인적공제 — 부양가족 1명당 150만원 + 자녀세액공제",
                    "결혼세액공제 — 2024~2026년 혼인신고자, 부부 각 50만원 (최대 100만원)",
                  ].map((item) => (
                    <div key={item} className="flex items-start gap-3">
                      <div className="h-1.5 w-1.5 rounded-full bg-[#32E7A9] flex-shrink-0 mt-1.5" />
                      <span className="text-sm text-gray-700 leading-snug">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Stats ── */}
        <section className="bg-[#1A202C] px-5 py-14">
          <div className="mx-auto max-w-lg">
            <Reveal>
              <div className="grid grid-cols-3 divide-x divide-white/10">
                {[
                  { value: "64.1%", label: "크리에이터\n단순경비율" },
                  { value: "10분", label: "평균 신고\n완료 시간" },
                  { value: "무료", label: "크리택스\n이용 요금" },
                ].map(({ value, label }) => (
                  <div key={value} className="text-center px-4">
                    <p className="text-2xl font-bold text-[#32E7A9]">{value}</p>
                    <p className="mt-1.5 text-[11px] leading-[1.7] text-gray-400 whitespace-pre-line">{label}</p>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── FAQ ── */}
        <section ref={faqRef} className="bg-white px-5 py-16">
          <div className="mx-auto max-w-lg">
            <Reveal>
              <p className="text-[10px] font-semibold tracking-[0.18em] text-gray-400 uppercase mb-4">FAQ</p>
              <h2 className="text-2xl font-bold leading-tight text-gray-950">
                자주 묻는 질문
              </h2>
            </Reveal>
            <div className="mt-8 space-y-2">
              {FAQS.map((faq, i) => (
                <Reveal key={i} delay={i * 80}>
                  <div className="rounded-2xl border border-gray-200 overflow-hidden">
                    <button
                      className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left"
                      onClick={() => setOpenFaq(openFaq === i ? null : i)}
                    >
                      <span className="text-sm font-semibold text-gray-900 leading-snug">{faq.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 flex-shrink-0 text-gray-400 transition-transform duration-200 ${openFaq === i ? "rotate-180" : ""}`}
                      />
                    </button>
                    {openFaq === i && (
                      <div className="px-5 pb-4 border-t border-gray-100">
                        <p className="pt-3 text-sm leading-6 text-gray-500">{faq.a}</p>
                      </div>
                    )}
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ── Final CTA ── */}
        <section className="bg-[#F4F4F6] px-5 py-20">
          <div className="mx-auto max-w-lg text-center">
            <Reveal>
              <p className="text-xs text-gray-400 mb-4 tracking-wide">6월 1일 마감 전에</p>
              <h2 className="text-3xl font-bold leading-tight text-gray-950">
                지금 바로<br />시작해보세요
              </h2>
              <p className="mt-5 text-sm leading-7 text-gray-500">
                공동인증서 없이, 수임료 없이.<br />
                신고 대상 여부부터 절세 포인트까지 10분 안에 확인하세요.
              </p>
              <div className="mt-8">
                <Link
                  href="/connect"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1A202C] px-8 py-4 text-sm font-bold text-[#32E7A9] hover:bg-gray-800 transition-colors"
                >
                  무료로 시작하기
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      {/* ── Footer ── */}
      <footer className="bg-gray-950 px-5 py-12 text-white">
        <div className="mx-auto max-w-lg">
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            <div className="col-span-2 sm:col-span-1">
              <CretaxLogo size="sm" dark />
              <p className="mt-3 text-xs leading-5 text-gray-400">
                크리에이터·프리랜서를 위한<br />스마트 종합소득세 신고 도우미
              </p>
            </div>
            <div>
              <p className="mb-3 text-xs font-bold text-gray-300">서비스</p>
              <ul className="space-y-2 text-xs text-gray-500">
                <li><Link href="/filing" className="hover:text-white transition-colors">세금 신고</Link></li>
                <li><Link href="/guide" className="hover:text-white transition-colors">절세 가이드</Link></li>
                <li><Link href="/calculator" className="hover:text-white transition-colors">세금 계산기</Link></li>
              </ul>
            </div>
            <div>
              <p className="mb-3 text-xs font-bold text-gray-300">계정</p>
              <ul className="space-y-2 text-xs text-gray-500">
                <li><Link href="/login" className="hover:text-white transition-colors">로그인</Link></li>
                <li><Link href="/connect" className="hover:text-white transition-colors">대시보드</Link></li>
              </ul>
            </div>
            <div>
              <p className="mb-3 text-xs font-bold text-gray-300">법률</p>
              <ul className="space-y-2 text-xs text-gray-500">
                <li><a href="#" className="hover:text-white transition-colors">이용약관</a></li>
                <li><a href="#" className="hover:text-white transition-colors">개인정보처리방침</a></li>
              </ul>
            </div>
          </div>
          <div className="mt-10 border-t border-white/10 pt-6">
            <Disclaimer />
          </div>
        </div>
      </footer>
    </div>
  );
}
