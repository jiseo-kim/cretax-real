/**
 * 크리택스 — 종합소득세 계산 엔진 (2025년 귀속)
 *
 * 면책 문구: 본 서비스는 참고용이며 법적 효력이 없습니다.
 * 정확한 신고를 위해 세무사 상담 또는 국세상담센터(126) 문의를 권장합니다.
 *
 * 주요 법령 근거:
 * - 소득세법 제55조 (세율)
 * - 소득세법 제50조 (인적공제)
 * - 소득세법 제57조 (외국납부세액공제)
 * - 소득세법 시행령 제143조 (단순경비율 적용 기준)
 * - 조세특례제한법 제6조 (창업중소기업 세액감면)
 * - 부가세법 제22조 (영세율 — 외화 획득)
 */

// ─────────────────────────────────────────────
// 타입 정의
// ─────────────────────────────────────────────

export type Platform = 'youtube' | 'soop' | 'chzzk' | 'instagram' | 'x';

export type IncomeType =
  | 'adsense'          // 유튜브 애드센스
  | 'superchat'        // 유튜브 슈퍼챗
  | 'membership'       // 유튜브 멤버십
  | 'star'             // SOOP 별풍선
  | 'cheese'           // 치지직 치즈
  | 'sponsorship_cash' // 협찬 현금
  | 'sponsorship_goods'// 협찬 현물 (시가 산입)
  | 'commerce'         // 공동구매/통신판매
  | 'ads_revenue'      // X Ads Revenue Share
  | 'super_follow'     // X 슈퍼팔로우
  | 'reels_bonus'      // 인스타 릴스 보너스
  | 'subscription';    // 플랫폼 구독 수익

/** 사업자 유형 */
export type BizType =
  | 'none'      // 무등록 프리랜서
  | 'exempt'    // 면세사업자 (940306 미디어 콘텐츠 창작업)
  | 'taxable';  // 과세사업자 (921505 광고대행업 등)

/** 부가세 적용 여부 */
export type VatType = 'zero_rate' | 'taxable' | 'exempt';

/** 플랫폼 × 소득 유형 메타데이터 */
export interface IncomeTypeMeta {
  platform: Platform;
  incomeType: IncomeType;
  vatType: VatType;
  lawRef: string;
  description: string;
}

/** 수익 항목 */
export interface IncomeItem {
  platform: Platform;
  incomeType: IncomeType;
  /** 원화 기준 연간 수입금액 (원) */
  amount: number;
}

/** 공제 항목 */
export interface Deductions {
  /** 인적공제 (소득세법 제50조): 기본공제 1인당 150만 원 */
  personalDeduction: number;
  /** 노란우산공제 납입액 (중소기업협동조합법 제115조) */
  smallbizDeduction: number;
  /** IRP/연금계좌 납입액 (소득세법 제59조의3) */
  irpContribution: number;
  /** 기타 소득공제 합계 */
  otherDeductions: number;
}

/** 세액 공제/감면 항목 */
export interface TaxCredits {
  /** 창업중소기업 세액감면율 0~1 (조세특례제한법 제6조) */
  startupReductionRate: number;
  /** 외국납부세액 (소득세법 제57조): 구글·X 원천징수액 원화 환산 */
  foreignTaxPaid: number;
  /** 원천징수된 세액 (3.3% 협찬 등) */
  withheldTax: number;
  /** IRP 세액공제 — irpContribution 기준 자동 계산 */
  irpTaxCredit?: number;
}

/** 세금 계산 입력값 */
export interface TaxCalculationInput {
  incomes: IncomeItem[];
  expenses: number;
  deductions: Deductions;
  credits: TaxCredits;
  bizType: BizType;
  /** 사업 개시 연도 (창업감면 적용 여부 판단) */
  bizStartYear?: number;
  /** 단순경비율 강제 사용 여부 (미지정 시 자동 선택) */
  useSimpleExpenseRate?: boolean;
}

