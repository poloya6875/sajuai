import { SajuAnalysisPacket } from './sajuEngine';
import { FiveElement, getStemTenGod } from './myungriTables';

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
  b: SajuAnalysisPacket
): CompatibilityReport {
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

  const summaryLine = `${a.pillars.day.ganjiKo}일주와 ${b.pillars.day.ganjiKo}일주의 만남 — ${
    stemCombo
      ? `${stemCombo}이 걸려 첫눈에 끌리는 힘이 강하다.`
      : branchHarm
        ? `속궁합 자리인 일지에 ${branchHarm}이 들어 같이 있을수록 마음이 편해지는 인연이다.`
        : branchClash
          ? `일지에 ${branchClash}이 있어 강하게 부딪히지만, 서로 다른 매력이 뚜렷해 쉽게 잊히지 않는 관계다.`
          : `서로에게 [${bToATenGod}] / [${aToBTenGod}] 역할을 하며 현실적인 호흡을 맞춰 가는 인연이다.`
  }`;

  const stemRelationText = stemCombo
    ? `두 사람의 일간(${stemA.ko}·${stemB.ko})이 **${stemCombo}**을 이루어 가치관과 목표가 한 방향으로 맞물리기 쉽다. 한쪽이 흔들릴 때 다른 쪽이 중심을 잡아 주는 구조다.`
    : `A에게 B는 **${bToATenGod}**, B에게 A는 **${aToBTenGod}**의 기운으로 작용한다. ${
        stemA.element === stemB.element
          ? '같은 오행이라 친구처럼 말이 잘 통하지만 자존심 싸움이 붙으면 둘 다 먼저 굽히지 않는 면이 있다.'
          : '서로 다른 기질 덕분에 지루하지 않으나 표현 방식의 차이를 오해하지 않는 것이 중요하다.'
      }`;

  const branchRelationText = branchHarm
    ? `배우자궁(일지 ${branchA.ko}·${branchB.ko})이 **${branchHarm}**으로 묶여 생활 리듬과 속마음이 자연스럽게 통하는 편이다.`
    : branchClash
      ? `배우자궁(일지 ${branchA.ko}·${branchB.ko})에 **${branchClash}**이 들어 생활 습관·연락 빈도·감정 온도 차이로 다툼이 생기기 쉽다. 싸울 때 결론을 그 자리에서 끝장내려 하지 말고 하루 식히는 규칙이 필요하다.`
      : isWonjin
        ? `일지에 원진(怨嗔) 기운이 스쳐 이유 없이 서운하거나 예민해지는 순간이 찾아올 수 있다. 속으로 삭이지 말고 짧고 담백하게 표현해야 쌓이지 않는다.`
        : `배우자궁(${branchA.ko}·${branchB.ko})이 크게 충돌하지 않아, 서로의 개인 영역만 존중하면 무난하고 오래 가는 흐름이다.`;

  const elementComplementText =
    complementedElems.length > 0
      ? `서로에게 비어 있던 **[${complementedElems.join('·')}]** 오행을 상대가 채워 주는 구조라, 혼자 있을 때보다 함께할 때 현실 감각과 안정감이 올라간다.`
      : `두 사람의 오행 분포가 비슷한 편이라 공감대는 빠르지만, 같은 약점을 동시에 겪을 수 있으니 중요 결정은 외부 조언을 한 번 더 거쳐라.`;

  const conflictWarningText =
    branchClash || isWonjin
      ? `감정이 격해졌을 때 과거 일을 다시 꺼내거나 말로 상처를 주면 회복이 더디다. 싸울 때도 지켜야 할 선을 미리 정해 두거라.`
      : `서로 편해질수록 '알아서 이해해 주겠지' 하고 대화를 줄이는 순간 거리가 벌어진다.`;

  const adviceText = `이 관계가 오래 빛나려면 상대를 내 기준대로 바꾸려 들지 말고, A의 용신(**${aYongsin.join('·')}**)과 B의 용신(**${bYongsin.join('·')}**)이 필요로 하는 여유와 존중을 번갈아 챙겨 주는 것이 최고의 궁합 비결이다.`;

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
