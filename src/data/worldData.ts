import {
  BusinessSectorId,
  Character,
  DiplomacyRelation,
  DifficultyId,
  ForeignMinistryId,
  GameState,
  House,
  LegacyTrackId,
  MinistryDepartment,
  MinistryDeptId,
  WizengamotBill,
} from '../engine/types';

export const SCHEMA_VERSION = 2;

export const BUSINESS_SECTORS: Record<
  BusinessSectorId,
  {
    id: BusinessSectorId;
    name: string;
    shortName: string;
    desc: string;
    needsPermit: boolean;
    baseProfit: [number, number, number, number];
    upgradeCost: [number, number, number, number];
    specs: [string, string];
  }
> = {
  S1_DRAGON: {
    id: 'S1_DRAGON',
    name: '용 사육 & 부산물',
    shortName: '용 사육',
    desc: '용 심줄·용피·비늘 채취. 고수익이지만 마법생물 규제부(DRCMC) 허가와 사고 관리가 필수입니다.',
    needsPermit: true,
    baseProfit: [600, 1100, 1950, 3600],
    upgradeCost: [2500, 5500, 12000, 28000],
    specs: ['희귀종 사육(마진+20%)', '군수 비늘 공급(전시 특수)'],
  },
  S2_HERBOLOGY: {
    id: 'S2_HERBOLOGY',
    name: '마법 약초 재배',
    shortName: '약초 재배',
    desc: '맨드레이크·악마의 덫·아코나이트 등 마법약의 핵심 원료 재배. 숲 확장 시 켄타우로스와 마찰이 발생합니다.',
    needsPermit: false,
    baseProfit: [480, 900, 1600, 2950],
    upgradeCost: [2500, 5500, 12000, 28000],
    specs: ['온실 대량재배(안정 수익)', '희귀 약재 특화(마법약 시너지)'],
  },
  S3_POTIONS: {
    id: 'S3_POTIONS',
    name: '마법약 제조 & 연금',
    shortName: '마법약',
    desc: '성 뭉고 치료약·펠릭스 펠리시스·울프스베인(자체 원가 60G 조달!). R&D 특허 수익이 막대합니다.',
    needsPermit: false,
    baseProfit: [560, 1050, 1850, 3400],
    upgradeCost: [2500, 5500, 12000, 28000],
    specs: ['성 뭉고 치료약(여론+)', '고급 비약·특허(R&D 수익)'],
  },
  S4_FLOO: {
    id: 'S4_FLOO',
    name: '플루 가루 & 물류',
    shortName: '플루·물류',
    desc: '영국 마법 교통의 혈맥. 마법 교통부 인허가가 핵심이며, 전시·월드컵 시즌 매출이 크게 뜁니다.',
    needsPermit: true,
    baseProfit: [520, 980, 1750, 3200],
    upgradeCost: [2500, 5500, 12000, 28000],
    specs: ['공인 플루망(안정 배당)', '밀수·특급 포트키(고수익·Heat↑)'],
  },
  S5_GOODS: {
    id: 'S5_GOODS',
    name: '마법 물품 & 방어장비',
    shortName: '마법 물품',
    desc: '빗자루·방어 망토·어둠 탐지기·실용 기구 제조. 전시 조달령과 9월 호그와트 개학 특수의 수혜주입니다.',
    needsPermit: false,
    baseProfit: [500, 940, 1700, 3100],
    upgradeCost: [2500, 5500, 12000, 28000],
    specs: ['전시 방어장비(전시 2배)', '호그와트·민간 용품(안정 수요)'],
  },
  S6_COMMERCE: {
    id: 'S6_COMMERCE',
    name: '금융·법률·어둠의 상거래',
    shortName: '상업·유물',
    desc: '고대 유물 중개, 관급 법률 자문, 녹턴 앨리 암시장 거래. 고수익이지만 `Heat` 관리가 관건입니다.',
    needsPermit: false,
    baseProfit: [580, 1080, 1900, 3500],
    upgradeCost: [2500, 5500, 12000, 28000],
    specs: ['귀족 사교·법률 자문(합법)', '어둠 유물·암시장(전시 폭리·Heat↑)'],
  },
};

export const FOREIGN_MINISTRIES: Record<
  ForeignMinistryId,
  {
    id: ForeignMinistryId;
    name: string;
    nativeName: string;
    requirement: string;
    actionName: string;
    effectText: string;
    cooldown: number;
  }
> = {
  france: {
    id: 'france',
    name: '프랑스 마법부',
    nativeName: 'Ministère des Affaires Magiques',
    requirement: '위신 65+ 또는 순수혈통 명가',
    actionName: '사교 차관 & 수사 무마 요청',
    effectText: '저택 현금 +2,500G · Heat -20 즉시 경감',
    cooldown: 14,
  },
  germany: {
    id: 'germany',
    name: '독일 마법부',
    nativeName: 'Zaubereiministerium',
    requirement: '국제마법협력부 영향력 25%+ 또는 S5 물품 보유',
    actionName: '대륙 오러 고문 & 공방 기술 지원',
    effectText: '임시 정예 사병 +8명 · 모든 사업 성장 +25% · 그린델왈드 저지 보너스',
    cooldown: 15,
  },
  romania: {
    id: 'romania',
    name: '루마니아·동유럽 마법부',
    nativeName: 'Romanian Dragon Sanctuary',
    requirement: 'S1 용 사육 또는 S2 약초 보유 (또는 위신 55+)',
    actionName: '희귀 원료 공수 & 뱀파이어 외교',
    effectText: '용·약초 시세 보정 +30% · 저택 현금 +1,800G · 야간 계약 해금',
    cooldown: 12,
  },
  macusa: {
    id: 'macusa',
    name: '미국 마법의회 (MACUSA)',
    nativeName: 'Magical Congress of the USA',
    requirement: '여론 60+ 및 Heat 30 미만 (청결 신분 필수)',
    actionName: '대서양 합법 투자 & 방어 지원',
    effectText: '그린고트 금고 +3,000G · 여론 +8 · 6개월 습격 방어 보너스',
    cooldown: 16,
  },
};

export const LEGACY_TRACKS: Record<
  LegacyTrackId,
  { id: LegacyTrackId; name: string; tiers: [string, string, string]; costs: [number, number, number] }
> = {
  golden_guild: {
    id: 'golden_guild',
    name: '황금의 상단 (사업)',
    tiers: ['사업 승급비 -15%', '사업 월수익 +12%', 'Lv.3~4 카르텔 마진 +15%'],
    costs: [120, 260, 450],
  },
  wizengamot_blood: {
    id: 'wizengamot_blood',
    name: '위즌가모트의 혈통 (정치)',
    tiers: ['로비·뇌물비 -20%', '마법부 견제 -25%', '세습 의석 영향력 +2석 보정'],
    costs: [120, 260, 450],
  },
  alchemy_lore: {
    id: 'alchemy_lore',
    name: '연금과 학식 (R&D)',
    tiers: ['사업 자율성장 +20%', '성 뭉고·울프스베인비 -30%', '특허 독점 수익 +25%'],
    costs: [120, 260, 450],
  },
  wand_blood: {
    id: 'wand_blood',
    name: '지팡이와 피 (전투)',
    tiers: ['가족 결투사 전투력 +15%', '전투 중상·사망률 -30%', '승리 시 포로 생포율 +20%'],
    costs: [120, 260, 450],
  },
  shadow_vein: {
    id: 'shadow_vein',
    name: '그림자 혈맥 (음모)',
    tiers: ['첩보·약점 비용 -20%', '매월 자연 Heat -2 추가', '비밀 발각률 -35%'],
    costs: [120, 260, 450],
  },
};

export const GLOSSARY_TERMS: Record<string, { title: string; body: string }> = {
  heat: {
    title: '의심도 (Heat · 0~100)',
    body: '마법부 오러국의 감시 수치입니다. 불법 용병, 암시장, 지분 강탈 시 상승하며 75+에서 오러 압수수색이 발동합니다. 아군 장관 시 50+이면 탄핵 위기가 발생합니다.',
  },
  autocracy: {
    title: '가주 독재 (영향력 51%+)',
    body: '가주 + 원로원 5인 + 가문원 = 100%입니다. 가주 영향력이 51% 이상이면 전원이 반대하는 진영 전향이나 숙청도 강행할 수 있으나, 직후 영향력이 -20~35% 급락합니다.',
  },
  incompetence: {
    title: '마법부 무능도 (0~100%)',
    body: '볼드모트 공작으로 상승합니다. 55%+에서 디멘터가 이탈하고, 75%+에서 꼭두각시 정권이 되어 오러 보호가 사라지고 그린고트 수수료가 +1%p 오릅니다.',
  },
  goblinFavor: {
    title: '그린고트 도깨비 우호도 (0~100)',
    body: '70+면 출금 수수료 0.8%·대출 우대·도깨비 가보 매입이 열립니다. 30 이하면 수수료 6%·대출 차단되지만, 금고 예치 원금은 절대 몰수/영구 동결되지 않습니다.',
  },
  alleyShare: {
    title: '다이애건 · 녹턴 앨리 지분 (각 100%)',
    body: '매월 배당을 지급하며 공정 가치(48~60개월 회수)로 거래됩니다. 특히 녹턴 앨리 지분(%)이 높을수록 불법 용병 고용 한도가 늘고 단가가 최대 -35% 할인됩니다.',
  },
  prestige: {
    title: '위신 (Prestige) & 가문 명성 (Renown)',
    body: '위신은 승계법 변경·입양·해외 마법부 신분 요청·가신 서약에 쓰이며, 가문 명성은 세대가 바뀌어도 유지되는 영구 유산(Legacy) 해금에 사용됩니다.',
  },
  intel: {
    title: '첩보 수준 (Intel Lv.0 ~ Lv.3)',
    body: 'Lv.0(공개) → Lv.1(대략 병력) → Lv.2(자금/사업/원로) → Lv.3(비밀·약점·습격 조기 경보). 의회·첩보 사절을 통해 조사할 수 있습니다.',
  },
  wolfsbane: {
    title: '울프스베인 마법약 (늑대인간 유지)',
    body: '감염된 늑대인간 가문원 1인당 월 180G(S3 마법약 사업 보유 시 자체 60G)가 필요합니다. 자동 공급 토글을 켜두면 보름달 사고와 비밀 폭로를 예방합니다.',
  },
};