/** 계산 결과 상세 내역 */
export interface TaxBreakdown {
  totalRevenue: number;
  expenseMethod: 'simple_rate' | 'actual' | 'standard_rate';
  appliedExpense: number;
  simpleRateExpense: number;
  actualExpense: number;
  businessIncome: number;
  totalDeductions: number;
  taxableIncome: number;
  grossTax: number;
  taxBracketDetails: TaxBracketDetail[];
  startupReduction: number;
  irpTaxCredit: number;
  foreignTaxCredit: number;
  withheldTax: number;
  totalCredits: number;
  finalTax: number;
  localIncomeTax: number;
  vatObligation: VatObligation;
}

export interface TaxBracketDetail {
  min: number;
  max: number | null;
  rate: number;
  taxableAmount: number;
  taxAmount: number;
  lawRef: string;
}

export interface VatObligation {
  hasTaxableIncome: boolean;
  taxableAmount: number;
  estimatedVat: number;
  lawRef: string;
}

/** 최종 계산 결과 */
export interface TaxCalculationResult {
  taxAmount: number;       // 최종 납부 세액 (지방소득세 포함)
  refundAmount: number;    // 환급액 (0 이상일 때만)
  breakdown: TaxBreakdown;
  effectiveTaxRate: number; // 실효세율 (%)
  disclaimer: string;
}

// ─────────────────────────────────────────────
// 상수 정의
// ─────────────────────────────────────────────

/**
 * 2025년 귀속 종합소득세 세율 구간 (소득세법 제55조)
 * 단위: 원
 */
const TAX_BRACKETS: Array<{
  min: number;
  max: number | null;
  rate: number;
  deduction: number; // 누진공제액
  lawRef: string;
}> = [
  { min: 0,           max: 14_000_000,  rate: 0.06, deduction: 0,          lawRef: '소득세법 제55조 제1항 1호' },
  { min: 14_000_000,  max: 50_000_000,  rate: 0.15, deduction: 1_260_000,  lawRef: '소득세법 제55조 제1항 2호' },
  { min: 50_000_000,  max: 88_000_000,  rate: 0.24, deduction: 5_760_000,  lawRef: '소득세법 제55조 제1항 3호' },
  { min: 88_000_000,  max: 150_000_000, rate: 0.35, deduction: 15_440_000, lawRef: '소득세법 제55조 제1항 4호' },
  { min: 150_000_000, max: 300_000_000, rate: 0.38, deduction: 19_940_000, lawRef: '소득세법 제55조 제1항 5호' },
  { min: 300_000_000, max: 500_000_000, rate: 0.40, deduction: 25_940_000, lawRef: '소득세법 제55조 제1항 6호' },
  { min: 500_000_000, max: 1_000_000_000, rate: 0.42, deduction: 35_940_000, lawRef: '소득세법 제55조 제1항 7호' },
  { min: 1_000_000_000, max: null,       rate: 0.45, deduction: 65_940_000, lawRef: '소득세법 제55조 제1항 8호' },
];

/**
 * 단순경비율 64.1% (업종코드 940306 — 미디어 콘텐츠 창작업)
 * 근거: 국세청 고시 (소득세법 시행령 제143조 위임)
 */
const SIMPLE_EXPENSE_RATE = 0.641;

/**
 * 기준경비율 (940306 기준, 직전연도 수입 2,400만 원 이상 시 적용)
 * 국세청 고시 기준 참조값 (실제 신고 시 국세청 홈택스 확인 필요)
 */
const STANDARD_EXPENSE_RATE = 0.188;

/** 단순경비율 적용 기준 수입금액 (소득세법 시행령 제143조) */
const SIMPLE_RATE_THRESHOLD = 24_000_000;

/** 기본 인적공제 1인당 금액 (소득세법 제50조 제1항) */
const PERSONAL_DEDUCTION_PER_PERSON = 1_500_000;

