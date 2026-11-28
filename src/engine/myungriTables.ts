export type StemIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export type BranchIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;
export type FiveElement = '목' | '화' | '토' | '금' | '수';
export type YinYang = '양' | '음';

export interface StemInfo {
  index: StemIndex;
  ko: string;
  hanja: string;
  element: FiveElement;
  yinYang: YinYang;
  symbol: string; // 자연물 비유
}

export interface BranchInfo {
  index: BranchIndex;
  ko: string;
  hanja: string;
  element: FiveElement;
  yinYang: YinYang; // 체(體) 기준 음양 / 용(用-십성) 기준 음양은 정기 지장간 따름
  usageYinYang: YinYang; // 십성 산출용 음양 (자·오: 음/양 역전 반영 → 자=계수(음), 오=정화(음), 사=병화(양), 해=임수(양))
  animal: string;
  jijanggan: StemIndex[]; // [초기(여기), 중기?, 정기]
}

export const STEMS: StemInfo[] = [
  { index: 0, ko: '갑', hanja: '甲', element: '목', yinYang: '양', symbol: '거목(大木)·우두머리' },
  { index: 1, ko: '을', hanja: '乙', element: '목', yinYang: '음', symbol: '화초·덩굴·생존력' },
  { index: 2, ko: '병', hanja: '丙', element: '화', yinYang: '양', symbol: '태양·확산·직진성' },
  { index: 3, ko: '정', hanja: '丁', element: '화', yinYang: '음', symbol: '촛불·용광로·집중력' },
  { index: 4, ko: '무', hanja: '戊', element: '토', yinYang: '양', symbol: '태산·광야·포용과 고집' },
  { index: 5, ko: '기', hanja: '己', element: '토', yinYang: '음', symbol: '전답·옥토·실속과 내면' },
  { index: 6, ko: '경', hanja: '庚', element: '금', yinYang: '양', symbol: '원석·무쇠·결단과 숙살' },
  { index: 7, ko: '신', hanja: '辛', element: '금', yinYang: '음', symbol: '보석·예리한 칼날·완벽주의' },
  { index: 8, ko: '임', hanja: '壬', element: '수', yinYang: '양', symbol: '대해(大海)·유연함과 스케일' },
  { index: 9, ko: '계', hanja: '癸', element: '수', yinYang: '음', symbol: '단비·안개·통찰과 예민함' },
];

// 지장간 및 지지 십성 음양(체용변화: 자·오는 체양이나 용음, 사·해는 체음이나 용양) 정확히 반영
export const BRANCHES: BranchInfo[] = [
  { index: 0, ko: '자', hanja: '子', element: '수', yinYang: '양', usageYinYang: '음', animal: '쥐', jijanggan: [8, 9] }, // 임, 계
  { index: 1, ko: '축', hanja: '丑', element: '토', yinYang: '음', usageYinYang: '음', animal: '소', jijanggan: [9, 7, 5] }, // 계, 신, 기
  { index: 2, ko: '인', hanja: '寅', element: '목', yinYang: '양', usageYinYang: '양', animal: '호랑이', jijanggan: [4, 2, 0] }, // 무, 병, 갑
  { index: 3, ko: '묘', hanja: '卯', element: '목', yinYang: '음', usageYinYang: '음', animal: '토끼', jijanggan: [0, 1] }, // 갑, 을
  { index: 4, ko: '진', hanja: '辰', element: '토', yinYang: '양', usageYinYang: '양', animal: '용', jijanggan: [1, 9, 4] }, // 을, 계, 무
  { index: 5, ko: '사', hanja: '巳', element: '화', yinYang: '음', usageYinYang: '양', animal: '뱀', jijanggan: [4, 6, 2] }, // 무, 경, 병
  { index: 6, ko: '오', hanja: '午', element: '화', yinYang: '양', usageYinYang: '음', animal: '말', jijanggan: [2, 5, 3] }, // 병, 기, 정
  { index: 7, ko: '미', hanja: '未', element: '토', yinYang: '음', usageYinYang: '음', animal: '양', jijanggan: [3, 1, 5] }, // 정, 을, 기
  { index: 8, ko: '신', hanja: '申', element: '금', yinYang: '양', usageYinYang: '양', animal: '원숭이', jijanggan: [4, 8, 6] }, // 무, 임, 경
  { index: 9, ko: '유', hanja: '酉', element: '금', yinYang: '음', usageYinYang: '음', animal: '닭', jijanggan: [6, 7] }, // 경, 신
  { index: 10, ko: '술', hanja: '戌', element: '토', yinYang: '양', usageYinYang: '양', animal: '개', jijanggan: [7, 3, 4] }, // 신, 정, 무
  { index: 11, ko: '해', hanja: '亥', element: '수', yinYang: '음', usageYinYang: '양', animal: '돼지', jijanggan: [4, 0, 8] }, // 무, 갑, 임
];

