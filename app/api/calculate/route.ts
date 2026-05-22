/**
 * 크리택스 — POST /api/calculate
 * 종합소득세 계산 API
 *
 * 면책 문구: 본 서비스는 참고용이며 법적 효력이 없습니다.
 * 정확한 신고를 위해 세무사 상담 또는 국세상담센터(126) 문의를 권장합니다.
 */

import { NextRequest, NextResponse } from 'next/server';
import {
  calculateTax,
  type Platform,
  type IncomeType,
  type BizType,
  type IncomeItem,
  type Deductions,
  type TaxCredits,
} from '@/lib/taxCalculator';
import { generateSavingsTips } from '@/lib/savingsEngine';

// ─────────────────────────────────────────────
// 요청/응답 타입
// ─────────────────────────────────────────────

interface CalculateRequest {
  /** 수익 항목 목록 */
  platforms: Array<{
    platform: Platform;
    incomeType: IncomeType;
    /** 연간 수입금액 (원) */
    amount: number;
  }>;
  /** 사업자 유형 */
  bizType: BizType;
  /** 연간 총 수입금액 (원). platforms 합산과 일치해야 함 */
  annualIncome: number;
  /** 실제 경비 합계 (원) */
  expenses: number;
  deductions: {
    /** 인적공제 인원 수 (기본 1명 = 150만 원) */
    dependents?: number;
    /** 노란우산공제 납입액 (원) */
    smallbizDeduction?: number;
    /** IRP 납입액 (원) */
    irpContribution?: number;
    /** 기타 소득공제 합계 (원) */
    otherDeductions?: number;
  };
  credits?: {
    /** 창업감면율 (0.5 = 50%, 1.0 = 100%) */
    startupReductionRate?: number;
    /** 사업 개시 연도 */
    bizStartYear?: number;
    /** 외국납부세액 (원화 환산) */
    foreignTaxPaid?: number;
    /** 원천징수 기납부세액 (3.3% 협찬 등) */
    withheldTax?: number;
  };
  /** 절세 팁 포함 여부 (기본 true) */
  includeSavingsTips?: boolean;
  /** W-8BEN 제출 여부 */
  hasW8BEN?: boolean;
  /** 수도권 과밀억제권역 거주 여부 */
  inMetropolisArea?: boolean;
}

interface CalculateResponse {
  success: true;
  /** 최종 납부세액 (원, 지방소득세 포함) */
  taxAmount: number;
  /** 환급액 (원, 0이면 환급 없음) */
  refundAmount: number;
  /** 실효세율 (%) */
  effectiveTaxRate: number;
  breakdown: {
    totalRevenue: number;
    expenseMethod: string;
    appliedExpense: number;
    simpleRateExpense: number;
    actualExpense: number;
    businessIncome: number;
    totalDeductions: number;
    taxableIncome: number;
    grossTax: number;
    startupReduction: number;
    irpTaxCredit: number;
    foreignTaxCredit: number;
    withheldTax: number;
    totalCredits: number;
    finalTax: number;
    localIncomeTax: number;
    vatObligation: {
      hasTaxableIncome: boolean;
      taxableAmount: number;
      estimatedVat: number;
      lawRef: string;
    };
  };
  savingsTips?: Array<{
    id: string;
    title: string;
    description: string;
    estimatedSaving: number | null;
    priority: number;
    applicable: boolean;
    lawRef: string;
    actionUrl?: string;
    category: string;
  }>;
  disclaimer: string;
}

interface ErrorResponse {
  success: false;
  error: string;
  details?: string;
}

// ─────────────────────────────────────────────
// 입력 검증
// ─────────────────────────────────────────────