/** IRP 세액공제율 (소득세법 제59조의3): 소득 5,500만 원 이하 16.5%, 초과 13.2% */
const IRP_CREDIT_RATE_LOW = 0.165;
const IRP_CREDIT_RATE_HIGH = 0.132;
const IRP_CREDIT_INCOME_THRESHOLD = 55_000_000;
/** IRP 세액공제 한도 */
const IRP_MAX_CONTRIBUTION = 9_000_000;

/** 지방소득세율 (소득세법 제89조, 지방세법 제91조): 소득세의 10% */
const LOCAL_INCOME_TAX_RATE = 0.10;

/** 창업감면 최대 적용 소득 한도 (조세특례제한법 제6조) */
const STARTUP_REDUCTION_INCOME_LIMIT = 200_000_000;

// ─────────────────────────────────────────────
// 플랫폼별 부가세 분류 로직
// ─────────────────────────────────────────────

/**
 * 플랫폼 × 소득유형별 부가세 분류 메타데이터
 * 영세율: 해외 법인 → 외화 수령 (부가세법 제22조)
 * 과세: 국내 플랫폼 (SOOP 별풍선, 치지직 치즈 등)
 * 면세: 940306 인적 용역 (부가세법 제26조)
 */
const INCOME_TYPE_META: IncomeTypeMeta[] = [
  // 유튜브 — 해외 법인 → 영세율
  { platform: 'youtube', incomeType: 'adsense',      vatType: 'zero_rate', lawRef: '부가세법 제22조', description: '유튜브 애드센스 (구글 — 영세율)' },
  { platform: 'youtube', incomeType: 'superchat',    vatType: 'zero_rate', lawRef: '부가세법 제22조', description: '유튜브 슈퍼챗 (영세율)' },
  { platform: 'youtube', incomeType: 'membership',   vatType: 'zero_rate', lawRef: '부가세법 제22조', description: '유튜브 멤버십 (영세율)' },
  // SOOP — 국내 플랫폼 → 과세
  { platform: 'soop',    incomeType: 'star',         vatType: 'taxable',   lawRef: '부가세법 제4조',  description: 'SOOP 별풍선 (국내 과세)' },
  { platform: 'soop',    incomeType: 'subscription', vatType: 'taxable',   lawRef: '부가세법 제4조',  description: 'SOOP 구독 (국내 과세)' },
  // 치지직 — 국내 플랫폼 → 과세
  { platform: 'chzzk',   incomeType: 'cheese',       vatType: 'taxable',   lawRef: '부가세법 제4조',  description: '치지직 치즈 (국내 과세)' },
  { platform: 'chzzk',   incomeType: 'subscription', vatType: 'taxable',   lawRef: '부가세법 제4조',  description: '치지직 구독 (국내 과세)' },
  // 인스타그램
  { platform: 'instagram', incomeType: 'reels_bonus',       vatType: 'zero_rate', lawRef: '부가세법 제22조', description: '인스타 릴스 보너스 (메타 — 영세율)' },
  { platform: 'instagram', incomeType: 'sponsorship_cash',  vatType: 'taxable',   lawRef: '부가세법 제4조',  description: '협찬 현금 (과세)' },
  { platform: 'instagram', incomeType: 'sponsorship_goods', vatType: 'taxable',   lawRef: '소득세법 제24조', description: '협찬 현물 (시가 산입 — 과세)' },
  { platform: 'instagram', incomeType: 'commerce',          vatType: 'taxable',   lawRef: '부가세법 제4조',  description: '공동구매/통신판매 (과세)' },
  // X (트위터) — 해외 법인 → 영세율
  { platform: 'x', incomeType: 'ads_revenue',  vatType: 'zero_rate', lawRef: '부가세법 제22조', description: 'X Ads Revenue Share (영세율)' },
  { platform: 'x', incomeType: 'super_follow', vatType: 'zero_rate', lawRef: '부가세법 제22조', description: 'X 슈퍼팔로우 (영세율)' },
  // 공통 — 협찬
  { platform: 'youtube',   incomeType: 'sponsorship_cash',  vatType: 'taxable', lawRef: '부가세법 제4조',  description: '협찬 현금 (과세)' },
  { platform: 'youtube',   incomeType: 'sponsorship_goods', vatType: 'taxable', lawRef: '소득세법 제24조', description: '협찬 현물 (시가 산입 — 과세)' },
  { platform: 'soop',      incomeType: 'sponsorship_cash',  vatType: 'taxable', lawRef: '부가세법 제4조',  description: '협찬 현금 (과세)' },
  { platform: 'chzzk',     incomeType: 'sponsorship_cash',  vatType: 'taxable', lawRef: '부가세법 제4조',  description: '협찬 현금 (과세)' },
  { platform: 'x',         incomeType: 'sponsorship_cash',  vatType: 'taxable', lawRef: '부가세법 제4조',  description: '협찬 현금 (과세)' },
];

