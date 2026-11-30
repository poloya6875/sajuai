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
    core: '갑목(甲木) 일간 — 남 밑에서 허리 굽히면 속병이 나는 우두머리 대목(大木) 팔자',
    shadow:
      '보아하니 앞만 보고 치고 나가는 기세는 등등한데, 한 번 자존심이 꺾이면 부러진 고목처럼 주저앉아 남 탓만 하기 십상이구나. 죽어도 아쉬운 소리 못 해서 복을 제 발로 차버리는 성미렷다!',
    oneLiner: '대장 노릇과 외고집 독불장군은 종이 한 장 차이거늘, 너는 늘 네가 옳다고만 우기는구나!',
  },
  을: {
    core: '을목(乙木) 일간 — 바위틈에서도 기어이 살아남는 질긴 덩굴초 팔자',
    shadow:
      '겉으로는 사람 좋은 웃음을 띠고 비위를 맞춰주는 척하나, 속으로는 주판알이 쉴 새 없이 튀고 있구나! 한 번 틀어진 인연에 겉으론 웃으면서 속으로 서릿발 같은 뒤끝을 품는 성미, 내 눈은 못 속인다.',
    oneLiner: '부드러운 척 속내 감추다 결국 네가 만든 울타리 안에서 스스로 외로워질 팔자로다!',
  },
  병: {
    core: '병화(丙火) 일간 — 하늘 한복판에 떠서 만천하를 비춰야 직성이 풀리는 불덩이 팔자',
    shadow:
      '허어, 성미 한 번 급하구나! 좋으면 간 쓸개 다 빼줄 듯 타오르다가도 식을 땐 재도 안 남고, 속마음이 낯빛에 1초 만에 다 드러나니 남 좋은 일만 시키고 뒤통수 맞기 딱 좋은 기운이렷다.',
    oneLiner: '솔직한 것과 입에 문고리가 고장 난 것은 전혀 다른 문제란 말이다!',
  },
  정: {
    core: '정화(丁火) 일간 — 고요한 어둠 속에 홀로 타오르는 시퍼런 촛불이자 용광로 팔자',
    shadow:
      '남들 눈엔 예의 바르고 조용한 선비 같아 보여도, 네 가슴속엔 사람마다 점수 매기는 서슬 퍼런 저울이 들어앉았구나! 한 번 눈 밖에 난 사람은 소리 소문 없이 끊어내고 밤새 혼자 곱씹으며 속을 태우는구나.',
    oneLiner: '겉은 은은한 등불인 척하나 속에는 칼 갈고 앉은 감찰관이 따로 사는구나!',
  },
  무: {
    core: '무토(戊土) 일간 — 구름을 버티고 선 거대한 태산(泰山)이나 꿈쩍도 않는 바위 고집 팔자',
    shadow:
      '속이 넓어 다 받아주는 척 고개는 끄덕이는데, 실은 네 머릿속 답안지는 애초에 바뀔 생각이 눈곱만큼도 없구나! 남의 충고를 한 귀로 흘리고 제 고집대로 밀어붙이다 큰 코 다치기 십상이렷다.',
    oneLiner: '묵직한 배포와 꽉 막힌 황소고집을 착각하지 마라, 이 사람아!',
  },
  기: {
    core: '기토(己土) 일간 — 실속과 내실을 알뜰히 챙기는 기름진 전답(田畓) 팔자',
    shadow:
      '내 사람 울타리 안에서는 지극정성이나, 돌다리도 백 번 두드리다 결국 못 건너고 주저앉는 의심병이 발목을 잡는구나. 일어나지도 않은 걱정을 사서 이고 지며 밤잠 설치는 꼴이 훤히 보인다!',
    oneLiner: '신중한 척 자꾸 미루는 건 지혜가 아니라 겁먹은 자의 세련된 회피일 뿐이다!',
  },
  경: {
    core: '경금(庚金) 일간 — 내 편과 네 편, 옳고 그름을 단칼에 베어버리는 무쇠 도끼 팔자',
    shadow:
      '에구, 그 칼날에 남도 베고 네 복도 베는구나! 빙빙 돌리는 걸 못 참아 맞는 말만 골라 찌르는데, 정작 사람 마음 달래는 법을 몰라 옳은 소리 하고도 원망 듣기 일쑤인 팔자렷다.',
    oneLiner: '칼이 날카로울수록 칼집에 넣어둘 줄 알아야거늘, 너는 허구한 날 칼을 빼 들고 휘두르는구나!',
  },
  신: {
    core: '신금(辛金) 일간 — 티끌 하나 용납 못 하는 서릿발 같은 보석이자 수술칼 팔자',
    shadow:
      '남들이 못 보는 허점은 귀신같이 짚어내면서, 정작 네 자존심에 생채기 하나 나면 밤잠을 설칠 만큼 예민하구나! 기준만 하늘 끝까지 높여 놓고 시작도 못 하는 그 결벽증이 네 발목을 묶고 있다.',
    oneLiner: '완벽하지 않으면 안 하겠다는 말은, 결국 아무것도 안 하겠다는 가장 고상한 핑계더구나!',
  },
  임: {
    core: '임수(壬水) 일간 — 속을 알 수 없는 검푸른 큰 바다(大海) 같은 지략가 팔자',
    shadow:
      '머리는 비상해서 판은 기가 막히게 읽는데, 정작 네 진짜 속내는 무덤까지 감추려 드는구나! 생각이 너무 많아 머릿속으로만 만리장성을 쌓다가 몸은 한 발짝도 안 떼는 게으른 천재 꼴이 나기 쉽다.',
    oneLiner: '세상 이치 다 통달한 척 여유 부리다가 정작 네 발밑 축대 무너지는 줄 모르는구나!',
  },
  계: {
    core: '계수(癸水) 일간 — 남의 숨소리만 듣고도 속내를 꿰뚫는 안개비 영감(靈感) 팔자',
    shadow:
      '촉이 너무 날카로워 안 읽어도 될 남의 눈치와 기분까지 다 빨아들이니, 네 진기가 남아날 리가 있느냐! 밖에서는 멀쩡히 웃고 들어와 방문 닫으면 순식간에 차갑게 식어버리는 양면성이 뚜렷하구나.',
    oneLiner: '남의 마음 꿰뚫어 보느라 정작 네 영혼 골병드는 줄도 모르는구나, 쯧!',
  },
};

