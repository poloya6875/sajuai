import AsyncStorage from '@react-native-async-storage/async-storage';
import { BirthInput, SajuAnalysisPacket } from '../engine/sajuEngine';
import { KOREAN_CITIES } from '../engine/koreanGeoAndTime';
import { PersonaId } from '../personas/personaTypes';

const RECENT_SAJU_STORAGE_KEY = '@sajuai_recent_5_slots_v1';
const MAX_RECENT_SLOTS = 5;

export interface SavedSajuSlot {
  id: string;
  savedAt: number;
  input: BirthInput;
  ganjiBadge: string;      // 예: "병오(丙午)일주 · 건록격"
  birthSummary: string;    // 예: "1995.05.15 (양력) 14:30 · 서울 남성"
  cachedMarkdown?: string; // 기존 현묵 8단계 감정서 (하위호환)
  cachedByPersona?: Partial<Record<PersonaId, string>>; // 페르소나별 8단계 감정서 캐시
  lastPersonaId?: PersonaId;
  isPresetDemo?: boolean;
}

export function getSlotMarkdownForPersona(
  slot: SavedSajuSlot,
  personaId: PersonaId
): string | undefined {
  if (slot.cachedByPersona?.[personaId]) {
    return slot.cachedByPersona[personaId];
  }
  if (personaId === 'hyunmuk' && slot.cachedMarkdown) {
    return slot.cachedMarkdown;
  }
  return undefined;
}

export const DEMO_PRESET_SLOTS: SavedSajuSlot[] = [
  {
    id: 'demo-1995-male',
    savedAt: 0,
    isPresetDemo: true,
    ganjiBadge: '병오(丙午)일주 · 건록격',
    birthSummary: '1995.05.15 (양력) 14:30 · 서울 남성',
    input: {
      name: '',
      year: 1995,
      month: 5,
      day: 15,
      calendarType: 'solar',
      isLeapMonth: false,
      hour: 14,
      minute: 30,
      hourUnknown: false,
      cityId: 'seoul',
      gender: 'male',
      jasiMode: 'yajasi_split',
      useTrueSolarTime: true,
      focusTopic: '전반적인 인생 팩트폭격',
      roastIntensity: 3,
    },
  },
  {
    id: 'demo-1998-female',
    savedAt: 0,
    isPresetDemo: true,
    ganjiBadge: '갑술(甲戌)일주 · 편인격',
    birthSummary: '1998.11.03 (양력) 22:00 · 경기 여성',
    input: {
      name: '',
      year: 1998,
      month: 11,
      day: 3,
      calendarType: 'solar',
      isLeapMonth: false,
      hour: 22,
      minute: 0,
      hourUnknown: false,
      cityId: 'suwon',
      gender: 'female',
      jasiMode: 'yajasi_split',
      useTrueSolarTime: true,
      focusTopic: '연애와 배우자 인연 팩트폭격',
      roastIntensity: 3,
    },
  },
  {
    id: 'demo-1988-male',
    savedAt: 0,
    isPresetDemo: true,
    ganjiBadge: '경진(庚辰)일주 · 정재격',
    birthSummary: '1988.02.18 (양력) 09:30 · 부산 남성',
    input: {
      name: '',
      year: 1988,
      month: 2,
      day: 18,
      calendarType: 'solar',
      isLeapMonth: false,
      hour: 9,
      minute: 30,
      hourUnknown: false,
      cityId: 'busan',
      gender: 'male',
      jasiMode: 'yajasi_split',
      useTrueSolarTime: true,
      focusTopic: '재물·이직·사업 대운 분석',
      roastIntensity: 3,
    },
  },
];

export function buildSlotSignature(input: BirthInput): string {
  return [
    input.year,
    input.month,
    input.day,
    input.calendarType,
    input.isLeapMonth ? 'L' : 'N',
    input.hourUnknown ? 'U' : `${input.hour}:${input.minute}`,
    input.cityId,
    input.gender,
  ].join('|');
}

export function formatSlotFromPacket(
  packet: SajuAnalysisPacket,
  cachedMarkdown?: string
): SavedSajuSlot {
  const { input, pillars, structure } = packet;
  const cityObj = KOREAN_CITIES.find((c) => c.id === input.cityId);
  const shortCity = cityObj ? cityObj.name.slice(0, 2) : '서울';
  const pad = (n: number) => String(n).padStart(2, '0');
  const timeLabel = input.hourUnknown
    ? '시간미상'
    : `${pad(input.hour)}:${pad(input.minute)}`;
  const calLabel = input.calendarType === 'solar' ? '양력' : input.isLeapMonth ? '음력윤달' : '음력';
  const genderLabel = input.gender === 'male' ? '남성' : '여성';
  const namePrefix = input.name?.trim() ? `[${input.name.trim()}] ` : '';

  return {
    id: buildSlotSignature(input),
    savedAt: Date.now(),
    input,
    ganjiBadge: `${pillars.day.ganjiKo}(${pillars.day.ganjiHanja})일주 · ${structure.gyeokguk}`,
    birthSummary: `${namePrefix}${input.year}.${pad(input.month)}.${pad(input.day)} (${calLabel}) ${timeLabel} · ${shortCity} ${genderLabel}`,
    cachedMarkdown,
    isPresetDemo: false,
  };
}

export async function loadRecentSajuSlots(): Promise<SavedSajuSlot[]> {
  try {
    const raw = await AsyncStorage.getItem(RECENT_SAJU_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, MAX_RECENT_SLOTS);
  } catch {
    return [];
  }
}

export async function upsertRecentSajuSlot(
  packet: SajuAnalysisPacket,
  cachedMarkdown?: string,
  personaId: PersonaId = 'hyunmuk'
): Promise<SavedSajuSlot[]> {
  const existing = await loadRecentSajuSlots();
  const nextSlot = formatSlotFromPacket(packet, personaId === 'hyunmuk' ? cachedMarkdown : undefined);
  const prevMatch = existing.find((item) => item.id === nextSlot.id);

  const mergedByPersona: Partial<Record<PersonaId, string>> = {
    ...(prevMatch?.cachedByPersona ?? {}),
  };
  if (prevMatch?.cachedMarkdown && !mergedByPersona.hyunmuk) {
    mergedByPersona.hyunmuk = prevMatch.cachedMarkdown;
  }
  if (cachedMarkdown) {
    mergedByPersona[personaId] = cachedMarkdown;
  }

  nextSlot.cachedByPersona = mergedByPersona;
  nextSlot.cachedMarkdown = mergedByPersona.hyunmuk ?? prevMatch?.cachedMarkdown;
  nextSlot.lastPersonaId = personaId;

  const filtered = existing.filter((item) => item.id !== nextSlot.id);
  const updated = [nextSlot, ...filtered].slice(0, MAX_RECENT_SLOTS);
  await AsyncStorage.setItem(RECENT_SAJU_STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

export async function removeRecentSajuSlot(slotId: string): Promise<SavedSajuSlot[]> {
  const existing = await loadRecentSajuSlots();
  const updated = existing.filter((item) => item.id !== slotId);
  await AsyncStorage.setItem(RECENT_SAJU_STORAGE_KEY, JSON.stringify(updated));
  return updated;
}