/**
 * 소득 유형 메타데이터 조회
 */
export function getIncomeTypeMeta(platform: Platform, incomeType: IncomeType): IncomeTypeMeta | undefined {
  return INCOME_TYPE_META.find(m => m.platform === platform && m.incomeType === incomeType);
}

/**
 * 플랫폼별 수익의 부가세 분류 자동 판단
 * - 해외 플랫폼 (구글/메타/X) → 영세율 (부가세법 제22조)
 * - 국내 플랫폼 (SOOP/치지직) → 과세 (부가세법 제4조)
 */
export function classifyVatType(platform: Platform, incomeType: IncomeType): VatType {
  const meta = getIncomeTypeMeta(platform, incomeType);
  if (meta) return meta.vatType;

  // 기본값: 플랫폼 기준 추론
  const overseasPlatforms: Platform[] = ['youtube', 'x', 'instagram'];
  if (overseasPlatforms.includes(platform)) return 'zero_rate';
  return 'taxable';
}

// ─────────────────────────────────────────────
// 경비 계산 로직
// ─────────────────────────────────────────────

/**
 * 단순경비율 vs 실제경비 비교 후 유리한 방법 결정
 *
 * 적용 조건 (소득세법 시행령 제143조):
 * - 직전연도 수입금액 2,400만 원 미만 → 단순경비율 사용 가능
 * - 2,400만 원 이상 → 기준경비율 적용 (또는 장부 기장)
 *
 * @returns { method, amount, simpleAmount, actualAmount }
 */
export function calculateExpense(
  totalRevenue: number,
  actualExpenses: number,
  forceSimpleRate?: boolean
): {
  method: 'simple_rate' | 'actual' | 'standard_rate';
  amount: number;
  simpleRateAmount: number;
  actualAmount: number;
} {
  const simpleRateAmount = Math.round(totalRevenue * SIMPLE_EXPENSE_RATE);
  const standardRateAmount = Math.round(totalRevenue * STANDARD_EXPENSE_RATE);

  if (forceSimpleRate) {
    return { method: 'simple_rate', amount: simpleRateAmount, simpleRateAmount, actualAmount: actualExpenses };
  }

  // 단순경비율 적용 가능 여부 (소득세법 시행령 제143조)
  const canUseSimpleRate = totalRevenue < SIMPLE_RATE_THRESHOLD;

  if (canUseSimpleRate) {
    // 단순경비율 vs 실제경비 중 큰 값 사용 (납세자에게 유리한 방법)
    if (simpleRateAmount >= actualExpenses) {
      return { method: 'simple_rate', amount: simpleRateAmount, simpleRateAmount, actualAmount: actualExpenses };
    } else {
      return { method: 'actual', amount: actualExpenses, simpleRateAmount, actualAmount: actualExpenses };
    }
  } else {
    // 기준경비율 vs 실제경비 비교
    if (actualExpenses >= standardRateAmount) {
      return { method: 'actual', amount: actualExpenses, simpleRateAmount, actualAmount: actualExpenses };
    } else {
      return { method: 'standard_rate', amount: standardRateAmount, simpleRateAmount, actualAmount: actualExpenses };
    }
  }
}