export const ELEMENT_COLORS: Record<FiveElement, { bg: string; border: string; text: string; hanja: string }> = {
  목: { bg: '#0F291E', border: '#10B981', text: '#34D399', hanja: '木' },
  화: { bg: '#321118', border: '#F43F5E', text: '#FB7185', hanja: '火' },
  토: { bg: '#2E2310', border: '#F59E0B', text: '#FBBF24', hanja: '土' },
  금: { bg: '#1F242D', border: '#CBD5E1', text: '#F1F5F9', hanja: '金' },
  수: { bg: '#0F1D35', border: '#3B82F6', text: '#60A5FA', hanja: '水' },
};

const ELEMENT_ORDER: FiveElement[] = ['목', '화', '토', '금', '수'];

export function findStemByHanja(h: string): StemInfo {
  const found = STEMS.find((s) => s.hanja === h || s.ko === h);
  if (!found) throw new Error(`알 수 없는 천간: ${h}`);
  return found;
}

export function findBranchByHanja(h: string): BranchInfo {
  const found = BRANCHES.find((b) => b.hanja === h || b.ko === h);
  if (!found) throw new Error(`알 수 없는 지지: ${h}`);
  return found;
}

/**
 * 일간 대비 대상(천간 또는 지지 정기)의 십성(十星) 계산
 */
export function getTenGod(dayStem: StemInfo, targetElement: FiveElement, targetYinYang: YinYang): string {
  const dayIdx = ELEMENT_ORDER.indexOf(dayStem.element);
  const targetIdx = ELEMENT_ORDER.indexOf(targetElement);
  const diff = (targetIdx - dayIdx + 5) % 5;
  const samePolarity = dayStem.yinYang === targetYinYang;

  switch (diff) {
    case 0:
      return samePolarity ? '비견' : '겁재';
    case 1:
      return samePolarity ? '식신' : '상관';
    case 2:
      return samePolarity ? '편재' : '정재';
    case 3:
      return samePolarity ? '편관' : '정관';
    case 4:
      return samePolarity ? '편인' : '정인';
    default:
      return '비견';
  }
}

export function getStemTenGod(dayStem: StemInfo, targetStem: StemInfo, isSelf = false): string {
  if (isSelf) return '비견(일간)';
  return getTenGod(dayStem, targetStem.element, targetStem.yinYang);
}

export function getBranchTenGod(dayStem: StemInfo, branch: BranchInfo): string {
  return getTenGod(dayStem, branch.element, branch.usageYinYang);
}

const TWELVE_STAGES = ['장생', '목욕', '관대', '건록', '제왕', '쇠', '병', '사', '묘', '절', '태', '양'];

// 일간별 장생지(長生地) 지지 인덱스 (양간 순행, 음간 역행 — 정통 음양생사설 기준)
const JANGSAENG_START: Record<StemIndex, BranchIndex> = {
  0: 11, // 갑 -> 해(순행)
  1: 6,  // 을 -> 오(역행)
  2: 2,  // 병 -> 인(순행)
  3: 9,  // 정 -> 유(역행)
  4: 2,  // 무 -> 인(화토동법 순행)
  5: 9,  // 기 -> 유(화토동법 역행)
  6: 5,  // 경 -> 사(순행)
  7: 0,  // 신 -> 자(역행)
  8: 8,  // 임 -> 신(순행)
  9: 3,  // 계 -> 묘(역행)
};

