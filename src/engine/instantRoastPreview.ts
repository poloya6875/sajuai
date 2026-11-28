import { SajuAnalysisPacket } from './sajuEngine';

export interface InstantPreviewRoast {
  headline: string;
  evidenceLine: string;
  behaviorPattern: string;
  spicyOneLiner: string;
  structuralFlags: { badge: string; detail: string }[];
}

const DAY_STEM_ROAST: Record<
  string,
  { core: string; shadow: string; oneLiner: string }
> = {
  갑: {
    core: '갑목(甲木) 일간 — 남 밑에 고개 숙이는 걸 생리적으로 못 견디는 직진형 우두머리 기질',
    shadow: '앞으로 뻗어 나갈 추진력은 좋은데 한 번 꺾이면 회복 탄력성이 뚝 떨어지고, 자존심 때문에 도움 요청할 타이밍을 놓치기 쉽습니다.',
    oneLiner: '리더십과 독불장군은 한 끗 차이인데, 본인은 늘 전자라고 착각하기 쉽다.',
  },
  을: {
    core: '을목(乙木) 일간 — 웃으면서 끝까지 살아남는 현실 감각과 집요한 생존 본능',
    shadow: '겉으로는 유연하고 맞춰주는 척하지만 속으로는 손익계산기가 쉴 새 없이 돌아가고, 한 번 틀어진 관계에 은근한 뒤끝을 남기기 쉽습니다.',
    oneLiner: '부드러운 척 버티는 능력은 만렙인데, 정작 본심을 숨기다 스스로 외로워진다.',
  },
  병: {
    core: '병화(丙火) 일간 — 숨기는 게 안 되는 직설적 에너지와 시선 집중 본능',
    shadow: '초반 화력과 존재감은 압도적이지만 뒷심이 빠르게 식고, 감정과 표정이 1초 만에 얼굴에 다 드러나 정치적 포커페이스가 약합니다.',
    oneLiner: '솔직한 것과 필터가 고장 난 것은 다른 문제다.',
  },
  정: {
    core: '정화(丁火) 일간 — 조용히 타오르다 한 지점에 꽂히면 끝장을 보는 내면의 용광로',
    shadow: '평소엔 예의 바르고 차분해 보여도 내면의 호불호와 기준선이 극단적으로 날카로워, 한 번 선 넘은 사람은 소리 없이 손절하고 속으로 곱씹습니다.',
    oneLiner: '겉은 따뜻한 촛불인 척하지만 속에는 채점표 들고 서 있는 감시관이 산다.',
  },
  무: {
    core: '무토(戊土) 일간 — 묵직한 스케일과 믿음직함 뒤에 숨은 난공불락의 고집',
    shadow: '포용력 있어 보이지만 실은 자기 세계관이 이미 콘크리트처럼 굳어 있어, 남의 조언을 고개 끄덕이며 듣고도 행동은 1mm도 안 바꾸기 일쑤입니다.',
    oneLiner: '묵직한 중심과 답답한 불통을 헷갈리지 마라.',
  },
  기: {
    core: '기토(己土) 일간 — 실속 챙기기와 디테일 관리에 능한 내면 중심 현실주의자',
    shadow: '안전지대와 내 사람 안에서는 헌신적이지만, 의심과 걱정이 많아 시작도 전에 시뮬레이션만 돌리다 기회를 흘려보내기 쉽습니다.',
    oneLiner: '신중한 척 미루는 습관은 리스크 관리가 아니라 세련된 회피다.',
  },
  경: {
    core: '경금(庚金) 일간 — 내 편과 남의 편, 옳고 그름을 단칼에 가르는 결단과 의리',
    shadow: '애매한 걸 못 참아 효율은 높지만, 과정의 감정을 생략하고 결론부터 꽂아버려 맞는 말을 하고도 본전 못 찾는 경우가 잦습니다.',
    oneLiner: '팩트가 날카로울수록 칼자루를 쥔 손목 스냅은 부드러워야 하는데, 늘 통째로 내리친다.',
  },
  신: {
    core: '신금(辛金) 일간 — 초고해상도 심미안과 결벽에 가까운 자기 기준',
    shadow: '남들이 못 보는 허점을 기가 막히게 찾아내지만 그 칼날이 자신과 타인 모두를 피곤하게 만들고, 자존심 스크래치에 유독 민감합니다.',
    oneLiner: '완벽하지 않으면 안 하겠다는 태도는 결국 아무것도 끝내지 못할 가장 우아한 핑계다.',
  },
  임: {
    core: '임수(壬水) 일간 — 큰 판을 읽는 통찰력과 어디든 스며드는 유연한 두뇌',
    shadow: '머리가 빨라 판은 잘 짜는데 속마음을 끝까지 안 보여주고, 생각이 너무 많아 실행보다 구상에 에너지를 과소비하기 쉽습니다.',
    oneLiner: '다 알고 있다는 여유 부리다가 정작 내 발밑 물 새는 줄 모른다.',
  },
  계: {
    core: '계수(癸水) 일간 — 사람의 미묘한 기류를 꿰뚫는 레이더급 감수성과 총명함',
    shadow: '눈치가 너무 빨라 안 봐도 될 상대의 표정 변화까지 다 읽고 혼자 피로해지며, 감정 기복과 냉소 모드가 주기적으로 교차합니다.',
    oneLiner: '남의 속마음 읽느라 정작 내 멘탈 배터리 방전되는 줄 모르는 과민성 레이더.',
  },
};

