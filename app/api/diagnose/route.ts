/**
 * 크리택스 — POST /api/diagnose
 * 크리에이터 유형 진단 API
 *
 * 면책 문구: 본 서비스는 참고용이며 법적 효력이 없습니다.
 * 정확한 신고를 위해 세무사 상담 또는 국세상담센터(126) 문의를 권장합니다.
 */

import { NextRequest, NextResponse } from 'next/server';
import { estimateTaxSimple, type Platform, type IncomeType, type BizType } from '@/lib/taxCalculator';

// ─────────────────────────────────────────────
// 타입 정의
// ─────────────────────────────────────────────

interface DiagnoseRequest {
  platforms: Platform[];
  incomeTypes: IncomeType[];
  bizType: BizType;
  /** 연간 수입금액 (원) */
  annualIncome: number;
}

/** 사용자 유형 분류 */
type UserType =
  | 'simple_creator'        // 단순 크리에이터 (해외 플랫폼만, 소규모)
  | 'domestic_streamer'     // 국내 플랫폼 BJ/스트리머 (부가세 필요)
  | 'multi_platform'        // 복수 플랫폼 (복잡도 높음)
  | 'high_income_creator'   // 고수익 크리에이터 (세무사 권장)
  | 'commerce_creator'      // 공구/판매 크리에이터 (통신판매업 필요)
  | 'freelancer';           // 무등록 프리랜서 (소규모)

/** 신고 유형 */
type FilingType =
  | 'comprehensive_simple'  // 종소세 단순경비율
  | 'comprehensive_detailed'// 종소세 장부 기장
  | 'comprehensive_vat'     // 종소세 + 부가세
  | 'not_required';         // 신고 불필요 (수입 없음 등)

interface DiagnoseResponse {
  success: true;
  userType: UserType;
  userTypeLabel: string;
  userTypeDescription: string;
  recommendedFlow: RecommendedFlow;
  estimatedTax: {
    amount: number;
    effectiveTaxRate: number;
    method: string;
  };
  complexityScore: number; // 1~5 (1=단순, 5=복잡)
  requiresAccountant: boolean;
  requiresAccountantReason?: string;
  filingType: FilingType;
  filingDeadlines: Array<{
    month: number;
    description: string;
    lawRef: string;
  }>;
  warningFlags: Array<{
    type: string;
    message: string;
    severity: 'info' | 'warning' | 'critical';
    lawRef?: string;
  }>;
  disclaimer: string;
}

interface RecommendedFlow {
  steps: Array<{
    order: number;
    title: string;
    description: string;
  }>;
  estimatedTime: string;
}

interface ErrorResponse {
  success: false;
  error: string;
}

// ─────────────────────────────────────────────
// 유형 진단 로직
// ─────────────────────────────────────────────

function diagnoseUserType(
  platforms: Platform[],
  incomeTypes: IncomeType[],
  bizType: BizType,
  annualIncome: number
): UserType {
  const hasDomesticPlatform = platforms.some(p => p === 'soop' || p === 'chzzk');
  const hasCommerce = incomeTypes.includes('commerce');
  const isHighIncome = annualIncome >= 100_000_000;
  const isMultiPlatform = platforms.length >= 3;

  if (isHighIncome) return 'high_income_creator';
  if (hasCommerce) return 'commerce_creator';
  if (isMultiPlatform) return 'multi_platform';
  if (hasDomesticPlatform) return 'domestic_streamer';
  if (bizType === 'none' && annualIncome < 24_000_000) return 'freelancer';
  return 'simple_creator';
}