export function getTwelveStage(dayStem: StemInfo, branch: BranchInfo): string {
  const start = JANGSAENG_START[dayStem.index];
  const isYang = dayStem.yinYang === '양';
  const offset = isYang ? (branch.index - start + 12) % 12 : (start - branch.index + 12) % 12;
  return TWELVE_STAGES[offset];
}

/**
 * 공망(空亡) 지지 2개 반환 (일주 또는 년주 기준)
 */
export function getGongmang(stemIdx: StemIndex, branchIdx: BranchIndex): [BranchInfo, BranchInfo] {
  const diff = (branchIdx - stemIdx + 12) % 12;
  const gm1 = (diff + 10) % 12;
  const gm2 = (diff + 11) % 12;
  return [BRANCHES[gm1], BRANCHES[gm2]];
}

/**
 * 12신살 (겁살~장성·반안·역마...) 산출 (년지 또는 일지 삼합 기준)
 */
const TWELVE_SINSAL_NAMES = [
  '겁살',
  '재살',
  '천살',
  '지살',
  '년살(도화)',
  '월살',
  '망신살',
  '장성살',
  '반안살',
  '역마살',
  '육해살',
  '화개살',
];

function getSamhapGeopsalStart(baseBranchIdx: BranchIndex): number {
  // 인오술(화국) -> 해(11)가 겁살 / 사유축(금국) -> 인(2)이 겁살 / 신자진(수국) -> 사(5)가 겁살 / 해묘미(목국) -> 신(8)이 겁살
  if ([2, 6, 10].includes(baseBranchIdx)) return 11;
  if ([5, 9, 1].includes(baseBranchIdx)) return 2;
  if ([8, 0, 4].includes(baseBranchIdx)) return 5;
  return 8; // 해묘미
}

export function getTwelveSinsal(baseBranch: BranchInfo, targetBranch: BranchInfo): string {
  const start = getSamhapGeopsalStart(baseBranch.index);
  const idx = (targetBranch.index - start + 12) % 12;
  return TWELVE_SINSAL_NAMES[idx];
}

/**
 * 특수 신살 및 귀인 검출 (현대 실전 & 온라인 사주 교차검증용)
 */
