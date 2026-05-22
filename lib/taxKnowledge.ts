export type KnowledgeTopic =
  | "filing"
  | "expense"
  | "deduction"
  | "credit"
  | "vat"
  | "hometax"
  | "risk"
  | "privacy";

export interface TaxKnowledgeItem {
  id: string;
  topic: KnowledgeTopic;
  title: string;
  appliesTo: string[];
  requiredInputs: string[];
  decisionRule: string;
  exceptions: string[];
  explanation: string;
  source: string;
  lawRef: string;
  updatedAt: string;
  keywords: string[];
}

export interface RetrievalResult extends TaxKnowledgeItem {
  score: number;
  reasons: string[];
}

export interface RuleCheck {
  id: string;
  label: string;
  result: "likely" | "needs_info" | "caution";
  reason: string;
  lawRef: string;
}

export interface AdvisorProfile {
  incomeType?: string;
  annualIncome?: number;
  hasBusinessRegistration?: boolean | null;
  hasEvidence?: boolean | null;
}

export interface AdvisorAnswer {
  intent: KnowledgeTopic;
  rewrittenQuery: string;
  confidence: "high" | "medium" | "low";
  conclusion: string;
  possibleItems: string[];
  requiredEvidence: string[];
  hometaxActions: string[];
  uncertainties: string[];
  ruleChecks: RuleCheck[];
  sources: Pick<TaxKnowledgeItem, "id" | "title" | "source" | "lawRef" | "updatedAt">[];
  disclaimer: string;
}