const USER_TYPE_META: Record<UserType, { label: string; description: string }> = {
  simple_creator: {
    label: '단순 크리에이터',
    description: '해외 플랫폼(유튜브·인스타·X) 위주 수익. 단순경비율 적용으로 비교적 간단하게 신고 가능합니다.',
  },
  domestic_streamer: {
    label: '국내 플랫폼 스트리머',
    description: 'SOOP 별풍선·치지직 치즈 등 국내 플랫폼 수익이 있어 부가세 신고 의무가 발생합니다.',
  },
  multi_platform: {
    label: '멀티 플랫폼 크리에이터',
    description: '여러 플랫폼에서 수익을 올리고 있어 소득 유형 분류와 부가세 처리가 복잡합니다.',
  },
  high_income_creator: {
    label: '고수익 크리에이터',
    description: '연 1억 원 이상 수익으로 세금 부담이 크고 절세 전략이 중요합니다. 세무사 상담을 강력 권장합니다.',
  },
  commerce_creator: {
    label: '커머스/공구 크리에이터',
    description: '공동구매·통신판매 수익이 있어 사업자 등록(525104)과 부가세 신고가 필요합니다.',
  },
  freelancer: {
    label: '프리랜서 크리에이터',
    description: '무등록 소규모 크리에이터. 연 수입 2,400만 원 미만이면 단순경비율로 간편 신고 가능합니다.',
  },
};

function calculateComplexityScore(
  platforms: Platform[],
  incomeTypes: IncomeType[],
  bizType: BizType,
  annualIncome: number
): number {
  let score = 1;

  if (platforms.length >= 3) score += 1;
  if (platforms.some(p => p === 'soop' || p === 'chzzk')) score += 1;
  if (incomeTypes.includes('sponsorship_goods')) score += 0.5;
  if (incomeTypes.includes('commerce')) score += 1;
  if (annualIncome >= 75_000_000) score += 0.5;
  if (annualIncome >= 100_000_000) score += 0.5;
  if (bizType === 'taxable') score += 0.5;

  return Math.min(5, Math.round(score));
}

function getFilingDeadlines(bizType: BizType, hasDomesticPlatform: boolean): DiagnoseResponse['filingDeadlines'] {
  const deadlines: DiagnoseResponse['filingDeadlines'] = [
    {
      month: 5,
      description: '종합소득세 신고 (전년도 귀속)',
      lawRef: '소득세법 제70조',
    },
  ];

  if (bizType === 'exempt') {
    deadlines.unshift({
      month: 1,
      description: '사업장현황신고 (면세사업자) — 1월 31일까지',
      lawRef: '소득세법 제78조',
    });
  }

  if (bizType === 'taxable' || hasDomesticPlatform) {
    deadlines.push(
      {
        month: 1,
        description: '부가세 확정신고 (전년도 7~12월분) — 1월 25일까지',
        lawRef: '부가세법 제49조',
      },
      {
        month: 7,
        description: '부가세 확정신고 (당해연도 1~6월분) — 7월 25일까지',
        lawRef: '부가세법 제49조',
      }
    );
  }

  return deadlines.sort((a, b) => a.month - b.month);
}

function getWarningFlags(
  platforms: Platform[],
  incomeTypes: IncomeType[],
  bizType: BizType,
  annualIncome: number
): DiagnoseResponse['warningFlags'] {
  const flags: DiagnoseResponse['warningFlags'] = [];

  // 유튜브/X 수익자 W-8BEN 경고
  if (platforms.includes('youtube') || platforms.includes('x')) {
    flags.push({
      type: 'w8ben',
      message: 'W-8BEN 미제출 시 구글/X가 수익의 24%를 원천징수합니다. AdSense 세금 정보에서 즉시 확인하세요.',
      severity: 'critical',
      lawRef: '소득세법 제57조 (외국납부세액공제), 한미 조세조약',
    });
  }

  // 국내 플랫폼 부가세 경고
  if ((platforms.includes('soop') || platforms.includes('chzzk')) && bizType !== 'taxable') {
    flags.push({
      type: 'vat_obligation',
      message: 'SOOP 별풍선·치지직 치즈는 국내 과세 수익입니다. 과세사업자 등록 및 부가세 신고가 필요할 수 있습니다.',
      severity: 'critical',
      lawRef: '부가세법 제4조',
    });
  }

  // 협찬 현물 경고
  if (incomeTypes.includes('sponsorship_goods')) {
    flags.push({
      type: 'goods_income',
      message: '협찬 현물(무상 제공 물품)도 시가 기준으로 수입에 산입해야 합니다.',
      severity: 'warning',
      lawRef: '소득세법 제24조',
    });
  }

  // 고소득 법인 전환 권고
  if (annualIncome >= 75_000_000) {
    flags.push({
      type: 'high_income',
      message: '연 수입 7,500만 원 이상은 법인 전환을 검토할 시점입니다. 세무사 상담을 권장합니다.',
      severity: 'info',
    });
  }

  // 면세사업자 사업장현황신고
  if (bizType === 'exempt') {
    flags.push({
      type: 'business_status_report',
      message: '면세사업자는 매년 1월 31일까지 사업장현황신고를 해야 합니다. 누락 시 과태료 50만 원.',
      severity: 'warning',
      lawRef: '소득세법 제78조',
    });
  }

  return flags;
}

