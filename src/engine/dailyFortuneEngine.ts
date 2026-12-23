import { Solar } from 'lunar-javascript';
import { SajuAnalysisPacket } from './sajuEngine';
import {
  FiveElement,
  findBranchByHanja,
  findStemByHanja,
  getBranchTenGod,
  getStemTenGod,
} from './myungriTables';

export interface DailyFortuneReport {
  dateLabel: string; // e.g., "2026년 12월 24일 (목)"
  todayGanjiKo: string; // e.g., "갑자"
  todayGanjiHanja: string; // e.g., "甲子"
  monthGanjiKo: string; // e.g., "경자"
  monthGanjiHanja: string; // e.g., "庚子"
  stemTenGod: string;
  branchTenGod: string;
  score: number; // 62 ~ 96
  headline: string;
  overallText: string;
  wealthWorkText: string;
  lovePeopleText: string;
  cautionText: string;
  monthlyNote: string;
  luckyColor: string;
  luckyDirection: string;
  luckyNumber: number;
}

const WEEKDAYS_KO = ['일', '월', '화', '수', '목', '금', '토'];

const ELEMENT_LUCKY: Record<
  FiveElement,
  { color: string; direction: string; nums: [number, number] }
> = {
  목: { color: '초록 · 청록', direction: '동쪽', nums: [3, 8] },
  화: { color: '버건디 · 코랄', direction: '남쪽', nums: [2, 7] },
  토: { color: '베이지 · 머스타드', direction: '중앙·남서', nums: [5, 10] },
  금: { color: '화이트 · 실버', direction: '서쪽', nums: [4, 9] },
  수: { color: '네이비 · 블랙', direction: '북쪽', nums: [1, 6] },
};

const SIX_CLASH_PAIRS = new Set([
  '자오', '오자', '축미', '미축', '인신', '신인',
  '묘유', '유묘', '진술', '술진', '사해', '해사',
]);

const SIX_HARMONY_PAIRS = new Set([
  '자축', '축자', '인해', '해인', '묘술', '술묘',
  '진유', '유진', '사신', '신사', '오미', '미오',
]);

