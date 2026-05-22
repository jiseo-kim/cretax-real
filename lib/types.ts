// 공통 타입 정의

export type Platform =
  | "youtube"
  | "soop"
  | "chzzk"
  | "instagram"
  | "x"
  | "other";

export type BizType =
  | "unregistered" // 무등록 프리랜서
  | "exempt" // 면세사업자 (940306)
  | "taxable" // 과세사업자
  | "unknown"; // 모르겠어요

export type IncomeType =
  // 유튜브
  | "youtube_adsense"
  | "youtube_superchat"
  | "youtube_membership"
  // SOOP
  | "soop_starpang" // 별풍선 (부가세 과세)
  | "soop_subscription" // 구독 (부가세 과세)
  | "soop_adballoon" // 애드벌룬
  // 치지직
  | "chzzk_cheese" // 치즈 (부가세 과세)
  | "chzzk_subscription" // 구독 (부가세 과세)
  // 인스타그램
  | "instagram_reels"
  | "instagram_sponsor_cash"
  | "instagram_sponsor_product"
  | "instagram_groupbuy"
  // X (트위터)
  | "x_ads_revenue"
  | "x_superfollows"
  // 공통
  | "sponsor_cash" // 협찬 현금
  | "sponsor_product" // 협찬 현물
  | "other_income";

export interface IncomeTypeInfo {
  id: IncomeType;
  label: string;
  platform: Platform | "common";
  hasVat: boolean; // 부가세 과세 여부
  tooltip: string;
  legalNote?: string;
}

export interface DiagnoseState {
  step: 1 | 2 | 3 | 4;
  platforms: Platform[];
  incomeTypes: IncomeType[];
  bizType: BizType | null;
  annualIncome: number; // 만 원 단위
}

export interface TaxCalculation {
  grossIncome: number; // 총 수입 (만 원)
  simplifiedExpenseRate: number; // 단순경비율 (%)
  simplifiedExpense: number; // 단순경비율 기준 경비 (만 원)
  actualExpense: number; // 실제 경비 (만 원)
  betterExpenseMethod: "simplified" | "actual";
  taxableIncome: number; // 과세 소득 (만 원)
  taxRate: number; // 세율 (%)
  grossTax: number; // 산출 세액 (만 원)
  maxSavings: number; // 최대 절세 가능액 (만 원)
  estimatedTax: number; // 최종 예상 세액 (만 원)
}

export interface ExpenseItem {
  id: string;
  label: string;
  amount: number; // 만 원
  checked: boolean;
  category: "equipment" | "software" | "space" | "outsource" | "other";
}

export interface SavingsTip {
  id: string;
  title: string;
  description: string;
  legalBasis: string; // 법 조항
  estimatedSaving: number; // 만 원
  priority: "required" | "recommended" | "optional";
  actionLabel: string;
  actionUrl?: string;
}

export interface DiagnoseResult {
  hasFilingObligation: boolean;
  filingType: "exempt" | "taxable" | "unregistered";
  estimatedTax: number; // 만 원
  filingDeadline: string; // "2026. 5. 31"
  savingsTips: SavingsTip[];
}

// 플랫폼별 정보
export const PLATFORM_INFO: Record<
  Platform,
  { label: string; emoji: string; color: string; bgColor: string; borderColor: string }
> = {
  youtube: {
    label: "유튜브",
    emoji: "YT",
    color: "#FF0000",
    bgColor: "#FFF0F0",
    borderColor: "#FF0000",
  },
  soop: {
    label: "SOOP",
    emoji: "SOOP",
    color: "#1B6EF3",
    bgColor: "#EFF6FF",
    borderColor: "#1B6EF3",
  },
  chzzk: {
    label: "치지직",
    emoji: "CHZ",
    color: "#03C75A",
    bgColor: "#F0FFF4",
    borderColor: "#03C75A",
  },
  instagram: {
    label: "인스타그램",
    emoji: "IG",
    color: "#E1306C",
    bgColor: "#FFF0F5",
    borderColor: "#E1306C",
  },
  x: {
    label: "X(트위터)",
    emoji: "X",
    color: "#000000",
    bgColor: "#F5F5F5",
    borderColor: "#000000",
  },
  other: {
    label: "기타",
    emoji: "ETC",
    color: "#6B7280",
    bgColor: "#F9FAFB",
    borderColor: "#9CA3AF",
  },
};