export function buildInstantRoastPreview(packet: SajuAnalysisPacket): InstantPreviewRoast {
  const dayKo = packet.pillars.day.stem.ko;
  const stemBase = DAY_STEM_ROAST[dayKo] ?? DAY_STEM_ROAST['갑'];
  const { structure, interactions, pillars } = packet;

  const flags: { badge: string; detail: string }[] = [];

  if (structure.supportScore >= 58) {
    flags.push({
      badge: `${structure.strengthLabel} (${structure.supportScore}점)`,
      detail:
        '네 주체성과 아집을 뜻하는 비겁·인성 기운이 등등하구나. 남의 쓴소리를 방패로 쳐내고 제 뜻대로만 밀어붙이다 사방에 적을 만들기 쉬우니 각별히 경계하거라.',
    });
  } else if (structure.supportScore <= 38) {
    flags.push({
      badge: `${structure.strengthLabel} (${structure.supportScore}점)`,
      detail:
        '바깥세상 눈치와 일거리(식상·재성·관성)에 기운을 다 뺏기는 형국이로다. 남 좋은 일 시키고 정작 네 속은 텅 비기 쉬우니 내 실속부터 챙겨야 산다.',
    });
  } else {
    flags.push({
      badge: `${structure.strengthLabel} (${structure.supportScore}점)`,
      detail:
        '겉보기엔 균형이 잡힌 듯하나, 들어오는 대운·세운 글자 하나에 마음이 이리저리 출렁이는 갈대 같은 양면성이 숨어 있구나.',
    });
  }

  const zeroElems = (['목', '화', '토', '금', '수'] as const).filter(
    (e) => structure.rawCharCounts[e] === 0
  );
  if (zeroElems.length > 0) {
    flags.push({
      badge: `원국 결핍 오행: ${zeroElems.join('·')}`,
      detail: `사주 여덟 글자 겉면에 [${zeroElems.join(
        ', '
      )}] 기운이 비어 있구나. 평소엔 무심한 척해도 막상 꽂히면 그 빈자리를 채우려 무섭게 집착하는 갈증이 터져 나오는 법이다.`,
    });
  }

  if (interactions.branchRelations.length > 0) {
    flags.push({
      badge: `지지 격돌 (${interactions.branchRelations.slice(0, 2).join(', ')})`,
      detail:
        '사주 뿌리 밑에서 합·충·형·원진이 뒤엉켜 치고받고 있구나. 겉은 태연한 척해도 속에서는 하루에도 열두 번씩 불바람이 일고 판을 뒤엎고 싶은 충동이 치밀어 오른다.',
    });
  }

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
      badge: `타고난 신살 기운: ${allSpecials.slice(0, 4).join(' · ')}`,
      detail:
        '평범하게 묻혀 살기엔 끼와 살기(殺氣), 예민한 직감이 예사롭지 않구나. 잘 쓰면 천하의 무기가 되나 잘못 쓰면 제 발등을 찍는 양날의 검이렷다.',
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
