import { NextResponse } from "next/server";
import { generateAdvisorAnswer, maskSensitiveText } from "@/lib/taxKnowledge";
import type { AdvisorProfile } from "@/lib/taxKnowledge";

interface AdvisorRequest {
  question?: string;
  profile?: AdvisorProfile;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as AdvisorRequest;
    const question = maskSensitiveText(body.question ?? "").trim();

    if (question.length < 2) {
      return NextResponse.json(
        {
          success: false,
          error: "질문을 두 글자 이상 입력해 주세요.",
        },
        { status: 400 }
      );
    }

    const answer = generateAdvisorAnswer(question, body.profile ?? {});

    return NextResponse.json({
      success: true,
      answer,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: "상담 답변을 생성하지 못했습니다.",
        details: error instanceof Error ? error.message : "알 수 없는 오류",
      },
      { status: 500 }
    );
  }
}