export function createInitialBills(): WizengamotBill[] {
  return [
    {
      id: 'bill_dragon_control',
      category: 'economy',
      name: '용 사육·부산물 통제법',
      effectSummary: '대형 용 사육 독점 마진 +35%, 신규 진입 장벽 상승',
      active: false,
      cooldown: 0,
      proIdeologies: ['pureblood', 'dark'],
      antiIdeologies: ['reform', 'moderate'],
    },
    {
      id: 'bill_herb_tariff',
      category: 'economy',
      name: '수입 약초 관세법',
      effectSummary: '국내 약초 재배(S2) 수익 +30%, 마법약 원가 소폭 상승',
      active: false,
      cooldown: 0,
      proIdeologies: ['reform', 'moderate'],
      antiIdeologies: ['pureblood'],
    },
    {
      id: 'bill_potion_patent',
      category: 'economy',
      name: '마법약 특허 보호법',
      effectSummary: '마법약(S3) 수익 +25%, 복제 암시장 단속 강화',
      active: false,
      cooldown: 0,
      proIdeologies: ['moderate', 'reform'],
      antiIdeologies: ['dark'],
    },
    {
      id: 'bill_dark_ban',
      category: 'economy',
      name: '금지 약재·유물 단속법',
      effectSummary: '어둠 사업 Heat 1.4배, 대신 녹턴 앨리 배당 풀 +35%',
      active: false,
      cooldown: 0,
      proIdeologies: ['reform', 'moderate'],
      antiIdeologies: ['pureblood', 'dark'],
    },
    {
      id: 'bill_floo_monopoly',
      category: 'economy',
      name: '플루 가루 독점 인허가법',
      effectSummary: '공인 플루(S4) 수익 +30%, 신규 플루 개설 차단',
      active: false,
      cooldown: 0,
      proIdeologies: ['pureblood', 'moderate'],
      antiIdeologies: ['reform'],
    },
    {
      id: 'bill_wartime_defense',
      category: 'economy',
      name: '전시 방어장비 조달령',
      effectSummary: '마법 물품(S5) 매출 +45%, 가문 사병 방어력 +10%',
      active: false,
      cooldown: 0,
      proIdeologies: ['reform', 'moderate'],
      antiIdeologies: ['dark'],
    },
    {
      id: 'bill_hogwarts_tender',
      category: 'economy',
      name: '호그와트 공식 납품 개방',
      effectSummary: 'Lv.2+ 마법 물품·약초 공방 수익 +20%',
      active: false,
      cooldown: 0,
      proIdeologies: ['moderate', 'reform'],
      antiIdeologies: ['pureblood'],
    },
    {
      id: 'bill_wealth_tax',
      category: 'economy',
      name: '고액 금고 전시 특별세',
      effectSummary: '순자산 상위 3개 가문 월 수익 -15% (선두 견제)',
      active: false,
      cooldown: 0,
      proIdeologies: ['reform', 'moderate'],
      antiIdeologies: ['pureblood', 'dark'],
    },
    {
      id: 'bill_auror_warrant',
      category: 'security',
      name: '오러 무영장 압수수색권',
      effectSummary: '오러 급습 기준 Heat 75 → 60 하향, 불법 습격 억제',
      active: false,
      cooldown: 0,
      proIdeologies: ['reform', 'moderate'],
      antiIdeologies: ['pureblood', 'dark'],
    },
    {
      id: 'bill_honor_duel',
      category: 'security',
      name: '명예 결투 합법화 복원',
      effectSummary: '결투 Heat 증가 절반, 전투 승리 위신 +50%',
      active: false,
      cooldown: 0,
      proIdeologies: ['pureblood', 'dark'],
      antiIdeologies: ['reform'],
    },
    {
      id: 'bill_muggleborn_reg',
      category: 'social',
      name: '머글 태생 등록·제한법',
      effectSummary: '순혈 가문 위신 +10, 개혁파 여론 격화 · 인재 풀 축소',
      active: false,
      cooldown: 0,
      proIdeologies: ['pureblood', 'dark'],
      antiIdeologies: ['reform', 'moderate'],
    },
    {
      id: 'bill_prophet_censor',
      category: 'social',
      name: '예언자 일보 검열법',
      effectSummary: '여당/장악 진영 언론전 비용 -50%',
      active: false,
      cooldown: 0,
      proIdeologies: ['pureblood', 'moderate'],
      antiIdeologies: ['reform'],
    },
    {
      id: 'bill_werewolf_reg',
      category: 'species',
      name: '늑대인간 규제법',
      effectSummary: '폭로된 늑대인간 관직 금지 · 지하 무리 볼드모트 결집 가속',
      active: false,
      cooldown: 0,
      proIdeologies: ['pureblood', 'dark'],
      antiIdeologies: ['reform'],
    },
    {
      id: 'bill_goblin_pact',
      category: 'species',
      name: '도깨비 지팡이·권익 협정',
      effectSummary: '전 가문 도깨비 우호도 +15 (대출·수수료 우대), 강경 순혈 반발',
      active: false,
      cooldown: 0,
      proIdeologies: ['moderate', 'reform'],
      antiIdeologies: ['pureblood', 'dark'],
    },
    {
      id: 'bill_elf_welfare',
      category: 'species',
      name: '집요정 처우 개선법',
      effectSummary: '집요정 비밀 유출·배신 제거 & 여론 +8, 유지비 절감 소폭 축소',
      active: false,
      cooldown: 0,
      proIdeologies: ['reform'],
      antiIdeologies: ['pureblood', 'dark'],
    },
  ];
}

function emptyLedger() {
  return {
    businessIncome: 0,
    alleyDividend: 0,
    vassalTribute: 0,
    manorUpkeep: 0,
    forcesUpkeep: 0,
    loanInterest: 0,
    taxAndFees: 0,
    wolfsbaneCost: 0,
    netChange: 0,
  };
}

interface HouseSeed {
  id: string;
  name: string;
  enName: string;
  isMajor: boolean;
  motto: string;
  traitName: string;
  traitDesc: string;
  flawDesc: string;
  difficultyLabel: string;
  color: string;
  regionName: string;
  coords: { x: number; y: number };
  clusterZone?: 'london';
  ideology: 'pureblood' | 'moderate' | 'reform' | 'dark';
  faction: 'neutral' | 'order' | 'voldemort';
  manorCash: number;
  gringottsVault: number;
  prestige: number;
  standing: number;
  seats: number;
  guards: number;
  houseElves: number;
  powerHead: number;
  diagonShare: number;
  knockturnShare: number;
  businesses: Array<{ sector: BusinessSectorId; name: string; level: 1 | 2 }>;
  heirloom?: { name: string; desc: string; bonusStat: 'duel' | 'politics' | 'business' | 'intrigue' | 'lore'; bonusValue: number };
  ambitions?: Array<{ id: string; title: string; desc: string; rewardText: string }>;
}

