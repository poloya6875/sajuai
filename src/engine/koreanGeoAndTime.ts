export interface CityLocation {
  id: string;
  name: string;
  region: string;
  longitude: number; // 동경 (°E)
  latitude: number;
}

export const KOREAN_CITIES: CityLocation[] = [
  { id: 'seoul', name: '서울특별시', region: '수도권', longitude: 126.978, latitude: 37.5665 },
  { id: 'incheon', name: '인천광역시', region: '수도권', longitude: 126.7052, latitude: 37.4563 },
  { id: 'suwon', name: '경기도 (수원/성남/고양)', region: '수도권', longitude: 127.0089, latitude: 37.2636 },
  { id: 'busan', name: '부산광역시', region: '영남권', longitude: 129.0756, latitude: 35.1796 },
  { id: 'daegu', name: '대구광역시', region: '영남권', longitude: 128.6014, latitude: 35.8714 },
  { id: 'ulsan', name: '울산광역시', region: '영남권', longitude: 129.3114, latitude: 35.5384 },
  { id: 'changwon', name: '경상남도 (창원/김해/진주)', region: '영남권', longitude: 128.6811, latitude: 35.228 },
  { id: 'pohang', name: '경상북도 동부 (포항/경주)', region: '영남권', longitude: 129.365, latitude: 36.019 },
  { id: 'andong', name: '경상북도 북·서부 (안동/구미)', region: '영남권', longitude: 128.7294, latitude: 36.5684 },
  { id: 'daejeon', name: '대전광역시', region: '충청권', longitude: 127.3845, latitude: 36.3504 },
  { id: 'sejong', name: '세종특별자치시', region: '충청권', longitude: 127.289, latitude: 36.48 },
  { id: 'cheongju', name: '충청북도 (청주/충주)', region: '충청권', longitude: 127.4913, latitude: 36.6424 },
  { id: 'cheonan', name: '충청남도 (천안/아산/홍성)', region: '충청권', longitude: 127.1139, latitude: 36.8151 },
  { id: 'gwangju', name: '광주광역시', region: '호남권', longitude: 126.8526, latitude: 35.1595 },
  { id: 'jeonju', name: '전북특별자치도 (전주/익산/군산)', region: '호남권', longitude: 127.148, latitude: 35.8242 },
  { id: 'mokpo', name: '전라남도 서부 (목포/무안)', region: '호남권', longitude: 126.3922, latitude: 34.8118 },
  { id: 'yeosu', name: '전라남도 동부 (여수/순천)', region: '호남권', longitude: 127.6622, latitude: 34.7604 },
  { id: 'chuncheon', name: '강원 영서 (춘천/원주)', region: '강원·제주', longitude: 127.7298, latitude: 37.8813 },
  { id: 'gangneung', name: '강원 영동 (강릉/속초)', region: '강원·제주', longitude: 128.8761, latitude: 37.7519 },
  { id: 'jeju', name: '제주특별자치도', region: '강원·제주', longitude: 126.5312, latitude: 33.4996 },
];

interface DstRange {
  start: [number, number, number, number, number]; // YYYY, MM, DD, HH, mm
  end: [number, number, number, number, number];
  label: string;
}

// 대한민국 역대 일광절약시간제(서머타임) 공식 시행 기간
const KOREA_DST_RANGES: DstRange[] = [
  { start: [1948, 6, 1, 0, 0], end: [1948, 9, 13, 0, 0], label: '1948년 하계 서머타임' },
  { start: [1949, 4, 3, 0, 0], end: [1949, 9, 11, 0, 0], label: '1949년 하계 서머타임' },
  { start: [1950, 4, 1, 0, 0], end: [1950, 9, 10, 0, 0], label: '1950년 하계 서머타임' },
  { start: [1951, 5, 6, 0, 0], end: [1951, 9, 9, 0, 0], label: '1951년 하계 서머타임' },
  { start: [1955, 5, 5, 0, 0], end: [1955, 9, 9, 0, 0], label: '1955년 하계 서머타임' },
  { start: [1956, 5, 20, 0, 0], end: [1956, 9, 30, 0, 0], label: '1956년 하계 서머타임' },
  { start: [1957, 5, 5, 0, 0], end: [1957, 9, 22, 0, 0], label: '1957년 하계 서머타임' },
  { start: [1958, 5, 4, 0, 0], end: [1958, 9, 21, 0, 0], label: '1958년 하계 서머타임' },
  { start: [1959, 5, 3, 0, 0], end: [1959, 9, 20, 0, 0], label: '1959년 하계 서머타임' },
  { start: [1960, 5, 1, 0, 0], end: [1960, 9, 18, 0, 0], label: '1960년 하계 서머타임' },
  { start: [1987, 5, 10, 2, 0], end: [1987, 10, 11, 3, 0], label: '1987년 서울올림픽 대비 서머타임' },
  { start: [1988, 5, 8, 2, 0], end: [1988, 10, 9, 3, 0], label: '1988년 서울올림픽 서머타임' },
];

function toComparableNum(y: number, m: number, d: number, h: number, min: number): number {
  return (((y * 100 + m) * 100 + d) * 100 + h) * 100 + min;
}

/**
 * 출생 시점 대한민국 표준 자오선 반환 (동경 135도 UTC+9 vs 동경 127.5도 UTC+8.5)
 */