function getRecommendedFlow(userType: UserType, bizType: BizType): RecommendedFlow {
  const flows: Record<UserType, RecommendedFlow> = {
    simple_creator: {
      steps: [
        { order: 1, title: '수익 확인', description: '플랫폼 정산 내역 다운로드 (달러 → 원화 환산)' },
        { order: 2, title: '경비 정리', description: '카메라·편집SW·스튜디오 등 경비 영수증 취합' },
        { order: 3, title: '계산기 입력', description: '크리택스 계산기에 수익/경비 입력' },
        { order: 4, title: '홈택스 신고', description: '홈택스 → 종합소득세 → 단순경비율 신고' },
      ],
      estimatedTime: '약 30분',
    },
    domestic_streamer: {
      steps: [
        { order: 1, title: '사업자 등록 확인', description: '과세사업자 등록 여부 확인 (921505 광고대행업)' },
        { order: 2, title: '부가세 준비', description: '별풍선·치즈 정산 내역 취합 (매출 집계)' },
        { order: 3, title: '부가세 신고', description: '1월/7월 부가세 확정신고 (홈택스)' },
        { order: 4, title: '종소세 신고', description: '5월 종합소득세 신고' },
      ],
      estimatedTime: '약 1~2시간',
    },
    multi_platform: {
      steps: [
        { order: 1, title: '플랫폼별 수익 분류', description: '영세율/과세/면세 유형별로 구분' },
        { order: 2, title: '부가세 체크', description: '국내 플랫폼 수익 부가세 의무 확인' },
        { order: 3, title: '경비 정리', description: '공통 경비 안분 계산' },
        { order: 4, title: '세무사 검토 권장', description: '복잡도가 높아 세무사 검토를 권장합니다' },
      ],
      estimatedTime: '약 2~3시간 (세무사 협의 시 단축 가능)',
    },
    high_income_creator: {
      steps: [
        { order: 1, title: '세무사 상담', description: '세금 부담 최소화 전략 수립' },
        { order: 2, title: '법인 전환 검토', description: '개인사업자 vs 법인 세금 비교' },
        { order: 3, title: '절세 계획 수립', description: 'IRP·노란우산·창업감면 등 모든 절세 항목 적용' },
        { order: 4, title: '신고 준비', description: '세무사와 함께 신고 자료 준비' },
      ],
      estimatedTime: '세무사 협의 필요',
    },
    commerce_creator: {
      steps: [
        { order: 1, title: '사업자 등록', description: '통신판매업(525104) 사업자 등록 확인' },
        { order: 2, title: '매출 집계', description: '공구 매출 전액 집계 (플랫폼 정산 내역서)' },
        { order: 3, title: '부가세 신고', description: '부가세 신고 (1월·7월)' },
        { order: 4, title: '종소세 신고', description: '5월 종합소득세 신고' },
      ],
      estimatedTime: '약 2시간',
    },
    freelancer: {
      steps: [
        { order: 1, title: '원천징수 확인', description: '3.3% 원천징수된 내역 홈택스에서 조회' },
        { order: 2, title: '수익 합산', description: '모든 수익 합산 (달러 → 원화 환산 포함)' },
        { order: 3, title: '계산기 입력', description: '크리택스 계산기로 납부/환급 금액 확인' },
        { order: 4, title: '홈택스 신고', description: '5월 종합소득세 신고 (환급 가능)' },
      ],
      estimatedTime: '약 20분',
    },
  };

  return flows[userType];
}