export function detectSpecialSinsal(
  dayStem: StemInfo,
  dayBranch: BranchInfo,
  pillarStem: StemInfo,
  pillarBranch: BranchInfo,
  isDayPillar: boolean
): string[] {
  const list: string[] = [];
  const pillarStr = `${pillarStem.ko}${pillarBranch.ko}`;

  // 천을귀인 (일간 기준)
  const cheoneulMap: Record<StemIndex, number[]> = {
    0: [1, 7], // 갑 -> 축, 미
    4: [1, 7], // 무 -> 축, 미
    6: [1, 7], // 경 -> 축, 미
    1: [0, 8], // 을 -> 자, 신
    5: [0, 8], // 기 -> 자, 신
    2: [11, 9], // 병 -> 해, 유
    3: [11, 9], // 정 -> 해, 유
    7: [2, 6], // 신 -> 인, 오
    8: [5, 3], // 임 -> 사, 묘
    9: [5, 3], // 계 -> 사, 묘
  };
  if (cheoneulMap[dayStem.index].includes(pillarBranch.index)) {
    list.push('천을귀인');
  }

  // 양인살 (양간 제왕지)
  const yanginMap: Partial<Record<StemIndex, number>> = { 0: 3, 2: 6, 4: 6, 6: 9, 8: 0 };
  if (yanginMap[dayStem.index] === pillarBranch.index) {
    list.push('양인살');
  }

  // 홍염살 (일간 기준)
  const hongyeomMap: Record<StemIndex, number[]> = {
    0: [6], // 갑오
    1: [6], // 을오
    2: [2], // 병인
    3: [7], // 정미
    4: [4], // 무진
    5: [4], // 기진
    6: [10], // 경술
    7: [9], // 신유
    8: [0], // 임자
    9: [8], // 계신
  };
  if (hongyeomMap[dayStem.index].includes(pillarBranch.index)) {
    list.push('홍염살');
  }

  // 백호대살 (갑진, 을미, 병술, 정축, 무진, 임술, 계축)
  if (['갑진', '을미', '병술', '정축', '무진', '임술', '계축'].includes(pillarStr)) {
    list.push('백호대살');
  }

  // 괴강살 (경진, 경술, 임진, 임술, 무진, 무술)
  if (['경진', '경술', '임진', '임술', '무진', '무술'].includes(pillarStr)) {
    list.push('괴강살');
  }

  // 현침살 (갑, 신, 묘, 오, 미, 신(申) 중 주당 2개 이상 또는 일주 경향)
  const hyeonchimStem = [0, 7].includes(pillarStem.index);
  const hyeonchimBranch = [3, 6, 8].includes(pillarBranch.index);
  if (hyeonchimStem && hyeonchimBranch) {
    list.push('현침살');
  }

  // 일지 대비 귀문관살 (자유, 축오, 인미, 묘신, 진해, 사술)
  if (!isDayPillar) {
    const gwimunPairs: [number, number][] = [
      [0, 9],
      [1, 6],
      [2, 7],
      [3, 8],
      [4, 11],
      [5, 10],
    ];
    for (const [a, b] of gwimunPairs) {
      if (
        (dayBranch.index === a && pillarBranch.index === b) ||
        (dayBranch.index === b && pillarBranch.index === a)
      ) {
        list.push('귀문관살');
      }
    }
  }

  // 상용 도화(자오묘유) / 역마(인신사해) / 화개(진술축미) 직관 태그
  if ([0, 6, 3, 9].includes(pillarBranch.index)) list.push('도화기운');
  if ([2, 8, 5, 11].includes(pillarBranch.index)) list.push('역마기운');

  return list;
}

/**
 * 원국 내 천간 합·충 및 지지 합·충·형·파·해·원진 관계 정밀 검출
 */