const HOUSE_SEEDS: HouseSeed[] = [
  // === 8 PLAYABLE MAJOR HOUSES (NO POTTER) ===
  {
    id: 'malfoy',
    name: '말포이 가문',
    enName: 'House Malfoy',
    isMajor: true,
    motto: 'Sanctimonia Vincet Semper (순결은 언제나 승리한다)',
    traitName: '황금과 로비의 제왕',
    traitDesc: '마법부 로비·기부 비용 -25%, 다이애건 앨리 18% 초기 지분, 시작 자산 최상위.',
    flawDesc: '볼드모트 부활 시 최우선 소환·충성 압박 표적. 배신 시 즉각 보복 위험.',
    difficultyLabel: '입문 추천 · 부유/정치',
    color: '#2e8b57',
    regionName: '윌트셔 저택 (Wiltshire)',
    coords: { x: 57, y: 77 },
    ideology: 'pureblood',
    faction: 'neutral',
    manorCash: 4500,
    gringottsVault: 12000,
    prestige: 85,
    standing: 64,
    seats: 3,
    guards: 12,
    houseElves: 2,
    powerHead: 48,
    diagonShare: 18,
    knockturnShare: 10,
    businesses: [
      { sector: 'S6_COMMERCE', name: '말포이 상업·유물 신탁', level: 2 },
      { sector: 'S5_GOODS', name: '윌트셔 고급 마법 공방', level: 1 },
    ],
    heirloom: { name: '은빛 뱀 지팡이검', desc: '루시우스 대대로 전해진 의전 지팡이', bonusStat: 'politics', bonusValue: 2 },
    ambitions: [
      { id: 'm_1', title: '마법부 심장부 장악', desc: '국제마법협력부 또는 재무국 영향력 50% 이상 달성', rewardText: '위신 +15 · 명성 +40' },
      { id: 'm_2', title: '다이애건 앨리 지배자', desc: '다이애건 앨리 지분 25% 이상 확보', rewardText: '현금 +3,000G · 명성 +35' },
      { id: 'm_3', title: '가주의 절대 권위', desc: '가주 영향력 55% 이상으로 독재 기반 확립', rewardText: '원로 충성 +10 · 위신 +10' },
    ],
  },
  {
    id: 'black',
    name: '블랙 가문',
    enName: 'House Black',
    isMajor: true,
    motto: 'Toujours Pur (언제나 순수하게)',
    traitName: '가장 고귀하고 오래된 가문',
    traitDesc: '최고 위신(90) · 녹턴 앨리 15% · 고대 어둠 유물과 최강 A급 혈통 잠재력.',
    flawDesc: '1991년 가주 아르크투루스 3세 고령·시리우스 아즈카반 수감·극심한 원로 내분.',
    difficultyLabel: '상급 · 내분/고대명가',
    color: '#4b5b7a',
    regionName: '런던 그리몰드 광장 12번지',
    coords: { x: 63, y: 76 },
    clusterZone: 'london',
    ideology: 'pureblood',
    faction: 'neutral',
    manorCash: 3000,
    gringottsVault: 10000,
    prestige: 90,
    standing: 48,
    seats: 3,
    guards: 10,
    houseElves: 2,
    powerHead: 42,
    diagonShare: 10,
    knockturnShare: 15,
    businesses: [{ sector: 'S6_COMMERCE', name: '그리몰드 고대 유물·암시장 신탁', level: 2 }],
    heirloom: { name: '블랙 성좌의 고대 로켓', desc: '고대 방어 마법이 깃든 가문의 보물', bonusStat: 'intrigue', bonusValue: 2 },
    ambitions: [
      { id: 'b_1', title: '혈통 승계 안정화', desc: '아르크투루스 이후 후계 구도를 확정하고 가주 영향력 50% 달성', rewardText: '위신 +15 · 명성 +50' },
      { id: 'b_2', title: '녹턴 앨리의 주인', desc: '녹턴 앨리 지분 25% 이상 확보', rewardText: '범죄자 단가 절감 · 명성 +40' },
      { id: 'b_3', title: '가문 명예 회복', desc: '여론(Standing) 65 이상 또는 적대 가문 1곳 제압', rewardText: '위신 +15 · 현금 +2,500G' },
    ],
  },
  {
    id: 'slughorn',
    name: '슬러그혼 가문',
    enName: 'House Slughorn',
    isMajor: true,
    motto: 'Amicitia et Aurum (인맥과 황금)',
    traitName: '민달팽이 클럽의 거미줄',
    traitDesc: '마법약(S3) R&D·수익 +20%, 외부 인재 등용 및 마법부 승진 심사 보너스.',
    flawDesc: '초기 가주 호러스가 독신 고령(후계 위기 주의!)이며 직계 전투력이 약함.',
    difficultyLabel: '중급 · 경제/인맥',
    color: '#8b5fbf',
    regionName: '서머셋 버들리 배버턴',
    coords: { x: 54, y: 80 },
    ideology: 'moderate',
    faction: 'neutral',
    manorCash: 3200,
    gringottsVault: 6500,
    prestige: 75,
    standing: 70,
    seats: 2,
    guards: 7,
    houseElves: 0,
    powerHead: 46,
    diagonShare: 12,
    knockturnShare: 0,
    businesses: [{ sector: 'S3_POTIONS', name: '슬러그혼 황금 연금·마법약 공방', level: 2 }],
    heirloom: { name: '수정 모래시계 비급', desc: '최고급 마법약 제조 비법이 담긴 연금서', bonusStat: 'business', bonusValue: 2 },
    ambitions: [
      { id: 's_1', title: '연금술 카르텔 도약', desc: '마법약 본부를 Lv.3 이상으로 승급', rewardText: '현금 +3,500G · 명성 +45' },
      { id: 's_2', title: '민달팽이 클럽 후계 확보', desc: '방계 혼인·입양 또는 등용으로 성인 가문원 5명 이상 확보', rewardText: '위신 +12 · 명성 +35' },
      { id: 's_3', title: '그린고트 최우수 고객', desc: '도깨비 우호도 70 이상 달성', rewardText: '출금 수수료 0.8% · 명성 +30' },
    ],
  },
  {
    id: 'lestrange',
    name: '레스트랭 가문',
    enName: 'House Lestrange',
    isMajor: true,
    motto: 'Corvus in Umbra (그림자 속의 까마귀)',
    traitName: '어둠의 결투 명가',
    traitDesc: '녹턴 앨리 20% 초기 지분, 전투 시 금지된 저주 보너스 강화, 탈옥 후 벨라트릭스(A급) 복귀.',
    flawDesc: '1991년 주력 3인 아즈카반 수감(대리 가주 체제) · 여론 최하 · 오러국 집중 감시.',
    difficultyLabel: '상급 · 암흑/전투',
    color: '#a82835',
    regionName: '요크셔 어둠의 황야',
    coords: { x: 59, y: 49 },
    ideology: 'dark',
    faction: 'voldemort',
    manorCash: 2800,
    gringottsVault: 9000,
    prestige: 70,
    standing: 25,
    seats: 2,
    guards: 11,
    houseElves: 1,
    powerHead: 38,
    diagonShare: 0,
    knockturnShare: 20,
    businesses: [{ sector: 'S6_COMMERCE', name: '레스트랭 암시장·사채 신탁', level: 2 }],
    heirloom: { name: '까마귀 발톱 어둠의 지팡이', desc: '결투에서 치명적 위력을 발휘하는 고대 지팡이', bonusStat: 'duel', bonusValue: 2 },
    ambitions: [
      { id: 'l_1', title: '그림자 군주 등극', desc: '녹턴 앨리 지분 35% 이상 확보', rewardText: '범죄자 -25% 할인 · 명성 +45' },
      { id: 'l_2', title: '아즈카반의 해방', desc: '볼드모트 부활 또는 로비로 주력 혈통 복귀', rewardText: '벨라트릭스(A) 합류 · 위신 +20' },
      { id: 'l_3', title: '공포의 지배', desc: '가문 사병+불법 용병 합계 45명 이상 구축', rewardText: '명성 +40 · 현금 +2,500G' },
    ],
  },
  {
    id: 'longbottom',
    name: '롱바텀 가문',
    enName: 'House Longbottom',
    isMajor: true,
    motto: 'Radices Profundae (깊은 뿌리)',
    traitName: '약초와 불굴의 의지',
    traitDesc: '약초 재배(S2) 생산성 +25%, 오거스타의 강한 권위(초기 가주 영향력 52%!), 높은 여론.',
    flawDesc: '프랭크·앨리스 성 뭉고 장기 입원(인력 부족) · 네빌(11세) 성인 합류까지 버텨야 함.',
    difficultyLabel: '중급 · 약초/방어',
    color: '#3f7d44',
    regionName: '글로스터셔 미들랜즈',
    coords: { x: 57, y: 65 },
    ideology: 'reform',
    faction: 'order',
    manorCash: 2500,
    gringottsVault: 5500,
    prestige: 75,
    standing: 78,
    seats: 2,
    guards: 8,
    houseElves: 1,
    powerHead: 52,
    diagonShare: 6,
    knockturnShare: 0,
    businesses: [{ sector: 'S2_HERBOLOGY', name: '롱바텀 고대 온실 농원', level: 2 }],
    heirloom: { name: '오러 훈장 방패 브로치', desc: '결투와 방어 마법의 의지를 북돋우는 가보', bonusStat: 'duel', bonusValue: 1 },
    ambitions: [
      { id: 'lo_1', title: '영국 약초 패권', desc: '약초 재배 본부를 Lv.3 이상으로 승급', rewardText: '현금 +3,000G · 명성 +40' },
      { id: 'lo_2', title: '네빌의 성장과 계승', desc: '안전하게 세대를 이어 가문 사병 20명 이상 확보', rewardText: '위신 +15 · 명성 +40' },
      { id: 'lo_3', title: '수입 약초 관세법 통과', desc: '위즌가모트에서 유리한 경제 법안 1건 통과', rewardText: '여론 +10 · 명성 +35' },
    ],
  },
  {
    id: 'crouch',
    name: '크라우치 가문',
    enName: 'House Crouch',
    isMajor: true,
    motto: 'Lex Sine Misericordia (자비 없는 법)',
    traitName: '철권 행정과 국제 외교',
    traitDesc: '마법부 3석 + 국제마법협력부 초기 거점, 오러/치안 법안 표결 보너스.',
    flawDesc: '바티 크라우치 2세의 치명적 비밀(발각 시 스캔들·탄핵 위기!)과 냉혹한 가족 충성도.',
    difficultyLabel: '중상급 · 마법부/비밀',
    color: '#345d8a',
    regionName: '서리·화이트홀 인근',
    coords: { x: 61, y: 79 },
    clusterZone: 'london',
    ideology: 'moderate',
    faction: 'neutral',
    manorCash: 2600,
    gringottsVault: 5000,
    prestige: 80,
    standing: 68,
    seats: 3,
    guards: 9,
    houseElves: 1,
    powerHead: 50,
    diagonShare: 8,
    knockturnShare: 0,
    businesses: [{ sector: 'S4_FLOO', name: '크라우치 공인 플루·포트키 물류', level: 1 }],
    heirloom: { name: '철권의 저울 인장', desc: '마법부 관료 사회에서 통하는 최고위 인장', bonusStat: 'politics', bonusValue: 2 },
    ambitions: [
      { id: 'c_1', title: '마법부 장관 도전', desc: '마법부 부서 1곳 이상 영향력 65% 장악', rewardText: '위신 +20 · 명성 +45' },
      { id: 'c_2', title: '대륙 외교의 중추', desc: '해외 마법부 지원 요청 2회 이상 성사', rewardText: '현금 +2,500G · 명성 +35' },
      { id: 'c_3', title: '가문의 비밀 통제', desc: 'Heat 35 이하 유지하며 1995년까지 생존', rewardText: '여론 +12 · 명성 +40' },
    ],
  },
  {
    id: 'bones',
    name: '본즈 가문',
    enName: 'House Bones',
    isMajor: true,
    motto: 'Iustitia Et Scutum (정의와 방패)',
    traitName: '마법법 집행부(DMLE)의 수호자',
    traitDesc: '아멜리아 본즈(A급) DMLE 국장 시작! Heat 자연 경감 및 오러국 영향력 최강.',
    flawDesc: '볼드모트 부활 시 아멜리아 본즈가 1순위 암살 표적(방어 성공 시 대체역사 장관 후보!).',
    difficultyLabel: '중급 · 치안/오러',
    color: '#8e354a',
    regionName: '켄트 캔터베리 저택',
    coords: { x: 66, y: 80 },
    clusterZone: 'london',
    ideology: 'reform',
    faction: 'neutral',
    manorCash: 2400,
    gringottsVault: 5000,
    prestige: 82,
    standing: 85,
    seats: 3,
    guards: 10,
    houseElves: 0,
    powerHead: 49,
    diagonShare: 10,
    knockturnShare: 0,
    businesses: [{ sector: 'S6_COMMERCE', name: '본즈 마법 법률·관급 자문단', level: 1 }],
    heirloom: { name: '수석 오러의 은빛 방패', desc: '어둠의 암살 시도를 막아내는 고대 수호 유물', bonusStat: 'duel', bonusValue: 2 },
    ambitions: [
      { id: 'bo_1', title: '마법부 무능화 저지', desc: '아멜리아 생존 유지 및 마법부 무능도 50% 이하 방어', rewardText: '위신 +20 · 명성 +50' },
      { id: 'bo_2', title: '안전 가옥 치안망', desc: '안전 가옥 2채 이상 확보 및 패트로누스 훈련 완료', rewardText: '사병 방어 강화 · 명성 +40' },
      { id: 'bo_3', title: '정의의 마법부 장관', desc: '장관 선거에서 승리하거나 위즌가모트 10석+ 영향력 확보', rewardText: '위신 +25 · 명성 +60' },
    ],
  },
  {
    id: 'weasley',
    name: '위즐리 가문',
    enName: 'House Weasley',
    isMajor: true,
    motto: 'Cor Calidum, Manus Fortis (따뜻한 심장, 강한 손)',
    traitName: '대가족의 결속과 실용 혁신',
    traitDesc: '출산 상한 5명 예외 · 가족 협공 보너스 · 프레드/조지 S5 물품 대박 잠재력 · 서민 여론 최강.',
    flawDesc: '극도로 빈약한 초기 자금(저택 900G + 금고 600G) · 순혈 명가들의 멸시.',
    difficultyLabel: '도전 · 대가족/역전',
    color: '#c95a2b',
    regionName: '데번 오터리 세인트 캐치폴 (버로우)',
    coords: { x: 51, y: 84 },
    ideology: 'reform',
    faction: 'order',
    manorCash: 900,
    gringottsVault: 600,
    prestige: 55,
    standing: 84,
    seats: 2,
    guards: 5,
    houseElves: 0,
    powerHead: 44,
    diagonShare: 4,
    knockturnShare: 0,
    businesses: [{ sector: 'S5_GOODS', name: '버로우 실용 마법·장난감 공방', level: 1 }],
    heirloom: { name: '위즐리 가문의 마법 시계', desc: '가족 전원 위기 시 조기 경보를 울리는 가보', bonusStat: 'intrigue', bonusValue: 2 },
    ambitions: [
      { id: 'w_1', title: '가난 탈출과 자립', desc: '그린고트 금고 5,000G 이상 축적', rewardText: '위신 +15 · 명성 +40' },
      { id: 'w_2', title: '위즐리 신비한 장난감 가게', desc: '마법 물품(S5) 본부를 Lv.2 이상으로 승급', rewardText: '현금 +2,500G · 명성 +45' },
      { id: 'w_3', title: '형제의 방패', desc: '가문 사병 20명 이상 확보 및 다이애건 앨리 10% 달성', rewardText: '위신 +15 · 명성 +40' },
    ],
  },

  // === 16 AI MINOR NPC HOUSES ===
  {
    id: 'flint', name: '플린트 가문', enName: 'House Flint', isMajor: false,
    motto: 'Ignis Draconis', traitName: '헤브리디스 용 사육가', traitDesc: 'S1 용 사육 전문 NPC', flawDesc: '강경 순혈 성향',
    difficultyLabel: 'NPC', color: '#8f3028', regionName: '스코틀랜드 헤브리디스', coords: { x: 47, y: 29 },
    ideology: 'pureblood', faction: 'neutral', manorCash: 2200, gringottsVault: 3500, prestige: 62, standing: 48, seats: 1, guards: 5, houseElves: 0, powerHead: 50,
    diagonShare: 1, knockturnShare: 3, businesses: [{ sector: 'S1_DRAGON', name: '플린트 용 사육장', level: 2 }],
  },
  {
    id: 'fawley', name: '포울리 가문', enName: 'House Fawley', isMajor: false,
    motto: 'Alte Volans', traitName: '북부 산악 매', traitDesc: '용 사육·약초 보조', flawDesc: '자금력 부족',
    difficultyLabel: 'NPC', color: '#2b6e78', regionName: '스코틀랜드 애버딘', coords: { x: 56, y: 23 },
    ideology: 'moderate', faction: 'neutral', manorCash: 1600, gringottsVault: 2200, prestige: 58, standing: 56, seats: 1, guards: 4, houseElves: 0, powerHead: 50,
    diagonShare: 1, knockturnShare: 0, businesses: [{ sector: 'S1_DRAGON', name: '포울리 산악 사육지', level: 1 }],
  },
  {
    id: 'abbott', name: '애벗 가문', enName: 'House Abbott', isMajor: false,
    motto: 'Terra Dat Vitam', traitName: '약초 계곡의 상인', traitDesc: 'S2 약초 재배 전문', flawDesc: '군사력 약함',
    difficultyLabel: 'NPC', color: '#5f8a58', regionName: '슈롭셔 약초 계곡', coords: { x: 54, y: 62 },
    ideology: 'reform', faction: 'neutral', manorCash: 1900, gringottsVault: 2800, prestige: 56, standing: 72, seats: 1, guards: 3, houseElves: 0, powerHead: 50,
    diagonShare: 2, knockturnShare: 0, businesses: [{ sector: 'S2_HERBOLOGY', name: '애벗 약초 조합', level: 2 }],
  },
  {
    id: 'macmillan', name: '맥밀란 가문', enName: 'House Macmillan', isMajor: false,
    motto: 'Recte Et Fideliter', traitName: '하이랜드 관료 명가', traitDesc: 'DRCMC 관료 기반', flawDesc: '융통성 부족',
    difficultyLabel: 'NPC', color: '#396a48', regionName: '스코틀랜드 하이랜드', coords: { x: 53, y: 22 },
    ideology: 'moderate', faction: 'neutral', manorCash: 2000, gringottsVault: 3200, prestige: 64, standing: 74, seats: 1, guards: 4, houseElves: 0, powerHead: 50,
    diagonShare: 1, knockturnShare: 0, businesses: [{ sector: 'S2_HERBOLOGY', name: '맥밀란 하이랜드 농장', level: 1 }],
  },
  {
    id: 'nott', name: '노트 가문', enName: 'House Nott', isMajor: false,
    motto: 'Flamma Viridis', traitName: '플루 가루 장인', traitDesc: 'S4 플루 가루 공인 공방', flawDesc: '어둠 세력 연계',
    difficultyLabel: 'NPC', color: '#457566', regionName: '이스트 앵글리아 노퍽', coords: { x: 67, y: 66 },
    ideology: 'pureblood', faction: 'voldemort', manorCash: 2400, gringottsVault: 4200, prestige: 65, standing: 44, seats: 1, guards: 5, houseElves: 0, powerHead: 50,
    diagonShare: 2, knockturnShare: 4, businesses: [{ sector: 'S4_FLOO', name: '노트 플루 가루 공방', level: 2 }],
  },
  {
    id: 'travers', name: '트래버스 가문', enName: 'House Travers', isMajor: false,
    motto: 'Per Claves', traitName: '포트키·교통 중개', traitDesc: 'S4 교통·물류 전문', flawDesc: '기회주의',
    difficultyLabel: 'NPC', color: '#474f7a', regionName: '링컨셔 동부', coords: { x: 63, y: 59 },
    ideology: 'pureblood', faction: 'voldemort', manorCash: 1900, gringottsVault: 3000, prestige: 59, standing: 42, seats: 1, guards: 5, houseElves: 0, powerHead: 50,
    diagonShare: 1, knockturnShare: 3, businesses: [{ sector: 'S4_FLOO', name: '트래버스 포트키 상회', level: 1 }],
  },
  {
    id: 'bulstrode', name: '불스트로드 가문', enName: 'House Bulstrode', isMajor: false,
    motto: 'Ferrum Et Aper', traitName: '북웨일스 철갑 공방', traitDesc: 'S5 실용 물품·솥 제조', flawDesc: '보수 성향',
    difficultyLabel: 'NPC', color: '#6b4752', regionName: '북웨일스 스노도니아', coords: { x: 51, y: 61 },
    ideology: 'pureblood', faction: 'neutral', manorCash: 1800, gringottsVault: 2600, prestige: 55, standing: 50, seats: 1, guards: 4, houseElves: 0, powerHead: 50,
    diagonShare: 1, knockturnShare: 0, businesses: [{ sector: 'S5_GOODS', name: '불스트로드 주물 공방', level: 1 }],
  },
  {
    id: 'parkinson', name: '파킨슨 가문', enName: 'House Parkinson', isMajor: false,
    motto: 'Corona Argentea', traitName: '사교계 고급 의복', traitDesc: 'S5 사치품·말포이 우호', flawDesc: '전투력 약함',
    difficultyLabel: 'NPC', color: '#78344c', regionName: '랭커셔 레이크 디스트릭트', coords: { x: 53, y: 49 },
    ideology: 'pureblood', faction: 'neutral', manorCash: 2300, gringottsVault: 3800, prestige: 63, standing: 54, seats: 1, guards: 4, houseElves: 0, powerHead: 50,
    diagonShare: 2, knockturnShare: 2, businesses: [{ sector: 'S5_GOODS', name: '파킨슨 사교 의복상', level: 2 }],
  },
  {
    id: 'greengrass', name: '그린그래스 가문', enName: 'House Greengrass', isMajor: false,
    motto: 'Prudentia Vincit', traitName: '중립 실리 순혈 명가', traitDesc: 'S3 마법약·철저한 중립 실리', flawDesc: '혈통 저주 리스크',
    difficultyLabel: 'NPC', color: '#2b7a5e', regionName: '케임브리지셔', coords: { x: 64, y: 68 },
    ideology: 'moderate', faction: 'neutral', manorCash: 2500, gringottsVault: 4600, prestige: 68, standing: 66, seats: 1, guards: 5, houseElves: 1, powerHead: 50,
    diagonShare: 3, knockturnShare: 2, businesses: [{ sector: 'S3_POTIONS', name: '그린그래스 약제 상단', level: 2 }],
  },
  {
    id: 'ollivander', name: '올리밴더 가문', enName: 'House Ollivander', isMajor: false,
    motto: 'Virga Eligit Magum', traitName: '기원전 382년 지팡이 명장', traitDesc: 'S5 지팡이 독점·무의석 중립', flawDesc: '정치권 밖(0석)',
    difficultyLabel: 'NPC', color: '#3b4e7a', regionName: '런던 다이애건 앨리 남단', coords: { x: 65, y: 74 },
    clusterZone: 'london',
    ideology: 'moderate', faction: 'neutral', manorCash: 2400, gringottsVault: 5200, prestige: 72, standing: 86, seats: 0, guards: 3, houseElves: 0, powerHead: 50,
    diagonShare: 4, knockturnShare: 0, businesses: [{ sector: 'S5_GOODS', name: '올리밴더 지팡이 가게', level: 2 }],
  },
  {
    id: 'burke', name: '버크 가문', enName: 'House Burke', isMajor: false,
    motto: 'Emptor Caveat', traitName: '보진 & 버크 암시장 거물', traitDesc: '녹턴 앨리 핵심 상인', flawDesc: '높은 Heat · 여론 저조',
    difficultyLabel: 'NPC', color: '#5c3c6e', regionName: '런던 녹턴 앨리', coords: { x: 67, y: 76 },
    clusterZone: 'london',
    ideology: 'dark', faction: 'neutral', manorCash: 2300, gringottsVault: 4100, prestige: 52, standing: 30, seats: 1, guards: 5, houseElves: 0, powerHead: 50,
    diagonShare: 0, knockturnShare: 14, businesses: [{ sector: 'S6_COMMERCE', name: '보진 & 버크 골동품상', level: 2 }],
  },
  {
    id: 'selwyn', name: '셀윈 가문', enName: 'House Selwyn', isMajor: false,
    motto: 'Verba Volant', traitName: '예언자 일보 지분가', traitDesc: '언론전 영향력 보유', flawDesc: '순혈 보수 편향',
    difficultyLabel: 'NPC', color: '#2f5a99', regionName: '서식스 남동부', coords: { x: 63, y: 83 },
    clusterZone: 'london',
    ideology: 'pureblood', faction: 'neutral', manorCash: 2100, gringottsVault: 3400, prestige: 61, standing: 58, seats: 1, guards: 4, houseElves: 0, powerHead: 50,
    diagonShare: 2, knockturnShare: 2, businesses: [{ sector: 'S6_COMMERCE', name: '셀윈 언론·출판 신탁', level: 1 }],
  },
  {
    id: 'yaxley', name: '야슬리 가문', enName: 'House Yaxley', isMajor: false,
    motto: 'Lupus In Curia', traitName: '마법부 침투 공작원', traitDesc: '강경 순혈·관료 침투', flawDesc: '볼드모트 편향',
    difficultyLabel: 'NPC', color: '#4d575c', regionName: '노섬벌랜드', coords: { x: 56, y: 42 },
    ideology: 'dark', faction: 'voldemort', manorCash: 2000, gringottsVault: 3100, prestige: 60, standing: 40, seats: 1, guards: 5, houseElves: 0, powerHead: 50,
    diagonShare: 0, knockturnShare: 5, businesses: [{ sector: 'S6_COMMERCE', name: '야슬리 관료 로비단', level: 1 }],
  },
  {
    id: 'avery', name: '에이버리 가문', enName: 'House Avery', isMajor: false,
    motto: 'Venenum Dulce', traitName: '암시장 독약·마법약', traitDesc: 'S3 암시장 약재 공급', flawDesc: 'Heat 높음',
    difficultyLabel: 'NPC', color: '#7a2f33', regionName: '요크 이스트 라이딩', coords: { x: 62, y: 54 },
    ideology: 'dark', faction: 'voldemort', manorCash: 1800, gringottsVault: 2600, prestige: 54, standing: 36, seats: 1, guards: 4, houseElves: 0, powerHead: 50,
    diagonShare: 0, knockturnShare: 5, businesses: [{ sector: 'S3_POTIONS', name: '에이버리 암시장 약방', level: 1 }],
  },
  {
    id: 'rosier', name: '로지어 가문', enName: 'House Rosier', isMajor: false,
    motto: 'Rosa Spinosa', traitName: '유럽 사교·결투 혈통', traitDesc: '프랑스 인맥·어둠 결투', flawDesc: '과거 전적 악명',
    difficultyLabel: 'NPC', color: '#8c2841', regionName: '남웨일스 글러모건', coords: { x: 51, y: 71 },
    ideology: 'pureblood', faction: 'voldemort', manorCash: 2000, gringottsVault: 3200, prestige: 63, standing: 41, seats: 1, guards: 5, houseElves: 0, powerHead: 50,
    diagonShare: 1, knockturnShare: 4, businesses: [{ sector: 'S6_COMMERCE', name: '로지어 대륙 무역회', level: 1 }],
  },
  {
    id: 'shafiq', name: '샤피크 가문', enName: 'House Shafiq', isMajor: false,
    motto: 'Luna Et Stella', traitName: '몰락한 고대 학술 명가', traitDesc: '학식·고대 마법 유산', flawDesc: '초기 자금 빈약',
    difficultyLabel: 'NPC', color: '#2b4d91', regionName: '스코틀랜드 에든버러', coords: { x: 53, y: 35 },
    ideology: 'moderate', faction: 'neutral', manorCash: 1400, gringottsVault: 1800, prestige: 64, standing: 65, seats: 1, guards: 3, houseElves: 0, powerHead: 50,
    diagonShare: 1, knockturnShare: 0, businesses: [{ sector: 'S3_POTIONS', name: '샤피크 고대 약초·서고', level: 1 }],
  },
];

