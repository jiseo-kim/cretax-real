import { redirect } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import Disclaimer from "@/components/Disclaimer";
import CretaxLogo from "@/components/CretaxLogo";
import FilingSessionCard from "@/components/FilingSessionCard";

function getDeadlineInfo() {
  // 서버가 UTC로 실행되므로 KST(UTC+9) 날짜를 명시적으로 추출
  const kstDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
  const [y, m, d] = kstDate.split("-").map(Number);
  const todayKST = new Date(Date.UTC(y, m - 1, d));
  const deadlineKST = new Date(Date.UTC(2026, 5, 1)); // 2026-06-01 KST
  const diffMs = deadlineKST.getTime() - todayKST.getTime();
  const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (days > 0) return { days, text: `${days}일 남았어요`, past: false };
  if (days === 0) return { days: 0, text: "오늘이 마감일이에요!", past: false };
  return { days: 0, text: "마감이 지났어요", past: true };
}

export default async function ConnectPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=/connect");

  const name =
    user.user_metadata?.name ||
    user.email?.split("@")[0] ||
    "크리에이터";

  const { text, past } = getDeadlineInfo();

  const { data: session } = await supabase
    .from("filing_sessions")
    .select("*")
    .eq("user_id", user.id)
    .eq("year", 2025)
    .maybeSingle();

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="flex items-center justify-between border-b border-gray-100 bg-white px-5 py-4">
        <CretaxLogo size="sm" />
        <Link
          href="/settings"
          className="flex items-center justify-center w-8 h-8 rounded-full hover:bg-gray-100 transition-colors"
          aria-label="설정"
        >
          <svg className="w-5 h-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
              d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
            />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        </Link>
      </header>

      <main className="flex-1 px-5 py-6 space-y-4 max-w-lg mx-auto w-full">
        {/* D-Day 배너 */}
        <div className="relative overflow-hidden flex items-center justify-between">
          <div>
            <p className="text-2xl font-bold text-gray-400 mb-1">종소세 신고까지</p>
            <p className={`text-3xl font-bold leading-tight ${past ? "text-gray-400" : "text-gray-950"}`}>
              {text}
            </p>
            <p className="mt-2 text-[11px] text-gray-400">2026. 6. 1 오후 11:59 마감 (5/31 일요일로 연장)</p>
          </div>
          <div className="flex-shrink-0 ml-4">
            <Image
              src="/coin.png"
              alt="cretax coin"
              width={110}
              height={110}
              className="object-contain drop-shadow-lg"
            />
          </div>
        </div>

        {/* 종합소득세 대시보드 */}
        <section>
          <p className="mb-2 text-sm font-bold text-gray-500 px-1">2025 종합소득세</p>
          <FilingSessionCard session={session} />
        </section>

        {/* 바로가기 */}
        <section className="grid grid-cols-2 gap-3">
          {/* <Link
            href="/guide"
            className="flex flex-col rounded-2xl border border-gray-200 bg-white px-4 py-4 hover:bg-gray-50 transition-colors"
          >
            <p className="text-sm font-bold text-gray-800">절세 가이드</p>
            <p className="text-xs text-gray-400 mt-0.5">신고 준비 체크리스트</p>
          </Link> */}
          <Link
            href="/calculator"
            className="flex flex-col rounded-2xl border border-gray-200 bg-white px-4 py-4 hover:bg-gray-50 transition-colors"
          >
            <p className="text-sm font-bold text-gray-800">세금 계산기</p>
            <p className="text-xs text-gray-400 mt-0.5">예상 세액 빠르게 확인</p>
          </Link>
          <Link
            href="/receipts"
            className="flex flex-col rounded-2xl border border-gray-200 bg-white px-4 py-4 hover:bg-gray-50 transition-colors"
          >
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-gray-800">장부/거래 내역 증빙자료 보관함</p>
              <p className="text-xs text-gray-400 mt-0.5">신고 시 올린 파일 모아보기</p>
            </div>
          </Link>
        </section>
      </main>

      <Disclaimer />
    </div>
  );
}
