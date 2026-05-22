/**
 * 크리택스 — GET /api/expense-checklist
 * 직종별 경비 항목 체크리스트 API
 *
 * 면책 문구: 본 서비스는 참고용이며 법적 효력이 없습니다.
 * 정확한 신고를 위해 세무사 상담 또는 국세상담센터(126) 문의를 권장합니다.
 *
 * 관련 법령:
 * - 소득세법 제27조 (필요경비 산입 기준)
 * - 국세기본법 제85조의3 (장부·증빙서류 보존 5년)
 */

import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

// ─────────────────────────────────────────────
// 타입 정의
// ─────────────────────────────────────────────

export type ContentType = 'mukbang' | 'game' | 'beauty' | 'travel' | 'general';

export interface ExpenseItem {
  id: string;
  name: string;
  description: string;
  /** 연간 경비 인정 한도 (원). null이면 실제 금액 전액 인정 */
  maxAmount: number | null;
  /** 인정 비율 (0~1). 1이면 100% 전액 인정 */
  approvalRate: number;
  /** 감가상각 여부 */
  isDepreciation: boolean;
  /** 내용연수 (감가상각 대상의 경우) */
  usefulLifeYears?: number;
  lawRef: string;
  /** 증빙 서류 */
  requiredEvidence: string[];
  /** 주의사항 */
  caution?: string;
}

interface ExpenseChecklistResponse {
  success: true;
  contentType: ContentType;
  contentTypeLabel: string;
  items: ExpenseItem[];
  commonItems: ExpenseItem[];
  totalItemCount: number;
  tips: string[];
  disclaimer: string;
}

interface ErrorResponse {
  success: false;
  error: string;
}

// ─────────────────────────────────────────────
// 공통 경비 항목 (모든 크리에이터 유형)
// ─────────────────────────────────────────────

const COMMON_EXPENSE_ITEMS: ExpenseItem[] = [
  {
    id: 'camera',
    name: '카메라 본체',
    description: '촬영용 카메라 (DSLR, 미러리스, 액션캠 등)',
    maxAmount: null,
    approvalRate: 1.0,
    isDepreciation: true,
    usefulLifeYears: 4,
    lawRef: '소득세법 제27조, 소득세법 시행령 제62조',
    requiredEvidence: ['구매 영수증', '카드 명세서'],
    caution: '업무용 전용 사용 필요. 감가상각(내용연수 4년) 또는 즉시 상각 선택 가능.',
  },
  {
    id: 'lens',
    name: '카메라 렌즈',
    description: '광각·표준·망원·매크로 렌즈',
    maxAmount: null,
    approvalRate: 1.0,
    isDepreciation: true,
    usefulLifeYears: 4,
    lawRef: '소득세법 제27조',
    requiredEvidence: ['구매 영수증', '카드 명세서'],
  },
  {
    id: 'gimbal',
    name: '짐벌·삼각대',
    description: '촬영 안정화 장비',
    maxAmount: null,
    approvalRate: 1.0,
    isDepreciation: false,
    lawRef: '소득세법 제27조',
    requiredEvidence: ['구매 영수증'],
  },
  {
    id: 'lighting',
    name: '조명 장비',
    description: 'LED 패널, 링라이트, 소프트박스 등',
    maxAmount: null,
    approvalRate: 1.0,
    isDepreciation: false,
    lawRef: '소득세법 제27조',
    requiredEvidence: ['구매 영수증', '카드 명세서'],
  },
  {
    id: 'microphone',
    name: '마이크·음향 장비',
    description: '콘덴서 마이크, 무선 마이크, 오디오 인터페이스',
    maxAmount: null,
    approvalRate: 1.0,
    isDepreciation: false,
    lawRef: '소득세법 제27조',
    requiredEvidence: ['구매 영수증'],
  },
  {
    id: 'edit_pc',
    name: '편집용 컴퓨터·모니터',
    description: '영상 편집 전용 PC, 노트북, 외장 모니터',
    maxAmount: null,
    approvalRate: 1.0,
    isDepreciation: true,
    usefulLifeYears: 4,
    lawRef: '소득세법 제27조, 소득세법 시행령 제62조',
    requiredEvidence: ['구매 영수증', '카드 명세서'],
    caution: '업무·사생활 겸용 시 업무 사용 비율만큼 인정. 내용연수 4년 감가상각.',
  },
  {
    id: 'edit_software',
    name: '영상 편집 소프트웨어',
    description: 'Adobe Creative Cloud, DaVinci Resolve, Final Cut Pro 등 구독/구매',
    maxAmount: null,
    approvalRate: 1.0,
    isDepreciation: false,
    lawRef: '소득세법 제27조',
    requiredEvidence: ['구독 영수증', '신용카드 명세서'],
  },
  {
    id: 'studio_rent',
    name: '스튜디오 임차료',
    description: '촬영 전용 스튜디오 임대료 (월세)',
    maxAmount: null,
    approvalRate: 1.0,
    isDepreciation: false,
    lawRef: '소득세법 제27조',
    requiredEvidence: ['임대차 계약서', '월세 이체 내역'],
  },
  {
    id: 'freelance_editor',
    name: '외주 편집·썸네일 제작비',
    description: '프리랜서 영상 편집, 디자이너 외주 비용',
    maxAmount: null,
    approvalRate: 1.0,
    isDepreciation: false,
    lawRef: '소득세법 제27조',
    requiredEvidence: ['계약서', '이체 내역', '세금계산서 또는 현금영수증'],
    caution: '지급증빙 필수. 30만 원 이상 시 세금계산서 또는 현금영수증 필요.',
  },
  {
    id: 'music_license',
    name: '유료 음원·폰트 라이선스',
    description: 'BGM 구독 (Epidemic Sound, Artlist 등), 유료 폰트 구매',
    maxAmount: null,
    approvalRate: 1.0,
    isDepreciation: false,
    lawRef: '소득세법 제27조',
    requiredEvidence: ['구독 영수증'],
  },
  {
    id: 'internet',
    name: '인터넷·통신비 (업무 비율)',
    description: '업무용 인터넷, 스마트폰 요금 (업무 사용 비율만 인정)',
    maxAmount: null,
    approvalRate: 0.5, // 가정용 겸용 시 50% 기준 (실제 비율에 따라 조정)
    isDepreciation: false,
    lawRef: '소득세법 제27조',
    requiredEvidence: ['통신비 명세서'],
    caution: '가정용·업무용 겸용 시 업무 사용 비율만 인정. 통상 50%로 안분.',
  },
  {
    id: 'storage',
    name: '클라우드 스토리지·하드디스크',
    description: '구글 드라이브, 드롭박스 구독, 외장 HDD/SSD',
    maxAmount: null,
    approvalRate: 1.0,
    isDepreciation: false,
    lawRef: '소득세법 제27조',
    requiredEvidence: ['구독 영수증', '구매 영수증'],
  },
  {
    id: 'green_screen',
    name: '그린스크린·배경지',
    description: '크로마키 배경, 배경지, 배경 소품',
    maxAmount: null,
    approvalRate: 1.0,
    isDepreciation: false,
    lawRef: '소득세법 제27조',
    requiredEvidence: ['구매 영수증'],
  },
];