// 수익 유형 정보
export const INCOME_TYPE_INFO: IncomeTypeInfo[] = [
  // 유튜브
  {
    id: "youtube_adsense",
    label: "애드센스",
    platform: "youtube",
    hasVat: false,
    tooltip:
      "구글이 영상 광고를 붙여주는 대가로 지급하는 수익. 해외 법인 → 영세율 적용",
    legalNote: "소득세법 제14조 (사업소득)",
  },
  {
    id: "youtube_superchat",
    label: "슈퍼챗/슈퍼스티커",
    platform: "youtube",
    hasVat: false,
    tooltip: "시청자가 라이브 방송 중 직접 후원하는 금액. 사업소득으로 분류됩니다.",
  },
  {
    id: "youtube_membership",
    label: "채널 멤버십",
    platform: "youtube",
    hasVat: false,
    tooltip: "시청자가 매월 구독료를 내는 멤버십 수익입니다.",
  },
  // SOOP
  {
    id: "soop_starpang",
    label: "별풍선",
    platform: "soop",
    hasVat: true,
    tooltip:
      "시청자가 BJ에게 후원하는 사이버머니. 부가가치세 과세 대상입니다. (소득세법 제24조)",
    legalNote: "부가가치세법 제4조",
  },
  {
    id: "soop_subscription",
    label: "SOOP 구독",
    platform: "soop",
    hasVat: true,
    tooltip: "SOOP 플랫폼 정기 구독 수익. 부가가치세 과세 대상입니다.",
    legalNote: "부가가치세법 제4조",
  },
  {
    id: "soop_adballoon",
    label: "애드벌룬",
    platform: "soop",
    hasVat: false,
    tooltip: "광고 시청 후 지급되는 애드벌룬 수익입니다.",
  },
  // 치지직
  {
    id: "chzzk_cheese",
    label: "치즈",
    platform: "chzzk",
    hasVat: true,
    tooltip:
      "치지직 시청자가 스트리머에게 후원하는 치즈. 부가가치세 과세 대상입니다.",
    legalNote: "부가가치세법 제4조",
  },
  {
    id: "chzzk_subscription",
    label: "치지직 구독",
    platform: "chzzk",
    hasVat: true,
    tooltip: "치지직 플랫폼 정기 구독 수익. 부가가치세 과세 대상입니다.",
    legalNote: "부가가치세법 제4조",
  },
  // 인스타그램
  {
    id: "instagram_reels",
    label: "릴스 보너스",
    platform: "instagram",
    hasVat: false,
    tooltip: "인스타그램에서 릴스 조회수에 따라 지급하는 보너스입니다.",
  },
  {
    id: "instagram_sponsor_cash",
    label: "협찬 현금",
    platform: "instagram",
    hasVat: false,
    tooltip: "브랜드로부터 받은 현금 협찬료. 3.3% 원천징수 대상입니다.",
    legalNote: "소득세법 제127조",
  },
  {
    id: "instagram_sponsor_product",
    label: "협찬 현물",
    platform: "instagram",
    hasVat: false,
    tooltip:
      "공짜라도 시가 기준으로 수입에 포함됩니다 (소득세법 제24조). 제품 PR 대가로 받은 물건.",
    legalNote: "소득세법 제24조",
  },
  {
    id: "instagram_groupbuy",
    label: "공구 수익",
    platform: "instagram",
    hasVat: false,
    tooltip: "공동구매 진행 시 발생하는 수수료 또는 마진 수익입니다.",
  },
  // X
  {
    id: "x_ads_revenue",
    label: "Ads Revenue Share",
    platform: "x",
    hasVat: false,
    tooltip: "X(트위터) 광고 수익 공유 프로그램. 사업소득으로 분류됩니다.",
  },
  {
    id: "x_superfollows",
    label: "슈퍼팔로우",
    platform: "x",
    hasVat: false,
    tooltip: "X 슈퍼팔로우 구독자로부터 받는 월 구독 수익입니다.",
  },
  // 공통
  {
    id: "sponsor_cash",
    label: "협찬 현금 (일반)",
    platform: "common",
    hasVat: false,
    tooltip: "플랫폼 외 브랜드로부터 받은 현금 협찬료. 3.3% 원천징수 대상입니다.",
    legalNote: "소득세법 제127조",
  },
  {
    id: "sponsor_product",
    label: "협찬 현물 (일반)",
    platform: "common",
    hasVat: false,
    tooltip:
      "공짜라도 시가 기준으로 수입에 포함됩니다 (소득세법 제24조). 제품 PR 대가로 받은 물건.",
    legalNote: "소득세법 제24조",
  },
];