function makeChar(partial: Partial<Character> & Pick<Character, 'id' | 'name' | 'enName' | 'houseId' | 'gender' | 'birthYear' | 'tier' | 'stats' | 'ideology'>): Character {
  return {
    role: 'none',
    roleCooldown: 0,
    loyalty: 65,
    loyaltyReasons: [{ label: '가문 기본 결속', delta: 65 }],
    health: partial.birthYear <= 1922 ? 'frail' : 'healthy',
    injury: 'none',
    injuryMonths: 0,
    imprisonedMonths: 0,
    inAzkaban: false,
    traits: [],
    isCanon: true,
    isHeadCandidate: true,
    parentIds: [],
    childrenCount: 0,
    birthCooldown: 0,
    isAlive: true,
    recruitStep: 0,
    recruitCooldown: 0,
    merit: 20,
    ministryRank: 0,
    salary: 0,
    age: 1991 - partial.birthYear,
    ...partial,
  };
}

function createInitialCharacters(): Record<string, Character> {
  const list: Character[] = [
    // === MALFOY ===
    makeChar({
      id: 'lucius_malfoy', name: '루시우스 말포이', enName: 'Lucius Malfoy', houseId: 'malfoy', gender: 'M', birthYear: 1954, tier: 'B',
      stats: { duel: 12, politics: 16, business: 14, intrigue: 15, lore: 11 }, ideology: 'pureblood', traits: ['silver_tongue', 'dark_mark'], childrenCount: 1, spouseId: 'narcissa_malfoy',
    }),
    makeChar({
      id: 'narcissa_malfoy', name: '나시사 말포이', enName: 'Narcissa Malfoy', houseId: 'malfoy', originHouseId: 'black', inLawHouseId: 'black', gender: 'F', birthYear: 1955, tier: 'B',
      stats: { duel: 10, politics: 13, business: 12, intrigue: 14, lore: 11 }, ideology: 'pureblood', role: 'political_spymaster', loyalty: 85, spouseId: 'lucius_malfoy', childrenCount: 1,
    }),
    makeChar({
      id: 'draco_malfoy', name: '드레이코 말포이', enName: 'Draco Malfoy', houseId: 'malfoy', gender: 'M', birthYear: 1980, tier: 'B',
      stats: { duel: 9, politics: 11, business: 11, intrigue: 10, lore: 10 }, ideology: 'pureblood', parentIds: ['lucius_malfoy', 'narcissa_malfoy'], loyalty: 80,
    }),
    makeChar({
      id: 'abraxas_kinsman', name: '카시우스 말포이 (방계)', enName: 'Cassius Malfoy', houseId: 'malfoy', gender: 'M', birthYear: 1948, tier: 'C',
      stats: { duel: 8, politics: 10, business: 12, intrigue: 9, lore: 9 }, ideology: 'pureblood', role: 'business_exec', loyalty: 62, isCanon: false,
    }),
    makeChar({
      id: 'corvus_malfoy', name: '발레리우스 말포이 (방계)', enName: 'Valerius Malfoy', houseId: 'malfoy', gender: 'M', birthYear: 1959, tier: 'C',
      stats: { duel: 11, politics: 8, business: 9, intrigue: 10, lore: 8 }, ideology: 'pureblood', role: 'combat_marshal', loyalty: 64, isCanon: false,
    }),
    makeChar({
      id: 'aurelia_malfoy', name: '오렐리아 말포이 (방계)', enName: 'Aurelia Malfoy', houseId: 'malfoy', gender: 'F', birthYear: 1962, tier: 'C',
      stats: { duel: 7, politics: 12, business: 11, intrigue: 10, lore: 9 }, ideology: 'pureblood', role: 'ministry_envoy', roleTargetId: 'international', ministryRank: 2, merit: 40, loyalty: 66, isCanon: false,
    }),

    // === BLACK ===
    makeChar({
      id: 'arcturus_black', name: '아르크투루스 블랙 3세', enName: 'Arcturus Black III', houseId: 'black', gender: 'M', birthYear: 1901, tier: 'B',
      stats: { duel: 11, politics: 15, business: 13, intrigue: 14, lore: 14 }, ideology: 'pureblood', health: 'frail', loyalty: 100, note: '1991년 고령 가주',
    }),
    makeChar({
      id: 'sirius_black', name: '시리우스 블랙', enName: 'Sirius Black', houseId: 'black', gender: 'M', birthYear: 1959, tier: 'A',
      stats: { duel: 16, politics: 10, business: 8, intrigue: 14, lore: 13 }, ideology: 'reform', inAzkaban: true, traits: ['illegal_animagus', 'order_loyalist'], loyalty: 30, note: '1991년 아즈카반 수감 중 (1993 탈옥 분기)',
    }),
    makeChar({
      id: 'andromeda_tonks', name: '안드로메다 통스', enName: 'Andromeda Tonks', houseId: 'black', gender: 'F', birthYear: 1953, tier: 'B',
      stats: { duel: 11, politics: 11, business: 12, intrigue: 11, lore: 12 }, ideology: 'reform', traits: ['disinherited'], loyalty: 45,
    }),
    makeChar({
      id: 'nymphadora_tonks', name: '님파도라 통스', enName: 'Nymphadora Tonks', houseId: 'black', gender: 'F', birthYear: 1973, tier: 'B',
      stats: { duel: 13, politics: 9, business: 7, intrigue: 14, lore: 11 }, ideology: 'reform', traits: ['auror_veteran', 'order_loyalist'], role: 'combat_marshal', loyalty: 55,
    }),
    makeChar({
      id: 'cygnus_kinsman', name: '오라이언 방계 블랙', enName: 'Phineas Black II', houseId: 'black', gender: 'M', birthYear: 1945, tier: 'C',
      stats: { duel: 9, politics: 12, business: 11, intrigue: 12, lore: 11 }, ideology: 'pureblood', role: 'business_exec', loyalty: 58, isCanon: false,
    }),
    makeChar({
      id: 'lyra_black', name: '라이라 블랙 (방계)', enName: 'Lyra Black', houseId: 'black', gender: 'F', birthYear: 1961, tier: 'C',
      stats: { duel: 9, politics: 11, business: 10, intrigue: 12, lore: 10 }, ideology: 'pureblood', role: 'political_spymaster', loyalty: 60, isCanon: false,
    }),

    // === SLUGHORN ===
    makeChar({
      id: 'horace_slughorn', name: '호러스 슬러그혼', enName: 'Horace Slughorn', houseId: 'slughorn', gender: 'M', birthYear: 1913, tier: 'A',
      stats: { duel: 13, politics: 15, business: 16, intrigue: 13, lore: 16 }, ideology: 'moderate', health: 'frail', traits: ['master_brewer', 'silver_tongue'], note: '독신 고령 · 민달팽이 클럽 창시자',
    }),
    makeChar({
      id: 'julian_slughorn', name: '줄리안 슬러그혼 (조카)', enName: 'Julian Slughorn', houseId: 'slughorn', gender: 'M', birthYear: 1956, tier: 'B',
      stats: { duel: 9, politics: 12, business: 14, intrigue: 10, lore: 13 }, ideology: 'moderate', role: 'business_exec', loyalty: 76, isCanon: false,
    }),
    makeChar({
      id: 'clara_slughorn', name: '클라라 슬러그혼 (방계)', enName: 'Clara Slughorn', houseId: 'slughorn', gender: 'F', birthYear: 1964, tier: 'C',
      stats: { duel: 8, politics: 12, business: 11, intrigue: 10, lore: 12 }, ideology: 'moderate', role: 'ministry_envoy', roleTargetId: 'treasury', ministryRank: 2, merit: 35, loyalty: 74, isCanon: false,
    }),
    makeChar({
      id: 'gideon_slughorn', name: '기드온 슬러그혼 (방계)', enName: 'Gideon Slughorn', houseId: 'slughorn', gender: 'M', birthYear: 1960, tier: 'C',
      stats: { duel: 10, politics: 9, business: 10, intrigue: 9, lore: 10 }, ideology: 'moderate', role: 'combat_marshal', loyalty: 70, isCanon: false,
    }),

    // === LESTRANGE ===
    makeChar({
      id: 'corvus_lestrange', name: '코르부스 레스트랭 (대리 가주)', enName: 'Corvus Lestrange', houseId: 'lestrange', gender: 'M', birthYear: 1942, tier: 'B',
      stats: { duel: 12, politics: 11, business: 13, intrigue: 13, lore: 11 }, ideology: 'dark', loyalty: 70, isCanon: false, note: '본가 3인 수감 중 가문 관리',
    }),
    makeChar({
      id: 'bellatrix_lestrange', name: '벨라트릭스 레스트랭', enName: 'Bellatrix Lestrange', houseId: 'lestrange', originHouseId: 'black', inLawHouseId: 'black', gender: 'F', birthYear: 1951, tier: 'A',
      stats: { duel: 18, politics: 9, business: 7, intrigue: 14, lore: 15 }, ideology: 'dark', inAzkaban: true, traits: ['dark_mark', 'pureblood_zealot'], spouseId: 'rodolphus_lestrange', loyalty: 85,
    }),
    makeChar({
      id: 'rodolphus_lestrange', name: '로돌푸스 레스트랭', enName: 'Rodolphus Lestrange', houseId: 'lestrange', gender: 'M', birthYear: 1950, tier: 'B',
      stats: { duel: 14, politics: 10, business: 10, intrigue: 12, lore: 11 }, ideology: 'dark', inAzkaban: true, traits: ['dark_mark'], spouseId: 'bellatrix_lestrange', loyalty: 80,
    }),
    makeChar({
      id: 'rabastan_lestrange', name: '라바스탄 레스트랭', enName: 'Rabastan Lestrange', houseId: 'lestrange', gender: 'M', birthYear: 1953, tier: 'B',
      stats: { duel: 13, politics: 9, business: 9, intrigue: 12, lore: 10 }, ideology: 'dark', inAzkaban: true, traits: ['dark_mark'], loyalty: 78,
    }),
    makeChar({
      id: 'malakor_lestrange', name: '말라코르 레스트랭 (방계)', enName: 'Malakor Lestrange', houseId: 'lestrange', gender: 'M', birthYear: 1962, tier: 'C',
      stats: { duel: 12, politics: 8, business: 11, intrigue: 11, lore: 9 }, ideology: 'dark', role: 'business_exec', loyalty: 64, isCanon: false,
    }),
    makeChar({
      id: 'vespera_lestrange', name: '베스페라 레스트랭 (방계)', enName: 'Vespera Lestrange', houseId: 'lestrange', gender: 'F', birthYear: 1965, tier: 'C',
      stats: { duel: 11, politics: 9, business: 9, intrigue: 12, lore: 10 }, ideology: 'dark', role: 'combat_marshal', loyalty: 66, isCanon: false,
    }),

    // === LONGBOTTOM ===
    makeChar({
      id: 'augusta_longbottom', name: '오거스타 롱바텀', enName: 'Augusta Longbottom', houseId: 'longbottom', gender: 'F', birthYear: 1922, tier: 'B',
      stats: { duel: 13, politics: 13, business: 12, intrigue: 10, lore: 12 }, ideology: 'reform', health: 'frail', traits: ['order_loyalist'], note: '강인한 여가주',
    }),
    makeChar({
      id: 'algie_longbottom', name: '앨지 롱바텀 (대숙부)', enName: 'Algie Longbottom', houseId: 'longbottom', gender: 'M', birthYear: 1938, tier: 'C',
      stats: { duel: 9, politics: 10, business: 12, intrigue: 8, lore: 11 }, ideology: 'reform', role: 'business_exec', loyalty: 78,
    }),
    makeChar({
      id: 'enid_longbottom', name: '에니드 롱바텀', enName: 'Enid Longbottom', houseId: 'longbottom', gender: 'F', birthYear: 1941, tier: 'C',
      stats: { duel: 8, politics: 11, business: 10, intrigue: 9, lore: 11 }, ideology: 'reform', role: 'political_spymaster', loyalty: 80,
    }),
    makeChar({
      id: 'harold_longbottom', name: '해럴드 롱바텀 (방계)', enName: 'Harold Longbottom', houseId: 'longbottom', gender: 'M', birthYear: 1960, tier: 'C',
      stats: { duel: 11, politics: 9, business: 9, intrigue: 9, lore: 10 }, ideology: 'reform', role: 'combat_marshal', loyalty: 74, isCanon: false,
    }),
    makeChar({
      id: 'neville_longbottom', name: '네빌 롱바텀', enName: 'Neville Longbottom', houseId: 'longbottom', gender: 'M', birthYear: 1980, tier: 'B',
      stats: { duel: 11, politics: 10, business: 10, intrigue: 8, lore: 13 }, ideology: 'reform', loyalty: 92, note: '1997년 성인 합류 · 약초·결투 잠재력',
    }),

    // === CROUCH ===
    makeChar({
      id: 'barty_crouch_sr', name: '바티 크라우치 1세', enName: 'Barty Crouch Sr.', houseId: 'crouch', gender: 'M', birthYear: 1936, tier: 'A',
      stats: { duel: 14, politics: 16, business: 12, intrigue: 14, lore: 15 }, ideology: 'moderate', role: 'ministry_envoy', roleTargetId: 'international', ministryRank: 4, merit: 85,
    }),
    makeChar({
      id: 'barty_crouch_jr', name: '바티 크라우치 2세', enName: 'Barty Crouch Jr.', houseId: 'crouch', gender: 'M', birthYear: 1962, tier: 'A',
      stats: { duel: 16, politics: 11, business: 9, intrigue: 16, lore: 15 }, ideology: 'dark', traits: ['dark_mark', 'imperiused'], loyalty: 15, note: '가택 연금 비밀 — 발각 시 치명적 스캔들!',
    }),
    makeChar({
      id: 'caspar_crouch', name: '카스파 크라우치 (방계)', enName: 'Caspar Crouch', houseId: 'crouch', gender: 'M', birthYear: 1951, tier: 'C',
      stats: { duel: 9, politics: 11, business: 12, intrigue: 10, lore: 10 }, ideology: 'moderate', role: 'business_exec', loyalty: 68, isCanon: false,
    }),
    makeChar({
      id: 'helena_crouch', name: '헬레나 크라우치 (방계)', enName: 'Helena Crouch', houseId: 'crouch', gender: 'F', birthYear: 1958, tier: 'C',
      stats: { duel: 10, politics: 10, business: 9, intrigue: 11, lore: 10 }, ideology: 'moderate', role: 'combat_marshal', loyalty: 65, isCanon: false,
    }),

    // === BONES ===
    makeChar({
      id: 'amelia_bones', name: '아멜리아 본즈', enName: 'Amelia Bones', houseId: 'bones', gender: 'F', birthYear: 1945, tier: 'A',
      stats: { duel: 16, politics: 15, business: 11, intrigue: 13, lore: 14 }, ideology: 'reform', traits: ['auror_veteran'], role: 'ministry_envoy', roleTargetId: 'dmle', ministryRank: 4, merit: 90, note: '마법법 집행부(DMLE) 국장',
    }),
    makeChar({
      id: 'edgar_kinsman', name: '아서 본즈 (방계)', enName: 'Arthur Bones', houseId: 'bones', gender: 'M', birthYear: 1952, tier: 'B',
      stats: { duel: 12, politics: 11, business: 11, intrigue: 10, lore: 11 }, ideology: 'reform', role: 'combat_marshal', loyalty: 82, isCanon: false,
    }),
    makeChar({
      id: 'claire_bones', name: '클레어 본즈 (방계)', enName: 'Claire Bones', houseId: 'bones', gender: 'F', birthYear: 1957, tier: 'C',
      stats: { duel: 9, politics: 12, business: 12, intrigue: 10, lore: 10 }, ideology: 'reform', role: 'business_exec', loyalty: 80, isCanon: false,
    }),
    makeChar({
      id: 'susan_bones', name: '수잔 본즈', enName: 'Susan Bones', houseId: 'bones', gender: 'F', birthYear: 1980, tier: 'C',
      stats: { duel: 9, politics: 10, business: 10, intrigue: 9, lore: 10 }, ideology: 'reform', loyalty: 90,
    }),

    // === WEASLEY ===
    makeChar({
      id: 'arthur_weasley', name: '아서 위즐리', enName: 'Arthur Weasley', houseId: 'weasley', gender: 'M', birthYear: 1950, tier: 'B',
      stats: { duel: 11, politics: 11, business: 9, intrigue: 10, lore: 12 }, ideology: 'reform', traits: ['order_loyalist'], spouseId: 'molly_weasley', childrenCount: 7, role: 'ministry_envoy', roleTargetId: 'dmle', ministryRank: 2, merit: 35,
    }),
    makeChar({
      id: 'molly_weasley', name: '몰리 위즐리', enName: 'Molly Weasley', houseId: 'weasley', gender: 'F', birthYear: 1949, tier: 'B',
      stats: { duel: 13, politics: 9, business: 11, intrigue: 9, lore: 11 }, ideology: 'reform', traits: ['order_loyalist'], spouseId: 'arthur_weasley', childrenCount: 7, loyalty: 92, role: 'business_exec',
    }),
    makeChar({
      id: 'bill_weasley', name: '빌 위즐리', enName: 'Bill Weasley', houseId: 'weasley', gender: 'M', birthYear: 1970, tier: 'B',
      stats: { duel: 14, politics: 10, business: 13, intrigue: 12, lore: 13 }, ideology: 'reform', traits: ['ward_breaker', 'order_loyalist'], parentIds: ['arthur_weasley', 'molly_weasley'], role: 'combat_marshal', loyalty: 88, note: '그린고트 저주 해독사',
    }),
    makeChar({
      id: 'charlie_weasley', name: '찰리 위즐리', enName: 'Charlie Weasley', houseId: 'weasley', gender: 'M', birthYear: 1972, tier: 'B',
      stats: { duel: 13, politics: 8, business: 11, intrigue: 10, lore: 12 }, ideology: 'reform', traits: ['order_loyalist'], parentIds: ['arthur_weasley', 'molly_weasley'], loyalty: 85, note: '루마니아 용 연구가',
    }),
    makeChar({
      id: 'percy_weasley', name: '퍼시 위즐리', enName: 'Percy Weasley', houseId: 'weasley', gender: 'M', birthYear: 1976, tier: 'B',
      stats: { duel: 9, politics: 13, business: 11, intrigue: 10, lore: 12 }, ideology: 'moderate', parentIds: ['arthur_weasley', 'molly_weasley'], loyalty: 60, note: '1993년 성인 합류 · 야망 강함',
    }),
    makeChar({
      id: 'fred_weasley', name: '프레드 위즐리', enName: 'Fred Weasley', houseId: 'weasley', gender: 'M', birthYear: 1978, tier: 'B',
      stats: { duel: 12, politics: 8, business: 15, intrigue: 13, lore: 12 }, ideology: 'reform', parentIds: ['arthur_weasley', 'molly_weasley'], loyalty: 90,
    }),
    makeChar({
      id: 'george_weasley', name: '조지 위즐리', enName: 'George Weasley', houseId: 'weasley', gender: 'M', birthYear: 1978, tier: 'B',
      stats: { duel: 12, politics: 8, business: 15, intrigue: 13, lore: 12 }, ideology: 'reform', parentIds: ['arthur_weasley', 'molly_weasley'], loyalty: 90,
    }),
    makeChar({
      id: 'ron_weasley', name: '론 위즐리', enName: 'Ron Weasley', houseId: 'weasley', gender: 'M', birthYear: 1980, tier: 'B',
      stats: { duel: 11, politics: 9, business: 9, intrigue: 10, lore: 10 }, ideology: 'reform', parentIds: ['arthur_weasley', 'molly_weasley'], loyalty: 90,
    }),
    makeChar({
      id: 'ginny_weasley', name: '지니 위즐리', enName: 'Ginny Weasley', houseId: 'weasley', gender: 'F', birthYear: 1981, tier: 'B',
      stats: { duel: 13, politics: 10, business: 10, intrigue: 11, lore: 11 }, ideology: 'reform', parentIds: ['arthur_weasley', 'molly_weasley'], loyalty: 90,
    }),

    // === 16 NPC MINOR HOUSE HEADS ===
    makeChar({ id: 'marcus_flint_sr', name: '조셉 플린트', enName: 'Joseph Flint', houseId: 'flint', gender: 'M', birthYear: 1949, tier: 'B', stats: { duel: 12, politics: 10, business: 13, intrigue: 10, lore: 10 }, ideology: 'pureblood' }),
    makeChar({ id: 'hector_fawley', name: '헥터 포울리', enName: 'Hector Fawley', houseId: 'fawley', gender: 'M', birthYear: 1947, tier: 'C', stats: { duel: 10, politics: 11, business: 10, intrigue: 9, lore: 10 }, ideology: 'moderate' }),
    makeChar({ id: 'elias_abbott', name: '일라이어스 애벗', enName: 'Elias Abbott', houseId: 'abbott', gender: 'M', birthYear: 1952, tier: 'C', stats: { duel: 8, politics: 10, business: 13, intrigue: 8, lore: 12 }, ideology: 'reform' }),
    makeChar({ id: 'ernie_macmillan_sr', name: '멜커스 맥밀란', enName: 'Melchus Macmillan', houseId: 'macmillan', gender: 'M', birthYear: 1948, tier: 'B', stats: { duel: 10, politics: 13, business: 11, intrigue: 9, lore: 11 }, ideology: 'moderate' }),
    makeChar({ id: 'cantankerus_nott', name: '시어도어 노트 1세', enName: 'Nott Sr.', houseId: 'nott', gender: 'M', birthYear: 1946, tier: 'B', stats: { duel: 12, politics: 11, business: 14, intrigue: 12, lore: 12 }, ideology: 'pureblood', traits: ['dark_mark'] }),
    makeChar({ id: 'torquil_travers', name: '토킬 트래버스', enName: 'Torquil Travers', houseId: 'travers', gender: 'M', birthYear: 1951, tier: 'B', stats: { duel: 13, politics: 11, business: 11, intrigue: 12, lore: 10 }, ideology: 'pureblood', traits: ['dark_mark'] }),
    makeChar({ id: 'edgar_bulstrode', name: '에드거 불스트로드', enName: 'Edgar Bulstrode', houseId: 'bulstrode', gender: 'M', birthYear: 1950, tier: 'C', stats: { duel: 11, politics: 9, business: 12, intrigue: 9, lore: 9 }, ideology: 'pureblood' }),
    makeChar({ id: 'pericles_parkinson', name: '페리클레스 파킨슨', enName: 'Pericles Parkinson', houseId: 'parkinson', gender: 'M', birthYear: 1953, tier: 'C', stats: { duel: 9, politics: 12, business: 13, intrigue: 11, lore: 9 }, ideology: 'pureblood' }),
    makeChar({ id: 'cyrus_greengrass', name: '사이러스 그린그래스', enName: 'Cyrus Greengrass', houseId: 'greengrass', gender: 'M', birthYear: 1951, tier: 'B', stats: { duel: 10, politics: 13, business: 14, intrigue: 12, lore: 12 }, ideology: 'moderate' }),
    makeChar({ id: 'garrick_ollivander', name: '개릭 올리밴더', enName: 'Garrick Ollivander', houseId: 'ollivander', gender: 'M', birthYear: 1919, tier: 'A', stats: { duel: 11, politics: 8, business: 15, intrigue: 10, lore: 18 }, ideology: 'moderate', health: 'frail' }),
    makeChar({ id: 'caractacus_burke', name: '카락타쿠스 버크', enName: 'Caractacus Burke', houseId: 'burke', gender: 'M', birthYear: 1938, tier: 'B', stats: { duel: 10, politics: 9, business: 15, intrigue: 15, lore: 13 }, ideology: 'dark' }),
    makeChar({ id: 'thaddeus_selwyn', name: '새디어스 셀윈', enName: 'Thaddeus Selwyn', houseId: 'selwyn', gender: 'M', birthYear: 1950, tier: 'B', stats: { duel: 11, politics: 13, business: 12, intrigue: 13, lore: 10 }, ideology: 'pureblood' }),
    makeChar({ id: 'corban_yaxley', name: '코반 야슬리', enName: 'Corban Yaxley', houseId: 'yaxley', gender: 'M', birthYear: 1952, tier: 'B', stats: { duel: 14, politics: 13, business: 10, intrigue: 14, lore: 11 }, ideology: 'dark', traits: ['dark_mark'] }),
    makeChar({ id: 'avery_jr', name: '에이버리', enName: 'Avery', houseId: 'avery', gender: 'M', birthYear: 1955, tier: 'C', stats: { duel: 11, politics: 8, business: 11, intrigue: 11, lore: 10 }, ideology: 'dark', traits: ['dark_mark'] }),
    makeChar({ id: 'felix_rosier', name: '펠릭스 로지어', enName: 'Felix Rosier', houseId: 'rosier', gender: 'M', birthYear: 1954, tier: 'B', stats: { duel: 13, politics: 12, business: 11, intrigue: 12, lore: 11 }, ideology: 'pureblood' }),
    makeChar({ id: 'rashid_shafiq', name: '라시드 샤피크', enName: 'Rashid Shafiq', houseId: 'shafiq', gender: 'M', birthYear: 1945, tier: 'B', stats: { duel: 10, politics: 11, business: 10, intrigue: 10, lore: 14 }, ideology: 'moderate' }),

    // === CANON SUPPORTING & INDEPENDENT CHARACTERS (S/A/B/C) ===
    makeChar({
      id: 'albus_dumbledore', name: '알버스 덤블도어', enName: 'Albus Dumbledore', houseId: 'independent', gender: 'M', birthYear: 1881, tier: 'S',
      stats: { duel: 20, politics: 18, business: 10, intrigue: 18, lore: 20 }, ideology: 'reform', traits: ['elder_senator', 'order_loyalist'], note: '호그와트 교장 · 위즌가모트 수석 마법사 (초반 수세)',
    }),
    makeChar({
      id: 'lord_voldemort', name: '볼드모트 경', enName: 'Lord Voldemort', houseId: 'independent', gender: 'M', birthYear: 1926, tier: 'S',
      stats: { duel: 20, politics: 15, business: 10, intrigue: 19, lore: 20 }, ideology: 'dark', traits: ['dark_mark'], note: '1991년 부활 준비 중 (호크룩스 불사)',
    }),
    makeChar({
      id: 'gellert_grindelwald', name: '겔러트 그린델왈드', enName: 'Gellert Grindelwald', houseId: 'independent', gender: 'M', birthYear: 1883, tier: 'S',
      stats: { duel: 20, politics: 19, business: 12, intrigue: 18, lore: 20 }, ideology: 'dark', inAzkaban: false, note: '뉴멘가드 수감 · 특수 트리거 시 탈옥',
    }),
    makeChar({
      id: 'severus_snape', name: '세베루스 스네이프', enName: 'Severus Snape', houseId: 'independent', gender: 'M', birthYear: 1960, tier: 'A',
      stats: { duel: 17, politics: 11, business: 12, intrigue: 18, lore: 18 }, ideology: 'moderate', traits: ['snape_double_agent', 'master_brewer', 'dark_mark'], note: '유일한 이중첩자 · 마법약 거장',
    }),
    makeChar({
      id: 'alastor_moody', name: '앨러스터 무디', enName: 'Alastor Moody', houseId: 'independent', gender: 'M', birthYear: 1938, tier: 'A',
      stats: { duel: 18, politics: 10, business: 7, intrigue: 16, lore: 15 }, ideology: 'reform', traits: ['auror_veteran', 'order_loyalist'], salary: 350, note: '은퇴 전설 오러 · 등용 극난이도',
    }),
    makeChar({
      id: 'minerva_mcgonagall', name: '미네르바 맥고나걸', enName: 'Minerva McGonagall', houseId: 'independent', gender: 'F', birthYear: 1935, tier: 'A',
      stats: { duel: 17, politics: 14, business: 11, intrigue: 12, lore: 17 }, ideology: 'reform', traits: ['order_loyalist'], note: '호그와트 교감 · 변신술 대가',
    }),
    makeChar({
      id: 'filius_flitwick', name: '필리우스 플리트윅', enName: 'Filius Flitwick', houseId: 'independent', gender: 'M', birthYear: 1938, tier: 'A',
      stats: { duel: 17, politics: 10, business: 9, intrigue: 10, lore: 17 }, ideology: 'moderate', traits: ['half_goblin'], note: '결투 챔피언 · 도깨비 혈통',
    }),
    makeChar({
      id: 'remus_lupin', name: '리무스 루핀', enName: 'Remus Lupin', houseId: 'independent', gender: 'M', birthYear: 1960, tier: 'B',
      stats: { duel: 14, politics: 10, business: 8, intrigue: 12, lore: 15 }, ideology: 'reform', traits: ['werewolf', 'order_loyalist'], salary: 180, note: '온건 늑대인간 · 어둠의 마법 방어술',
    }),
    makeChar({
      id: 'rubeus_hagrid', name: '루베우스 해그리드', enName: 'Rubeus Hagrid', houseId: 'independent', gender: 'M', birthYear: 1928, tier: 'B',
      stats: { duel: 13, politics: 7, business: 11, intrigue: 7, lore: 13 }, ideology: 'reform', traits: ['half_giant', 'order_loyalist'], note: '반거인 · 거인 외교 핵심 사절',
    }),
    makeChar({
      id: 'kingsley_shacklebolt', name: '킹슬리 샤클볼트', enName: 'Kingsley Shacklebolt', houseId: 'independent', gender: 'M', birthYear: 1960, tier: 'A',
      stats: { duel: 16, politics: 15, business: 10, intrigue: 14, lore: 14 }, ideology: 'reform', traits: ['auror_veteran', 'order_loyalist'], salary: 320, note: '정예 오러 · 차기 장관 재목',
    }),
    makeChar({
      id: 'antonin_dolohov', name: '안토닌 돌로호프', enName: 'Antonin Dolohov', houseId: 'independent', gender: 'M', birthYear: 1945, tier: 'A',
      stats: { duel: 18, politics: 8, business: 7, intrigue: 14, lore: 15 }, ideology: 'dark', inAzkaban: true, traits: ['dark_mark'], salary: 360, note: '최상위 어둠 결투사',
    }),
    makeChar({
      id: 'fenrir_greyback', name: '펜리르 그레이백', enName: 'Fenrir Greyback', houseId: 'independent', gender: 'M', birthYear: 1946, tier: 'A',
      stats: { duel: 16, politics: 5, business: 6, intrigue: 13, lore: 9 }, ideology: 'dark', traits: ['werewolf', 'werewolf_exposed'], salary: 300, note: '늑대인간 무리 수장 · 계약 시 여론/Heat 폭락',
    }),
    makeChar({
      id: 'rita_skeeter', name: '리타 스키터', enName: 'Rita Skeeter', houseId: 'independent', gender: 'F', birthYear: 1951, tier: 'B',
      stats: { duel: 8, politics: 13, business: 12, intrigue: 16, lore: 10 }, ideology: 'moderate', traits: ['illegal_animagus', 'silver_tongue'], salary: 220, note: '예언자 일보 스캔들 기자 · 불법 애니마구스 비밀',
    }),
    makeChar({
      id: 'mundungus_fletcher', name: '먼던구스 플레처', enName: 'Mundungus Fletcher', houseId: 'independent', gender: 'M', birthYear: 1955, tier: 'C',
      stats: { duel: 7, politics: 7, business: 11, intrigue: 13, lore: 8 }, ideology: 'moderate', salary: 120, note: '암시장 장물·첩보 브로커',
    }),
    makeChar({
      id: 'fleur_delacour', name: '플뢰르 델라쿠르', enName: 'Fleur Delacour', houseId: 'independent', gender: 'F', birthYear: 1977, tier: 'B',
      stats: { duel: 13, politics: 14, business: 11, intrigue: 11, lore: 13 }, ideology: 'moderate', traits: ['veela_blood', 'silver_tongue'], salary: 200, note: '프랑스 빌라 혈통 · 1994 트리위저드 등장',
    }),
  ];

  const record: Record<string, Character> = {};
  for (const c of list) record[c.id] = c;
  return record;
}