// ─────────────────────────────────────────────
// 직종별 특화 경비 항목
// ─────────────────────────────────────────────

const CONTENT_TYPE_ITEMS: Record<ContentType, ExpenseItem[]> = {
  mukbang: [
    {
      id: 'food_cost',
      name: '식재료·음식 비용',
      description: '먹방 콘텐츠용 음식, 식재료 구매비',
      maxAmount: null,
      approvalRate: 1.0,
      isDepreciation: false,
      lawRef: '소득세법 제27조',
      requiredEvidence: ['영수증', '카드 명세서'],
      caution: '업무 목적 촬영용임을 입증할 수 있어야 함. 사적 식비와 명확히 구분 필요.',
    },
    {
      id: 'food_delivery',
      name: '배달비',
      description: '촬영용 음식 배달 주문 배달비',
      maxAmount: null,
      approvalRate: 1.0,
      isDepreciation: false,
      lawRef: '소득세법 제27조',
      requiredEvidence: ['배달 앱 영수증'],
    },
    {
      id: 'cooking_equipment',
      name: '조리 도구·식기',
      description: '촬영용 냄비, 그릇, 커틀러리 등 (업무 전용)',
      maxAmount: null,
      approvalRate: 1.0,
      isDepreciation: false,
      lawRef: '소득세법 제27조',
      requiredEvidence: ['구매 영수증'],
    },
    {
      id: 'kitchen_set',
      name: '촬영용 주방 소품·데코',
      description: '배경 연출용 주방 소품, 테이블 클로스 등',
      maxAmount: null,
      approvalRate: 1.0,
      isDepreciation: false,
      lawRef: '소득세법 제27조',
      requiredEvidence: ['구매 영수증'],
    },
  ],
  game: [
    {
      id: 'game_purchase',
      name: '게임 구매비',
      description: '스팀, 플레이스테이션, 엑스박스, 닌텐도 등 게임 구매',
      maxAmount: null,
      approvalRate: 1.0,
      isDepreciation: false,
      lawRef: '소득세법 제27조',
      requiredEvidence: ['구매 영수증', '디지털 구매 내역'],
    },
    {
      id: 'gaming_pc',
      name: '게이밍 PC·콘솔',
      description: '게임 전용 고사양 PC, PS5, Xbox 등',
      maxAmount: null,
      approvalRate: 1.0,
      isDepreciation: true,
      usefulLifeYears: 4,
      lawRef: '소득세법 제27조, 소득세법 시행령 제62조',
      requiredEvidence: ['구매 영수증'],
    },
    {
      id: 'gaming_peripherals',
      name: '게이밍 키보드·마우스·헤드셋',
      description: '방송용 게이밍 주변기기',
      maxAmount: null,
      approvalRate: 1.0,
      isDepreciation: false,
      lawRef: '소득세법 제27조',
      requiredEvidence: ['구매 영수증'],
    },
    {
      id: 'capture_card',
      name: '캡처 카드',
      description: '콘솔 게임 영상 캡처용 기기 (Elgato 등)',
      maxAmount: null,
      approvalRate: 1.0,
      isDepreciation: false,
      lawRef: '소득세법 제27조',
      requiredEvidence: ['구매 영수증'],
    },
    {
      id: 'game_subscription',
      name: '게임 구독 서비스',
      description: 'Game Pass, PS Plus, 넥슨·엔씨소프트 등 월정액',
      maxAmount: null,
      approvalRate: 1.0,
      isDepreciation: false,
      lawRef: '소득세법 제27조',
      requiredEvidence: ['구독 영수증'],
    },
  ],
  beauty: [
    {
      id: 'cosmetics',
      name: '뷰티 제품 (협찬 외 자비 구매)',
      description: '리뷰·튜토리얼용 화장품, 스킨케어 제품',
      maxAmount: null,
      approvalRate: 1.0,
      isDepreciation: false,
      lawRef: '소득세법 제27조',
      requiredEvidence: ['구매 영수증', '카드 명세서'],
      caution: '협찬 제품은 경비가 아닌 수입(시가)으로 신고. 자비 구매분만 경비 처리.',
    },
    {
      id: 'broadcast_clothing',
      name: '방송 전용 의상',
      description: '촬영 전용 의상 (일반 사복 제외, 방송 전용임을 입증해야 함)',
      maxAmount: null,
      approvalRate: 0.7, // 방송 전용 입증 어려울 수 있어 보수적 적용
      isDepreciation: false,
      lawRef: '소득세법 제27조',
      requiredEvidence: ['구매 영수증'],
      caution: '일반 사복은 인정 불가. 방송 전용 의상임을 명확히 구분해야 함.',
    },
    {
      id: 'nail_hair',
      name: '네일·헤어 시술비 (방송 전용)',
      description: '촬영용 특수 네일아트, 헤어 시술 (방송 전용임을 입증)',
      maxAmount: null,
      approvalRate: 0.5,
      isDepreciation: false,
      lawRef: '소득세법 제27조',
      requiredEvidence: ['영수증'],
      caution: '사생활과 겸용이므로 세무서 판단에 따라 인정 비율 달라질 수 있음.',
    },
    {
      id: 'shooting_tools',
      name: '뷰티 촬영 소품·배경',
      description: '플랫레이 촬영용 소품, 거울, 화장대 등 촬영 전용',
      maxAmount: null,
      approvalRate: 1.0,
      isDepreciation: false,
      lawRef: '소득세법 제27조',
      requiredEvidence: ['구매 영수증'],
    },
  ],
  travel: [
    {
      id: 'travel_transport',
      name: '교통비 (촬영 목적)',
      description: '항공권, 기차, 버스, 택시 등 촬영 여행 교통비',
      maxAmount: null,
      approvalRate: 1.0,
      isDepreciation: false,
      lawRef: '소득세법 제27조',
      requiredEvidence: ['항공권·승차권', '영수증', '촬영 일정 근거'],
    },
    {
      id: 'travel_accommodation',
      name: '숙박비 (촬영 목적)',
      description: '촬영 여행 중 숙박 비용 (호텔, 에어비앤비 등)',
      maxAmount: null,
      approvalRate: 1.0,
      isDepreciation: false,
      lawRef: '소득세법 제27조',
      requiredEvidence: ['예약 확인서', '영수증'],
      caution: '사적 여행과 겸용 시 업무 비율만큼만 인정.',
    },
    {
      id: 'travel_props',
      name: '여행 촬영 소품·의상',
      description: '현지 촬영용 의상, 소품',
      maxAmount: null,
      approvalRate: 1.0,
      isDepreciation: false,
      lawRef: '소득세법 제27조',
      requiredEvidence: ['구매 영수증'],
    },
    {
      id: 'travel_drone',
      name: '드론·항공 촬영 장비',
      description: '항공 촬영용 드론 및 관련 장비',
      maxAmount: null,
      approvalRate: 1.0,
      isDepreciation: true,
      usefulLifeYears: 4,
      lawRef: '소득세법 제27조',
      requiredEvidence: ['구매 영수증'],
    },
    {
      id: 'travel_insurance',
      name: '여행자 보험 (촬영 목적)',
      description: '촬영 여행 시 업무 목적 여행자 보험',
      maxAmount: null,
      approvalRate: 1.0,
      isDepreciation: false,
      lawRef: '소득세법 제27조',
      requiredEvidence: ['보험 계약서', '영수증'],
    },
  ],
  general: [
    {
      id: 'education',
      name: '관련 교육비·강의비',
      description: '콘텐츠 제작 관련 강의, 세미나, 온라인 강좌',
      maxAmount: null,
      approvalRate: 1.0,
      isDepreciation: false,
      lawRef: '소득세법 제27조',
      requiredEvidence: ['수강 영수증'],
    },
    {
      id: 'book',
      name: '업무 관련 도서·자료',
      description: '콘텐츠 제작 관련 전문 서적, 잡지, 디지털 자료',
      maxAmount: null,
      approvalRate: 1.0,
      isDepreciation: false,
      lawRef: '소득세법 제27조',
      requiredEvidence: ['구매 영수증'],
    },
    {
      id: 'event_fee',
      name: '콘텐츠 관련 입장료·이용료',
      description: '취재·콘텐츠 목적 행사 입장료, 체험 비용',
      maxAmount: null,
      approvalRate: 1.0,
      isDepreciation: false,
      lawRef: '소득세법 제27조',
      requiredEvidence: ['입장권', '영수증'],
      caution: '업무 목적임을 입증할 수 있어야 함.',
    },
  ],
};