export function buildInstantRoastPreview(packet: SajuAnalysisPacket): InstantPreviewRoast {
  const dayKo = packet.pillars.day.stem.ko;
  const stemBase = DAY_STEM_ROAST[dayKo] ?? DAY_STEM_ROAST['갑'];
  const { structure, interactions, pillars } = packet;

  const flags: { badge: string; detail: string }[] = [];

  // 1. 신강/신약 구조 플래그
  if (structure.supportScore >= 58) {
    flags.push({
      badge: `${structure.strengthLabel} (${structure.supportScore}점)`,
      detail:
        '비겁·인성 세력이 강해 자기 확신과 주체성은 높으나, 타인의 피드백을 방어적으로 쳐내고 내 방식대로만 밀어붙일 위험이 큽니다.',
    });
  } else if (structure.supportScore <= 38) {
    flags.push({
      badge: `${structure.strengthLabel} (${structure.supportScore}점)`,
      detail:
        '외부 환경·타인의 시선(식상·재성·관성)에 에너지가 많이 분산되는 구조라, 남 신경 쓰다 정작 내 실속과 체력을 깎아먹기 쉽습니다.',
    });
  } else {
    flags.push({
      badge: `${structure.strengthLabel} (${structure.supportScore}점)`,
      detail:
        '세력 균형은 비교적 잡혀 있으나 대운·세운의 글자 하나에 따라 삶의 우선순위가 확 흔들리는 양면성을 지닙니다.',
    });
  }

  // 2. 결핍/편중 오행 플래그
  const zeroElems = (['목', '화', '토', '금', '수'] as const).filter(
    (e) => structure.rawCharCounts[e] === 0
  );
  if (zeroElems.length > 0) {
    flags.push({
      badge: `원국 무(無)오행: ${zeroElems.join('·')}`,
      detail: `원국 겉글자에 [${zeroElems.join(
        ', '
      )}] 기운이 비어 있어, 평소엔 무심하다가도 한 번 꽂히면 오히려 그 영역에 과몰입·집착하는 보상 심리가 작동하기 쉽습니다.`,
    });
  }

  // 3. 지지 충·형·원진 플래그
  if (interactions.branchRelations.length > 0) {
    flags.push({
      badge: `지지 역동성 (${interactions.branchRelations.slice(0, 2).join(', ')})`,
      detail:
        '원국 내부에 합·충·형·원진 작용이 존재해 겉으로 보이는 평온함보다 내면의 갈등 전환 속도와 환경 변화 진폭이 큰 타입입니다.',
    });
  }

  // 4. 특수신살 플래그
  const allSpecials = Array.from(
    new Set([
      ...pillars.year.specialSinsal,
      ...pillars.month.specialSinsal,
      ...pillars.day.specialSinsal,
      ...(pillars.hour?.specialSinsal ?? []),
    ])
  );
  if (allSpecials.length > 0) {
    flags.push({
      badge: `주요 신살: ${allSpecials.slice(0, 4).join(' · ')}`,
      detail:
        '인터넷 속설처럼 맹신할 요소는 아니지만, 현대 실전 명리에서는 강렬한 몰입력·매력 발산·예민한 촉으로 발현되는 트리거입니다.',
    });
  }

  return {
    headline: stemBase.core,
    evidenceLine: `${pillars.day.ganjiKo}(${pillars.day.ganjiHanja}) 일주 · ${structure.gyeokguk} · ${structure.strengthLabel}`,
    behaviorPattern: stemBase.shadow,
    spicyOneLiner: stemBase.oneLiner,
    structuralFlags: flags,
  };
}