export const TAX_KNOWLEDGE_BASE: TaxKnowledgeItem[] = [
  {
    id: "nts-global-income-filing-flow",
    topic: "hometax",
    title: "종합소득세 전자신고 기본 흐름",
    appliesTo: ["개인", "프리랜서", "1인사업자", "크리에이터"],
    requiredInputs: ["소득 종류", "연간 수입", "필요경비", "공제 항목"],
    decisionRule:
      "종합소득이 있는 개인은 신고 대상 여부를 확인하고 홈택스의 종합소득세 신고 메뉴에서 신고서를 작성한다.",
    exceptions: ["근로소득만 있고 연말정산으로 종결되는 경우는 별도 확인 필요"],
    explanation:
      "홈택스에서 세금신고, 종합소득세, 정기신고 작성 순서로 입력값을 확인하고 제출 전 지방소득세 연계 신고까지 점검한다.",
    source: "국세청 종합소득세 신고 안내 및 홈택스 전자신고 안내",
    lawRef: "소득세법 제70조",
    updatedAt: "2026-05-20",
    keywords: ["홈택스", "종합소득세", "전자신고", "신고방법", "지방소득세", "정기신고"],
  },
  {
    id: "business-income-creator",
    topic: "filing",
    title: "크리에이터 수익의 사업소득 검토",
    appliesTo: ["유튜버", "BJ", "인스타그램", "X", "프리랜서"],
    requiredInputs: ["플랫폼", "수익 유형", "지급 주체", "반복성"],
    decisionRule:
      "계속적·반복적으로 발생하는 콘텐츠 수익은 사업소득 여부를 우선 검토한다.",
    exceptions: ["일시적 수입, 고용관계 수입, 기타소득 해당 가능성은 별도 확인"],
    explanation:
      "광고, 후원, 구독, 협찬 수익은 지급 형태와 반복성에 따라 사업소득으로 정리할 가능성이 높다.",
    source: "국세청 종합소득세 신고 안내",
    lawRef: "소득세법 제19조, 소득세법 제24조",
    updatedAt: "2026-05-20",
    keywords: ["사업소득", "기타소득", "애드센스", "협찬", "후원", "구독", "수익"],
  },
  {
    id: "necessary-expense-creator",
    topic: "expense",
    title: "필요경비 기본 판단",
    appliesTo: ["프리랜서", "1인사업자", "크리에이터"],
    requiredInputs: ["경비 항목", "업무 관련성", "증빙", "사용 비율"],
    decisionRule:
      "총수입금액을 얻기 위해 직접 사용한 비용 중 업무 관련성과 증빙이 확인되는 항목을 필요경비 후보로 본다.",
    exceptions: ["사적 사용분", "증빙 없는 지출", "업무 관련성이 약한 지출"],
    explanation:
      "카메라, 조명, 편집 장비, 소프트웨어, 스튜디오 임차료, 외주 편집비 등은 업무 관련성과 증빙을 함께 확인해야 한다.",
    source: "국세청 종합소득세 필요경비 안내",
    lawRef: "소득세법 제27조",
    updatedAt: "2026-05-20",
    keywords: ["필요경비", "경비", "증빙", "카메라", "장비", "소프트웨어", "스튜디오", "외주"],
  },
  {
    id: "simple-expense-rate",
    topic: "expense",
    title: "단순경비율 적용 검토",
    appliesTo: ["프리랜서", "신규사업자", "영세사업자"],
    requiredInputs: ["업종코드", "직전연도 수입", "당해연도 수입", "장부 작성 여부"],
    decisionRule:
      "업종과 수입 규모에 따라 단순경비율 적용 가능 여부를 확인한다. 미디어 콘텐츠 창작업은 홈택스에서 업종코드와 기준을 재확인한다.",
    exceptions: ["수입 기준 초과", "복식부기 의무자", "업종코드 불일치"],
    explanation:
      "단순경비율은 실제 지출 증빙이 부족한 경우에도 기준율로 경비를 계산하는 방식이지만, 적용 가능 여부는 신고 유형별로 다르다.",
    source: "국세청 경비율 안내",
    lawRef: "소득세법 시행령 제143조",
    updatedAt: "2026-05-20",
    keywords: ["단순경비율", "기준경비율", "업종코드", "940306", "장부", "경비율"],
  },
  {
    id: "irp-pension-tax-credit",
    topic: "credit",
    title: "연금저축·IRP 세액공제",
    appliesTo: ["개인", "프리랜서", "1인사업자"],
    requiredInputs: ["납입액", "총급여 또는 종합소득금액", "연금저축 납입 여부"],
    decisionRule:
      "연금계좌 납입액은 한도와 소득 구간에 따라 세액공제 후보가 될 수 있다.",
    exceptions: ["한도 초과 납입", "중도해지", "소득 구간별 공제율 차이"],
    explanation:
      "IRP와 연금저축은 세액공제 후보이지만 납입 한도, 소득 구간, 중도해지 불이익을 함께 확인해야 한다.",
    source: "국세청 연말정산 및 종합소득세 세액공제 안내",
    lawRef: "소득세법 제59조의3",
    updatedAt: "2026-05-20",
    keywords: ["IRP", "연금저축", "연금계좌", "세액공제", "공제", "납입"],
  },
  {
    id: "smallbiz-deduction",
    topic: "deduction",
    title: "노란우산공제 검토",
    appliesTo: ["소기업", "소상공인", "개인사업자"],
    requiredInputs: ["사업자 여부", "가입 여부", "납입액", "소득금액"],
    decisionRule:
      "소기업·소상공인 공제 가입자는 납입액과 소득 구간에 따라 소득공제 후보가 될 수 있다.",
    exceptions: ["가입 대상 아님", "한도 초과", "중도해지"],
    explanation:
      "노란우산공제는 사업자에게 유용한 공제 후보이지만 가입 대상과 한도 확인이 먼저 필요하다.",
    source: "국세청 소득공제 안내 및 중소기업중앙회 노란우산 안내",
    lawRef: "조세특례제한법 제86조의3",
    updatedAt: "2026-05-20",
    keywords: ["노란우산", "소득공제", "소상공인", "개인사업자", "공제"],
  },
  {
    id: "foreign-tax-credit",
    topic: "credit",
    title: "해외 플랫폼 원천징수와 외국납부세액공제",
    appliesTo: ["유튜브", "X", "해외 플랫폼 수익"],
    requiredInputs: ["해외 원천징수액", "지급명세", "환율", "W-8BEN 제출 여부"],
    decisionRule:
      "해외에서 원천징수된 세액이 있으면 외국납부세액공제 후보로 검토한다.",
    exceptions: ["증빙 없음", "국내 세액 한도 초과", "조세조약 적용 여부 미확인"],
    explanation:
      "애드센스 등 해외 플랫폼 수익은 지급 내역, 세금 정보, 원천징수 내역을 함께 보관해야 한다.",
    source: "국세청 외국납부세액공제 안내",
    lawRef: "소득세법 제57조",
    updatedAt: "2026-05-20",
    keywords: ["애드센스", "W-8BEN", "외국납부세액공제", "원천징수", "해외", "구글"],
  },
  {
    id: "vat-platform-income",
    topic: "vat",
    title: "플랫폼 수익의 부가가치세 검토",
    appliesTo: ["유튜브", "SOOP", "치지직", "인스타그램", "X"],
    requiredInputs: ["플랫폼 소재지", "지급 주체", "수익 유형", "사업자 유형"],
    decisionRule:
      "국내 플랫폼 과세 수익과 해외 플랫폼 영세율 가능 수익을 구분해 부가가치세 신고 필요성을 검토한다.",
    exceptions: ["면세사업자", "간이과세자", "영세율 증빙 부족"],
    explanation:
      "국내 플랫폼 후원·구독 수익은 부가세 검토가 필요할 수 있고, 해외 플랫폼 수익은 영세율 증빙을 확인해야 한다.",
    source: "국세청 부가가치세 신고 안내",
    lawRef: "부가가치세법 제4조, 제22조, 제26조",
    updatedAt: "2026-05-20",
    keywords: ["부가세", "부가가치세", "영세율", "SOOP", "치지직", "과세", "면세"],
  },
  {
    id: "risk-guardrail-tax-agency",
    topic: "risk",
    title: "세무대리 오인 방지",
    appliesTo: ["서비스 운영", "상담 답변", "마케팅 문구"],
    requiredInputs: ["답변 확신도", "근거 문서", "최종 판단 필요 여부"],
    decisionRule:
      "최종 신고 대행, 세액 확정, 환급 보장처럼 보이는 문구를 피하고 신고 보조·절세 체크·서류 정리로 표현한다.",
    exceptions: ["세무사 검토 완료 문서", "사용자 직접 신고 안내"],
    explanation:
      "AI 답변은 근거와 확인 필요 항목을 함께 제시하고, 불확실하면 추가 질문 또는 전문가 검토로 전환한다.",
    source: "서비스 법무 운영 기준",
    lawRef: "세무사법상 세무대리 오인 방지 필요",
    updatedAt: "2026-05-20",
    keywords: ["세무대리", "신고대행", "환급보장", "절세전문", "법적 위험", "가드레일"],
  },
  {
    id: "privacy-sensitive-tax-data",
    topic: "privacy",
    title: "민감 세무 데이터 처리 원칙",
    appliesTo: ["로그인 사용자", "상담 기록", "증빙 자료"],
    requiredInputs: ["수집 목적", "보관 기간", "삭제 정책", "접근 권한"],
    decisionRule:
      "주민등록번호, 계좌, 원천징수 자료 등 민감정보는 마스킹하고 필요한 목적 안에서만 보관한다.",
    exceptions: ["법정 보관 의무", "사용자 명시 동의"],
    explanation:
      "상담 입력에서 주민번호·계좌번호 패턴을 감지하면 저장 전 마스킹하고, 답변에는 원문을 반복하지 않는다.",
    source: "개인정보보호 운영 기준",
    lawRef: "개인정보 보호법 제15조, 제21조",
    updatedAt: "2026-05-20",
    keywords: ["개인정보", "민감정보", "마스킹", "보관", "삭제", "접근권한", "주민번호", "계좌"],
  },
  {
    id: "toss-2026-income-tax-guide",
    topic: "filing",
    title: "2026년 종합소득세 신고 대상·유형 확인",
    appliesTo: ["개인사업자", "프리랜서", "N잡러", "크리에이터"],
    requiredInputs: ["근로 외 소득 여부", "신고도움 서비스 안내유형", "기장의무구분", "경비율"],
    decisionRule:
      "월급 외 사업·기타·임대·금융 등 종합과세 대상 소득이 있으면 5월 신고 대상 여부를 확인하고, 홈택스 신고도움 서비스에서 신고안내유형과 기장의무를 대조한다.",
    exceptions: ["근로소득만 있고 연말정산이 끝난 경우", "분리과세로 종결되는 소득", "홈택스에 미반영된 소득"],
    explanation:
      "신고 유형은 홈택스 신고도움 서비스에서 확인하고, 통장·플랫폼 정산 내역과 교차 검증해야 한다.",
    source: "토스페이먼츠, 2026년 5월 종합소득세 조회·신고 방법·절세 팁 총정리",
    lawRef: "소득세법 제70조",
    updatedAt: "2026-04-28",
    keywords: ["토스페이먼츠", "신고대상", "신고도움", "기장의무", "간편장부", "복식부기", "경비율"],
  },
  {
    id: "toss-evidence-first-saving",
    topic: "expense",
    title: "적격증빙 중심 절세 원칙",
    appliesTo: ["개인사업자", "프리랜서", "크리에이터"],
    requiredInputs: ["지출 금액", "거래처", "증빙 종류", "사업 관련성"],
    decisionRule:
      "사업 관련 3만 원 초과 지출은 세금계산서, 신용카드 전표, 현금영수증 등 적격증빙을 우선 확인한다.",
    exceptions: ["3만 원 이하 소액 거래", "청첩장·부고장 등 접대비 증빙", "개인 사용분 혼재"],
    explanation:
      "가장 안전한 절세는 새 지출을 만드는 것이 아니라 이미 쓴 사업 관련 비용을 누락 없이 찾고 증빙을 붙이는 것이다.",
    source: "토스페이먼츠, 2026년 5월 종합소득세 조회·신고 방법·절세 팁 총정리",
    lawRef: "소득세법 제27조, 국세기본법 제85조의3",
    updatedAt: "2026-04-28",
    keywords: ["적격증빙", "신용카드", "현금영수증", "세금계산서", "사업용 카드", "절세", "필요경비"],
  },
  {
    id: "toss-book-vs-estimate",
    topic: "expense",
    title: "추계신고와 장부신고 비교",
    appliesTo: ["프리랜서", "개인사업자", "크리에이터"],
    requiredInputs: ["수입금액", "장부 작성 여부", "실제 경비", "주요 경비 증빙"],
    decisionRule:
      "수입 규모가 커지면 기준경비율 추계보다 실제 지출을 입증하는 장부신고가 유리한지 비교한다.",
    exceptions: ["증빙 부족", "복식부기 의무자", "주요 경비 누락"],
    explanation:
      "기준경비율은 주요 경비를 실제 증빙으로 입증해야 하므로, 카드·계좌·계약서 정리가 절세 효과를 좌우한다.",
    source: "토스페이먼츠, 2026년 5월 종합소득세 조회·신고 방법·절세 팁 총정리",
    lawRef: "소득세법 시행령 제143조",
    updatedAt: "2026-04-28",
    keywords: ["추계신고", "장부신고", "간편장부", "복식부기", "기준경비율", "단순경비율", "절세"],
  },
  {
    id: "naver-mybiz-income-tax-index",
    topic: "hometax",
    title: "네이버페이 마이비즈 종합소득세 백과사전",
    appliesTo: ["온라인 사업자", "개인사업자", "스마트스토어", "프리랜서"],
    requiredInputs: ["사업 상태", "소득 종류", "신고 일정", "증빙 자료"],
    decisionRule:
      "외부 세무 콘텐츠는 공식 국세청 문서와 함께 참조하고, 앱 내부 판단은 법령·국세청 기준을 우선한다.",
    exceptions: ["본문 접근 제한", "개별 업종별 예외", "세법 개정"],
    explanation:
      "네이버페이 마이비즈의 종합소득세 가이드는 사업자용 세무 학습 콘텐츠로 분류하고, 세부 판단은 공식 출처와 교차 검증한다.",
    source: "네이버페이 마이비즈, 종합소득세 백과사전 목차",
    lawRef: "소득세법 제70조",
    updatedAt: "2026-05-20",
    keywords: ["네이버페이", "마이비즈", "종합소득세", "백과사전", "사업자", "신고"],
  },
  {
    id: "creator-expense-scraping-workflow",
    topic: "expense",
    title: "크리에이터 비용 자동 분류 워크플로",
    appliesTo: ["유튜버", "SOOP BJ", "아프리카TV BJ", "스트리머", "인플루언서"],
    requiredInputs: ["카드 내역", "계좌이체 내역", "플랫폼 정산 내역", "콘텐츠 URL", "업무 관련성 설명"],
    decisionRule:
      "어도비 구독료, 조명·장비 구매, 편집자 이체, 스튜디오 대여료, 방송 소품 등은 자동 분류 후 증빙 강도에 따라 안전/추가검토로 나눈다.",
    exceptions: ["개인 사용분", "콘텐츠 관련성 부족", "증빙 부재", "사치성 지출"],
    explanation:
      "SOOP·BJ처럼 매출이 국세청에 명확히 잡히는 경우 핵심은 매출 누락이 아니라 방송을 위해 쓴 돈을 합법적 필요경비 후보로 정리하는 것이다.",
    source: "크리택스 내부 크리에이터 절세 UX 기획",
    lawRef: "소득세법 제27조",
    updatedAt: "2026-05-20",
    keywords: ["크리에이터", "자동 분류", "카드", "계좌이체", "어도비", "조명", "편집자", "스튜디오", "방송 소품", "SOOP", "별풍선"],
  },
  {
    id: "creator-content-proof-matching",
    topic: "expense",
    title: "영상 링크 기반 콘텐츠 제작비 증빙 매칭",
    appliesTo: ["유튜버", "BJ", "스트리머", "인플루언서"],
    requiredInputs: ["구매 내역", "영상 URL", "방송 날짜", "콘텐츠 제목", "사용 장면 설명"],
    decisionRule:
      "고가 장비·의상·소품은 카드 증빙만으로 단정하지 않고, 영상 URL 또는 방송 다시보기 날짜와 매칭해 업무 관련성 설명 자료로 정리한다.",
    exceptions: ["사적 착용·사용", "영상 확인 불가", "금액 과다", "반복 사용 비율 미산정"],
    explanation:
      "영상에 실제 등장한 소품·의상·장비는 세무서 소명 자료의 보조 증빙이 될 수 있으므로 구매일, 방송일, 사용 목적을 함께 보관한다.",
    source: "크리택스 내부 크리에이터 절세 UX 기획",
    lawRef: "소득세법 제27조",
    updatedAt: "2026-05-20",
    keywords: ["영상 증빙", "유튜브 URL", "다시보기", "의상비", "장비비", "소품", "소명", "콘텐츠 제작비"],
  },
  {
    id: "creator-safe-vs-aggressive-simulation",
    topic: "expense",
    title: "안전제일 모드와 크리에이터 절세 모드 비교",
    appliesTo: ["크리에이터", "프리랜서", "개인사업자"],
    requiredInputs: ["기본 경비", "추가 증빙 경비", "증빙 강도", "세율 구간"],
    decisionRule:
      "국세청 가이드에 맞춘 안전 비용과 영상·계좌·계약서로 보강한 추가 비용을 분리해 세액 차이를 시뮬레이션한다.",
    exceptions: ["증빙 부족", "업무 관련성 낮음", "전문가 검토 필요"],
    explanation:
      "절세 효과를 강조하되, 추가 공제 후보는 반드시 증빙 강도와 리스크를 함께 표시해야 한다.",
    source: "크리택스 내부 크리에이터 절세 UX 기획",
    lawRef: "소득세법 제27조, 소득세법 제70조",
    updatedAt: "2026-05-20",
    keywords: ["절세 시뮬레이션", "안전제일", "크리에이터 절세", "증빙", "세액 비교", "리스크"],
  },
];