export function analyzeInteractions(
  stems: { label: string; stem: StemInfo }[],
  branches: { label: string; branch: BranchInfo }[]
): {
  stemRelations: string[];
  branchRelations: string[];
} {
  const stemRelations: string[] = [];
  const branchRelations: string[] = [];

  const stemHapNames: Record<string, string> = {
    '0-5': '갑기합토(중정지합)',
    '1-6': '을경합금(인의지합)',
    '2-7': '병신합수(위제지합)',
    '3-8': '정임합목(음란지합)',
    '4-9': '무계합화(무정지합)',
  };
  const stemChungNames: Record<string, string> = {
    '0-6': '갑경충',
    '1-7': '을신충',
    '2-8': '병임충',
    '3-9': '정계충',
  };

  for (let i = 0; i < stems.length; i++) {
    for (let j = i + 1; j < stems.length; j++) {
      const a = stems[i];
      const b = stems[j];
      const lo = Math.min(a.stem.index, b.stem.index);
      const hi = Math.max(a.stem.index, b.stem.index);
      const key = `${lo}-${hi}`;
      if (stemHapNames[key]) {
        stemRelations.push(`${a.label}-${b.label} ${stemHapNames[key]}`);
      }
      if (stemChungNames[key]) {
        stemRelations.push(`${a.label}-${b.label} ${stemChungNames[key]}`);
      }
    }
  }

  const yukhapMap: Record<string, string> = {
    '0-1': '자축육합(토)',
    '2-11': '인해육합(목)',
    '3-10': '묘술육합(화)',
    '4-9': '진유육합(금)',
    '5-8': '사신육합(수·형합)',
    '6-7': '오미육합(화/토)',
  };
  const chungMap: Record<string, string> = {
    '0-6': '자오충',
    '1-7': '축미충',
    '2-8': '인신충',
    '3-9': '묘유충',
    '4-10': '진술충',
    '5-11': '사해충',
  };
  const wonjinMap: Record<string, string> = {
    '0-7': '자미원진',
    '1-6': '축오원진(탕화)',
    '2-9': '인유원진',
    '3-8': '묘신원진',
    '4-11': '진해원진',
    '5-10': '사술원진',
  };
  const hyeongPairs: Record<string, string> = {
    '0-3': '자묘형(무례지형)',
    '2-5': '인사형(무은지형)',
    '5-8': '사신형(무은지형)',
    '2-8': '인신형(무은지형)',
    '1-10': '축술형(지세지형)',
    '7-10': '술미형(지세지형)',
    '1-7': '축미형(지세지형)',
  };
  const jahyeongSet = new Set([4, 6, 9, 11]); // 진진, 오오, 유유, 해해 자형

  const paMap: Record<string, string> = {
    '0-9': '자유파',
    '1-4': '축진파',
    '2-11': '인해파',
    '3-6': '묘오파',
    '5-8': '사신파',
    '7-10': '미술파',
  };
  const haeMap: Record<string, string> = {
    '0-7': '자미해',
    '1-6': '축오해',
    '2-5': '인사해',
    '3-4': '묘진해',
    '8-11': '신해해',
    '9-10': '유술해',
  };

  for (let i = 0; i < branches.length; i++) {
    for (let j = i + 1; j < branches.length; j++) {
      const a = branches[i];
      const b = branches[j];
      const lo = Math.min(a.branch.index, b.branch.index);
      const hi = Math.max(a.branch.index, b.branch.index);
      const key = `${lo}-${hi}`;

      if (lo === hi && jahyeongSet.has(lo)) {
        branchRelations.push(`${a.label}-${b.label} ${a.branch.ko}${b.branch.ko}자형`);
      }
      if (yukhapMap[key]) branchRelations.push(`${a.label}-${b.label} ${yukhapMap[key]}`);
      if (chungMap[key]) branchRelations.push(`${a.label}-${b.label} ${chungMap[key]}`);
      if (hyeongPairs[key]) branchRelations.push(`${a.label}-${b.label} ${hyeongPairs[key]}`);
      if (wonjinMap[key]) branchRelations.push(`${a.label}-${b.label} ${wonjinMap[key]}`);
      if (paMap[key]) branchRelations.push(`${a.label}-${b.label} ${paMap[key]}`);
      if (haeMap[key]) branchRelations.push(`${a.label}-${b.label} ${haeMap[key]}`);
    }
  }

  // 삼합 / 반합 체크
  const bIdxSet = new Set<number>(branches.map((b) => b.branch.index));
  const samhapGroups: { indices: [number, number, number]; full: string; half1: string; half2: string }[] = [
    { indices: [2, 6, 10], full: '인오술 삼합 화국(火局)', half1: '인오 반합(화)', half2: '오술 반합(화)' },
    { indices: [5, 9, 1], full: '사유축 삼합 금국(金局)', half1: '사유 반합(금)', half2: '유축 반합(금)' },
    { indices: [8, 0, 4], full: '신자진 삼합 수국(水局)', half1: '신자 반합(수)', half2: '자진 반합(수)' },
    { indices: [11, 3, 7], full: '해묘미 삼합 목국(木局)', half1: '해묘 반합(목)', half2: '묘미 반합(목)' },
  ];
  for (const g of samhapGroups) {
    const [x, center, z] = g.indices;
    if (bIdxSet.has(x) && bIdxSet.has(center) && bIdxSet.has(z)) {
      branchRelations.push(g.full);
    } else if (bIdxSet.has(x) && bIdxSet.has(center)) {
      branchRelations.push(g.half1);
    } else if (bIdxSet.has(center) && bIdxSet.has(z)) {
      branchRelations.push(g.half2);
    }
  }

  return { stemRelations, branchRelations };
}