export function computeDailyFortune(
  packet: SajuAnalysisPacket,
  targetDate: Date = new Date()
): DailyFortuneReport {
  const y = targetDate.getFullYear();
  const m = targetDate.getMonth() + 1;
  const d = targetDate.getDate();
  const weekday = WEEKDAYS_KO[targetDate.getDay()];

  const solar = Solar.fromYmd(y, m, d);
  const lunar = solar.getLunar();
  const eightChar = lunar.getEightChar();

  const dayGzHanja = eightChar.getDay(); // e.g. "甲子"
  const monthGzHanja = eightChar.getMonth(); // e.g. "庚子"

  const todayStem = findStemByHanja(dayGzHanja.charAt(0));
  const todayBranch = findBranchByHanja(dayGzHanja.charAt(1));
  const monthStem = findStemByHanja(monthGzHanja.charAt(0));
  const monthBranch = findBranchByHanja(monthGzHanja.charAt(1));

  const userDayStem = packet.pillars.day.stem;
  const userDayBranch = packet.pillars.day.branch;

  const stemTenGod = getStemTenGod(userDayStem, todayStem);
  const branchTenGod = getBranchTenGod(userDayStem, todayBranch);
  const monthTenGod = getStemTenGod(userDayStem, monthStem);

  const pair = `${userDayBranch.ko}${todayBranch.ko}`;
  const isHarmony = SIX_HARMONY_PAIRS.has(pair);
  const isClash = SIX_CLASH_PAIRS.has(pair);

  const yongsin = packet.structure.eokbuCandidates;
  const hitsYongsinStem = yongsin.includes(todayStem.element);
  const hitsYongsinBranch = yongsin.includes(todayBranch.element);

  let score = 74;
  if (hitsYongsinStem) score += 8;
  if (hitsYongsinBranch) score += 9;
  if (isHarmony) score += 7;
  if (isClash) score -= 9;
  if (['정재', '정관', '식신', '정인'].includes(stemTenGod)) score += 3;
  if (['겁재', '상관', '편관'].includes(stemTenGod) && !hitsYongsinStem) score -= 4;
  score = Math.max(60, Math.min(97, score));

  const todayGanjiKo = `${todayStem.ko}${todayBranch.ko}`;
  const monthGanjiKo = `${monthStem.ko}${monthBranch.ko}`;

  const headline = isClash
    ? `오늘은 ${todayGanjiKo}(${dayGzHanja})일 — 원국과 부딪히는 기운이 있으니 속도보다 점검이 먼저다.`
    : isHarmony
      ? `오늘은 ${todayGanjiKo}(${dayGzHanja})일 — 귀인과 합의 기운이 열려 막히던 일이 풀리는 날이다.`
      : hitsYongsinStem || hitsYongsinBranch
        ? `오늘은 ${todayGanjiKo}(${dayGzHanja})일 — 네 용신(${yongsin.join('·')}) 기운이 밀어주는 상승일이다.`
        : `오늘은 ${todayGanjiKo}(${dayGzHanja})일 — [${stemTenGod}/${branchTenGod}] 기운이 작동하니 실속을 챙길 때다.`;

  const overallText = isClash
    ? `오늘 일진 ${todayGanjiKo}가 네 일지(${userDayBranch.ko})와 충(沖)을 일으켜 예상치 못한 일정 변경이나 감정 마찰이 생기기 쉽다. 즉흥적인 반박이나 무리한 결정만 피하면 오히려 묵은 문제를 털어내는 계기가 된다.`
    : isHarmony
      ? `오늘 일진 ${todayGanjiKo}가 네 일지(${userDayBranch.ko})와 육합(六合)으로 맞물려 협상·미팅·대화가 부드럽게 풀린다. 미뤄 두었던 연락이나 제안을 오늘 꺼내 보기에 좋다.`
      : hitsYongsinStem || hitsYongsinBranch
        ? `오늘 들어오는 ${todayStem.element}·${todayBranch.element} 기운이 네 사주의 부족한 숨통을 틔워 준다. 망설이던 우선순위 업무 하나를 오전에 끝내면 하루 전체 흐름이 탄력을 받는다.`
        : `평온하지만 [${stemTenGod}] 기운이 전면에 서는 날이라 집중력이 흩어지기 쉽다. 오늘 해야 할 핵심 일 2가지만 딱 정해서 끝내는 쪽이 성과가 크다.`;

  const wealthWorkText = ['정재', '편재'].includes(stemTenGod) || ['정재', '편재'].includes(branchTenGod)
    ? `재성(${stemTenGod}/${branchTenGod}) 기운이 열리는 날이다. 정산·견적·계약 조건을 꼼꼼히 확인하면 실익이 남으나, 충동 결제나 남 말 듣고 따라가는 단기 투자는 삼가거라.`
    : ['식신', '상관'].includes(stemTenGod)
      ? `아이디어와 말발이 잘 먹히는 날이다. 기획·발표·영업처럼 직접 결과물을 보여주는 자리에서 점수를 따기 좋다.`
      : ['정관', '편관'].includes(stemTenGod)
        ? `책임과 평가가 따르는 날이다. 지각·마감 누락 같은 사소한 실수만 막아도 신뢰와 평판이 올라간다.`
        : `무리하게 판을 키우기보다 진행 중인 일의 빈틈을 메우고 지출을 잠그는 수비 전략이 유리하다.`;

  const lovePeopleText = isClash
    ? `가까운 사람에게 툭 던진 한마디가 오해로 번지기 쉽다. 오늘은 옳고 그름을 따져 이기려 들지 말고 한 박자 쉬어 말하거라.`
    : isHarmony
      ? `사람 복이 따르는 날이다. 어색했던 관계에 먼저 안부를 건네거나 데이트·모임에 나가면 좋은 기운을 얻는다.`
      : `상대의 반응을 미리 넘겨짚어 혼자 서운해하지 마라. 담백하고 솔직한 한 문장이 관계를 편하게 만든다.`;

  const cautionText = isClash
    ? `감정이 오른 상태에서의 큰 결제, 계약 도장, 다툼을 가장 경계하거라.`
    : `남과 비교하며 조급해지는 마음과 밤늦은 과로·수면 부족을 피하는 것이 오늘의 핵심이다.`;

  const monthlyNote = `이달 ${monthGanjiKo}(${monthGzHanja})월은 [${monthTenGod}] 월운이 흐르는 시기다. 큰 방향을 자주 흔들기보다 이번 달 목표 하나에 화력을 모아야 결과물이 남는다.`;

  const primaryYongsin: FiveElement = yongsin[0] ?? '수';
  const lucky = ELEMENT_LUCKY[primaryYongsin];
  const luckyNumber = lucky.nums[(d + userDayStem.index) % 2];

  return {
    dateLabel: `${y}년 ${m}월 ${d}일 (${weekday})`,
    todayGanjiKo,
    todayGanjiHanja: dayGzHanja,
    monthGanjiKo,
    monthGanjiHanja: monthGzHanja,
    stemTenGod,
    branchTenGod,
    score,
    headline,
    overallText,
    wealthWorkText,
    lovePeopleText,
    cautionText,
    monthlyNote,
    luckyColor: lucky.color,
    luckyDirection: lucky.direction,
    luckyNumber,
  };
}