const TOPIC_KEYWORDS: Record<KnowledgeTopic, string[]> = {
  filing: ["신고", "소득", "사업소득", "기타소득", "프리랜서", "크리에이터"],
  expense: ["경비", "필요경비", "증빙", "장비", "소프트웨어", "스튜디오", "단순경비율"],
  deduction: ["소득공제", "노란우산", "공제"],
  credit: ["세액공제", "IRP", "연금", "외국납부", "원천징수", "W-8BEN"],
  vat: ["부가세", "부가가치세", "영세율", "과세", "면세"],
  hometax: ["홈택스", "신고도움", "전자신고", "메뉴", "지방소득세"],
  risk: ["세무대리", "대행", "환급", "보장", "위험", "검토"],
  privacy: ["개인정보", "주민번호", "계좌", "보관", "삭제", "마스킹"],
};

const DISCLAIMER =
  "본 서비스는 참고용이며 법적 효력이 없습니다. 정확한 신고를 위해 세무사 상담 또는 국세상담센터(126) 문의를 권장합니다.";

export function maskSensitiveText(text: string) {
  return text
    .replace(/\b\d{6}-\d{7}\b/g, "[주민등록번호 마스킹]")
    .replace(/\b\d{2,6}-\d{2,6}-\d{2,8}\b/g, "[계좌번호 마스킹]");
}

