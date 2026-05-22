/**
 * 크리택스 — 절세 추천 엔진
 *
 * 면책 문구: 본 서비스는 참고용이며 법적 효력이 없습니다.
 * 정확한 신고를 위해 세무사 상담 또는 국세상담센터(126) 문의를 권장합니다.
 *
 * 주요 법령 근거:
 * - 소득세법 제59조의3 (IRP/연금계좌 세액공제)
 * - 조세특례제한법 제6조 (창업중소기업 세액감면)
 * - 중소기업협동조합법 제115조 (노란우산공제)
 * - 소득세법 제57조 (외국납부세액공제)
 * - 소득세법 제27조 (필요경비 산입)
 */

import type { Platform, BizType } from './taxCalculator';

// ─────────────────────────────────────────────
// 타입 정의
// ─────────────────────────────────────────────

export interface SavingsTip {
  id: string;
  title: string;
  description: string;
  /** 예상 절세액 (원). 정확한 계산 불가 시 null */
  estimatedSaving: number | null;
  /** 우선순위 (1이 가장 높음) */
  priority: number;
  /** 적용 가능 여부 */
  applicable: boolean;
  /** 적용 불가 사유 (applicable=false일 때) */
  notApplicableReason?: string;
  lawRef: string;
  actionUrl?: string;
  /** 절세 카테고리 */
  category: SavingsCategory;
}

export type SavingsCategory =
  | 'tax_reduction'    // 세액감면
  | 'tax_credit'       // 세액공제
  | 'income_deduction' // 소득공제
  | 'expense'          // 경비 처리
  | 'structure'        // 사업 구조 변경
  | 'compliance';      // 신고/납부 리스크 방지

export interface SavingsEngineInput {
  currentTax: number;           // 현재 산출 세액 (원)
  income: number;               // 연간 수입금액 (원)
  bizType: BizType;             // 사업자 유형
  platforms: Platform[];        // 활성 플랫폼
  bizStartYear?: number;        // 사업 개시 연도
  currentYear?: number;         // 현재 귀속 연도
  expenseRatio?: number;        // 현재 경비 비율 (0~1)
  irpContribution?: number;     // 현재 IRP 납입액 (원)
  smallbizContribution?: number; // 노란우산공제 납입액 (원)
  hasW8BEN?: boolean;           // W-8BEN 제출 여부 (유튜브 수익자)
  inMetropolisArea?: boolean;   // 수도권 과밀억제권역 거주 여부
}

export interface SavingsEngineResult {
  tips: SavingsTip[];
  totalEstimatedSaving: number;
  disclaimer: string;
}

// ─────────────────────────────────────────────
// 상수
// ─────────────────────────────────────────────

/** 단순경비율 64.1% (940306 기준, 국세청 고시) */
const SIMPLE_EXPENSE_RATE = 0.641;
/** 법인 전환 검토 기준 수입금액 */
const CORP_CONVERSION_THRESHOLD = 75_000_000;
/** IRP 최대 납입 한도 (소득세법 제59조의3) */
const IRP_MAX = 9_000_000;
/** 노란우산공제 최대 공제 한도 (소득별) */
function getSmallbizDeductionLimit(income: number): number {
  if (income <= 40_000_000) return 5_000_000;
  if (income <= 100_000_000) return 3_000_000;
  return 2_000_000;
}

// ─────────────────────────────────────────────
// 개별 절세 팁 생성 함수
// ─────────────────────────────────────────────