export function getKoreaStandardMeridian(year: number, month: number, day: number): {
  meridianDeg: number;
  utcOffsetMinutes: number;
  eraNote: string;
} {
  const ymd = year * 10000 + month * 100 + day;
  if (ymd >= 19080401 && ymd <= 19111231) {
    return {
      meridianDeg: 127.5,
      utcOffsetMinutes: 510, // UTC+8:30
      eraNote: '대한제국 표준시 (동경 127.5°, UTC+08:30)',
    };
  }
  if (ymd >= 19540321 && ymd <= 19610809) {
    return {
      meridianDeg: 127.5,
      utcOffsetMinutes: 510, // UTC+8:30
      eraNote: '1954~1961 구 표준시 (동경 127.5°, UTC+08:30)',
    };
  }
  return {
    meridianDeg: 135.0,
    utcOffsetMinutes: 540, // UTC+9:00
    eraNote: '한국 표준시 KST (동경 135.0°, UTC+09:00)',
  };
}

/**
 * 서머타임 해당 여부 판별
 */
export function checkKoreaDst(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number
): { isDst: boolean; offsetMinutes: number; label: string | null } {
  const target = toComparableNum(year, month, day, hour, minute);
  for (const r of KOREA_DST_RANGES) {
    const s = toComparableNum(r.start[0], r.start[1], r.start[2], r.start[3], r.start[4]);
    const e = toComparableNum(r.end[0], r.end[1], r.end[2], r.end[3], r.end[4]);
    if (target >= s && target < e) {
      return { isDst: true, offsetMinutes: -60, label: r.label };
    }
  }
  return { isDst: false, offsetMinutes: 0, label: null };
}

/**
 * 균시차 (Equation of Time, 분 단위) — Spencer (1971) 천문 근사식 (오차 ±30초 이내)
 */
export function getEquationOfTimeMinutes(year: number, month: number, day: number): number {
  const start = Date.UTC(year, 0, 1);
  const current = Date.UTC(year, month - 1, day);
  const dayOfYear = Math.floor((current - start) / 86400000) + 1;
  const B = ((2 * Math.PI) / 365) * (dayOfYear - 81);
  const eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
  return Math.round(eot * 10) / 10;
}

export interface SolarTimeAudit {
  city: CityLocation;
  standardMeridianDeg: number;
  standardEraNote: string;
  utcOffsetMinutes: number;
  isDst: boolean;
  dstLabel: string | null;
  dstCorrectionMinutes: number; // 서머타임 시 -60
  longitudeCorrectionMinutes: number; // (지역경도 - 표준자오선) * 4분 (예: 서울 -32.1분)
  equationOfTimeMinutes: number; // 균시차
  meanSolarOffsetMinutes: number; // 서머타임 + 경도보정 (한국 정통 만세력 표준 평균태양시)
  trueSolarOffsetMinutes: number; // 서머타임 + 경도보정 + 균시차 (천문학적 진태양시)
  meanSolarDate: { year: number; month: number; day: number; hour: number; minute: number };
  trueSolarDate: { year: number; month: number; day: number; hour: number; minute: number };
  beijingTimeForSolarTerm: { year: number; month: number; day: number; hour: number; minute: number };
}

function addMinutesToCivil(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  deltaMinutes: number
) {
  const utcMs = Date.UTC(year, month - 1, day, hour, minute) + Math.round(deltaMinutes * 60000);
  const d = new Date(utcMs);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
  };
}

/**
 * 양력 출생일시와 출생 도시를 받아 표준시·서머타임·경도보정·진태양시·절기비교용 UTC+8 시각을 모두 산출
 */
export function computeSolarTimeAudit(
  solarYear: number,
  solarMonth: number,
  solarDay: number,
  hour: number,
  minute: number,
  cityId: string
): SolarTimeAudit {
  const city = KOREAN_CITIES.find((c) => c.id === cityId) ?? KOREAN_CITIES[0];
  const std = getKoreaStandardMeridian(solarYear, solarMonth, solarDay);
  const dst = checkKoreaDst(solarYear, solarMonth, solarDay, hour, minute);
  const longitudeDiffMin = Math.round((city.longitude - std.meridianDeg) * 4 * 10) / 10;
  const eotMin = getEquationOfTimeMinutes(solarYear, solarMonth, solarDay);

  const meanSolarOffset = dst.offsetMinutes + longitudeDiffMin;
  const trueSolarOffset = meanSolarOffset + eotMin;

  // 절기(24절기)는 지구 공전 황경의 절대 시각이므로, lunar-javascript(UTC+8 기준 절기 테이블)와 비교할 때
  // 출생 시점의 실제 UTC를 구한 뒤 UTC+8(480분)로 변환해야 분 단위 오차가 0이 됨!
  const actualUtcOffsetAtBirth = std.utcOffsetMinutes - dst.offsetMinutes; // 서머타임 중이면 KST+1 = UTC+10 (600분)
  const deltaToBeijingMinutes = 480 - actualUtcOffsetAtBirth;

  return {
    city,
    standardMeridianDeg: std.meridianDeg,
    standardEraNote: std.eraNote,
    utcOffsetMinutes: std.utcOffsetMinutes,
    isDst: dst.isDst,
    dstLabel: dst.label,
    dstCorrectionMinutes: dst.offsetMinutes,
    longitudeCorrectionMinutes: longitudeDiffMin,
    equationOfTimeMinutes: eotMin,
    meanSolarOffsetMinutes: Math.round(meanSolarOffset * 10) / 10,
    trueSolarOffsetMinutes: Math.round(trueSolarOffset * 10) / 10,
    meanSolarDate: addMinutesToCivil(solarYear, solarMonth, solarDay, hour, minute, meanSolarOffset),
    trueSolarDate: addMinutesToCivil(solarYear, solarMonth, solarDay, hour, minute, trueSolarOffset),
    beijingTimeForSolarTerm: addMinutesToCivil(
      solarYear,
      solarMonth,
      solarDay,
      hour,
      minute,
      deltaToBeijingMinutes
    ),
  };
}