function createInitialDepartments(): Record<MinistryDeptId, MinistryDepartment> {
  return {
    dmle: {
      id: 'dmle',
      name: '마법법 집행부 (DMLE / 오러국)',
      shortName: '오러·법집행부',
      linkedArea: 'Heat 경감 · 압수수색 · 포로 감형',
      privilegeText: '매월 Heat -3 · 경쟁사 오러 급습 발동 · 수감 가족 감형',
      headName: '아멜리아 본즈',
      headHouseId: 'bones',
      influenceByHouse: { bones: 75, crouch: 25, malfoy: 20, weasley: 15 },
      fudgePushback: 25,
      actionCooldown: 0,
    },
    drcmc: {
      id: 'drcmc',
      name: '마법생물 규제부 (DRCMC)',
      shortName: '마법생물 규제부',
      linkedArea: '용 사육 허가 · 늑대인간/거인/켄타우로스/집요정',
      privilegeText: '용 사육장 허가권 · 경쟁사 환경 감사(수익 -30%) · 종족 행정 관할',
      headName: '멜커스 맥밀란',
      headHouseId: 'macmillan',
      influenceByHouse: { macmillan: 50, flint: 35, malfoy: 30, longbottom: 20 },
      fudgePushback: 30,
      actionCooldown: 0,
    },
    transport: {
      id: 'transport',
      name: '마법 교통부',
      shortName: '마법 교통부',
      linkedArea: '플루 가루 인허가 · 포트키 관세',
      privilegeText: '플루 공방 허가 · 포트키 면세 · 경쟁사 통행세 부과',
      headName: '시어도어 노트 1세',
      headHouseId: 'nott',
      influenceByHouse: { nott: 55, crouch: 35, travers: 30, malfoy: 20 },
      fudgePushback: 30,
      actionCooldown: 0,
    },
    international: {
      id: 'international',
      name: '국제마법협력부',
      shortName: '국제협력부',
      linkedArea: '해외 4개 마법부 지원 · 무역 관세',
      privilegeText: '해외 마법부 지원 쿨다운 단축 & 보너스 +30% · 수입 관세 면제',
      headName: '바티 크라우치 1세',
      headHouseId: 'crouch',
      influenceByHouse: { crouch: 70, malfoy: 40, greengrass: 25, slughorn: 20 },
      fudgePushback: 35,
      actionCooldown: 0,
    },
    treasury: {
      id: 'treasury',
      name: '마법재무·특허·공공조달국',
      shortName: '재무·특허국',
      linkedArea: '특허 등록 · 관급 조달 · 세무 감사',
      privilegeText: '사업 승급비 -15% · 관급 납품 +20% · 경쟁사 세무 감사',
      headName: '코넬리우스 퍼지 직할',
      headHouseId: 'malfoy',
      influenceByHouse: { malfoy: 45, slughorn: 35, bones: 25, black: 20 },
      fudgePushback: 45,
      actionCooldown: 0,
    },
  };
}