// ─────────────────────────────────────────────
// 세율 계산 (소득세법 제55조)
// ─────────────────────────────────────────────

/**
 * 종합소득세 산출세액 계산 (소득세법 제55조)
 * 누진세율 8단계 (6%~45%)
 */
export function calculateGrossTax(taxableIncome: number): {
  grossTax: number;
  bracketDetails: TaxBracketDetail[];
} {
  if (taxableIncome <= 0) {
    return { grossTax: 0, bracketDetails: [] };
  }

  const bracketDetails: TaxBracketDetail[] = [];
  let remainingIncome = taxableIncome;
  let totalTax = 0;

  for (const bracket of TAX_BRACKETS) {
    if (remainingIncome <= 0) break;

    const bracketSize = bracket.max !== null
      ? bracket.max - bracket.min
      : Infinity;

    const taxableInBracket = Math.min(remainingIncome, bracketSize);
    const taxInBracket = Math.round(taxableInBracket * bracket.rate);

    if (taxableInBracket > 0) {
      bracketDetails.push({
        min: bracket.min,
        max: bracket.max,
        rate: bracket.rate,
        taxableAmount: taxableInBracket,
        taxAmount: taxInBracket,
        lawRef: bracket.lawRef,
      });
    }

    totalTax += taxInBracket;
    remainingIncome -= taxableInBracket;
  }

  // 누진공제 방식으로 검증 (두 방식 결과 동일해야 함)
  const applicableBracket = [...TAX_BRACKETS].reverse().find(b => taxableIncome >= b.min);
  if (applicableBracket) {
    const verifiedTax = Math.round(taxableIncome * applicableBracket.rate - applicableBracket.deduction);
    // 누진공제 방식 우선 사용 (더 정확)
    return { grossTax: Math.max(0, verifiedTax), bracketDetails };
  }

  return { grossTax: Math.max(0, totalTax), bracketDetails };
}

// ─────────────────────────────────────────────
// IRP 세액공제 계산 (소득세법 제59조의3)
// ─────────────────────────────────────────────

/**
 * IRP/연금계좌 세액공제 계산
 * - 소득 5,500만 원 이하: 16.5%
 * - 소득 5,500만 원 초과: 13.2%
 * - 한도: 연 900만 원
 */
export function calculateIrpTaxCredit(irpContribution: number, businessIncome: number): number {
  const effectiveContribution = Math.min(irpContribution, IRP_MAX_CONTRIBUTION);
  const rate = businessIncome <= IRP_CREDIT_INCOME_THRESHOLD ? IRP_CREDIT_RATE_LOW : IRP_CREDIT_RATE_HIGH;
  return Math.round(effectiveContribution * rate);
}

// ─────────────────────────────────────────────
// 창업감면 계산 (조세특례제한법 제6조)
// ─────────────────────────────────────────────

/**
 * 창업중소기업 세액감면 계산
 * - 사업 개시 후 5년간 적용
 * - 수도권 과밀억제권역 외 창업: 100% 감면
 * - 수도권 내 창업: 50% 감면
 * - 한도: 연 2억 원 소득까지
 */
export function calculateStartupReduction(
  grossTax: number,
  reductionRate: number, // 0.5 or 1.0
  bizStartYear: number,
  currentYear: number = 2025
): number {
  if (reductionRate <= 0) return 0;
  const yearsSinceStart = currentYear - bizStartYear;
  if (yearsSinceStart < 0 || yearsSinceStart >= 5) return 0; // 5년 초과 시 적용 불가

  const maxCredit = Math.round(STARTUP_REDUCTION_INCOME_LIMIT * reductionRate * 0.38); // 보수적 추산
  const reduction = Math.round(grossTax * reductionRate);
  return Math.min(reduction, maxCredit);
}