/** ① 창업중소기업 세액감면 (조세특례제한법 제6조) */
function checkStartupReduction(input: SavingsEngineInput): SavingsTip {
  const { bizStartYear, currentYear = 2025, inMetropolisArea, currentTax } = input;
  const id = 'startup_reduction';

  if (!bizStartYear) {
    return {
      id, title: '창업중소기업 세액감면',
      description: '사업 개시 후 5년간 소득세의 50~100%를 감면받을 수 있습니다. 사업 개시 연도를 입력하면 적용 가능 여부를 확인할 수 있습니다.',
      estimatedSaving: null, priority: 1, applicable: false,
      notApplicableReason: '사업 개시 연도 미입력',
      lawRef: '조세특례제한법 제6조',
      actionUrl: 'https://www.nts.go.kr',
      category: 'tax_reduction',
    };
  }

  const yearsSinceStart = currentYear - bizStartYear;

  if (yearsSinceStart < 0 || yearsSinceStart >= 5) {
    return {
      id, title: '창업중소기업 세액감면',
      description: '창업 후 5년이 경과하여 해당 감면이 적용되지 않습니다.',
      estimatedSaving: 0, priority: 5, applicable: false,
      notApplicableReason: `창업 후 ${yearsSinceStart}년 경과 (5년 초과)`,
      lawRef: '조세특례제한법 제6조',
      category: 'tax_reduction',
    };
  }

  const reductionRate = inMetropolisArea ? 0.5 : 1.0; // 수도권 내 50%, 외 100%
  const estimatedSaving = Math.round(currentTax * reductionRate);
  const remainingYears = 4 - yearsSinceStart;

  return {
    id,
    title: '창업중소기업 세액감면',
    description: `창업 ${yearsSinceStart + 1}년차 적용 가능! 소득세의 ${reductionRate * 100}%를 감면받을 수 있습니다. `
      + `(수도권 ${inMetropolisArea ? '과밀억제권역 내 → 50% 감면' : '외 → 100% 감면'}) `
      + `잔여 감면 가능 기간: 약 ${remainingYears}년`,
    estimatedSaving,
    priority: 1,
    applicable: true,
    lawRef: '조세특례제한법 제6조',
    actionUrl: 'https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?mi=2372&cntntsId=7727',
    category: 'tax_reduction',
  };
}

/** ② IRP/연금계좌 세액공제 (소득세법 제59조의3) */
function checkIrpCredit(input: SavingsEngineInput): SavingsTip {
  const { irpContribution = 0, income } = input;
  const id = 'irp_credit';

  const remaining = Math.max(0, IRP_MAX - irpContribution);
  const creditRate = income <= 55_000_000 ? 0.165 : 0.132;
  const currentCredit = Math.round(irpContribution * creditRate);
  const maxCredit = Math.round(IRP_MAX * creditRate);
  const additionalSaving = Math.round(remaining * creditRate);

  if (irpContribution >= IRP_MAX) {
    return {
      id, title: 'IRP 세액공제 (한도 달성)',
      description: `IRP 연 900만 원 납입 완료! 최대 ${maxCredit.toLocaleString()}원 세액공제 적용 중입니다. 훌륭합니다.`,
      estimatedSaving: currentCredit, priority: 5, applicable: true,
      lawRef: '소득세법 제59조의3',
      actionUrl: 'https://www.nps.or.kr',
      category: 'tax_credit',
    };
  }

  if (irpContribution === 0) {
    return {
      id, title: 'IRP(개인형 퇴직연금) 세액공제',
      description: `연 최대 900만 원 납입 시 ${maxCredit.toLocaleString()}원 세액공제 가능. `
        + `크리에이터는 직장인 퇴직금이 없으므로 IRP가 핵심 절세 수단입니다. `
        + `세액공제율 ${(creditRate * 100).toFixed(1)}% (소득 ${income <= 55_000_000 ? '5,500만 원 이하' : '5,500만 원 초과'} 기준)`,
      estimatedSaving: maxCredit, priority: 2, applicable: true,
      lawRef: '소득세법 제59조의3',
      actionUrl: 'https://www.nps.or.kr',
      category: 'tax_credit',
    };
  }

  return {
    id, title: 'IRP 세액공제 추가 납입 가능',
    description: `현재 ${irpContribution.toLocaleString()}원 납입 중. `
      + `${remaining.toLocaleString()}원 추가 납입 시 ${additionalSaving.toLocaleString()}원 추가 절세 가능.`,
    estimatedSaving: additionalSaving, priority: 2, applicable: true,
    lawRef: '소득세법 제59조의3',
    actionUrl: 'https://www.nps.or.kr',
    category: 'tax_credit',
  };
}

