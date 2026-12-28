import { Solar } from 'lunar-javascript';
import { SajuAnalysisPacket } from './sajuEngine';
import {
  FiveElement,
  findBranchByHanja,
  findStemByHanja,
  getBranchTenGod,
  getStemTenGod,
} from './myungriTables';
import { PersonaId } from '../personas/personaTypes';
import { getDongjaCallerLabel } from '../personas/personaRegistry';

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
  targetDate: Date = new Date(),
  personaId: PersonaId = 'hyunmuk'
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
  const caller = getDongjaCallerLabel(packet.input.year, packet.input.gender);

  const headline =
    personaId === 'seonnyeo'
      ? isClash
        ? `오늘은 ${todayGanjiKo}(${dayGzHanja})일 — 바람이 살짝 거센 날이니, 무리하지 말고 잠시 숨을 고르셔요.`
        : isHarmony
          ? `오늘은 ${todayGanjiKo}(${dayGzHanja})일 — 귀인과 합의 기운이 열려 마음이 한결 가벼워지는 날이에요.`
          : hitsYongsinStem || hitsYongsinBranch
            ? `오늘은 ${todayGanjiKo}(${dayGzHanja})일 — 용신(${yongsin.join('·')}) 기운이 당신의 등을 다정히 밀어주는 날이에요.`
            : `오늘은 ${todayGanjiKo}(${dayGzHanja})일 — [${stemTenGod}/${branchTenGod}] 기운이 흐르니 작은 일부터 차분히 챙겨보셔요.`
      : personaId === 'dongja'
        ? isClash
          ? `어? ${caller}! 오늘은 ${todayGanjiKo}(${dayGzHanja})일이야 — 살짝 투닥거리기 쉬우니까 화내지 말고 웃고 넘겨 봐!`
          : isHarmony
            ? `우와~ ${caller}! 오늘은 ${todayGanjiKo}(${dayGzHanja})일 — 기분 좋은 사람 만나서 신나는 일 생길 날이야!`
            : hitsYongsinStem || hitsYongsinBranch
              ? `히히, ${caller}! 오늘은 ${todayGanjiKo}(${dayGzHanja})일 — 용신(${yongsin.join('·')})이 도와주는 반짝반짝 행운의 날이지롱!`
              : `${caller}! 오늘은 ${todayGanjiKo}(${dayGzHanja})일 — [${stemTenGod}/${branchTenGod}] 기운이 도니까 알짜배기만 쏙 챙겨 봐!`
        : isClash
          ? `오늘은 ${todayGanjiKo}(${dayGzHanja})일 — 원국과 부딪히는 기운이 있으니 속도보다 점검이 먼저다.`
          : isHarmony
            ? `오늘은 ${todayGanjiKo}(${dayGzHanja})일 — 귀인과 합의 기운이 열려 막히던 일이 풀리는 날이다.`
            : hitsYongsinStem || hitsYongsinBranch
              ? `오늘은 ${todayGanjiKo}(${dayGzHanja})일 — 네 용신(${yongsin.join('·')}) 기운이 밀어주는 상승일이다.`
              : `오늘은 ${todayGanjiKo}(${dayGzHanja})일 — [${stemTenGod}/${branchTenGod}] 기운이 작동하니 실속을 챙길 때다.`;

  const overallText =
    personaId === 'seonnyeo'
      ? isClash
        ? `오늘 일진 ${todayGanjiKo}가 일지(${userDayBranch.ko})와 살짝 부딪혀 일정이 어긋나거나 마음이 예민해질 수 있어요. 애써 모든 걸 완벽히 해내려 하기보다, 오늘은 나 자신을 먼저 다독여 주세요.`
        : isHarmony
          ? `오늘 일진 ${todayGanjiKo}가 일지(${userDayBranch.ko})와 육합(六合)으로 어우러져 대화와 만남이 참 부드럽게 흘러가요. 마음속에 담아둔 안부나 제안을 오늘 꺼내 보시면 좋겠어요.`
          : hitsYongsinStem || hitsYongsinBranch
            ? `오늘 들어오는 ${todayStem.element}·${todayBranch.element} 기운이 지쳐 있던 숨통을 조용히 틔워 줘요. 오전에 가장 마음에 걸리던 일 하나만 끝내셔도 하루가 참 편안해질 거예요.`
            : `잔잔하지만 [${stemTenGod}] 기운이 앞에 서는 날이에요. 너무 많은 일을 한꺼번에 끌어안지 마시고, 오늘 꼭 필요한 두 가지만 정성껏 챙겨 보셔요.`
      : personaId === 'dongja'
        ? isClash
          ? `에이~ ${caller}, 오늘 ${todayGanjiKo} 기운이 살짝 삐걱거려서 약속이 바뀌거나 누가 툴툴댈 수 있어! 근데 같이 싸우면 손해니까 히히 웃어넘겨~ 그러면 금방 풀려!`
          : isHarmony
            ? `우와~ 오늘 ${todayGanjiKo} 기운이 ${caller}랑 딱 붙어서 말이 엄청 잘 통할 거야! 보고 싶던 사람한테 먼저 연락해 봐~ 맛있는 거 얻어먹을지도 몰라!`
            : hitsYongsinStem || hitsYongsinBranch
              ? `히히, 오늘 들어오는 ${todayStem.element}·${todayBranch.element} 기운이 ${caller} 편이야! 아침에 제일 중요한 거 하나만 먼저 해치우면 하루 종일 기분 최고일걸?`
              : `${caller}, 오늘은 [${stemTenGod}] 기운이 들어와서 생각이 여기저기 튀기 쉬워~ 딱 두 가지만 정해서 끝내고 푹 쉬어!`
        : isClash
          ? `오늘 일진 ${todayGanjiKo}가 네 일지(${userDayBranch.ko})와 충(沖)을 일으켜 예상치 못한 일정 변경이나 감정 마찰이 생기기 쉽다. 즉흥적인 반박이나 무리한 결정만 피하면 오히려 묵은 문제를 털어내는 계기가 된다.`
          : isHarmony
            ? `오늘 일진 ${todayGanjiKo}가 네 일지(${userDayBranch.ko})와 육합(六合)으로 맞물려 협상·미팅·대화가 부드럽게 풀린다. 미뤄 두었던 연락이나 제안을 오늘 꺼내 보기에 좋다.`
            : hitsYongsinStem || hitsYongsinBranch
              ? `오늘 들어오는 ${todayStem.element}·${todayBranch.element} 기운이 네 사주의 부족한 숨통을 틔워 준다. 망설이던 우선순위 업무 하나를 오전에 끝내면 하루 전체 흐름이 탄력을 받는다.`
              : `평온하지만 [${stemTenGod}] 기운이 전면에 서는 날이라 집중력이 흩어지기 쉽다. 오늘 해야 할 핵심 일 2가지만 딱 정해서 끝내는 쪽이 성과가 크다.`;

  const pick = (lines: Record<PersonaId, string>): string => lines[personaId] ?? lines.hyunmuk;
  const isWealthDay = ['정재', '편재'].includes(stemTenGod) || ['정재', '편재'].includes(branchTenGod);
  const isOutputDay = ['식신', '상관'].includes(stemTenGod);
  const isOfficerDay = ['정관', '편관'].includes(stemTenGod);

  const wealthWorkText = isWealthDay
    ? pick({
        hyunmuk: `재성(${stemTenGod}/${branchTenGod}) 기운이 열리는 날이다. 정산·견적·계약 조건을 꼼꼼히 확인하면 실익이 남으나, 충동 결제나 남 말 듣고 따라가는 단기 투자는 삼가거라.`,
        seonnyeo: `재성(${stemTenGod}/${branchTenGod}) 기운이 살며시 문을 여는 날이에요. 정산이나 견적, 계약 조건을 한 번 더 찬찬히 살펴보시면 손에 남는 것이 생길 거예요. 다만 마음이 들떠 충동적으로 결제하거나 남의 말만 믿고 서두르는 투자는 잠시 내려놓아 주셔요.`,
        dongja: `${caller}! 방울 흔들어 보니까 오늘 재성(${stemTenGod}/${branchTenGod}) 기운이 딸랑딸랑 들어와! 돈 계산이랑 약속 종이는 꼼꼼히 봐 봐~ 그럼 알사탕처럼 쏙 남는 게 생길 거야! 근데 갖고 싶다고 막 사거나 누가 좋다는 거 따라 사면 안 돼!`,
      })
    : isOutputDay
      ? pick({
          hyunmuk: `아이디어와 말발이 잘 먹히는 날이다. 기획·발표·영업처럼 직접 결과물을 보여주는 자리에서 점수를 따기 좋다.`,
          seonnyeo: `품고 계시던 생각과 말씨가 사람들 마음에 곱게 닿는 날이에요. 기획이나 발표, 누군가를 설득하는 자리가 있다면 망설이지 말고 차분히 보여 드려 보셔요. 분명 좋은 평을 들으실 거예요.`,
          dongja: `우와~ ${caller} 오늘 말하는 거 엄청 잘 먹히는 날이야! 일랑이가 보니까 머릿속 반짝 아이디어를 사람들 앞에서 보여주면 박수 짝짝짝 받을 거야! 발표 있으면 자신 있게 해 봐!`,
        })
      : isOfficerDay
        ? pick({
            hyunmuk: `책임과 평가가 따르는 날이다. 지각·마감 누락 같은 사소한 실수만 막아도 신뢰와 평판이 올라간다.`,
            seonnyeo: `책임과 평가가 조금 따라오는 날이에요. 큰일을 해내려 애쓰시기보다 약속 시간과 마감처럼 작은 것부터 살뜰히 지켜 주세요. 그 정성이 그대로 믿음과 평판이 되어 돌아올 거예요.`,
            dongja: `${caller}, 오늘은 누가 숙제 검사하는 날 같아! 늦잠 자서 지각하거나 해야 할 거 깜빡하면 안 돼~ 작은 약속만 잘 지켜도 "오~ 잘했어!" 칭찬 받을 거야!`,
          })
        : pick({
            hyunmuk: `무리하게 판을 키우기보다 진행 중인 일의 빈틈을 메우고 지출을 잠그는 수비 전략이 유리하다.`,
            seonnyeo: `오늘은 새 일을 크게 벌이기보다, 하고 계신 일의 빈자리를 조용히 메우고 지갑을 살짝 닫아 두시는 편이 마음 편하실 거예요. 지키는 것도 참 소중한 힘이에요.`,
            dongja: `오늘은 새 장난감 막 벌이지 말고 하던 거 마저 정리하는 날이야! 용돈도 꼭꼭 저금통에 넣어 둬~ 일랑이가 보니까 오늘은 지키는 게 이기는 거야!`,
          });

  const lovePeopleText = isClash
    ? pick({
        hyunmuk: `가까운 사람에게 툭 던진 한마디가 오해로 번지기 쉽다. 오늘은 옳고 그름을 따져 이기려 들지 말고 한 박자 쉬어 말하거라.`,
        seonnyeo: `가까운 분께 무심코 건넨 한마디가 마음과 다르게 전해질 수 있는 날이에요. 누가 옳은지 가리기보다 한 박자 쉬고, 숨을 고른 뒤에 부드럽게 말씀해 보셔요.`,
        dongja: `${caller}, 오늘은 친한 사람한테 툭 한 말이 콕 상처가 될 수 있어! 누가 맞나 싸우지 말고 하나, 둘, 셋 세고 나서 말해 봐~ 그럼 안 삐져!`,
      })
    : isHarmony
      ? pick({
          hyunmuk: `사람 복이 따르는 날이다. 어색했던 관계에 먼저 안부를 건네거나 데이트·모임에 나가면 좋은 기운을 얻는다.`,
          seonnyeo: `사람 복이 포근하게 깃드는 날이에요. 조금 서먹했던 분께 먼저 안부를 건네 보시거나, 데이트나 모임에 가벼운 마음으로 나가 보셔요. 따뜻한 인연이 곁에 머물러 줄 거예요.`,
          dongja: `히히, 오늘은 좋은 사람들이 막 몰려오는 날이야! 서먹했던 친구한테 "안녕~" 먼저 해 봐! 데이트나 모임 가면 기분 좋은 일 생길 거야~`,
        })
      : pick({
          hyunmuk: `상대의 반응을 미리 넘겨짚어 혼자 서운해하지 마라. 담백하고 솔직한 한 문장이 관계를 편하게 만든다.`,
          seonnyeo: `상대의 마음을 미리 짐작해 혼자 서운해하지 않으셔도 괜찮아요. 꾸밈없이 솔직한 한마디가 오히려 두 분 사이를 편안하게 해 줄 거예요.`,
          dongja: `혼자 '쟤 나 싫어하나?' 하고 꽁해 있지 마~ 일랑이가 보니까 솔직하게 한마디 하면 다 풀려! "나 이랬어!" 하고 말해 봐!`,
        });

  const cautionText = isClash
    ? pick({
        hyunmuk: `감정이 오른 상태에서의 큰 결제, 계약 도장, 다툼을 가장 경계하거라.`,
        seonnyeo: `마음이 일렁일 때 큰 결제를 하시거나 계약서에 도장을 찍으시는 일, 그리고 다툼만은 오늘 꼭 피해 주셔요.`,
        dongja: `화났을 때 큰 돈 쓰기, 도장 쾅 찍기, 싸우기! 이 세 개는 오늘 절대 안 돼~ 일랑이랑 약속!`,
      })
    : pick({
        hyunmuk: `남과 비교하며 조급해지는 마음과 밤늦은 과로·수면 부족을 피하는 것이 오늘의 핵심이다.`,
        seonnyeo: `다른 분과 견주며 조급해지는 마음, 그리고 늦은 밤까지 몸을 혹사하는 일만은 피해 주셔요. 오늘은 푹 주무시는 것도 큰 복이에요.`,
        dongja: `남이랑 비교하면서 조급해하지 마! 그리고 밤늦게까지 안 자고 일하는 것도 안 돼~ 일찍 코 자야 내일 또 반짝반짝해!`,
      });

  const monthlyNote = pick({
    hyunmuk: `이달 ${monthGanjiKo}(${monthGzHanja})월은 [${monthTenGod}] 월운이 흐르는 시기다. 큰 방향을 자주 흔들기보다 이번 달 목표 하나에 화력을 모아야 결과물이 남는다.`,
    seonnyeo: `이번 ${monthGanjiKo}(${monthGzHanja})월에는 [${monthTenGod}] 월운이 잔잔히 흐르고 있어요. 이리저리 방향을 자주 바꾸시기보다, 마음에 품은 목표 하나에 정성을 모아 보셔요. 그래야 달이 저물 때 손에 남는 결실이 생길 거예요.`,
    dongja: `이번 달은 ${monthGanjiKo}(${monthGzHanja})월이고 [${monthTenGod}] 기운이 놀러 와 있어! 이것저것 다 하려고 하지 말고 제일 하고 싶은 거 딱 하나만 골라서 끝까지 해 봐~ 그럼 달 끝날 때 선물 받을 거야!`,
  });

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
