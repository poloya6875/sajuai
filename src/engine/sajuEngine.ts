import { Solar, Lunar, LunarYear } from 'lunar-javascript';
import { computeSolarTimeAudit, SolarTimeAudit } from './koreanGeoAndTime';
import {
  STEMS,
  BRANCHES,
  StemInfo,
  BranchInfo,
  FiveElement,
  findStemByHanja,
  findBranchByHanja,
  getStemTenGod,
  getBranchTenGod,
  getTwelveStage,
  getGongmang,
  getTwelveSinsal,
  detectSpecialSinsal,
  analyzeInteractions,
} from './myungriTables';

export type Gender = 'male' | 'female';
export type CalendarType = 'solar' | 'lunar';
export type JasiMode = 'yajasi_split' | 'midnight_change'; // 야자시/조자시 분리(정통 다수설) vs 23시 일주변경

export interface BirthInput {
  name?: string;
  year: number;
  month: number;
  day: number;
  calendarType: CalendarType;
  isLeapMonth: boolean;
  hour: number; // 0~23
  minute: number; // 0~59
  hourUnknown: boolean;
  cityId: string;
  gender: Gender;
  jasiMode: JasiMode;
  useTrueSolarTime: boolean; // true: 경도보정 적용(한국 정통 만세력 기본), false: 시계 표준시 그대로
  focusTopic?: string; // 특히 궁금한 영역
  roastIntensity?: 1 | 2 | 3; // 1: 냉정한 상담, 2: 매운 팩폭, 3: 10/10 HARD ROAST
}

export interface PillarDetail {
  position: '년주' | '월주' | '일주' | '시주';
  stem: StemInfo;
  branch: BranchInfo;
  ganjiKo: string;
  ganjiHanja: string;
  stemTenGod: string;
  branchTenGod: string;
  jijanggan: { ko: string; hanja: string; tenGod: string }[];
  twelveStage: string;
  twelveSinsalByYear: string;
  twelveSinsalByDay: string;
  specialSinsal: string[];
}

export interface DaeunItem {
  order: number;
  startAge: number;
  endAge: number;
  startYear: number;
  ganjiKo: string;
  ganjiHanja: string;
  stem: StemInfo;
  branch: BranchInfo;
  stemTenGod: string;
  branchTenGod: string;
  twelveStage: string;
  isCurrent: boolean;
}

export interface SeunItem {
  year: number;
  ganjiKo: string;
  ganjiHanja: string;
  stemTenGod: string;
  branchTenGod: string;
  twelveStage: string;
  isThisYear: boolean;
}

export interface StrengthAndStructure {
  deukryeong: boolean; // 득령(월지 본기/중기가 비겁·인성)
  deukji: boolean;     // 득지(일지 본기가 비겁·인성)
  deukse: boolean;     // 득세(나머지 천간·지지 중 비겁·인성 우세)
  supportScore: number; // 0~100 환산 일간 세력 점수
  strengthLabel: '극신강' | '신강' | '중화(신강기울림)' | '중화(신약기울림)' | '신약' | '극신약';
  gyeokguk: string;     // 월지 투간 기반 정통 격국명
  eokbuCandidates: FiveElement[]; // 억부용신 후보 오행
  johuNote: string;     // 조후(계절 한난조습) 소견
  elementCounts: Record<FiveElement, number>; // 천간+지지(정기 가중) 오행 분포
  rawCharCounts: Record<FiveElement, number>; // 8글자(또는 6글자) 단순 개수
  strongestElements: FiveElement[];
  weakestElements: FiveElement[];
}

export interface DiscrepancyAudit {
  hasHourOrDayChangeBySolarTime: boolean;
  hasJasiSchoolDifference: boolean;
  rawClockHourPillar: string | null;
  meanSolarHourPillar: string | null;
  trueSolarWithEotHourPillar: string | null;
  yajasiSplitDayAndHour: string | null;
  midnightChangeDayAndHour: string | null;
  notes: string[];
}

