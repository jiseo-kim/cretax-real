/**
 * 크리택스 — POST /api/savings-tips
 * 맞춤 절세 추천 API
 *
 * 면책 문구: 본 서비스는 참고용이며 법적 효력이 없습니다.
 * 정확한 신고를 위해 세무사 상담 또는 국세상담센터(126) 문의를 권장합니다.
 */

import { NextRequest, NextResponse } from 'next/server';
import { generateSavingsTips, type SavingsTip } from '@/lib/savingsEngine';
import type { Platform, BizType } from '@/lib/taxCalculator';

// ─────────────────────────────────────────────
// 타입 정의
// ─────────────────────────────────────────────

interface SavingsTipsRequest {
  /** 현재 산출 세액 (원) */
  currentTax: number;
  /** 연간 수입금액 (원) */
  income: number;
  /** 사업자 유형 */
  bizType: BizType;
  /** 사용 중인 플랫폼 */
  platforms: Platform[];
  /** 사업 개시 연도 (창업감면 판단) */
  bizStartYear?: number;
  /** IRP 현재 납입액 (원) */
  irpContribution?: number;
  /** 노란우산공제 현재 납입액 (원) */
  smallbizContribution?: number;
  /** 현재 경비 비율 (0~1) */
  expenseRatio?: number;
  /** W-8BEN 제출 여부 */
  hasW8BEN?: boolean;
  /** 수도권 과밀억제권역 거주 여부 */
  inMetropolisArea?: boolean;
  /** 반환할 팁 카테고리 필터 */
  categories?: Array<'tax_reduction' | 'tax_credit' | 'income_deduction' | 'expense' | 'structure' | 'compliance'>;
  /** 최대 반환 개수 (기본: 전체) */
  limit?: number;
}

interface SavingsTipsResponse {
  success: true;
  tips: Array<SavingsTip & { rank: number }>;
  totalEstimatedSaving: number;
  topSavingTip: SavingsTip | null;
  summary: {
    applicableCount: number;
    totalTipsCount: number;
    highPriorityCount: number;
  };
  disclaimer: string;
}

interface ErrorResponse {
  success: false;
  error: string;
}

// ─────────────────────────────────────────────
// API 핸들러
// ─────────────────────────────────────────────

export async function POST(request: NextRequest): Promise<NextResponse<SavingsTipsResponse | ErrorResponse>> {
  try {
    const body = await request.json() as SavingsTipsRequest;

    // 입력 검증
    if (typeof body.currentTax !== 'number' || body.currentTax < 0) {
      return NextResponse.json(
        { success: false, error: 'currentTax는 0 이상의 숫자여야 합니다.' },
        { status: 400 }
      );
    }
    if (typeof body.income !== 'number' || body.income < 0) {
      return NextResponse.json(
        { success: false, error: 'income은 0 이상의 숫자여야 합니다.' },
        { status: 400 }
      );
    }
    if (!Array.isArray(body.platforms) || body.platforms.length === 0) {
      return NextResponse.json(
        { success: false, error: 'platforms 배열이 필요합니다.' },
        { status: 400 }
      );
    }

    const validBizTypes: BizType[] = ['none', 'exempt', 'taxable'];
    if (!validBizTypes.includes(body.bizType)) {
      return NextResponse.json(
        { success: false, error: `bizType은 ${validBizTypes.join(', ')} 중 하나여야 합니다.` },
        { status: 400 }
      );
    }

    // 절세 팁 생성
    const result = generateSavingsTips({
      currentTax: body.currentTax,
      income: body.income,
      bizType: body.bizType,
      platforms: body.platforms,
      bizStartYear: body.bizStartYear,
      currentYear: 2025,
      expenseRatio: body.expenseRatio,
      irpContribution: body.irpContribution ?? 0,
      smallbizContribution: body.smallbizContribution ?? 0,
      hasW8BEN: body.hasW8BEN,
      inMetropolisArea: body.inMetropolisArea,
    });

    // 카테고리 필터 적용
    let filteredTips = result.tips;
    if (body.categories && body.categories.length > 0) {
      const allowedCategories = body.categories;
      filteredTips = filteredTips.filter(tip =>
        allowedCategories.includes(tip.category as typeof allowedCategories[number])
      );
    }

    // 순위 부여 (우선순위 + 적용 가능 여부 기준)
    const rankedTips = filteredTips
      .sort((a, b) => {
        // 적용 가능 항목 우선
        if (a.applicable !== b.applicable) return a.applicable ? -1 : 1;
        // 그 다음 우선순위 (낮은 숫자 = 높은 우선순위)
        return a.priority - b.priority;
      })
      .map((tip, index) => ({ ...tip, rank: index + 1 }));

    // 한도 적용
    const limitedTips = body.limit ? rankedTips.slice(0, body.limit) : rankedTips;

    // 적용 가능한 팁 중 예상 절세액 최대 항목
    const applicableTips = filteredTips.filter(t => t.applicable && t.estimatedSaving !== null && t.estimatedSaving > 0);
    const topSavingTip = applicableTips.length > 0
      ? applicableTips.reduce((best, tip) =>
          (tip.estimatedSaving ?? 0) > (best.estimatedSaving ?? 0) ? tip : best
        )
      : null;

    // 통계
    const applicableCount = filteredTips.filter(t => t.applicable).length;
    const highPriorityCount = filteredTips.filter(t => t.applicable && t.priority <= 2).length;
    const totalEstimatedSaving = filteredTips
      .filter(t => t.applicable && t.estimatedSaving !== null)
      .reduce((sum, t) => sum + (t.estimatedSaving ?? 0), 0);

    const response: SavingsTipsResponse = {
      success: true,
      tips: limitedTips,
      totalEstimatedSaving,
      topSavingTip,
      summary: {
        applicableCount,
        totalTipsCount: filteredTips.length,
        highPriorityCount,
      },
      disclaimer:
        '본 서비스는 참고용이며 법적 효력이 없습니다. 정확한 신고를 위해 세무사 상담 또는 국세상담센터(126) 문의를 권장합니다.',
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('[/api/savings-tips] Error:', error);
    return NextResponse.json(
      { success: false, error: '절세 팁 생성 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

export async function GET(): Promise<NextResponse> {
  return NextResponse.json({ success: false, error: 'POST 요청만 지원합니다.' }, { status: 405 });
}
