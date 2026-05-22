import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export interface OcrResult {
  amount: string | null;
  date: string | null;
  merchant: string | null;
  memo: string | null;
}

export async function POST(request: Request) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "OPENAI_API_KEY가 설정되지 않았습니다." },
      { status: 503 }
    );
  }

  const { path, mimeType } = await request.json();
  if (!path) {
    return NextResponse.json({ error: "path가 필요합니다." }, { status: 400 });
  }

  // PDF는 Vision 미지원
  if (mimeType === "application/pdf") {
    return NextResponse.json({ error: "PDF는 OCR 미지원 (이미지 파일 권장)" }, { status: 422 });
  }

  const supabase = await createClient();
  const { data: signed, error: urlErr } = await supabase.storage
    .from("receipts")
    .createSignedUrl(path, 120);

  if (urlErr || !signed?.signedUrl) {
    return NextResponse.json({ error: "파일 URL 생성 실패" }, { status: 500 });
  }

  const prompt = `이 영수증/정산서/계좌 이미지에서 아래 항목을 JSON으로 추출해주세요.
- amount: 최종 결제·지급 금액 (숫자+단위, 예: "79,000원" / 없으면 null)
- date: 거래·발행 날짜 (YYYY-MM-DD 형식 / 없으면 null)
- merchant: 가맹점명·거래처·회사명 (없으면 null)
- memo: 품목·서비스명 등 참고할 내용 한 줄 (없으면 null)
JSON만 반환하세요.`;

  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

  const callOpenAI = async () =>
    fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: prompt },
              {
                type: "image_url",
                image_url: { url: signed.signedUrl, detail: "low" },
              },
            ],
          },
        ],
        max_tokens: 300,
        response_format: { type: "json_object" },
      }),
    });

  let openaiRes = await callOpenAI();

  // 429 rate-limit: retry up to 3 times with exponential backoff
  for (let attempt = 1; attempt <= 3 && openaiRes.status === 429; attempt++) {
    const retryAfter = Number(openaiRes.headers.get("retry-after") ?? 0);
    const delay = retryAfter > 0 ? retryAfter * 1000 : 2000 * attempt;
    await sleep(delay);
    openaiRes = await callOpenAI();
  }

  if (!openaiRes.ok) {
    const errBody = await openaiRes.text();
    const friendly =
      openaiRes.status === 429
        ? "OpenAI 요청 한도 초과입니다. 잠시 후 다시 시도해 주세요."
        : `OpenAI 오류: ${openaiRes.status}`;
    return NextResponse.json({ error: friendly, detail: errBody }, { status: 502 });
  }

  const openaiData = await openaiRes.json();
  const content = openaiData.choices?.[0]?.message?.content ?? "{}";

  try {
    const parsed: OcrResult = JSON.parse(content);
    return NextResponse.json(parsed);
  } catch {
    return NextResponse.json({ error: "응답 파싱 실패", raw: content }, { status: 500 });
  }
}