/** ③ 노란우산공제 (중소기업협동조합법 제115조) */
function checkSmallbizDeduction(input: SavingsEngineInput): SavingsTip {
  const { smallbizContribution = 0, income, currentTax } = input;
  const id = 'smallbiz_deduction';

  const limit = getSmallbizDeductionLimit(income);
  const remaining = Math.max(0, limit - smallbizContribution);

  // 소득세 최고 세율 구간 추정으로 절세액 계산
  const estimatedMarginalRate = income > 88_000_000 ? 0.35 : income > 50_000_000 ? 0.24 : 0.15;
  const estimatedSaving = Math.round(remaining * estimatedMarginalRate);

  if (smallbizContribution >= limit) {
    return {
      id, title: '노란우산공제 (한도 달성)',
      description: `소득 구간 기준 최대 공제 한도(${limit.toLocaleString()}원)를 이미 달성하셨습니다.`,
      estimatedSaving: Math.round(limit * estimatedMarginalRate), priority: 5, applicable: true,
      lawRef: '중소기업협동조합법 제115조',
      category: 'income_deduction',
    };
  }

  return {
    id, title: '노란우산공제 (소득공제)',
    description: `월 5~100만 원 납입 → 연 최대 ${limit.toLocaleString()}원 소득공제. `
      + `사업자등록 없이도 가입 가능합니다. `
      + `${remaining.toLocaleString()}원 추가 납입 시 약 ${estimatedSaving.toLocaleString()}원 절세 예상.`,
    estimatedSaving: estimatedSaving, priority: 3, applicable: true,
    lawRef: '중소기업협동조합법 제115조',
    actionUrl: 'https://www.kbiz.or.kr/ko/contents/yell/main.do',
    category: 'income_deduction',
  };
}

/** ④ W-8BEN 미제출 감지 (소득세법 제57조 / 한미 조세조약) */
function checkW8BEN(input: SavingsEngineInput): SavingsTip | null {
  const { platforms, hasW8BEN } = input;
  const id = 'w8ben';

  const hasYoutube = platforms.includes('youtube') || platforms.includes('x');
  if (!hasYoutube) return null; // 유튜브/X 수익 없으면 해당 없음

  if (hasW8BEN === true) {
    return {
      id, title: 'W-8BEN 제출 완료',
      description: 'W-8BEN 제출로 미국 원천세 감면 및 외국납부세액공제를 적용받을 수 있습니다. (한미 조세조약 기준 0~10%)',
      estimatedSaving: null, priority: 5, applicable: true,
      lawRef: '소득세법 제57조 (외국납부세액공제), 한미 조세조약',
      category: 'tax_credit',
    };
  }

  // W-8BEN 미제출 시 구글이 24% 원천징수
  return {
    id, title: 'W-8BEN 미제출 — 즉시 제출 필요!',
    description: 'W-8BEN 미제출 시 구글(YouTube)/X가 수익의 24%를 미국 세금으로 원천징수합니다. '
      + '제출 완료 시 한미 조세조약으로 0~10%로 감면되며, '
      + '납부한 미국 세금은 국내 종소세에서 공제됩니다 (이중과세 방지). '
      + 'AdSense → 결제 → 세금 정보에서 즉시 제출하세요.',
    estimatedSaving: null, priority: 1, applicable: true,
    lawRef: '소득세법 제57조 (외국납부세액공제), 한미 조세조약',
    actionUrl: 'https://support.google.com/adsense/answer/1710858',
    category: 'compliance',
  };
}

/** ⑤ 경비 누락 감지 (소득세법 제27조) */
function checkExpenseUnderreporting(input: SavingsEngineInput): SavingsTip | null {
  const { expenseRatio, income, currentTax } = input;
  const id = 'expense_underreporting';

  if (expenseRatio === undefined || expenseRatio === null) return null;

  // 단순경비율 64.1% 대비 실제 경비 비율이 낮으면 경고
  if (expenseRatio >= SIMPLE_EXPENSE_RATE) return null; // 이미 충분히 경비 처리 중

  const potentialExpense = Math.round(income * SIMPLE_EXPENSE_RATE) - Math.round(income * expenseRatio);
  const estimatedMarginalRate = income > 88_000_000 ? 0.35 : income > 50_000_000 ? 0.24 : 0.15;
  const estimatedSaving = Math.round(potentialExpense * estimatedMarginalRate);

  return {
    id, title: '경비 누락 가능성 감지',
    description: `현재 경비 비율(${(expenseRatio * 100).toFixed(0)}%)이 업종 단순경비율(64.1%)보다 낮습니다. `
      + '카메라·편집SW·스튜디오 임차료·외주 편집비 등 누락된 경비를 추가 확인하세요. '
      + `추가 인정 시 약 ${estimatedSaving.toLocaleString()}원 절세 가능. `
      + '영수증·계좌 이체 내역 5년 보관 필수 (국세기본법 제85조의3)',
    estimatedSaving, priority: 2, applicable: true,
    lawRef: '소득세법 제27조 (필요경비 산입), 국세기본법 제85조의3',
    category: 'expense',
  };
}