export function classifyIntent(question: string): KnowledgeTopic {
  const normalized = question.toLowerCase();
  let bestTopic: KnowledgeTopic = "filing";
  let bestScore = 0;

  Object.entries(TOPIC_KEYWORDS).forEach(([topic, keywords]) => {
    const score = keywords.reduce(
      (sum, keyword) => sum + (normalized.includes(keyword.toLowerCase()) ? 1 : 0),
      0
    );
    if (score > bestScore) {
      bestTopic = topic as KnowledgeTopic;
      bestScore = score;
    }
  });

  return bestTopic;
}

export function rewriteQuery(question: string, intent: KnowledgeTopic) {
  const normalized = maskSensitiveText(question).trim();
  const intentLabel: Record<KnowledgeTopic, string> = {
    filing: "소득 유형과 신고 대상",
    expense: "필요경비와 증빙",
    deduction: "소득공제 요건",
    credit: "세액공제 요건",
    vat: "부가가치세 검토",
    hometax: "홈택스 신고 절차",
    risk: "법적 위험과 책임 범위",
    privacy: "개인정보 처리",
  };

  return `${intentLabel[intent]} 기준으로 검토: ${normalized}`;
}

export function retrieveKnowledge(question: string, intent: KnowledgeTopic, limit = 5): RetrievalResult[] {
  const normalized = question.toLowerCase();
  const tokens = normalized
    .split(/[\s,./?]+/)
    .map((token) => token.trim())
    .filter(Boolean);

  return TAX_KNOWLEDGE_BASE.map((item) => {
    const haystack = [
      item.title,
      item.topic,
      item.decisionRule,
      item.explanation,
      item.lawRef,
      ...item.keywords,
      ...item.appliesTo,
    ]
      .join(" ")
      .toLowerCase();

    const keywordHits = item.keywords.filter((keyword) =>
      normalized.includes(keyword.toLowerCase())
    );
    const tokenHits = tokens.filter((token) => haystack.includes(token));
    const topicBoost = item.topic === intent ? 4 : 0;
    const officialBoost = item.source.includes("국세청") ? 2 : 0;
    const score = topicBoost + officialBoost + keywordHits.length * 2 + tokenHits.length;
    const reasons = [
      ...(topicBoost ? ["질문 의도와 주제가 일치"] : []),
      ...(officialBoost ? ["공식 출처 우선"] : []),
      ...keywordHits.map((keyword) => `키워드 일치: ${keyword}`),
    ];

    return { ...item, score, reasons };
  })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, limit);
}

