import { SajuAnalysisPacket } from './sajuEngine';
import { FiveElement, getStemTenGod } from './myungriTables';
import { PersonaId } from '../personas/personaTypes';
import { getDongjaCallerLabel } from '../personas/personaRegistry';

export interface CompatibilityReport {
  score: number; // 58 ~ 97
  gradeLabel: string;
  summaryLine: string;
  stemRelationText: string;
  branchRelationText: string;
  elementComplementText: string;
  conflictWarningText: string;
  adviceText: string;
}

const STEM_COMBINATIONS: Record<string, string> = {
  갑기: '갑기합(甲己合 · 신뢰와 현실 안정의 합)',
  기갑: '갑기합(甲己合 · 신뢰와 현실 안정의 합)',
  을경: '을경합(乙庚合 · 강한 끌림과 의리의 합)',
  경을: '을경합(乙庚合 · 강한 끌림과 의리의 합)',
  병신: '병신합(丙辛合 · 매력과 감정의 강한 합)',
  신병: '병신합(丙辛合 · 매력과 감정의 강한 합)',
  정임: '정임합(丁壬合 · 깊은 정과 열정의 합)',
  임정: '정임합(丁壬合 · 깊은 정과 열정의 합)',
  무계: '무계합(戊癸合 · 묵직함과 섬세함의 합)',
  계무: '무계합(戊癸合 · 묵직함과 섬세함의 합)',
};

const BRANCH_HARMONY: Record<string, string> = {
  자축: '자축합(子丑合)', 축자: '자축합(子丑合)',
  인해: '인해합(寅亥合)', 해인: '인해합(寅亥合)',
  묘술: '묘술합(卯戌合)', 술묘: '묘술합(卯戌合)',
  진유: '진유합(辰酉合)', 유진: '진유합(辰酉合)',
  사신: '사신합(巳申合)', 신사: '사신합(巳申合)',
  오미: '오미합(午未合)', 미오: '오미합(午未合)',
};

const BRANCH_CLASH: Record<string, string> = {
  자오: '자오충(子午沖)', 오자: '자오충(子午沖)',
  축미: '축미충(丑未沖)', 미축: '축미충(丑未沖)',
  인신: '인신충(寅申沖)', 신인: '인신충(寅申沖)',
  묘유: '묘유충(卯酉沖)', 유묘: '묘유충(卯酉沖)',
  진술: '진술충(辰戌沖)', 술진: '진술충(辰戌沖)',
  사해: '사해충(巳亥沖)', 해사: '사해충(巳亥沖)',
};

const BRANCH_WONJIN = new Set([
  '자미', '미자', '축오', '오축', '인유', '유인',
  '묘신', '신묘', '진해', '해진', '사술', '술사',
]);

const ELEMENTS: FiveElement[] = ['목', '화', '토', '금', '수'];

