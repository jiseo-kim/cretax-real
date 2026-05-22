import { NextResponse } from "next/server";

// 한국은행 환율 API (실패 시 fallback 사용)
const BOK_API_URL = "https://www.bok.or.kr/openapi/";

interface ExchangeRateResult {
  usdKrw: number;
  source: "live" | "fallback";
  date: string;
}

// 외부 API fallback: exchangerate-api.com 무료 엔드포인트
async function fetchLiveRate(): Promise<number | null> {
  try {
    const res = await fetch(
      "https://open.er-api.com/v6/latest/USD",
      { next: { revalidate: 3600 } } // 1시간 캐시
    );
    if (!res.ok) return null;
    const data = await res.json();
    return data?.rates?.KRW ?? null;
  } catch {
    return null;
  }
}

export async function GET() {
  const live = await fetchLiveRate();
  const today = new Date().toISOString().slice(0, 10);

  const result: ExchangeRateResult = live
    ? { usdKrw: Math.round(live), source: "live", date: today }
    : { usdKrw: 1380, source: "fallback", date: today }; // 안전 fallback

  return NextResponse.json(result, {
    headers: { "Cache-Control": "public, max-age=3600" },
  });
}