export function runRuleChecks(question: string, profile: AdvisorProfile, docs: RetrievalResult[]): RuleCheck[] {
  const normalized = question.toLowerCase();
  const checks: RuleCheck[] = [];

  if (normalized.includes("경비") || docs.some((doc) => doc.topic === "expense")) {
    checks.push({
      id: "expense-evidence",
      label: "필요경비 증빙",
      result: profile.hasEvidence === false ? "caution" : "needs_info",
      reason:
        profile.hasEvidence === false
          ? "증빙이 없으면 필요경비 인정 가능성이 낮아질 수 있습니다."
          : "업무 관련성과 카드내역·세금계산서·계좌이체 내역 등 증빙 확인이 필요합니다.",
      lawRef: "소득세법 제27조",
    });
  }

  if (normalized.includes("irp") || normalized.includes("연금")) {
    checks.push({
      id: "irp-credit",
      label: "연금계좌 세액공제",
      result: "needs_info",
      reason: "납입액, 종합소득금액, 연금저축 포함 여부에 따라 한도와 공제율이 달라집니다.",
      lawRef: "소득세법 제59조의3",
    });
  }

  if (normalized.includes("홈택스") || docs.some((doc) => doc.topic === "hometax")) {
    checks.push({
      id: "hometax-flow",
      label: "홈택스 신고 흐름",
      result: "likely",
      reason: "신고 전 신고도움 자료, 수입금액, 경비, 공제 입력값을 순서대로 대조하는 흐름이 적합합니다.",
      lawRef: "소득세법 제70조",
    });
  }

  if (normalized.includes("부가세") || docs.some((doc) => doc.topic === "vat")) {
    checks.push({
      id: "vat-classification",
      label: "부가가치세 구분",
      result: "needs_info",
      reason: "해외 플랫폼 영세율 가능 수익과 국내 플랫폼 과세 수익을 분리해야 합니다.",
      lawRef: "부가가치세법 제4조, 제22조",
    });
  }

  if (checks.length === 0) {
    checks.push({
      id: "missing-inputs",
      label: "추가 정보 필요",
      result: "needs_info",
      reason: "정확한 안내를 위해 소득 유형, 금액, 증빙, 사업자 등록 여부를 먼저 확인해야 합니다.",
      lawRef: "소득세법 제70조",
    });
  }

  return checks;
}