// ─────────────────────────────────────────────
// API 핸들러
// ─────────────────────────────────────────────

export async function POST(request: NextRequest): Promise<NextResponse<DiagnoseResponse | ErrorResponse>> {
  try {
    const body = await request.json() as DiagnoseRequest;

    // 입력 검증
    if (!Array.isArray(body.platforms) || body.platforms.length === 0) {
      return NextResponse.json({ success: false, error: 'platforms 배열이 필요합니다.' }, { status: 400 });
    }
    if (!Array.isArray(body.incomeTypes) || body.incomeTypes.length === 0) {
      return NextResponse.json({ success: false, error: 'incomeTypes 배열이 필요합니다.' }, { status: 400 });
    }
    if (typeof body.annualIncome !== 'number' || body.annualIncome < 0) {
      return NextResponse.json({ success: false, error: 'annualIncome은 0 이상의 숫자여야 합니다.' }, { status: 400 });
    }

    const { platforms, incomeTypes, bizType, annualIncome } = body;
    const hasDomesticPlatform = platforms.some(p => p === 'soop' || p === 'chzzk');

    // 유형 진단
    const userType = diagnoseUserType(platforms, incomeTypes, bizType, annualIncome);
    const { label: userTypeLabel, description: userTypeDescription } = USER_TYPE_META[userType];

    // 예상 세금 계산 (단순경비율 기준 추산)
    const { estimatedTax, effectiveTaxRate } = estimateTaxSimple(annualIncome);

    // 복잡도 점수
    const complexityScore = calculateComplexityScore(platforms, incomeTypes, bizType, annualIncome);

    // 세무사 필요 여부
    const requiresAccountant = complexityScore >= 4 || annualIncome >= 100_000_000;
    const requiresAccountantReason = requiresAccountant
      ? annualIncome >= 100_000_000
        ? '연 수입 1억 원 이상으로 세무사 상담을 강력 권장합니다.'
        : '소득 구조가 복잡하여 세무사 검토를 권장합니다.'
      : undefined;

    // 신고 유형 결정
    let filingType: FilingType = 'not_required';
    if (annualIncome > 0) {
      if (bizType === 'taxable' || hasDomesticPlatform) {
        filingType = 'comprehensive_vat';
      } else if (annualIncome >= 24_000_000 || complexityScore >= 3) {
        filingType = 'comprehensive_detailed';
      } else {
        filingType = 'comprehensive_simple';
      }
    }

    const response: DiagnoseResponse = {
      success: true,
      userType,
      userTypeLabel,
      userTypeDescription,
      recommendedFlow: getRecommendedFlow(userType, bizType),
      estimatedTax: {
        amount: estimatedTax,
        effectiveTaxRate,
        method: '단순경비율 64.1% 적용 추산 (소득세법 시행령 제143조)',
      },
      complexityScore,
      requiresAccountant,
      ...(requiresAccountantReason && { requiresAccountantReason }),
      filingType,
      filingDeadlines: getFilingDeadlines(bizType, hasDomesticPlatform),
      warningFlags: getWarningFlags(platforms, incomeTypes, bizType, annualIncome),
      disclaimer:
        '본 서비스는 참고용이며 법적 효력이 없습니다. 정확한 신고를 위해 세무사 상담 또는 국세상담센터(126) 문의를 권장합니다.',
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('[/api/diagnose] Error:', error);
    return NextResponse.json(
      { success: false, error: '진단 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

export async function GET(): Promise<NextResponse> {
  return NextResponse.json({ success: false, error: 'POST 요청만 지원합니다.' }, { status: 405 });
}