const CONTENT_TYPE_LABELS: Record<ContentType, string> = {
  mukbang: '먹방/쿡방',
  game: '게임/e스포츠',
  beauty: '뷰티/패션',
  travel: '여행/브이로그',
  general: '일반/기타',
};

// ─────────────────────────────────────────────
// API 핸들러
// ─────────────────────────────────────────────

export async function GET(request: NextRequest): Promise<NextResponse<ExpenseChecklistResponse | ErrorResponse>> {
  try {
    const { searchParams } = new URL(request.url);
    const typeParam = searchParams.get('type') ?? 'general';

    const validTypes: ContentType[] = ['mukbang', 'game', 'beauty', 'travel', 'general'];
    if (!validTypes.includes(typeParam as ContentType)) {
      return NextResponse.json(
        { success: false, error: `type은 ${validTypes.join(', ')} 중 하나여야 합니다.` },
        { status: 400 }
      );
    }

    const contentType = typeParam as ContentType;
    const specificItems = CONTENT_TYPE_ITEMS[contentType];

    const tips = [
      '모든 경비 영수증·증빙서류는 5년간 보관 의무가 있습니다. (국세기본법 제85조의3)',
      '30만 원 이상 지급 시 세금계산서 또는 현금영수증을 반드시 수취하세요.',
      '업무·사생활 겸용 물품은 업무 사용 비율만큼만 경비 인정됩니다.',
      '단순경비율(64.1%)이 실제 경비보다 크다면 단순경비율 적용이 유리합니다.',
      '협찬 제품(현물)은 경비가 아니라 수입으로 신고해야 합니다. (소득세법 제24조)',
    ];

    return NextResponse.json({
      success: true,
      contentType,
      contentTypeLabel: CONTENT_TYPE_LABELS[contentType],
      items: specificItems,
      commonItems: COMMON_EXPENSE_ITEMS,
      totalItemCount: specificItems.length + COMMON_EXPENSE_ITEMS.length,
      tips,
      disclaimer:
        '본 서비스는 참고용이며 법적 효력이 없습니다. 정확한 신고를 위해 세무사 상담 또는 국세상담센터(126) 문의를 권장합니다.',
    });
  } catch (error) {
    console.error('[/api/expense-checklist] Error:', error);
    return NextResponse.json({ success: false, error: '경비 목록 조회 중 오류가 발생했습니다.' }, { status: 500 });
  }
}