export function generateAdvisorAnswer(question: string, profile: AdvisorProfile = {}): AdvisorAnswer {
  const maskedQuestion = maskSensitiveText(question);
  const intent = classifyIntent(maskedQuestion);
  const rewrittenQuery = rewriteQuery(maskedQuestion, intent);
  const docs = retrieveKnowledge(rewrittenQuery, intent, 5);
  const ruleChecks = runRuleChecks(maskedQuestion, profile, docs);
  const topDocs = docs.slice(0, 3);
  const confidence = topDocs.length >= 3 ? "high" : topDocs.length >= 2 ? "medium" : "low";

  const possibleItems = Array.from(
    new Set(
      topDocs.flatMap((doc) => [
        doc.title,
        ...doc.appliesTo.slice(0, 2).map((target) => `${target} 적용 여부`),
      ])
    )
  ).slice(0, 5);

  const requiredEvidence = Array.from(
    new Set(topDocs.flatMap((doc) => doc.requiredInputs))
  ).slice(0, 6);

  const hometaxActions = [
    "홈택스 신고도움 자료에서 수입금액과 안내문을 확인합니다.",
    "플랫폼 정산 내역과 증빙 자료를 항목별로 대조합니다.",
    "종합소득세 신고서 제출 전 지방소득세 연계 신고 여부를 확인합니다.",
  ];

  const uncertainties = Array.from(
    new Set([
      ...topDocs.flatMap((doc) => doc.exceptions),
      ...(confidence === "low" ? ["검색된 근거가 부족하므로 추가 질문이 필요합니다."] : []),
    ])
  ).slice(0, 5);

  const conclusion =
    confidence === "low"
      ? "현재 질문만으로는 단정하기 어렵습니다. 소득 유형, 금액, 증빙 여부를 먼저 확인해야 합니다."
      : "검색된 근거와 룰 검토 기준으로는 신고 전 점검 항목을 정리할 수 있습니다. 최종 신고 판단은 홈택스 입력값과 전문가 검토가 필요합니다.";

  return {
    intent,
    rewrittenQuery,
    confidence,
    conclusion,
    possibleItems,
    requiredEvidence,
    hometaxActions,
    uncertainties,
    ruleChecks,
    sources: topDocs.map(({ id, title, source, lawRef, updatedAt }) => ({
      id,
      title,
      source,
      lawRef,
      updatedAt,
    })),
    disclaimer: DISCLAIMER,
  };
}