export function computeSajuCompatibility(
  a: SajuAnalysisPacket,
  b: SajuAnalysisPacket,
  personaId: PersonaId = 'hyunmuk'
): CompatibilityReport {
  const pick = (lines: Record<PersonaId, string>): string => lines[personaId] ?? lines.hyunmuk;
  const caller = getDongjaCallerLabel(a.input.year, a.input.gender);
  const stemA = a.pillars.day.stem;
  const stemB = b.pillars.day.stem;
  const branchA = a.pillars.day.branch;
  const branchB = b.pillars.day.branch;

  const stemPair = `${stemA.ko}${stemB.ko}`;
  const branchPair = `${branchA.ko}${branchB.ko}`;

  const stemCombo = STEM_COMBINATIONS[stemPair];
  const branchHarm = BRANCH_HARMONY[branchPair];
  const branchClash = BRANCH_CLASH[branchPair];
  const isWonjin = BRANCH_WONJIN.has(branchPair);

  const bToATenGod = getStemTenGod(stemA, stemB);
  const aToBTenGod = getStemTenGod(stemB, stemA);

  // 오행 보완도 계산: A에게 없는/약한 오행을 B가 채워주는가, 반대도 성립하는가
  const aYongsin = a.structure.eokbuCandidates;
  const bYongsin = b.structure.eokbuCandidates;
  const bHelpsA = aYongsin.filter((e) => b.structure.rawCharCounts[e] >= 2).length;
  const aHelpsB = bYongsin.filter((e) => a.structure.rawCharCounts[e] >= 2).length;

  const complementedElems = ELEMENTS.filter(
    (e) =>
      (a.structure.rawCharCounts[e] === 0 && b.structure.rawCharCounts[e] >= 1) ||
      (b.structure.rawCharCounts[e] === 0 && a.structure.rawCharCounts[e] >= 1)
  );

  let score = 72;
  if (stemCombo) score += 11;
  if (branchHarm) score += 10;
  if (branchClash) score -= 11;
  if (isWonjin) score -= 6;
  score += Math.min(10, (bHelpsA + aHelpsB) * 4);
  score += Math.min(6, complementedElems.length * 3);
  if (stemA.element === stemB.element) score += 2;
  score = Math.max(56, Math.min(97, score));

  const gradeLabel =
    score >= 88
      ? '천생연분급 상호 보완 궁합'
      : score >= 78
        ? '합이 잘 맞는 안정적 궁합'
        : score >= 68
          ? '끌림과 갈등이 공존하는 조율형 궁합'
          : '서로의 기준을 인정해야 오래 가는 도전형 궁합';

  const dayA = a.pillars.day.ganjiKo;
  const dayB = b.pillars.day.ganjiKo;
  const sameElement = stemA.element === stemB.element;

  const summaryLine = stemCombo
    ? pick({
        hyunmuk: `${dayA}일주와 ${dayB}일주의 만남 — ${stemCombo}이 걸려 첫눈에 끌리는 힘이 강하다.`,
        seonnyeo: `${dayA}일주와 ${dayB}일주의 만남 — ${stemCombo}이 맺혀 있어 처음부터 마음이 서로에게 자연스레 기우는 인연이에요.`,
        dongja: `${dayA}일주랑 ${dayB}일주! 방울 흔들어 보니까 ${stemCombo}이 딱 걸려 있어~ 처음 보자마자 쏙 끌리는 사이야!`,
      })
    : branchHarm
      ? pick({
          hyunmuk: `${dayA}일주와 ${dayB}일주의 만남 — 속궁합 자리인 일지에 ${branchHarm}이 들어 같이 있을수록 마음이 편해지는 인연이다.`,
          seonnyeo: `${dayA}일주와 ${dayB}일주의 만남 — 속마음 자리인 일지에 ${branchHarm}이 들어, 함께 있을수록 마음이 포근해지는 인연이에요.`,
          dongja: `${dayA}일주랑 ${dayB}일주! 마음 자리에 ${branchHarm}이 있어서 같이 있으면 있을수록 편안~해지는 사이야!`,
        })
      : branchClash
        ? pick({
            hyunmuk: `${dayA}일주와 ${dayB}일주의 만남 — 일지에 ${branchClash}이 있어 강하게 부딪히지만, 서로 다른 매력이 뚜렷해 쉽게 잊히지 않는 관계다.`,
            seonnyeo: `${dayA}일주와 ${dayB}일주의 만남 — 일지에 ${branchClash}이 있어 가끔 세게 부딪히실 수 있지만, 그만큼 서로의 다른 빛이 또렷해 쉽게 잊히지 않는 인연이에요.`,
            dongja: `${dayA}일주랑 ${dayB}일주! 마음 자리에 ${branchClash}이 있어서 쿵쾅 부딪힐 때도 있는데, 둘 다 너무 달라서 자꾸자꾸 생각나는 사이야!`,
          })
        : pick({
            hyunmuk: `${dayA}일주와 ${dayB}일주의 만남 — 서로에게 [${bToATenGod}] / [${aToBTenGod}] 역할을 하며 현실적인 호흡을 맞춰 가는 인연이다.`,
            seonnyeo: `${dayA}일주와 ${dayB}일주의 만남 — 서로에게 [${bToATenGod}] / [${aToBTenGod}]의 자리가 되어 주며 차근차근 호흡을 맞춰 가는 인연이에요.`,
            dongja: `${dayA}일주랑 ${dayB}일주! 서로한테 [${bToATenGod}] / [${aToBTenGod}] 역할을 해 주면서 발 맞춰 같이 걸어가는 사이야~`,
          });

  const stemRelationText = stemCombo
    ? pick({
        hyunmuk: `두 사람의 일간(${stemA.ko}·${stemB.ko})이 **${stemCombo}**을 이루어 가치관과 목표가 한 방향으로 맞물리기 쉽다. 한쪽이 흔들릴 때 다른 쪽이 중심을 잡아 주는 구조다.`,
        seonnyeo: `두 분의 일간(${stemA.ko}·${stemB.ko})이 **${stemCombo}**을 이루어, 바라보는 곳과 품은 뜻이 한 방향으로 고이 모이기 쉬워요. 한 분이 흔들리실 때 다른 한 분이 곁에서 중심을 잡아 주는 고운 결이에요.`,
        dongja: `일랑이가 보니까 둘의 일간(${stemA.ko}·${stemB.ko})이 **${stemCombo}**을 만들었어! 그래서 하고 싶은 거랑 꿈이 같은 쪽을 보고 있어~ 한 명이 흔들흔들하면 다른 한 명이 꽉 잡아 주는 짝꿍이야!`,
      })
    : sameElement
      ? pick({
          hyunmuk: `A에게 B는 **${bToATenGod}**, B에게 A는 **${aToBTenGod}**의 기운으로 작용한다. 같은 오행이라 친구처럼 말이 잘 통하지만 자존심 싸움이 붙으면 둘 다 먼저 굽히지 않는 면이 있다.`,
          seonnyeo: `나에게 상대는 **${bToATenGod}**, 상대에게 나는 **${aToBTenGod}**의 기운으로 다가가요. 같은 오행을 품고 있어 오랜 벗처럼 말이 잘 통하지만, 마음이 상했을 때는 두 분 모두 먼저 손 내밀기를 어려워하실 수 있어요. 그럴 땐 조금 먼저 웃어 주셔요.`,
          dongja: `${caller}한테 상대는 **${bToATenGod}**, 상대한테 ${caller}는 **${aToBTenGod}** 기운이야! 둘이 같은 오행이라 친구처럼 말이 척척 통해~ 근데 삐지면 둘 다 "흥!" 하고 먼저 안 풀어서 문제야! 한 명이 먼저 손 내밀어 봐~`,
        })
      : pick({
          hyunmuk: `A에게 B는 **${bToATenGod}**, B에게 A는 **${aToBTenGod}**의 기운으로 작용한다. 서로 다른 기질 덕분에 지루하지 않으나 표현 방식의 차이를 오해하지 않는 것이 중요하다.`,
          seonnyeo: `나에게 상대는 **${bToATenGod}**, 상대에게 나는 **${aToBTenGod}**의 기운으로 다가가요. 서로 다른 결을 지녀 함께하면 늘 새롭지만, 마음을 표현하는 방식이 달라 오해가 생길 수 있으니 서로의 말 뒤에 숨은 진심을 한 번 더 헤아려 주셔요.`,
          dongja: `${caller}한테 상대는 **${bToATenGod}**, 상대한테 ${caller}는 **${aToBTenGod}** 기운이야! 둘이 성격이 달라서 같이 있으면 심심할 틈이 없어~ 근데 말하는 방법이 달라서 "어? 그 뜻 아니었는데!" 할 수 있으니까 꼭 다시 물어봐!`,
        });

  const branchRelationText = branchHarm
    ? pick({
        hyunmuk: `배우자궁(일지 ${branchA.ko}·${branchB.ko})이 **${branchHarm}**으로 묶여 생활 리듬과 속마음이 자연스럽게 통하는 편이다.`,
        seonnyeo: `배우자궁(일지 ${branchA.ko}·${branchB.ko})이 **${branchHarm}**으로 포근히 엮여 있어, 하루의 리듬과 속마음이 말하지 않아도 자연스레 통하실 거예요.`,
        dongja: `마음 자리(일지 ${branchA.ko}·${branchB.ko})가 **${branchHarm}**으로 꼭 묶여 있어! 그래서 말 안 해도 "너도 배고파?" 하고 척척 통하는 사이야~`,
      })
    : branchClash
      ? pick({
          hyunmuk: `배우자궁(일지 ${branchA.ko}·${branchB.ko})에 **${branchClash}**이 들어 생활 습관·연락 빈도·감정 온도 차이로 다툼이 생기기 쉽다. 싸울 때 결론을 그 자리에서 끝장내려 하지 말고 하루 식히는 규칙이 필요하다.`,
          seonnyeo: `배우자궁(일지 ${branchA.ko}·${branchB.ko})에 **${branchClash}**이 들어, 생활 습관이나 연락 빈도, 마음의 온도 차이로 다툼이 생기기 쉬워요. 다투실 때는 그 자리에서 결론을 내려 애쓰지 마시고, 하루쯤 마음을 식히는 약속을 함께 정해 두셔요.`,
          dongja: `마음 자리(일지 ${branchA.ko}·${branchB.ko})에 **${branchClash}**이 있어서 연락 자주 하는 거나 잠자는 시간 같은 걸로 투닥투닥할 수 있어! 싸우면 바로 끝내려고 하지 말고, 하룻밤 코 자고 나서 다시 얘기해 봐~`,
        })
      : isWonjin
        ? pick({
            hyunmuk: `일지에 원진(怨嗔) 기운이 스쳐 이유 없이 서운하거나 예민해지는 순간이 찾아올 수 있다. 속으로 삭이지 말고 짧고 담백하게 표현해야 쌓이지 않는다.`,
            seonnyeo: `일지에 원진(怨嗔)의 기운이 살짝 스쳐, 까닭 없이 서운하거나 예민해지는 순간이 찾아올 수 있어요. 속으로만 삭이지 마시고 짧고 담백하게 마음을 전해 주셔요. 그래야 앙금이 쌓이지 않아요.`,
            dongja: `마음 자리에 원진(怨嗔) 기운이 살짝 지나가서, 괜히 서운하고 뾰로통해질 때가 있을 거야! 그럴 땐 꾹 참지 말고 "나 서운했어~" 하고 짧게 말해 봐!`,
          })
        : pick({
            hyunmuk: `배우자궁(${branchA.ko}·${branchB.ko})이 크게 충돌하지 않아, 서로의 개인 영역만 존중하면 무난하고 오래 가는 흐름이다.`,
            seonnyeo: `배우자궁(${branchA.ko}·${branchB.ko})이 크게 부딪히지 않아요. 서로의 혼자만의 시간과 공간을 아껴 주신다면 잔잔하고 오래 가는 인연이 될 거예요.`,
            dongja: `마음 자리(${branchA.ko}·${branchB.ko})가 쿵 부딪히지 않아서 편안한 사이야! 서로 혼자 놀고 싶을 때 놔두기만 하면 오래오래 같이 갈 수 있어~`,
          });

  const elementComplementText =
    complementedElems.length > 0
      ? pick({
          hyunmuk: `서로에게 비어 있던 **[${complementedElems.join('·')}]** 오행을 상대가 채워 주는 구조라, 혼자 있을 때보다 함께할 때 현실 감각과 안정감이 올라간다.`,
          seonnyeo: `서로에게 비어 있던 **[${complementedElems.join('·')}]** 오행을 상대가 살며시 채워 주는 결이에요. 홀로 계실 때보다 함께하실 때 마음이 더 단단해지고 안정을 찾으실 거예요.`,
          dongja: `우와~ 서로한테 없던 **[${complementedElems.join('·')}]** 오행을 상대가 쏙쏙 채워 줘! 퍼즐 조각처럼 딱 맞아서 혼자 있을 때보다 같이 있을 때 훨씬 든든해~`,
        })
      : pick({
          hyunmuk: `두 사람의 오행 분포가 비슷한 편이라 공감대는 빠르지만, 같은 약점을 동시에 겪을 수 있으니 중요 결정은 외부 조언을 한 번 더 거쳐라.`,
          seonnyeo: `두 분의 오행 모양이 서로 닮아 있어 마음은 금세 통하지만, 같은 약한 부분을 함께 겪으실 수도 있어요. 중요한 결정 앞에서는 믿을 만한 분의 이야기를 한 번 더 들어 보셔요.`,
          dongja: `둘이 오행 모양이 쌍둥이처럼 닮았어! 그래서 금방 친해지는데, 약한 데도 똑같아서 같이 넘어질 수 있어~ 중요한 거 정할 땐 다른 사람한테도 꼭 물어봐!`,
        });

  const conflictWarningText =
    branchClash || isWonjin
      ? pick({
          hyunmuk: `감정이 격해졌을 때 과거 일을 다시 꺼내거나 말로 상처를 주면 회복이 더디다. 싸울 때도 지켜야 할 선을 미리 정해 두거라.`,
          seonnyeo: `마음이 격해졌을 때 지난 일을 다시 꺼내시거나 아픈 말을 건네시면, 그 상처는 오래 남아요. 다투실 때도 넘지 않을 선을 미리 함께 정해 두셔요.`,
          dongja: `화났을 때 옛날 일 꺼내거나 아픈 말 하면 마음에 반창고 붙여도 잘 안 나아! 싸울 때도 "이건 절대 안 하기!" 약속을 미리 정해 놔~`,
        })
      : pick({
          hyunmuk: `서로 편해질수록 '알아서 이해해 주겠지' 하고 대화를 줄이는 순간 거리가 벌어진다.`,
          seonnyeo: `편안해질수록 '말하지 않아도 알아주겠지' 하며 대화를 줄이시면, 어느새 마음 사이에 거리가 생길 수 있어요.`,
          dongja: `친해졌다고 '말 안 해도 알겠지~' 하고 얘기 안 하면 어느새 멀어질 수 있어!`,
        });

  const adviceText = pick({
    hyunmuk: `이 관계가 오래 빛나려면 상대를 내 기준대로 바꾸려 들지 말고, A의 용신(**${aYongsin.join('·')}**)과 B의 용신(**${bYongsin.join('·')}**)이 필요로 하는 여유와 존중을 번갈아 챙겨 주는 것이 최고의 궁합 비결이다.`,
    seonnyeo: `이 인연이 오래 고이 빛나려면 상대를 내 뜻대로 바꾸려 하지 마시고, 나의 용신(**${aYongsin.join('·')}**)과 상대의 용신(**${bYongsin.join('·')}**)이 바라는 여유와 존중을 서로 번갈아 보듬어 주셔요. 그것이 두 분을 지켜 줄 가장 다정한 비결이에요.`,
    dongja: `오래오래 같이 놀려면 상대를 내 마음대로 바꾸려고 하면 안 돼! ${caller} 용신(**${aYongsin.join('·')}**)이랑 상대 용신(**${bYongsin.join('·')}**)이 좋아하는 여유랑 존중을 번갈아 챙겨 줘~ 그게 일랑이가 알려주는 최고 비밀이야!`,
  });

  return {
    score,
    gradeLabel,
    summaryLine,
    stemRelationText,
    branchRelationText,
    elementComplementText,
    conflictWarningText,
    adviceText,
  };
}