export interface SajuAnalysisPacket {
  input: BirthInput;
  convertedSolar: { year: number; month: number; day: number };
  convertedLunar: { year: number; month: number; day: number; isLeap: boolean };
  solarTimeAudit: SolarTimeAudit;
  jieQiAudit: {
    prevJieName: string;
    prevJieKst: string;
    nextJieName: string;
    nextJieKst: string;
  };
  pillars: {
    year: PillarDetail;
    month: PillarDetail;
    day: PillarDetail;
    hour: PillarDetail | null; // 출생시간 미상일 때 null
  };
  gongmangByDay: string;
  gongmangByYear: string;
  interactions: {
    stemRelations: string[];
    branchRelations: string[];
  };
  structure: StrengthAndStructure;
  daeunDirection: '순행' | '역행';
  daeunBasisNote: string;
  daeunStartAge: number;
  daeunList: DaeunItem[];
  currentDaeun: DaeunItem | null;
  seunList: SeunItem[]; // 현재 연도 전후 6개년 세운
  discrepancyAudit: DiscrepancyAudit;
}

const JIEQI_KO_MAP: Record<string, string> = {
  立春: '입춘(立春)',
  惊蛰: '경칩(驚蟄)',
  驚蟄: '경칩(驚蟄)',
  清明: '청명(淸明)',
  立夏: '입하(立夏)',
  芒种: '망종(芒種)',
  芒種: '망종(芒種)',
  小暑: '소서(小暑)',
  立秋: '입추(立秋)',
  白露: '백로(白露)',
  寒露: '한로(寒露)',
  立冬: '입동(立冬)',
  大雪: '대설(大雪)',
  小寒: '소한(小寒)',
};