// ─────────────────────────────────────────────
// 부가세 의무 계산
// ─────────────────────────────────────────────

/**
 * 과세 소득 기반 부가세 의무 계산
 * - 국내 플랫폼 수익(별풍선·치즈 등)은 부가세 과세
 * - 해외 플랫폼 수익은 영세율 (납부액 0, 신고 의무는 있음)
 */
export function calculateVatObligation(incomes: IncomeItem[]): VatObligation {
  const taxableAmount = incomes
    .filter(item => classifyVatType(item.platform, item.incomeType) === 'taxable')
    .reduce((sum, item) => sum + item.amount, 0);

  const estimatedVat = Math.round(taxableAmount * 0.1); // 부가세 10%

  return {
    hasTaxableIncome: taxableAmount > 0,
    taxableAmount,
    estimatedVat,
    lawRef: '부가세법 제4조, 제22조',
  };
}

// ─────────────────────────────────────────────
// 메인 세금 계산 함수
// ─────────────────────────────────────────────

/**
 * 종합소득세 최종 계산
 *
 * 계산 흐름:
 * 1. 총수입금액 합산
 * 2. 필요경비 계산 (단순경비율 vs 실제경비 비교)
 * 3. 사업소득금액 = 수입 - 경비
 * 4. 과세표준 = 사업소득 - 소득공제 합계
 * 5. 산출세액 = 과세표준 × 세율 (소득세법 제55조)
 * 6. 결정세액 = 산출세액 - 세액공제 - 세액감면
 * 7. 납부세액 = 결정세액 + 지방소득세(10%) - 기납부세액
 */