/** ⑥ 법인 전환 검토 (수입 7,500만 원 이상) */
function checkCorporateConversion(input: SavingsEngineInput): SavingsTip | null {
  const { income } = input;
  const id = 'corporate_conversion';

  if (income < CORP_CONVERSION_THRESHOLD) return null;

  // 개인 vs 법인 세율 차이 단순 추산
  // 법인세율: 2억 이하 9%, 200억 이하 19%
  const estimatedPersonalTaxRate = income > 150_000_000 ? 0.38 : income > 88_000_000 ? 0.35 : 0.24;
  const estimatedCorpTaxRate = income <= 200_000_000 ? 0.09 : 0.19;
  const savingEstimate = Math.round(income * (estimatedPersonalTaxRate - estimatedCorpTaxRate) * 0.5); // 보수적 추산

  return {
    id, title: '법인 전환 검토',
    description: `연 수입 ${income.toLocaleString()}원 수준에서는 법인 전환을 검토할 시점입니다. `
      + `개인사업자 최고세율(${(estimatedPersonalTaxRate * 100).toFixed(0)}%) vs `
      + `법인세율(${(estimatedCorpTaxRate * 100).toFixed(0)}%) 차이로 상당한 절세가 가능합니다. `
      + '단, 법인 설립/운영 비용, 급여 구조 설계가 필요하므로 세무사 상담을 권장합니다.',
    estimatedSaving: savingEstimate, priority: 4, applicable: true,
    lawRef: '법인세법 제55조 (법인세율)',
    actionUrl: 'https://www.bizno.net',
    category: 'structure',
  };
}

/** ⑦ 과세사업자 등록 필요 여부 (별풍선/치즈 보유자) */
function checkBizRegistration(input: SavingsEngineInput): SavingsTip | null {
  const { platforms, bizType } = input;
  const id = 'biz_registration';

  const hasDomesticPlatform = platforms.some(p => p === 'soop' || p === 'chzzk');
  if (!hasDomesticPlatform) return null;
  if (bizType === 'taxable') return null; // 이미 과세사업자

  return {
    id, title: '국내 플랫폼 수익 — 부가세 신고 의무 확인 필요',
    description: 'SOOP 별풍선·치지직 치즈는 국내 플랫폼 수익으로 부가세 10% 과세 대상입니다. '
      + '과세사업자 등록 후 1월·7월 부가세 신고가 필요합니다. '
      + '미등록 시 부가세 미신고 가산세가 부과될 수 있습니다.',
    estimatedSaving: null, priority: 1, applicable: true,
    lawRef: '부가세법 제4조, 국세기본법 제47조',
    actionUrl: 'https://www.hometax.go.kr',
    category: 'compliance',
  };
}

// ─────────────────────────────────────────────
// 메인 절세 추천 함수
// ─────────────────────────────────────────────

/**
 * 입력 조건에 맞는 절세 팁 목록 생성
 */
export function generateSavingsTips(input: SavingsEngineInput): SavingsEngineResult {
  const tips: SavingsTip[] = [];

  // 각 절세 항목 체크
  tips.push(checkStartupReduction(input));
  tips.push(checkIrpCredit(input));
  tips.push(checkSmallbizDeduction(input));

  const w8benTip = checkW8BEN(input);
  if (w8benTip) tips.push(w8benTip);

  const expenseTip = checkExpenseUnderreporting(input);
  if (expenseTip) tips.push(expenseTip);

  const corpTip = checkCorporateConversion(input);
  if (corpTip) tips.push(corpTip);

  const bizRegTip = checkBizRegistration(input);
  if (bizRegTip) tips.push(bizRegTip);

  // 우선순위 정렬 (낮은 숫자 = 높은 우선순위)
  tips.sort((a, b) => a.priority - b.priority);

  // 적용 가능한 항목의 예상 절세액 합산
  const totalEstimatedSaving = tips
    .filter(t => t.applicable && t.estimatedSaving !== null)
    .reduce((sum, t) => sum + (t.estimatedSaving ?? 0), 0);

  return {
    tips,
    totalEstimatedSaving,
    disclaimer:
      '본 서비스는 참고용이며 법적 효력이 없습니다. 정확한 신고를 위해 세무사 상담 또는 국세상담센터(126) 문의를 권장합니다.',
  };
}