export function getMajorHousePreviewList(): HouseSeed[] {
  return HOUSE_SEEDS.filter((h) => h.isMajor);
}

export function createNewGameState(
  playerHouseId: string,
  difficulty: DifficultyId = 'balanced',
  cheatEnabled = false,
  baseSeed = Date.now() & 0x7fffffff
): GameState {
  const characters = createInitialCharacters();
  const houses: Record<string, House> = {};
  const diagonShares: Record<string, number> = {};
  const knockturnShares: Record<string, number> = {};

  let diagonAssigned = 0;
  let knockturnAssigned = 0;

  for (const seed of HOUSE_SEEDS) {
    const houseChars = Object.values(characters).filter((c) => c.houseId === seed.id);
    const head = houseChars[0];
    const heir = houseChars.find((c) => c.id !== head?.id && c.isAlive && !c.traits.includes('disinherited'));
    const adultCouncil = houseChars
      .filter((c) => c.id !== head?.id && c.age >= 17 && !c.inAzkaban && !c.traits.includes('disinherited'))
      .slice(0, 5)
      .map((c) => c.id);

    const execChar = houseChars.find((c) => c.role === 'business_exec');
    const marshalChar = houseChars.find((c) => c.role === 'combat_marshal');
    const spyChar = houseChars.find((c) => c.role === 'political_spymaster');

    const cashMult = difficulty === 'story' ? 1.3 : difficulty === 'hardcore' ? 0.85 : 1.0;

    const businesses = seed.businesses.map((b, idx) => {
      const sectorDef = BUSINESS_SECTORS[b.sector];
      return {
        id: `${seed.id}_biz_${idx + 1}`,
        sector: b.sector,
        name: b.name,
        level: b.level,
        executiveId: idx === 0 ? execChar?.id : undefined,
        expansionMode: 'balanced' as const,
        growthProgress: 15,
        status: 'active' as const,
        damagedMonths: 0,
        monthlyProfit: sectorDef.baseProfit[b.level - 1],
        patentedMonths: 0,
      };
    });

    if (execChar && businesses[0]) {
      execChar.roleTargetId = businesses[0].id;
    }

    const powerHead = seed.powerHead;
    const powerCouncil = Math.round((100 - powerHead) * 0.62);
    const powerMembers = 100 - powerHead - powerCouncil;

    const diplomacy: Record<string, DiplomacyRelation> = {};
    for (const other of HOUSE_SEEDS) {
      if (other.id === seed.id) continue;
      let score = 0;
      let state: DiplomacyRelation['state'] = 'neutral';
      if (
        (seed.id === 'malfoy' && other.id === 'black') ||
        (seed.id === 'black' && other.id === 'malfoy') ||
        (seed.id === 'malfoy' && other.id === 'parkinson') ||
        (seed.id === 'parkinson' && other.id === 'malfoy')
      ) {
        score = 55;
        state = 'allied';
      } else if (
        (seed.id === 'weasley' && other.id === 'malfoy') ||
        (seed.id === 'malfoy' && other.id === 'weasley') ||
        (seed.id === 'longbottom' && other.id === 'lestrange') ||
        (seed.id === 'lestrange' && other.id === 'longbottom')
      ) {
        score = -55;
        state = 'rival';
      } else if (seed.ideology === other.ideology) {
        score = 20;
        state = 'friendly';
      } else if (
        (seed.ideology === 'dark' && other.ideology === 'reform') ||
        (seed.ideology === 'reform' && other.ideology === 'dark')
      ) {
        score = -35;
        state = 'rival';
      }
      diplomacy[other.id] = { state, score, truceMonths: 0, raidCooldownMonths: 0 };
    }

    const intelLevels: Record<string, 0 | 1 | 2 | 3> = {};
    for (const other of HOUSE_SEEDS) {
      if (other.id === seed.id) intelLevels[other.id] = 3;
      else if (diplomacy[other.id]?.state === 'allied') intelLevels[other.id] = 2;
      else intelLevels[other.id] = 0;
    }

    const heirlooms = seed.heirloom
      ? [
          {
            id: `${seed.id}_heirloom_1`,
            name: seed.heirloom.name,
            desc: seed.heirloom.desc,
            location: 'vault' as const,
            bonusStat: seed.heirloom.bonusStat,
            bonusValue: seed.heirloom.bonusValue,
            prestigeBonus: 6,
          },
        ]
      : [];

    const defensePresetIds = houseChars
      .filter((c) => c.age >= 17 && c.isAlive && !c.inAzkaban && c.id !== head?.id)
      .sort((a, b) => b.stats.duel - a.stats.duel)
      .slice(0, 3)
      .map((c) => c.id);

    houses[seed.id] = {
      id: seed.id,
      name: seed.name,
      enName: seed.enName,
      isMajor: seed.isMajor,
      isDestroyed: false,
      motto: seed.motto,
      traitName: seed.traitName,
      traitDesc: seed.traitDesc,
      flawDesc: seed.flawDesc,
      difficultyLabel: seed.difficultyLabel,
      color: seed.color,
      crestPath: `./assets/crests/${seed.id}.webp`,
      regionName: seed.regionName,
      coords: seed.coords,
      clusterZone: seed.clusterZone,
      headId: head.id,
      heirId: heir?.id,
      faction: seed.faction,
      ideology: seed.ideology,
      manorCash: Math.round(seed.manorCash * cashMult),
      gringottsVault: Math.round(seed.gringottsVault * cashMult),
      prestige: seed.prestige,
      renown: seed.isMajor ? 90 : 40,
      standing: seed.standing,
      heat: seed.ideology === 'dark' ? 22 : seed.ideology === 'pureblood' ? 10 : 4,
      seats: seed.seats,
      successionLaw: seed.id === 'weasley' ? 'partition' : 'primogeniture',
      shortReignMonths: 0,
      powerHead,
      powerCouncil,
      powerMembers,
      councilIds: adultCouncil,
      businesses,
      guards: seed.guards,
      targetGuards: seed.guards,
      outlaws: seed.knockturnShare >= 15 ? 6 : 0,
      safeHouses: seed.isMajor ? 1 : 0,
      patronusTrained: seed.id === 'bones',
      patronusTrainingMonths: 0,
      giantCharges: 0,
      vampireReady: false,
      houseElves: seed.houseElves,
      elfTreatment: seed.ideology === 'dark' || seed.id === 'malfoy' ? 'harsh' : 'respectful',
      elfEscapeCooldown: 0,
      wolfsbaneAuto: true,
      heirlooms,
      goblinFavor: seed.id === 'weasley' ? 58 : seed.id === 'slughorn' ? 60 : 50,
      loans: [],
      vassalLoyalty: 70,
      legacies: {
        golden_guild: 0,
        wizengamot_blood: 0,
        alchemy_lore: 0,
        wand_blood: 0,
        shadow_vein: 0,
      },
      diplomacy,
      intelLevels,
      hooks: {},
      ambitions: (seed.ambitions ?? []).map((a) => ({ ...a, completed: false })),
      underground: false,
      feastCooldown: 0,
      defensePresetIds,
      defenseRule: 'standard',
      headInCombat: false,
      combatMarshalId: marshalChar?.id,
      spymasterId: spyChar?.id,
      recentLedger: emptyLedger(),
    };

    if (seed.diagonShare > 0) {
      diagonShares[seed.id] = seed.diagonShare;
      diagonAssigned += seed.diagonShare;
    }
    if (seed.knockturnShare > 0) {
      knockturnShares[seed.id] = seed.knockturnShare;
      knockturnAssigned += seed.knockturnShare;
    }
  }

  // Remaining shares belong to neutral Gringotts/merchant pool so total is ALWAYS 100%
  diagonShares['neutral'] = Math.max(0, 100 - diagonAssigned);
  knockturnShares['neutral'] = Math.max(0, 100 - knockturnAssigned);

  const departments = createInitialDepartments();
  // Wire player's starting ministry envoy into departments
  for (const ch of Object.values(characters)) {
    if (ch.houseId === playerHouseId && ch.role === 'ministry_envoy' && ch.roleTargetId) {
      const dept = departments[ch.roleTargetId as MinistryDeptId];
      if (dept) dept.playerEnvoyId = ch.id;
    }
  }

  const openingNews = [
    {
      id: 'news_init_1',
      turn: 1,
      year: 1991,
      month: 9,
      headline: '1991년 9월 호그와트 새 학기 개학 — 영국 마법 명가들의 권력 판도 개막',
      summary: `${houses[playerHouseId].name}의 가주 ${characters[houses[playerHouseId].headId].name}이(가) 가문의 대권을 잡았습니다. 다이애건·녹턴 앨리 지분과 마법부 패권 경쟁이 본격화됩니다.`,
      type: 'breaking' as const,
    },
    {
      id: 'news_init_2',
      turn: 1,
      year: 1991,
      month: 9,
      headline: '코넬리우스 퍼지 장관, "영국 마법계는 평온하다" 성명 발표',
      summary: '마법부 내부 파벌 경쟁이 치열한 가운데, 그린고트 금고 침입 미수 소문이 암시장에 떠돌고 있습니다.',
      type: 'politics' as const,
    },
  ];

  return {
    schemaVersion: SCHEMA_VERSION,
    year: 1991,
    month: 9,
    turn: 1,
    turnSeed: baseSeed,
    difficulty,
    cheatUsed: false,
    playerHouseId,
    houses,
    characters,
    alleys: {
      diagon: {
        id: 'diagon',
        name: '다이애건 앨리 (Diagon Alley)',
        monthlyPool: 4000,
        shares: diagonShares,
        quarterlyBought: 0,
        seizeCooldown: 0,
      },
      knockturn: {
        id: 'knockturn',
        name: '녹턴 앨리 (Knockturn Alley)',
        monthlyPool: 2500,
        shares: knockturnShares,
        quarterlyBought: 0,
        seizeCooldown: 0,
      },
    },
    ministry: {
      ministerName: '코넬리우스 퍼지',
      ministerHouseId: 'independent',
      ministerFaction: 'bureaucrats',
      monthsToElection: 48,
      incompetence: 12,
      factions: { purebloods: 34, bureaucrats: 42, reformers: 24 },
      departments,
      foreignCooldowns: { france: 0, germany: 0, romania: 0, macusa: 0 },
      aurorRaidAlert: false,
    },
    wizengamot: {
      bills: createInitialBills(),
      elderSeatVoteOpen: false,
      elderSeatSeatsHeldByPlayer: 0,
    },
    world: {
      voldemortProgress: 8,
      voldemortResurrected: false,
      voldemortDefeated: false,
      horcruxesDestroyed: 0,
      warTension: 14,
      dementorsDefected: false,
      grindelwaldTriggered: false,
      grindelwaldDefeated: false,
      grindelwaldWarningCount: 0,
      quidditchWorldCupDone: false,
      triwizardDone: false,
      siriusBreakoutDone: false,
      azkabanMassBreakoutDone: false,
      bonesAssassinationChecked: false,
      giantAlignedTo: 'none',
      giantEnvoyActive: false,
      lastMajorCrisisTurn: 0,
      marketMultipliers: {
        S1_DRAGON: 1.0,
        S2_HERBOLOGY: 1.0,
        S3_POTIONS: 1.0,
        S4_FLOO: 1.0,
        S5_GOODS: 1.15, // September Hogwarts opening boost
        S6_COMMERCE: 1.0,
      },
      pressCooldown: 0,
      ritaBlackmailed: false,
      activeIntelOps: [],
      incomingThreats: [],
      afkPoliticalTurns: 0,
    },
    inbox: [],
    news: openingNews,
    chronicle: [...openingNews],
    battleReports: [],
    settings: {
      fontSize: 'normal',
      wakeLock: true,
      sfxEnabled: true,
      hapticsEnabled: true,
      cheatEnabled,
    },
    tutorialStep: 0,
    sandboxContinued: false,
  };
}