// 세금 계산 유틸
export function calculateTax(annualIncomeMan: number): TaxCalculation {
  const grossIncome = annualIncomeMan;
  const simplifiedExpenseRate = 64.1; // 기타 자영업 단순경비율
  const simplifiedExpense = Math.round(grossIncome * (simplifiedExpenseRate / 100));
  const actualExpense = 0; // 기본값 (계산기에서 입력)

  const simplifiedTaxableIncome = grossIncome - simplifiedExpense;
  const actualTaxableIncome = grossIncome - actualExpense;

  const betterExpenseMethod =
    simplifiedExpense >= actualExpense ? "simplified" : "actual";
  const taxableIncome =
    betterExpenseMethod === "simplified"
      ? simplifiedTaxableIncome
      : actualTaxableIncome;

  // 종합소득세 세율 (소득세법 제55조 제1항, 2025년 신고 기준)
  let taxRate = 0;
  let grossTax = 0;
  const income = taxableIncome; // 만 원

  if (income <= 1400) {
    taxRate = 6;
    grossTax = income * 0.06;
  } else if (income <= 5000) {
    taxRate = 15;
    grossTax = 84 + (income - 1400) * 0.15;
  } else if (income <= 8800) {
    taxRate = 24;
    grossTax = 624 + (income - 5000) * 0.24;
  } else if (income <= 15000) {
    taxRate = 35;
    grossTax = 1536 + (income - 8800) * 0.35;
  } else if (income <= 30000) {
    taxRate = 38;
    grossTax = 3706 + (income - 15000) * 0.38;
  } else if (income <= 50000) {
    taxRate = 40;
    grossTax = 9406 + (income - 30000) * 0.40;
  } else if (income <= 100000) {
    taxRate = 42;
    grossTax = 17406 + (income - 50000) * 0.42;
  } else {
    taxRate = 45;
    grossTax = 38406 + (income - 100000) * 0.45;
  }

  grossTax = Math.round(grossTax);

  // 절세 가능액 (노란우산공제 최대 500만 원 기준)
  const maxSavings = Math.round(Math.min(500, taxableIncome * 0.3) * (taxRate / 100));
  const estimatedTax = Math.max(0, grossTax - maxSavings);

  return {
    grossIncome,
    simplifiedExpenseRate,
    simplifiedExpense,
    actualExpense,
    betterExpenseMethod,
    taxableIncome,
    taxRate,
    grossTax,
    maxSavings,
    estimatedTax,
  };
}

// 숫자를 만 원 단위로 포맷
export function formatManWon(value: number): string {
  if (value >= 10000) {
    const eok = Math.floor(value / 10000);
    const man = value % 10000;
    if (man === 0) return `${eok}억 원`;
    return `${eok}억 ${man.toLocaleString()}만 원`;
  }
  return `${value.toLocaleString()}만 원`;
}

// 원 단위 정확한 금액 포맷
export function formatWon(won: number): string {
  if (won === 0) return "0원";
  if (won >= 100_000_000) {
    const eok = Math.floor(won / 100_000_000);
    const rem = won % 100_000_000;
    const man = Math.floor(rem / 10_000);
    return man > 0 ? `${eok}억 ${man.toLocaleString()}만원` : `${eok}억원`;
  }
  return `${won.toLocaleString()}원`;
}