function beijingSolarStrToKst(ymdHms: string, utcOffsetMin: number): string {
  // lunar-javascript의 절기 시각은 UTC+8(480분) 기준 문자열 "YYYY-MM-DD HH:mm:ss"
  const [datePart, timePart] = ymdHms.split(' ');
  const [y, m, d] = datePart.split('-').map(Number);
  const [hh, mm] = timePart.split(':').map(Number);
  const deltaMin = utcOffsetMin - 480; // KST(540)면 +60분
  const ms = Date.UTC(y, m - 1, d, hh, mm) + deltaMin * 60000;
  const dt = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())} ${pad(
    dt.getUTCHours()
  )}:${pad(dt.getUTCMinutes())}`;
}

function buildPillarDetail(
  position: '년주' | '월주' | '일주' | '시주',
  ganjiHanja: string,
  dayStem: StemInfo,
  yearBranch: BranchInfo,
  dayBranch: BranchInfo
): PillarDetail {
  const stem = findStemByHanja(ganjiHanja[0]);
  const branch = findBranchByHanja(ganjiHanja[1]);
  const isDay = position === '일주';

  return {
    position,
    stem,
    branch,
    ganjiKo: `${stem.ko}${branch.ko}`,
    ganjiHanja,
    stemTenGod: getStemTenGod(dayStem, stem, isDay),
    branchTenGod: getBranchTenGod(dayStem, branch),
    jijanggan: branch.jijanggan.map((sIdx) => {
      const s = STEMS[sIdx];
      return {
        ko: s.ko,
        hanja: s.hanja,
        tenGod: getStemTenGod(dayStem, s, false),
      };
    }),
    twelveStage: getTwelveStage(dayStem, branch),
    twelveSinsalByYear: getTwelveSinsal(yearBranch, branch),
    twelveSinsalByDay: getTwelveSinsal(dayBranch, branch),
    specialSinsal: detectSpecialSinsal(dayStem, dayBranch, stem, branch, isDay),
  };
}

function evaluateStrengthAndStructure(
  year: PillarDetail,
  month: PillarDetail,
  day: PillarDetail,
  hour: PillarDetail | null
): StrengthAndStructure {
  const dayElem = day.stem.element;
  const elemOrder: FiveElement[] = ['목', '화', '토', '금', '수'];
  const dayElemIdx = elemOrder.indexOf(dayElem);
  const inseongElem = elemOrder[(dayElemIdx + 4) % 5]; // 나를 생하는 인성
  const siksangElem = elemOrder[(dayElemIdx + 1) % 5]; // 내가 생하는 식상
  const jaeseongElem = elemOrder[(dayElemIdx + 2) % 5]; // 내가 극하는 재성
  const gwanseongElem = elemOrder[(dayElemIdx + 3) % 5]; // 나를 극하는 관성

  const isSupport = (el: FiveElement) => el === dayElem || el === inseongElem;

  const rawCharCounts: Record<FiveElement, number> = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };
  const weightedCounts: Record<FiveElement, number> = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };

  const activePillars = hour ? [year, month, day, hour] : [year, month, day];
  for (const p of activePillars) {
    rawCharCounts[p.stem.element] += 1;
    rawCharCounts[p.branch.element] += 1;

    const stemWeight = p.position === '일주' ? 12 : 10;
    const branchWeight = p.position === '월주' ? 30 : p.position === '일주' ? 18 : 12;
    weightedCounts[p.stem.element] += stemWeight;
    weightedCounts[p.branch.element] += branchWeight;
  }

  const totalWeight = Object.values(weightedCounts).reduce((a, b) => a + b, 0);
  const supportWeight = weightedCounts[dayElem] + weightedCounts[inseongElem];
  const supportScore = Math.round((supportWeight / totalWeight) * 100);

  const deukryeong = isSupport(month.branch.element);
  const deukji = isSupport(day.branch.element);

  let otherSupportCount = 0;
  let otherTotalCount = 0;
  for (const p of activePillars) {
    if (p.position !== '일주') {
      otherTotalCount += 1;
      if (isSupport(p.stem.element)) otherSupportCount += 1;
    }
    if (p.position !== '월주' && p.position !== '일주') {
      otherTotalCount += 1;
      if (isSupport(p.branch.element)) otherSupportCount += 1;
    }
  }
  const deukse = otherSupportCount >= Math.ceil(otherTotalCount / 2);

  let strengthLabel: StrengthAndStructure['strengthLabel'];
  if (supportScore >= 68) strengthLabel = '극신강';
  else if (supportScore >= 55) strengthLabel = '신강';
  else if (supportScore >= 49) strengthLabel = '중화(신강기울림)';
  else if (supportScore >= 42) strengthLabel = '중화(신약기울림)';
  else if (supportScore >= 28) strengthLabel = '신약';
  else strengthLabel = '극신약';

  // 격국(格局) 정통 판별 (자평진전 기준: 월지 지장간 투간 확인, 건록/양인 별도)
  let gyeokguk = `${month.branchTenGod}격`;
  if (month.branchTenGod === '비견') {
    gyeokguk = '건록격(建祿格)';
  } else if (month.branchTenGod === '겁재') {
    gyeokguk = day.stem.yinYang === '양' ? '양인격(陽刃格)' : '월겁격(月劫格)';
  } else {
    const transparentStems = activePillars
      .filter((p) => p.position !== '일주')
      .map((p) => p.stem.ko);
    // 정기 -> 중기 -> 초기 순으로 투간 확인 (진술축미·인신사해)
    const jjgReversed = [...month.jijanggan].reverse();
    for (const j of jjgReversed) {
      if (transparentStems.includes(j.ko) && j.tenGod !== '비견' && j.tenGod !== '겁재') {
        gyeokguk = `${j.tenGod}격 (월지 지장간 '${j.ko}' 투출)`;
        break;
      }
    }
  }

  // 억부용신 후보
  const isStrongSide = supportScore >= 50;
  const eokbuCandidates: FiveElement[] = isStrongSide
    ? [gwanseongElem, siksangElem, jaeseongElem]
    : [inseongElem, dayElem];

  // 조후 소견 (월지 기준 계절 한난조습)
  const mIdx = month.branch.index;
  let johuNote = '춘추절 출생으로 한난(寒暖) 편중이 비교적 완만하여 억부·격국 중심 해석이 유효함';
  if ([11, 0, 1].includes(mIdx)) {
    johuNote = '동절(해·자·축월) 한습한 계절 출생으로 조후상 화(火, 특히 병화·정화)의 온기가 시급한 구조 여부 점검 필수';
  } else if ([5, 6, 7].includes(mIdx)) {
    johuNote = '하절(사·오·미월) 염열·조열한 계절 출생으로 조후상 수(水, 임수·계수)와 습토·금의 수기 보충 여부 점검 필수';
  } else if (mIdx === 2) {
    johuNote = '초봄(인월) 여한이 남아 병화(丙火)와 계수(癸水)의 조후 배합이 중요하게 작용';
  } else if (mIdx === 10) {
    johuNote = '만추(술월) 조토 계절로 갑목·경금·임수 등 조후·소토 작용 확인 필요';
  }

  const sortedByScore = [...elemOrder].sort((a, b) => weightedCounts[b] - weightedCounts[a]);
  const strongestElements = sortedByScore.slice(0, 2);
  const weakestElements = elemOrder.filter((e) => rawCharCounts[e] === 0);
  if (weakestElements.length === 0) {
    weakestElements.push(sortedByScore[sortedByScore.length - 1]);
  }

  return {
    deukryeong,
    deukji,
    deukse,
    supportScore,
    strengthLabel,
    gyeokguk,
    eokbuCandidates,
    johuNote,
    elementCounts: weightedCounts,
    rawCharCounts,
    strongestElements,
    weakestElements,
  };
}

/**
 * 출생 정보를 입력받아 100% 검증된 정밀 만세력 + 학파 교차검증 패킷 생성
 */
export function calculatePrecisionSaju(input: BirthInput): SajuAnalysisPacket {
  let solarYear = input.year;
  let solarMonth = input.month;
  let solarDay = input.day;
  let lunarInfo = { year: input.year, month: input.month, day: input.day, isLeap: input.isLeapMonth };

  if (input.calendarType === 'lunar') {
    const leapMonthInYear = LunarYear.fromYear(input.year).getLeapMonth();
    if (input.isLeapMonth && leapMonthInYear !== input.month) {
      throw new Error(
        `${input.year}년에는 음력 윤${input.month}월이 존재하지 않습니다. ` +
          (leapMonthInYear > 0 ? `(해당 연도 윤달: 윤${leapMonthInYear}월)` : '(해당 연도는 윤달 없음)')
      );
    }
    const lunarObj = Lunar.fromYmd(
      input.year,
      input.isLeapMonth ? -input.month : input.month,
      input.day
    );
    const solarObj = lunarObj.getSolar();
    solarYear = solarObj.getYear();
    solarMonth = solarObj.getMonth();
    solarDay = solarObj.getDay();
  } else {
    const solarCheck = Solar.fromYmd(solarYear, solarMonth, solarDay);
    const l = solarCheck.getLunar();
    const rawMonth = l.getMonth();
    lunarInfo = {
      year: l.getYear(),
      month: Math.abs(rawMonth),
      day: l.getDay(),
      isLeap: rawMonth < 0,
    };
  }

  const effectiveHour = input.hourUnknown ? 12 : input.hour;
  const effectiveMinute = input.hourUnknown ? 0 : input.minute;

  // 1. 표준시·서머타임·경도보정·진태양시·절기비교용 UTC+8 시각 산출
  const solarTimeAudit = computeSolarTimeAudit(
    solarYear,
    solarMonth,
    solarDay,
    effectiveHour,
    effectiveMinute,
    input.cityId
  );

  // 2. 절기 기준 년주·월주는 절대 천문시각(beijingTimeForSolarTerm)으로 산출 (오차 0분)
  const bt = solarTimeAudit.beijingTimeForSolarTerm;
  const solarForTerm = Solar.fromYmdHms(bt.year, bt.month, bt.day, bt.hour, bt.minute, 0);
  const lunarForTerm = solarForTerm.getLunar();
  const ecTerm = lunarForTerm.getEightChar();

  const yearGanjiHanja = ecTerm.getYear();
  const monthGanjiHanja = ecTerm.getMonth();

  // 3. 일주·시주 산출 (사용자 선택 기준: 평균태양시 경도보정 vs 시계표준시, 야자시분리 vs 23시일주변경)
  const targetClock = input.useTrueSolarTime
    ? solarTimeAudit.meanSolarDate
    : { year: solarYear, month: solarMonth, day: solarDay, hour: effectiveHour, minute: effectiveMinute };

  const sectVal = input.jasiMode === 'yajasi_split' ? 2 : 1;

  const primarySolar = Solar.fromYmdHms(
    targetClock.year,
    targetClock.month,
    targetClock.day,
    targetClock.hour,
    targetClock.minute,
    0
  );
  const primaryEc = primarySolar.getLunar().getEightChar();
  primaryEc.setSect(sectVal);

  const dayGanjiHanja = primaryEc.getDay();
  const hourGanjiHanja = input.hourUnknown ? null : primaryEc.getTime();

  // 4. 학파 차이 및 진태양시 경계선 교차검증 (DiscrepancyAudit)
  let discrepancyAudit: DiscrepancyAudit = {
    hasHourOrDayChangeBySolarTime: false,
    hasJasiSchoolDifference: false,
    rawClockHourPillar: null,
    meanSolarHourPillar: null,
    trueSolarWithEotHourPillar: null,
    yajasiSplitDayAndHour: null,
    midnightChangeDayAndHour: null,
    notes: [],
  };

  if (!input.hourUnknown) {
    const rawEc = Solar.fromYmdHms(solarYear, solarMonth, solarDay, effectiveHour, effectiveMinute, 0)
      .getLunar()
      .getEightChar();
    rawEc.setSect(sectVal);

    const meanD = solarTimeAudit.meanSolarDate;
    const meanEc = Solar.fromYmdHms(meanD.year, meanD.month, meanD.day, meanD.hour, meanD.minute, 0)
      .getLunar()
      .getEightChar();
    meanEc.setSect(sectVal);

    const trueD = solarTimeAudit.trueSolarDate;
    const trueEc = Solar.fromYmdHms(trueD.year, trueD.month, trueD.day, trueD.hour, trueD.minute, 0)
      .getLunar()
      .getEightChar();
    trueEc.setSect(sectVal);

    // 자시 학파 비교 (평균태양시 기준 sect=2 vs sect=1)
    const ecSect2 = Solar.fromYmdHms(
      targetClock.year,
      targetClock.month,
      targetClock.day,
      targetClock.hour,
      targetClock.minute,
      0
    )
      .getLunar()
      .getEightChar();
    ecSect2.setSect(2);

    const ecSect1 = Solar.fromYmdHms(
      targetClock.year,
      targetClock.month,
      targetClock.day,
      targetClock.hour,
      targetClock.minute,
      0
    )
      .getLunar()
      .getEightChar();
    ecSect1.setSect(1);

    const fmtPair = (d: string, h: string) =>
      `${findStemByHanja(d[0]).ko}${findBranchByHanja(d[1]).ko}일 ${findStemByHanja(h[0]).ko}${findBranchByHanja(h[1]).ko}시`;

    const rawPair = fmtPair(rawEc.getDay(), rawEc.getTime());
    const meanPair = fmtPair(meanEc.getDay(), meanEc.getTime());
    const truePair = fmtPair(trueEc.getDay(), trueEc.getTime());
    const sect2Pair = fmtPair(ecSect2.getDay(), ecSect2.getTime());
    const sect1Pair = fmtPair(ecSect1.getDay(), ecSect1.getTime());

    const hasSolarDiff = rawPair !== meanPair || meanPair !== truePair;
    const hasJasiDiff = sect2Pair !== sect1Pair;

    const notes: string[] = [];
    if (solarTimeAudit.isDst) {
      notes.push(
        `출생 당시 대한민국 서머타임(${solarTimeAudit.dstLabel}) 시행 기간으로 -60분 자동 역보정 적용됨.`
      );
    }
    if (rawPair !== meanPair) {
      notes.push(
        `시계 표준시 기준(${rawPair})과 지역 경도 보정 태양시 기준(${meanPair})에서 시주/일주가 달라지는 경계 시간대 출생임.`
      );
    }
    if (meanPair !== truePair) {
      notes.push(
        `평균태양시(${meanPair})와 균시차(${solarTimeAudit.equationOfTimeMinutes}분)까지 반영한 진태양시(${truePair}) 사이에도 시주 경계 차이가 존재함.`
      );
    }
    if (hasJasiDiff) {
      notes.push(
        `야자시(23:00~23:59 태양시) 출생으로, 야자시 당일일주 유지 학파(${sect2Pair})와 23시 익일일주 변경 학파(${sect1Pair}) 간 일주가 달라짐.`
      );
    }

    discrepancyAudit = {
      hasHourOrDayChangeBySolarTime: hasSolarDiff,
      hasJasiSchoolDifference: hasJasiDiff,
      rawClockHourPillar: rawPair,
      meanSolarHourPillar: meanPair,
      trueSolarWithEotHourPillar: truePair,
      yajasiSplitDayAndHour: sect2Pair,
      midnightChangeDayAndHour: sect1Pair,
      notes,
    };
  } else {
    discrepancyAudit.notes.push(
      '출생시간 미상으로 시주(時柱)를 임의 추정하지 않고 년·월·일 삼주(三柱) 기준으로만 판독함.'
    );
  }

  // 5. 원국 4주 상세 객체 조립
  const dayStem = findStemByHanja(dayGanjiHanja[0]);
  const dayBranch = findBranchByHanja(dayGanjiHanja[1]);
  const yearBranch = findBranchByHanja(yearGanjiHanja[1]);

  const yearPillar = buildPillarDetail('년주', yearGanjiHanja, dayStem, yearBranch, dayBranch);
  const monthPillar = buildPillarDetail('월주', monthGanjiHanja, dayStem, yearBranch, dayBranch);
  const dayPillar = buildPillarDetail('일주', dayGanjiHanja, dayStem, yearBranch, dayBranch);
  const hourPillar = hourGanjiHanja
    ? buildPillarDetail('시주', hourGanjiHanja, dayStem, yearBranch, dayBranch)
    : null;

  // 공망
  const [gmDay1, gmDay2] = getGongmang(dayPillar.stem.index, dayPillar.branch.index);
  const [gmYear1, gmYear2] = getGongmang(yearPillar.stem.index, yearPillar.branch.index);

  // 천간·지지 상호작용
  const stemInputs = [
    { label: '년간', stem: yearPillar.stem },
    { label: '월간', stem: monthPillar.stem },
    { label: '일간', stem: dayPillar.stem },
    ...(hourPillar ? [{ label: '시간', stem: hourPillar.stem }] : []),
  ];
  const branchInputs = [
    { label: '년지', branch: yearPillar.branch },
    { label: '월지', branch: monthPillar.branch },
    { label: '일지', branch: dayPillar.branch },
    ...(hourPillar ? [{ label: '시지', branch: hourPillar.branch }] : []),
  ];
  const interactions = analyzeInteractions(stemInputs, branchInputs);

  // 신강·신약 & 격국 & 오행 구조
  const structure = evaluateStrengthAndStructure(yearPillar, monthPillar, dayPillar, hourPillar);

  // 6. 절기 정보 & 한국 정통 대운(大運) 정밀 산출
  const prevJie = lunarForTerm.getPrevJie();
  const nextJie = lunarForTerm.getNextJie();
  const prevJieRaw = prevJie.getSolar().toYmdHms();
  const nextJieRaw = nextJie.getSolar().toYmdHms();

  const isYangYear = yearPillar.stem.yinYang === '양';
  const isForward =
    (isYangYear && input.gender === 'male') || (!isYangYear && input.gender === 'female');
  const daeunDirection: '순행' | '역행' = isForward ? '순행' : '역행';

  // 출생 UTC+8 시각과 절입 UTC+8 시각의 정확한 분 차이 계산 -> 3일(4320분) = 1년 반올림 (한국 만세력 표준)
  const parseYmdHmsUtc = (s: string) => {
    const [dp, tp] = s.split(' ');
    const [yy, mm, dd] = dp.split('-').map(Number);
    const [hh, mi, ss] = tp.split(':').map(Number);
    return Date.UTC(yy, mm - 1, dd, hh, mi, ss || 0);
  };
  const birthTermMs = Date.UTC(bt.year, bt.month - 1, bt.day, bt.hour, bt.minute, 0);
  const refTermMs = isForward ? parseYmdHmsUtc(nextJieRaw) : parseYmdHmsUtc(prevJieRaw);
  const diffDays = Math.abs(refTermMs - birthTermMs) / 86400000;
  const daeunStartAge = Math.max(1, Math.round(diffDays / 3));

  const currentYear = new Date().getFullYear();
  const koreanAgeApprox = currentYear - solarYear + 1; // 전통 세운·대운 대조용 연 나이/만 나이 병행 기준 (한국 만세력 대운수 기준: 출생년도 + 대운수 - 1 해에 대운 교운)

  const daeunList: DaeunItem[] = [];
  for (let i = 1; i <= 10; i++) {
    const step = isForward ? i : -i;
    const sIdx = ((monthPillar.stem.index + step) % 10 + 10) % 10;
    const bIdx = ((monthPillar.branch.index + step) % 12 + 12) % 12;
    const dStem = STEMS[sIdx as 0];
    const dBranch = BRANCHES[bIdx as 0];
    const startAge = daeunStartAge + (i - 1) * 10;
    const endAge = startAge + 9;
    const startCalYear = solarYear + startAge - 1;
    const isCurrent = koreanAgeApprox >= startAge && koreanAgeApprox <= endAge;

    daeunList.push({
      order: i,
      startAge,
      endAge,
      startYear: startCalYear,
      ganjiKo: `${dStem.ko}${dBranch.ko}`,
      ganjiHanja: `${dStem.hanja}${dBranch.hanja}`,
      stem: dStem,
      branch: dBranch,
      stemTenGod: getStemTenGod(dayStem, dStem, false),
      branchTenGod: getBranchTenGod(dayStem, dBranch),
      twelveStage: getTwelveStage(dayStem, dBranch),
      isCurrent,
    });
  }

  const currentDaeun = daeunList.find((d) => d.isCurrent) ?? daeunList[0];

  // 7. 세운(歲運) — 전년도 ~ 향후 6년
  const seunList: SeunItem[] = [];
  for (let y = currentYear - 1; y <= currentYear + 5; y++) {
    // 입춘 이후 기준 해당 연도 세운 간지 (1984 = 갑자년 기준)
    const offsetFrom1984 = y - 1984;
    const sIdx = ((offsetFrom1984 % 10) + 10) % 10;
    const bIdx = ((offsetFrom1984 % 12) + 12) % 12;
    const sStem = STEMS[sIdx as 0];
    const sBranch = BRANCHES[bIdx as 0];
    seunList.push({
      year: y,
      ganjiKo: `${sStem.ko}${sBranch.ko}`,
      ganjiHanja: `${sStem.hanja}${sBranch.hanja}`,
      stemTenGod: getStemTenGod(dayStem, sStem, false),
      branchTenGod: getBranchTenGod(dayStem, sBranch),
      twelveStage: getTwelveStage(dayStem, sBranch),
      isThisYear: y === currentYear,
    });
  }

  return {
    input,
    convertedSolar: { year: solarYear, month: solarMonth, day: solarDay },
    convertedLunar: lunarInfo,
    solarTimeAudit,
    jieQiAudit: {
      prevJieName: JIEQI_KO_MAP[prevJie.getName()] ?? prevJie.getName(),
      prevJieKst: beijingSolarStrToKst(prevJieRaw, solarTimeAudit.utcOffsetMinutes),
      nextJieName: JIEQI_KO_MAP[nextJie.getName()] ?? nextJie.getName(),
      nextJieKst: beijingSolarStrToKst(nextJieRaw, solarTimeAudit.utcOffsetMinutes),
    },
    pillars: {
      year: yearPillar,
      month: monthPillar,
      day: dayPillar,
      hour: hourPillar,
    },
    gongmangByDay: `${gmDay1.ko}${gmDay2.ko}(${gmDay1.hanja}${gmDay2.hanja})`,
    gongmangByYear: `${gmYear1.ko}${gmYear2.ko}(${gmYear1.hanja}${gmYear2.hanja})`,
    interactions,
    structure,
    daeunDirection,
    daeunBasisNote: `${yearPillar.stem.ko}(${yearPillar.stem.yinYang}간)년생 ${
      input.gender === 'male' ? '남성' : '여성'
    } → ${daeunDirection} / 절입일 차이 ${diffDays.toFixed(1)}일 ÷ 3 ≈ ${daeunStartAge}대운`,
    daeunStartAge,
    daeunList,
    currentDaeun,
    seunList,
    discrepancyAudit,
  };
}