function validateRequest(body: unknown): { valid: true; data: CalculateRequest } | { valid: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: '요청 본문이 없거나 형식이 잘못되었습니다.' };
  }

  const req = body as Record<string, unknown>;

  if (!Array.isArray(req.platforms) || req.platforms.length === 0) {
    return { valid: false, error: 'platforms 배열이 필요합니다.' };
  }

  if (typeof req.annualIncome !== 'number' || req.annualIncome < 0) {
    return { valid: false, error: 'annualIncome은 0 이상의 숫자여야 합니다.' };
  }

  if (typeof req.expenses !== 'number' || req.expenses < 0) {
    return { valid: false, error: 'expenses는 0 이상의 숫자여야 합니다.' };
  }

  const validBizTypes: BizType[] = ['none', 'exempt', 'taxable'];
  if (!validBizTypes.includes(req.bizType as BizType)) {
    return { valid: false, error: `bizType은 ${validBizTypes.join(', ')} 중 하나여야 합니다.` };
  }

  return { valid: true, data: req as unknown as CalculateRequest };
}

// ─────────────────────────────────────────────
// API 핸들러
// ─────────────────────────────────────────────

export async function POST(request: NextRequest): Promise<NextResponse<CalculateResponse | ErrorResponse>> {
  try {
    const body = await request.json();
    const validation = validateRequest(body);

    if (!validation.valid) {
      return NextResponse.json(
        { success: false, error: validation.error },
        { status: 400 }
      );
    }

    const req = validation.data;

    // 수익 항목 변환
    const incomes: IncomeItem[] = req.platforms.map(p => ({
      platform: p.platform,
      incomeType: p.incomeType,
      amount: Math.round(p.amount), // 원 단위 반올림
    }));

    // 공제 항목 설정
    const deductions: Deductions = {
      // 인적공제: 1인당 150만 원 (소득세법 제50조)
      personalDeduction: (req.deductions.dependents ?? 1) * 1_500_000,
      smallbizDeduction: req.deductions.smallbizDeduction ?? 0,
      irpContribution: req.deductions.irpContribution ?? 0,
      otherDeductions: req.deductions.otherDeductions ?? 0,
    };

    // 세액공제/감면
    const credits: TaxCredits = {
      startupReductionRate: req.credits?.startupReductionRate ?? 0,
      foreignTaxPaid: req.credits?.foreignTaxPaid ?? 0,
      withheldTax: req.credits?.withheldTax ?? 0,
    };

    // 세금 계산
    const result = calculateTax({
      incomes,
      expenses: Math.round(req.expenses),
      deductions,
      credits,
      bizType: req.bizType,
      bizStartYear: req.credits?.bizStartYear,
    });

    // 절세 팁 생성 (기본 포함)
    let savingsTips;
    if (req.includeSavingsTips !== false) {
      const activePlatforms = Array.from(new Set(incomes.map(i => i.platform)));
      const tipsResult = generateSavingsTips({
        currentTax: result.breakdown.grossTax,
        income: req.annualIncome,
        bizType: req.bizType,
        platforms: activePlatforms,
        bizStartYear: req.credits?.bizStartYear,
        expenseRatio: req.annualIncome > 0 ? req.expenses / req.annualIncome : 0,
        irpContribution: req.deductions.irpContribution ?? 0,
        smallbizContribution: req.deductions.smallbizDeduction ?? 0,
        hasW8BEN: req.hasW8BEN,
        inMetropolisArea: req.inMetropolisArea,
      });
      savingsTips = tipsResult.tips;
    }

    const response: CalculateResponse = {
      success: true,
      taxAmount: result.taxAmount,
      refundAmount: result.refundAmount,
      effectiveTaxRate: result.effectiveTaxRate,
      breakdown: result.breakdown,
      ...(savingsTips && { savingsTips }),
      disclaimer: result.disclaimer,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('[/api/calculate] Error:', error);
    return NextResponse.json(
      {
        success: false,
        error: '세금 계산 중 오류가 발생했습니다.',
        details: error instanceof Error ? error.message : '알 수 없는 오류',
      },
      { status: 500 }
    );
  }
}

// GET 요청 차단
export async function GET(): Promise<NextResponse> {
  return NextResponse.json(
    { success: false, error: 'POST 요청만 지원합니다.' },
    { status: 405 }
  );
}