export function calculateTax(input: TaxCalculationInput): TaxCalculationResult {
  const currentYear = 2025;

  // 1. 총수입금액 합산 (원 단위)
  const totalRevenue = input.incomes.reduce((sum, item) => sum + item.amount, 0);

  // 2. 필요경비 계산 (소득세법 제27조)
  const expenseResult = calculateExpense(totalRevenue, input.expenses, input.useSimpleExpenseRate);

  // 3. 사업소득금액
  const businessIncome = Math.max(0, totalRevenue - expenseResult.amount);

  // 4. 소득공제 합계
  // 인적공제 (소득세법 제50조): 기본공제 150만 원 × 인원 수
  const personalDeduction = input.deductions.personalDeduction > 0
    ? input.deductions.personalDeduction
    : PERSONAL_DEDUCTION_PER_PERSON; // 기본 1인 적용

  // 노란우산공제 한도 적용 (중소기업협동조합법 제115조)
  const smallbizDeductionLimit =
    businessIncome <= 40_000_000 ? 5_000_000 :
    businessIncome <= 100_000_000 ? 3_000_000 : 2_000_000;
  const smallbizDeduction = Math.min(input.deductions.smallbizDeduction, smallbizDeductionLimit);

  const totalDeductions = personalDeduction
    + smallbizDeduction
    + input.deductions.otherDeductions;

  // 5. 과세표준
  const taxableIncome = Math.max(0, businessIncome - totalDeductions);

  // 6. 산출세액 (소득세법 제55조)
  const { grossTax, bracketDetails } = calculateGrossTax(taxableIncome);

  // 7. 세액감면 — 창업중소기업 (조세특례제한법 제6조)
  const startupReduction = input.bizStartYear
    ? calculateStartupReduction(
        grossTax,
        input.credits.startupReductionRate,
        input.bizStartYear,
        currentYear
      )
    : 0;

  // 8. 세액공제
  const irpTaxCredit = calculateIrpTaxCredit(
    input.deductions.irpContribution,
    businessIncome
  );

  // 외국납부세액공제 (소득세법 제57조)
  const foreignTaxCredit = Math.min(input.credits.foreignTaxPaid, grossTax - startupReduction);

  const totalCredits = startupReduction + irpTaxCredit + foreignTaxCredit;

  // 9. 결정세액
  const determinedTax = Math.max(0, grossTax - totalCredits);

  // 10. 지방소득세 (소득세법 제89조, 지방세법 제91조): 소득세의 10%
  const localIncomeTax = Math.round(determinedTax * LOCAL_INCOME_TAX_RATE);

  // 11. 납부/환급 세액 = 결정세액 + 지방소득세 - 기납부세액(원천징수 등)
  const totalTaxBeforeWithholding = determinedTax + localIncomeTax;
  const withheldTax = input.credits.withheldTax;
  const finalNetTax = totalTaxBeforeWithholding - withheldTax;

  // 부가세 의무
  const vatObligation = calculateVatObligation(input.incomes);

  const breakdown: TaxBreakdown = {
    totalRevenue,
    expenseMethod: expenseResult.method,
    appliedExpense: expenseResult.amount,
    simpleRateExpense: expenseResult.simpleRateAmount,
    actualExpense: expenseResult.actualAmount,
    businessIncome,
    totalDeductions,
    taxableIncome,
    grossTax,
    taxBracketDetails: bracketDetails,
    startupReduction,
    irpTaxCredit,
    foreignTaxCredit,
    withheldTax,
    totalCredits,
    finalTax: determinedTax,
    localIncomeTax,
    vatObligation,
  };

  const effectiveTaxRate = totalRevenue > 0
    ? Math.round((totalTaxBeforeWithholding / totalRevenue) * 10000) / 100
    : 0;

  return {
    taxAmount: Math.max(0, finalNetTax),
    refundAmount: finalNetTax < 0 ? Math.abs(finalNetTax) : 0,
    breakdown,
    effectiveTaxRate,
    disclaimer:
      '본 서비스는 참고용이며 법적 효력이 없습니다. 정확한 신고를 위해 세무사 상담 또는 국세상담센터(126) 문의를 권장합니다.',
  };
}

// ─────────────────────────────────────────────
// 편의 함수
// ─────────────────────────────────────────────

/**
 * 단순 예상 세금 빠른 계산 (진단용)
 * 단순경비율 64.1%, 기본 인적공제 150만 원 적용
 */
export function estimateTaxSimple(annualIncome: number): {
  estimatedTax: number;
  effectiveTaxRate: number;
} {
  const expense = Math.round(annualIncome * SIMPLE_EXPENSE_RATE);
  const businessIncome = Math.max(0, annualIncome - expense);
  const taxableIncome = Math.max(0, businessIncome - PERSONAL_DEDUCTION_PER_PERSON);
  const { grossTax } = calculateGrossTax(taxableIncome);
  const localTax = Math.round(grossTax * LOCAL_INCOME_TAX_RATE);
  const totalTax = grossTax + localTax;
  const effectiveTaxRate = annualIncome > 0
    ? Math.round((totalTax / annualIncome) * 10000) / 100
    : 0;
  return { estimatedTax: totalTax, effectiveTaxRate };
}

/**
 * 단순경비율 vs 실제경비 절세 효과 비교
 */
export function compareExpenseMethods(
  annualIncome: number,
  actualExpenses: number
): {
  simpleRateExpense: number;
  actualExpense: number;
  betterMethod: 'simple_rate' | 'actual';
  savingAmount: number;
} {
  const simpleRateExpense = Math.round(annualIncome * SIMPLE_EXPENSE_RATE);
  const diff = simpleRateExpense - actualExpenses;

  return {
    simpleRateExpense,
    actualExpense: actualExpenses,
    betterMethod: diff >= 0 ? 'simple_rate' : 'actual',
    savingAmount: Math.abs(diff),
  };
}
