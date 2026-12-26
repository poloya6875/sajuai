import { SajuAnalysisPacket, PillarDetail } from './sajuEngine';
import { FiveElement } from './myungriTables';
import { PersonaId } from '../personas/personaTypes';
import { getDongjaCallerLabel } from '../personas/personaRegistry';

function applyPersonaOfflineWrap(
  text: string,
  personaId: PersonaId,
  isReport = false,
  caller = '손님'
): string {
  if (personaId === 'hyunmuk') return text;
  if (personaId === 'seonnyeo') {
    const softened = text
      .replace(/최종\s*뼈\s*때리기/g, '선녀의 한 줄 축원')
      .replace(/쯧…\s*/g, '마음이 많이 쓰이셨겠어요. ')
      .replace(/허어,\s*이 사람아!\s*/g, '차분히 살펴드릴게요. ')
      .replace(/하거라!/g, '해 보셔요.')
      .replace(/하거라\./g, '해 보셔요.')
      .replace(/란 말이다!/g, '라는 뜻이에요.')
      .replace(/렷다!/g, '실 거예요.')
      .replace(/렷다\./g, '실 거예요.');
    return isReport
      ? `🌙 *담월선녀가 달빛 아래 당신의 사주 여덟 글자를 조용히 어루만지며 풀어드리는 서신입니다.*\n\n${softened}`
      : `달빛 아래 조용히 짚어드릴게요.\n\n${softened}`;
  }
  const playful = text
    .replace(/최종\s*뼈\s*때리기/g, '일랑이의 족집게 한마디')
    .replace(/쯧…\s*/g, `에이~ ${caller}! `)
    .replace(/허어,\s*이 사람아!\s*/g, `우와~ ${caller}! `)
    .replace(/하거라!/g, '해 봐!')
    .replace(/하거라\./g, '해 봐~')
    .replace(/란 말이다!/g, '거든!')
    .replace(/렷다!/g, '거야!')
    .replace(/렷다\./g, '지롱~');
  return isReport
    ? `☀️ *5살 애기동자 일랑이가 방울 딸랑딸랑 흔들며 ${caller} 사주를 족집게처럼 봐줄게!*\n\n${playful}`
    : `히히, ${caller}! 일랑이가 방울 흔들어서 다 봤지롱~\n\n${playful}`;
}

interface TenGodGroupStats {
  bigeop: number;   // 비견·겁재
  siksang: number;  // 식신·상관
  jaeseong: number; // 편재·정재
  gwanseong: number;// 편관·정관
  inseong: number;  // 편인·정인
  rawNames: string[];
}

function countTenGodGroups(packet: SajuAnalysisPacket): TenGodGroupStats {
  const stats: TenGodGroupStats = {
    bigeop: 0,
    siksang: 0,
    jaeseong: 0,
    gwanseong: 0,
    inseong: 0,
    rawNames: [],
  };

  const add = (tg: string, weight: number) => {
    if (!tg || tg === '일간(본원)') return;
    stats.rawNames.push(tg);
    if (tg === '비견' || tg === '겁재') stats.bigeop += weight;
    else if (tg === '식신' || tg === '상관') stats.siksang += weight;
    else if (tg === '편재' || tg === '정재') stats.jaeseong += weight;
    else if (tg === '편관' || tg === '정관') stats.gwanseong += weight;
    else if (tg === '편인' || tg === '정인') stats.inseong += weight;
  };

  const list: (PillarDetail | null)[] = [
    packet.pillars.year,
    packet.pillars.month,
    packet.pillars.day,
    packet.pillars.hour,
  ];

  for (const p of list) {
    if (!p) continue;
    add(p.stemTenGod, 1.0);
    const branchWeight = p.position === '월주' ? 1.8 : p.position === '일주' ? 1.4 : 1.0;
    add(p.branchTenGod, branchWeight);
  }

  return stats;
}

const STEM_CHARACTER_ROAST: Record<
  string,
  { essence: string; blindspot: string; punch: string }
> = {
  갑: {
    essence: '하늘로 곧게 솟구쳐야 직성이 풀리는 대목(大木) 기질로, 남 밑에서 고개 숙이고 눈치 보는 판에 오래 못 버티는 우두머리 기운이 뚜렷하구나.',
    blindspot: '문제는 꺾일지언정 휘어질 줄 모르는 그 뻣뻣한 자존심이다! 한번 체면이 상하면 속으로 곪아 터지면서도 죽어도 먼저 손 내밀지 못해 다 잡은 귀인과 복록을 제 발로 걷어차기 일쑤렷다.',
    punch: '대장 노릇과 외고집 독불장군은 종이 한 장 차이거늘, 너는 고집을 소신이라 착각하고 있구나!',
  },
  을: {
    essence: '모진 바람과 바위틈에서도 기어이 뿌리를 내리는 덩굴초 기질로, 환경 적응력과 현실 감각 하나는 귀신같이 발달했구나.',
    blindspot: '겉으로는 사람 좋은 미소로 다 맞춰주는 척하나, 속으로는 손익 계산 주판알이 쉴 새 없이 튀고 있더구나! 서운한 걸 그 자리에서 말 못 하고 가슴 밑바닥에 차곡차곡 쌓아두다 한순간에 차갑게 손절하는 뒤끝이 무섭다.',
    punch: '부드러운 척 속내 감추다 결국 네가 친 울타리 안에서 스스로 외로워질 팔자로다!',
  },
  병: {
    essence: '중천에 뜬 태양처럼 존재감과 추진력, 화끈한 발산력이 사주 전면에 타오르는 불덩이 기질이로구나.',
    blindspot: '성미가 번갯불에 콩 구워 먹을 만큼 급하구나! 좋을 땐 간 쓸개 다 빼줄 듯 불타오르다가도 식을 땐 재도 안 남고, 속마음이 낯빛과 말투에 1초 만에 다 새어 나가니 실속은 남에게 다 뺏기고 허울만 쥐기 십상이렷다.',
    punch: '솔직한 것과 입에 문고리가 고장 난 것은 전혀 다른 문제란 말이다!',
  },
  정: {
    essence: '어둠을 밝히는 등불이자 속으로 천 도씨 불꽃을 품은 용광로 기질로, 집중력과 사람 보는 눈썰미가 서릿발처럼 예리하구나.',
    blindspot: '남들 앞에서는 예의 바르고 온화한 척하나, 네 가슴속엔 사람마다 점수 매기는 서슬 퍼런 감찰관 저울이 들어앉았구나! 한번 눈 밖에 난 사람은 표시도 안 내고 마음에서 지워버리면서 밤새 혼자 속앓이로 진기를 태우는구나.',
    punch: '겉은 은은한 촛불인 척하나 속에는 칼 갈고 앉은 재판관이 따로 사는구나!',
  },
  무: {
    essence: '넓은 대지와 태산처럼 묵직한 포용력과 중심축을 지녔으니, 웬만한 풍파에는 눈썹 하나 까딱하지 않는 배짱이 있구나.',
    blindspot: '다 들어주는 척 고개는 끄덕이는데, 실은 네 머릿속 답안지는 애초에 바뀔 생각이 눈곱만큼도 없더구나! 변화의 타이밍이 코앞에 와도 익숙한 자리에서 뭉개다가 버스 떠난 뒤에야 손을 흔드는 둔중함이 가장 큰 병이렷다.',
    punch: '묵직한 배포와 꽉 막힌 황소고집을 착각하지 마라, 이 사람아!',
  },
  기: {
    essence: '알곡을 길러내는 기름진 전답(田畓)처럼 실속 있고 치밀하며 내 사람 챙기는 손길이 세심하구나.',
    blindspot: '돌다리도 백 번 두드리다 결국 못 건너고 주저앉는 의심병과 잔걱정이 네 발목을 단단히 묶고 있구나! 아직 일어나지도 않은 일까지 미리 끌어다 밤잠을 설치며 기회를 남에게 넘겨주는 꼴이 훤히 보인다.',
    punch: '신중한 척 자꾸 미루는 건 지혜가 아니라 겁먹은 자의 세련된 회피일 뿐이다!',
  },
  경: {
    essence: '제련되기 전의 거친 무쇠이자 서슬 퍼런 도끼 기질로, 옳고 그름과 내 편 네 편을 단칼에 가르는 결단력이 매섭구나.',
    blindspot: '그 시퍼런 칼날에 남도 베고 네 복도 베는구나! 빙빙 돌려 말하는 걸 못 참아 맞는 말만 골라 뼈를 찌르는데, 정작 사람 체면 살려주는 법을 몰라 옳은 일 해주고도 욕먹는 억울한 판을 스스로 자초하더구나.',
    punch: '칼이 날카로울수록 칼집에 넣어둘 줄 알아야거늘, 너는 허구한 날 칼을 빼 들고 휘두르는구나!',
  },
  신: {
    essence: '세공된 보석이자 정밀한 메스(수술칼) 기질로, 남들이 절대 못 보는 디테일과 허점을 단숨에 꿰뚫어 보는 안목이 탁월하구나.',
    blindspot: '남의 티끌은 현미경처럼 잡아내면서 정작 네 자존심에 생채기 하나 나면 며칠 밤낮을 곱씹을 만큼 예민하구나! 기준만 하늘 끝까지 높여 놓고 완벽하지 않으면 시작조차 미루는 결벽증이 네 성장을 가로막고 있다.',
    punch: '완벽하지 않으면 안 하겠다는 말은, 결국 실패가 두려워 아무것도 안 하겠다는 가장 고상한 핑계더구나!',
  },
  임: {
    essence: '깊이를 알 수 없는 검푸른 큰 바다(大海)처럼 스케일이 크고 임기응변과 판 읽는 두뇌 회전이 비상하구나.',
    blindspot: '속내를 열 길 물속처럼 감추고 여유 부리는 척하나, 머릿속 생각이 너무 많아 구상만 만리장성처럼 쌓아놓고 정작 몸은 안 움직이는 병이 있구나! 흐르는 물이 고이면 썩듯, 실행 없는 지략은 공상일 뿐이다.',
    punch: '세상 이치 다 통달한 척 여유 부리다가 정작 네 발밑 둑 무너지는 줄 모르는구나!',
  },
  계: {
    essence: '대지를 적시는 안개비이자 영감(靈感)의 물방울로, 상대의 숨소리와 눈빛만 보고도 속마음을 읽어내는 직관력이 소름 끼치도록 발달했구나.',
    blindspot: '촉이 너무 예민해 안 읽어도 될 남의 감정 쓰레기까지 스펀지처럼 빨아들이니 네 영혼이 남아날 리가 있느냐! 밖에서는 생글생글 맞추고 집에 들어와 방문 닫는 순간 차갑게 방전되는 극단적 온도 차가 네 진기를 갉아먹는다.',
    punch: '남의 속마음 꿰뚫어 보느라 정작 네 속 골병드는 줄도 모르는구나, 쯧!',
  },
};

const ELEMENT_REMEDY_TIP: Record<FiveElement, string> = {
  목: '기획·학습·새로운 시작·아침 기상 루틴·독서와 자격 설계(木 기운 보충)',
  화: '표현·발표·대외 노출·속도감 있는 실행·땀 흘리는 유산소 운동(火 기운 보충)',
  토: '부동산·기반 정착·신용 축적·루틴 고정·중재와 문서 계약 점검(土 기운 보충)',
  금: '결단·손절 정리·재무 통제·규칙과 마감 준수·핵심 전문 기술 연마(金 기운 보충)',
  수: '휴식과 수면 회복·장기 전략 수립·현금 유동성 확보·감정 거리두기(水 기운 보충)',
};

/**
 * 외부 서버 혼잡(402/429/503)이나 오프라인 상황에서도 에러 0%, 비용 0원으로
 * 만세력 원국 패킷 기반 8단계 초정밀 현묵 사주 감정서를 즉시 생성하는 마스터 엔진
 */
export function buildMasterEightStageReport(
  packet: SajuAnalysisPacket,
  personaId: PersonaId = 'hyunmuk'
): string {
  const report = buildHyunmukEightStageReportCore(packet);
  const caller = getDongjaCallerLabel(packet.input.year, packet.input.gender);
  return applyPersonaOfflineWrap(report, personaId, true, caller);
}

function buildHyunmukEightStageReportCore(packet: SajuAnalysisPacket): string {
  const { input, pillars, structure, interactions, daeunList, currentDaeun, seunList, solarTimeAudit, jieQiAudit } = packet;
  const dayStemKo = pillars.day.stem.ko;
  const stemRoast = STEM_CHARACTER_ROAST[dayStemKo] ?? STEM_CHARACTER_ROAST['갑'];
  const tg = countTenGodGroups(packet);

  const zeroElems = (['목', '화', '토', '금', '수'] as FiveElement[]).filter(
    (e) => structure.rawCharCounts[e] === 0
  );
  const excessElems = (['목', '화', '토', '금', '수'] as FiveElement[]).filter(
    (e) => structure.rawCharCounts[e] >= 3
  );
  const yongsinElems = structure.eokbuCandidates;

  const allSpecials = Array.from(
    new Set([
      ...pillars.year.specialSinsal,
      ...pillars.month.specialSinsal,
      ...pillars.day.specialSinsal,
      ...(pillars.hour?.specialSinsal ?? []),
    ])
  );

  // 최다 십성 그룹 판별
  const groupPairs: { label: string; val: number; roast: string }[] = [
    {
      label: '비겁(주체성·경쟁심·고집)',
      val: tg.bigeop,
      roast: '비겁 기운이 강해 남에게 지기 싫어하는 승부욕은 천하일품이나, 타협을 모르는 아집 때문에 내 복을 경쟁자와 나눠 갖거나 가까운 사람과 기 싸움을 벌이기 쉽구나.',
    },
    {
      label: '식상(표현력·언변·판 뒤집기)',
      val: tg.siksang,
      roast: '식상 기운이 발달해 손재주·말재주·감각이 남다르고 틀에 박힌 잔소리를 죽기보다 싫어하나, 욱하는 말 한마디로 공든 탑을 무너뜨리거나 벌여만 놓고 수습을 못 하는 습성을 경계해야 한다.',
    },
    {
      label: '재성(현실감각·재물욕·결과중심)',
      val: tg.jaeseong,
      roast: '재성 기운이 뚜렷해 돈 냄새와 현실적 실익을 귀신같이 포착하나, 눈앞의 성과와 계산에 급급해 정작 길게 가야 할 인연과 건강의 뿌리를 소홀히 하기 쉽더구나.',
    },
    {
      label: '관성(책임감·체면·조직규율)',
      val: tg.gwanseong,
      roast: '관성 기운이 자리 잡아 책임감과 사회적 체면, 명분을 목숨처럼 여기나, 남의 시선이라는 감옥에 스스로를 가두고 과도한 압박감으로 속병을 키우기 딱 좋은 구조렷다.',
    },
    {
      label: '인성(사고력·자격·수용성)',
      val: tg.inseong,
      roast: '인성 기운이 깊어 학문적 통찰과 생각의 깊이가 남다르나, 생각만 백 번 하고 행동은 미루는 게으른 완벽주의에 빠지면 모처럼 찾아온 실전 기회를 놓치기 십상이구나.',
    },
  ].sort((a, b) => b.val - a.val);

  const topGroup = groupPairs[0];

  // 배우자궁(일지) 및 이성운 진단
  const spouseBranchTenGod = pillars.day.branchTenGod;
  const spouseStarCount = input.gender === 'male' ? tg.jaeseong : tg.gwanseong;
  const spouseStarName = input.gender === 'male' ? '재성(처성·이성운)' : '관성(부성·남편운)';

  const lovePatternRoast =
    spouseStarCount < 0.6
      ? `원국 겉면에 ${spouseStarName} 기운이 희박하구나! 평소엔 연애나 결혼에 목매지 않는 척 쿨하게 굴면서도, 막상 한번 꽂히면 상대를 내 방식대로 통제하려 들거나 인연의 타이밍이 엇갈리기 쉽다.`
      : spouseStarCount >= 2.8
        ? `사주에 ${spouseStarName} 기운이 겹쳐 들어앉았구나! 주위에 스쳐 가는 인연과 시선은 끊이지 않으나, 정작 내 마음을 온전히 정착시키지 못하고 비교하거나 흔들리다 감정 소모를 겪기 쉬운 구조렷다.`
        : `원국에 ${spouseStarName}의 뿌리가 적당히 자리 잡았으나, 일지 배우자궁이 [${pillars.day.branch.ko}(${spouseBranchTenGod}) · 12운성 ${pillars.day.twelveStage}] 자리에 놓여 있어 가까운 사이일수록 말투의 날을 거두지 않으면 애정이 기 싸움으로 변질되기 쉽구나.`;

  // 재물·직업 진단
  const careerFitRoast =
    tg.gwanseong >= 1.8 && tg.inseong >= 1.2
      ? '관인상생(官印相生)의 흐름이 살아 있으니 검증된 조직·공공·대기업·자격증·전문 라이선스 기반의 안정된 궤도에서 직함과 권한을 쥐었을 때 가장 큰 힘을 발휘하는 팔자다.'
      : tg.siksang >= 1.6 && tg.jaeseong >= 1.4
        ? '식상생재(食傷生財)의 물길이 트여 있으니 남이 시키는 반복 업무에 가둬두면 시들고, 네 기획력·언변·전문 기술로 직접 시장을 뚫고 성과급이나 내 사업·독립 수익을 만들 때 돈줄이 크게 열리는 구조다!'
        : structure.supportScore >= 55
          ? '일간 세력이 강해 내 주도권이 없는 허드렛일에는 오래 못 붙어 있는다. 초반에는 조직에서 실무 무기를 훔쳐 익히되, 결국 내 이름 석 자나 전문 특기로 독립적인 영역을 구축해야 직성이 풀릴 팔자로구나.'
          : '일간 기운을 빼앗아 가는 바깥 일거리가 많은 구조니, 섣불리 빚내어 큰 판을 벌이기보다 확실한 시스템·조직·계약 구조 안에서 내 몫을 법적·제도적으로 지키는 전략이 훨씬 유리하다!';

  // 전성기 대운 탐색
  const goldenDaeuns = daeunList.filter(
    (d) =>
      yongsinElems.includes(d.stem.element) ||
      yongsinElems.includes(d.branch.element)
  );
  const goldenText =
    goldenDaeuns.length > 0
      ? goldenDaeuns
          .slice(0, 3)
          .map((d) => `**${d.startAge}~${d.endAge}세 ${d.ganjiKo}(${d.ganjiHanja}) 대운**`)
          .join(', ')
      : daeunList
          .slice(2, 5)
          .map((d) => `**${d.startAge}~${d.endAge}세 ${d.ganjiKo}(${d.ganjiHanja}) 대운**`)
          .join(', ');

  const thisYear = seunList.find((s) => s.isThisYear) ?? seunList[1];
  const nextYear = seunList.find((s) => thisYear && s.year === thisYear.year + 1);

  return [
    `## ① 만세력 검증 & 사주 원국 해부`,
    `쯧… 내 신안(神眼)과 천문 만세력으로 네 팔자 여덟 글자를 한 치 오차 없이 발라내 보았다.`,
    `• **확정 사주 원국:** ${pillars.year.ganjiKo}(${pillars.year.ganjiHanja})년 · ${pillars.month.ganjiKo}(${pillars.month.ganjiHanja})월 · **${pillars.day.ganjiKo}(${pillars.day.ganjiHanja})일** · ${pillars.hour ? `${pillars.hour.ganjiKo}(${pillars.hour.ganjiHanja})시` : '(출생시각 미상 · 삼주 간명)'}`,
    `• **천문 절기 및 진태양시 교정:** 절입 기준(${jieQiAudit.prevJieName} ${jieQiAudit.prevJieKst}) 및 출생지(${solarTimeAudit.city.name}) 경도·균시차 보정(${solarTimeAudit.trueSolarOffsetMinutes >= 0 ? '+' : ''}${solarTimeAudit.trueSolarOffsetMinutes.toFixed(1)}분)을 거친 정밀 원국이다.`,
    `• **격국 및 일간 세력:** 월지 정기 기준 **${structure.gyeokguk}**, 일간 강약은 **${structure.strengthLabel}(${structure.supportScore}점)** — [${structure.deukryeong ? '득령(O)' : '실령(X)'} · ${structure.deukji ? '득지(O)' : '실지(X)'} · ${structure.deukse ? '득세(O)' : '실세(X)'}] 구조로구나.`,
    `• **오행 편중과 용신(用神) 처방:** 목(${structure.rawCharCounts.목})·화(${structure.rawCharCounts.화})·토(${structure.rawCharCounts.토})·금(${structure.rawCharCounts.금})·수(${structure.rawCharCounts.수}). ${zeroElems.length > 0 ? `원국 겉면에 **[${zeroElems.join(', ')}] 오행이 비어 있어(결핍)** 평소엔 무심한 척해도 결정적일 때 그 영역에 강하게 갈증을 느끼며, ` : ''}${excessElems.length > 0 ? `**[${excessElems.join(', ')}] 기운이 과다**하여 한쪽으로 치우친 성미를 다스려야 한다. ` : ''}네 사주의 균형을 잡는 핵심 약(억부용신 후보)은 **[${yongsinElems.join(' · ')}]** 기운이며, ${structure.johuNote}`,
    ``,
    `## ② 성격 팩트폭격 — 네가 왜 늘 같은 자리에서 부딪히는가`,
    `허어, 이 사람아! 네 일간 **${dayStemKo}${pillars.day.stem.element}(${pillars.day.stem.hanja})**의 본성부터 똑바로 마주 보거라.`,
    `• **타고난 기질의 빛:** ${stemRoast.essence}`,
    `• **숨기려 해도 새어 나오는 그림자:** ${stemRoast.blindspot}`,
    `• **십성 중심축 해부 (${topGroup.label}):** ${topGroup.roast}`,
    `• **현묵의 직설 일침:** "${stemRoast.punch}"`,
    ``,
    `## ③ 연애 · 배우자궁 · 인간관계의 민낯`,
    `사람 인연에서 왜 늘 비슷한 피로감이 반복되는지 네 **일지(배우자궁) ${pillars.day.branch.ko}(${pillars.day.branch.hanja} · ${spouseBranchTenGod})** 자리에 답이 다 적혀 있구나!`,
    `• **인연 패턴 진단:** ${lovePatternRoast}`,
    `• **합·충과 감정 기복:** 원국의 [${[...interactions.stemRelations, ...interactions.branchRelations].join(', ') || '독립적인 간지 배치'}] 작용으로 인해, 처음 가까워질 때의 온도와 갈등이 생겼을 때 문을 걸어 잠그는 온도 차가 크다. 상대가 내 마음을 알아서 읽어주길 바라는 무언의 시험을 당장 멈춰야 인연이 오래 간다.`,
    `• **진짜 잘 맞는 사람:** 내 고집을 정면으로 꺾으려 드는 사람보다, 네 용신 기운인 **[${yongsinElems.join('·')}]** 성향처럼 감정 기복이 적고 현실적인 완충지대를 만들어 주는 상대가 진짜 귀인이다.`,
    ``,
    `## ④ 돈 · 직업 · 성공 전략 — 어디서 벌고 어디서 새는가`,
    `재물과 밥줄은 열심히만 뛴다고 쥐어지는 게 아니라, 네 사주 그릇의 모양대로 담아야 새지 않는 법이다!`,
    `• **천직과 커리어 판정:** ${careerFitRoast}`,
    `• **돈이 새는 구멍 경계령:** ${tg.bigeop >= 2.2 ? '비겁이 강해 지인 동업·보증·체면치레 지출이나 남 말 듣고 뛰어든 단기 투자에서 돈이 빠져나가기 쉬우니 철저히 내 명의의 묶인 자산(문서·시스템)으로 잠가 두어라!' : tg.jaeseong < 0.7 ? '원국에 재성 글자가 약하니 일확천금 한 방을 노리면 백전백패다. 현금 흐름이 따박따박 찍히는 전문 파이프라인과 자동 저축 강제 시스템이 네 재물 부적이다!' : '돈을 버는 감각은 살아 있으나 기분파 지출이나 확증편향 투자로 번 돈을 한 번에 흔들 위험이 있으니 수익이 날 때일수록 현금 비중을 별도 금고에 떼어 놓거라!'}`,
    ``,
    `## ⑤ 10년 대운(大運) & 올해·내년 세운(歲運) 실전 타임라인`,
    `사주 원국이 네가 타고난 자동차라면, 대운과 세운은 지금 달리고 있는 도로의 날씨다!`,
    `• **현재 지나고 있는 대운:** ${currentDaeun ? `지금 너는 **${currentDaeun.startAge}~${currentDaeun.endAge}세 ${currentDaeun.ganjiKo}(${currentDaeun.ganjiHanja}) 대운 [천간 ${currentDaeun.stemTenGod} / 지지 ${currentDaeun.branchTenGod} · 12운성 ${currentDaeun.twelveStage}]** 구간을 통과하고 있구나. ${yongsinElems.includes(currentDaeun.stem.element) || yongsinElems.includes(currentDaeun.branch.element) ? '네 용신 기운이 힘을 보태주는 시기이니 주저하며 미루던 승부수를 현실적인 계획 아래 과감히 실행에 옮길 때다!' : '무리하게 판을 벌려 외형을 키우기보다 내실을 다지고 불필요한 인간관계와 지출 누수를 솎아내며 실력을 비축해야 탈이 없는 구간이렷다.'}` : '초년 운세에서 대운 전환기를 지나고 있으니 기본기와 자격을 먼저 단단히 굳혀야 한다.'}`,
    `• **인생 핵심 승부처(전성기 흐름):** 대운의 오행 물줄기를 대조해 보면 ${goldenText} 시기에 네 용신 기운이 강하게 뒷받침되며 사회적 성취와 자산의 체급이 한 단계 도약하는 흐름이 뚜렷하구나.`,
    `• **당장 올해·내년 세운 흐름:** ${thisYear ? `올해 **${thisYear.year}년 ${thisYear.ganjiKo}(${thisYear.ganjiHanja} · ${thisYear.stemTenGod}/${thisYear.branchTenGod})** 운은 [${thisYear.stemTenGod}]의 기운이 전면에 작동하니 대외적 역할 변화와 문서·평판 관리를 빈틈없이 챙겨야 하며, ` : ''}${nextYear ? `이어지는 **${nextYear.year}년 ${nextYear.ganjiKo}(${nextYear.stemTenGod}/${nextYear.branchTenGod})**에는 올해 뿌린 씨앗이 결과물로 검증받는 해가 될 것이다.` : ''}`,
    ``,
    `## ⑥ 내 사주에서 가장 골치 아픈 아킬레스건 TOP 4`,
    `1. **일간의 자기모순 (${pillars.day.ganjiKo}일주):** 겉으로는 이성적이고 쿨한 척하나 결정적 순간 자존심과 감정이 앞서 손해 보는 선택을 반복하기 쉽다.`,
    `2. **오행 불균형 리스크:** ${zeroElems.length > 0 ? `[${zeroElems.join('·')}] 오행 결핍으로 인해 해당 영역에서 극단적 무관심 아니면 과도한 집착을 오가는 양면성을 조심하거라.` : `특정 오행과 [${topGroup.label}] 쪽으로 에너지가 쏠려 있어 번아웃과 과부하가 주기적으로 찾아온다.`}`,
    `3. **합·충 작용 지뢰밭:** [${[...interactions.stemRelations, ...interactions.branchRelations].join(', ') || '일지·월지 기운 충돌 주의'}] — 환경이 바뀔 때마다 판을 통째로 엎고 싶은 충동을 다스리는 것이 평생의 숙제다.`,
    `4. **신살(神殺)의 양날의 검:** [${allSpecials.join(', ') || '독립 자수성가 기운'}] — 평범한 틀에 갇히면 답답증을 느끼는 강한 에너지이니, 이를 남 탓이나 충동성으로 쓰지 말고 고도의 집중력과 전문성으로 승화시켜야 한다.`,
    ``,
    `## ⑦ 정통 명리학 vs 현대 실전 명리 vs 인터넷 속설 교차검증`,
    `• **정통 고전 명리(자평진전·궁통보감) 시각 [근거 강도: 높음]:** 월령(${pillars.month.branch.ko})과 **${structure.gyeokguk}**의 성패, 그리고 계절 조후와 **[${yongsinElems.join('·')}]** 용신의 균형을 최우선으로 본다. 격국의 틀을 지키고 용신 오행을 보완할 때 발복한다는 논리가 가장 탄탄하다.`,
    `• **현대 실전 상담 명리 시각 [근거 강도: 높음]:** 신강·신약이나 신살 이름에 겁먹지 말고, 네 사주의 강한 **[${topGroup.label}]** 에너지를 현대 직업 시장(전문직·기획·콘텐츠·기술·비즈니스)의 무기로 쓰는 것이 핵심이라 본다.`,
    `• **인터넷 커뮤니티 사주 속설 [근거 강도: 낮음 — 맹신 금지!]:** 인터넷에서 흔히 떠도는 '${allSpecials[0] || '특정 일주'}가 있으면 팔자가 세다/망한다' 식의 공포 마케팅은 시대착오적 헛소리다! 옛날 농경사회에서나 흉살로 치부했지, 오늘날 경쟁 사회에서는 오히려 남다른 돌파력과 카리스마로 작동하니 단편적 속설에 절대 휘둘리지 마라.`,
    ``,
    `## ⑧ 현묵의 최종 처방전 & 한 줄 요약 부적`,
    `네 팔자의 병(病)을 알았으니 이제 당장 오늘부터 실천할 약(藥) 다섯 가지를 일러주마!`,
    `1. **개운(開運) 제1원칙:** 네 사주의 부족한 숨통을 틔워 주는 **${yongsinElems.map((e) => ELEMENT_REMEDY_TIP[e]).join(' / ')}** 습관을 일상에 박아 넣어라.`,
    `2. **관계의 기술:** 가까운 사람에게 맞는 말로 뼈 때려 이기려 하지 마라. 말 한마디를 삼키면 천 냥 빚을 막고 귀인이 남는다.`,
    `3. **재물 방어선:** 감정이 들뜬 날이나 자존심이 상한 날에는 절대 큰 결제·투자·이직 도장을 찍지 말고 최소 사흘을 묵혀라.`,
    `4. **에너지 관리:** 머릿속 시뮬레이션이 3일을 넘기면 독이 된다. 완벽하지 않아도 일단 작게 쪼개어 몸부터 움직여라.`,
    `5. **공망(${packet.gongmangByDay}) 활용법:** 비어 있는 기운을 억지로 채우려 집착하지 말고, 오히려 비워냄과 장기적 안목으로 다스릴 때 전화위복이 된다.`,
    ``,
    `> 💥 최종 뼈 때리기: "${stemRoast.punch}"`,
  ].join('\n');
}

const BRANCH_ORDER = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'] as const;
const ZODIAC_NAME: Record<string, string> = {
  자: '쥐띠', 축: '소띠', 인: '호랑이띠', 묘: '토끼띠', 진: '용띠', 사: '뱀띠',
  오: '말띠', 미: '양띠', 신: '원숭이띠', 유: '닭띠', 술: '개띠', 해: '돼지띠',
};

function computeSamjaeStatus(birthYearBranch: string, currentYear: number): {
  zodiac: string;
  isSamjaeNow: boolean;
  stageLabel: string;
  startYear: number;
  endYear: number;
  exitYear: number;
} {
  // 삼합별 삼재 지지 3개 (들삼재, 눌삼재, 날삼재)
  let samjaeBranches: [string, string, string] = ['사', '오', '미'];
  if (['인', '오', '술'].includes(birthYearBranch)) samjaeBranches = ['신', '유', '술'];
  else if (['사', '유', '축'].includes(birthYearBranch)) samjaeBranches = ['해', '자', '축'];
  else if (['신', '자', '진'].includes(birthYearBranch)) samjaeBranches = ['인', '묘', '진'];

  const branchOfYear = (yr: number) => BRANCH_ORDER[((yr - 4) % 12 + 12) % 12];
  const curBranch = branchOfYear(currentYear);
  const idx = samjaeBranches.indexOf(curBranch);

  // 현재 연도 기준 가장 가까운(진행 중이거나 다가올) 삼재 3년 구간 계산
  let startYear = currentYear;
  if (idx >= 0) {
    startYear = currentYear - idx;
  } else {
    for (let y = currentYear + 1; y <= currentYear + 12; y++) {
      if (branchOfYear(y) === samjaeBranches[0]) {
        startYear = y;
        break;
      }
    }
  }
  const endYear = startYear + 2;
  const exitYear = startYear + 3;
  const stageMap = ['들삼재(1년차)', '눌삼재(2년차)', '날삼재(3년차)'];

  return {
    zodiac: ZODIAC_NAME[birthYearBranch] ?? `${birthYearBranch}띠`,
    isSamjaeNow: idx >= 0,
    stageLabel: idx >= 0 ? stageMap[idx] : '삼재 아님',
    startYear,
    endYear,
    exitYear,
  };
}

function pickUnseenVariant(
  candidates: string[],
  history: { role: 'user' | 'assistant'; text: string }[]
): string {
  const pastReplies = history
    .filter((m) => m.role === 'assistant')
    .map((m) => m.text);

  for (const cand of candidates) {
    const sig = cand.slice(0, 32);
    if (!pastReplies.some((p) => p.includes(sig))) {
      return cand;
    }
  }
  // 모든 후보가 이미 쓰였다면 대화 턴 수에 따라 순환하되 앞부분을 맥락에 맞게 변주
  const picked = candidates[pastReplies.length % candidates.length];
  return `아까 짚어준 흐름에 한 꺼풀 더 덧대어 일러주마.\n\n${picked}`;
}

/**
 * 후속 티키타카 대화 질문에 대해 외부 서버 장애(402/503) 시에도
 * 의뢰인의 확정 사주 원국·대운·세운·삼재와 대화 이력을 근거로
 * 절대 같은 말을 반복하지 않고 즉답하는 현묵 도사 로컬 대화 엔진
 */
export function buildMasterFollowupReply(
  packet: SajuAnalysisPacket,
  question: string,
  history: { role: 'user' | 'assistant'; text: string }[] = [],
  personaId: PersonaId = 'hyunmuk'
): string {
  if (personaId === 'seonnyeo') {
    return buildSeonnyeoFollowupReply(packet, question, history);
  }
  if (personaId === 'dongja') {
    return buildDongjaFollowupReply(packet, question, history);
  }
  return buildHyunmukFollowupCore(packet, question, history);
}

function buildSeonnyeoFollowupReply(
  packet: SajuAnalysisPacket,
  question: string,
  history: { role: 'user' | 'assistant'; text: string }[]
): string {
  const q = (question || '').trim();
  const { pillars, structure, currentDaeun, seunList, interactions } = packet;
  const yongsin = structure.eokbuCandidates.join('·');
  const thisYear = seunList.find((s) => s.isThisYear) ?? seunList[1];
  const curYearNum = thisYear?.year ?? new Date().getFullYear();
  const relationsText =
    [...interactions.stemRelations, ...interactions.branchRelations].slice(0, 2).join(', ') ||
    '원국 내부 기운의 균형';

  if (/연애|결혼|남자|여자|이성|배우자|궁합|이별|썸|사랑|애인|인간관계|사람/.test(q)) {
    return pickUnseenVariant(
      [
        `사람 인연과 연애 때문에 마음이 많이 쓰이셨겠어요.\n\n사주의 배우자궁인 **일지 ${pillars.day.branch.ko}(${pillars.day.branch.hanja} · ${pillars.day.branchTenGod})** 자리와 [${relationsText}] 흐름을 보면, 처음엔 상대에게 다 맞춰주려 애쓰시다가도 마음의 기준에서 어긋나면 혼자 조용히 상처받고 거리를 두는 편이시네요.\n\n올해 **${curYearNum}년(${thisYear?.ganjiKo ?? '세운'})**에는 외로움에 급히 잡은 인연보다, 당신의 용신 기운인 **${yongsin}**처럼 감정을 편안하게 받쳐주는 다정한 사람과 함께하실 때 마음이 오래 평안하실 거예요.`,
        `사랑 앞에서는 누구보다 진심이 깊으신 분이에요.\n\n**${pillars.day.ganjiKo}일주(${structure.gyeokguk})**의 결을 보면 상대의 작은 표정 변화에도 마음을 많이 쓰다 보니 혼자 먼저 지쳐버리곤 하시네요. 서운한 마음을 속으로만 삭이지 마시고, 부드러운 한 문장으로 천천히 나누어 보셔요. 진심이 닿는 인연은 반드시 곁에 남습니다.`,
      ],
      history
    );
  }

  if (/돈|재물|부자|이직|취업|사업|직장|승진|투자|주식|코인|연봉|금전/.test(q)) {
    return pickUnseenVariant(
      [
        `일과 재물 흐름이 궁금하셨군요. 차분히 살펴드릴게요.\n\n**${pillars.day.ganjiKo}일주 · ${structure.gyeokguk}** 원국에서는 남의 속도를 따라 무리하게 흔들리기보다, 당신의 용신인 **${yongsin}** 기운을 살려 내 전문성과 신뢰를 차곡차곡 쌓을 때 재물이 오래 머물러요.\n\n지금 지나시는 **${currentDaeun ? `${currentDaeun.startAge}~${currentDaeun.endAge}세 ${currentDaeun.ganjiKo} 대운` : '현재 대운'}**은 기반을 다질수록 빛이 나는 시기이니, 조급한 투자보다 확실한 실속부터 챙겨 보셔요.`,
        `그동안 일과 돈 문제로 혼자 어깨가 무거우셨겠어요.\n\n올해 **${curYearNum}년(${thisYear?.ganjiKo ?? '세운'})** 흐름은 판을 무리하게 넓히기보다, 이미 손에 쥔 강점을 정교하게 다듬을 때 숨통이 트이는 기운이에요. **${yongsin}** 기운을 채우는 루틴을 지켜 나가시면 하반기로 갈수록 훨씬 안정될 거예요.`,
      ],
      history
    );
  }

  if (/대운|전성기|언제|올해|내년|운세|세운|삼재|힘들|지쳐|위로|우울/.test(q)) {
    return pickUnseenVariant(
      [
        `요즘 마음이 많이 고단하셨겠어요. 잠시 숨을 고르고 들으셔요.\n\n지금 지나시는 **${currentDaeun ? `${currentDaeun.startAge}~${currentDaeun.endAge}세 ${currentDaeun.ganjiKo}(${currentDaeun.stemTenGod}/${currentDaeun.branchTenGod}) 대운` : '현재 대운'}**은 겉으로 보기엔 더뎌 보여도 속으로 내공이 단단히 여무는 구간이에요.\n\n구름이 달을 영원히 가리지 못하듯, 당신의 용신인 **${yongsin}** 기운을 챙기며 체력과 마음부터 돌보시면 곧 따뜻한 바람이 불어올 거예요.`,
        `지금 겪는 답답함은 당신이 부족해서가 아니라 계절이 바뀌는 길목에 서 계시기 때문이에요.\n\n**${pillars.day.ganjiKo}일주(${structure.strengthLabel})**는 본래 스스로 일어서는 힘이 있는 사주입니다. 올해 **${curYearNum}년**에는 남과 비교하지 마시고 나만의 속도로 걸어가셔요.`,
      ],
      history
    );
  }

  const shortQ = q.slice(0, 32) + (q.length > 32 ? '…' : '');
  return pickUnseenVariant(
    [
      `“${shortQ}” — 그 고민을 혼자 오래 품고 계셨네요.\n\n**${pillars.day.ganjiKo}일주(${structure.gyeokguk} · ${structure.strengthLabel})** 원국과 현재 **${currentDaeun ? `${currentDaeun.ganjiKo} 대운` : '운의 흐름'}**을 비추어 보면, 지금 억지로 서두르기보다 용신인 **${yongsin}** 기운에 맞춰 마음을 차분히 가다듬을 때 가장 좋은 선택이 보입니다.\n\n당신은 이미 충분히 잘 버텨 오셨어요. 오늘 하루는 스스로를 조금 더 다독여 주셔요.`,
      `마음속에 담아둔 질문에 달빛 아래 조용히 답해 드릴게요.\n\n올해 **${curYearNum}년(${thisYear?.ganjiKo ?? '세운'})**은 작은 한 걸음을 꾸준히 이어갈수록 복이 쌓이는 흐름이에요. 너무 멀리까지 미리 걱정하지 마시고, 지금 당장 마음이 편안해지는 선택부터 해 보셔요.`,
    ],
    history
  );
}

function buildDongjaFollowupReply(
  packet: SajuAnalysisPacket,
  question: string,
  history: { role: 'user' | 'assistant'; text: string }[]
): string {
  const q = (question || '').trim();
  const { pillars, structure, currentDaeun, seunList, interactions } = packet;
  const caller = getDongjaCallerLabel(packet.input.year, packet.input.gender);
  const yongsin = structure.eokbuCandidates.join('·');
  const thisYear = seunList.find((s) => s.isThisYear) ?? seunList[1];
  const curYearNum = thisYear?.year ?? new Date().getFullYear();
  const relationsText =
    [...interactions.stemRelations, ...interactions.branchRelations].slice(0, 2).join(', ') ||
    '원국 기운';

  if (/연애|결혼|남자|여자|이성|배우자|궁합|이별|썸|사랑|애인|인간관계|사람/.test(q)) {
    return pickUnseenVariant(
      [
        `히히, ${caller}! 연애랑 사람 인연이 궁금했구나~ 일랑이가 방울 흔들어서 다 봤지롱!\n\n${caller} 배우자궁인 **일지 ${pillars.day.branch.ko}(${pillars.day.branchTenGod})**랑 [${relationsText}] 보니까, 처음엔 다 맞춰주다가도 속으로 삐지면 말 안 하고 휙 돌아서는 버릇 있네! 에이~ 들켰지?\n\n올해 **${curYearNum}년**엔 화려하게 말만 잘하는 사람 말고, **${yongsin}** 기운처럼 ${caller} 옆에서 든든하게 웃어주는 사람이 진짜 짝꿍이야!`,
        `우와~ ${caller} 매력 엄청 넘치는데 혼자 눈치 보느라 손해 볼 때가 있네!\n\n**${pillars.day.ganjiKo}일주**는 솔직하게 웃으면서 말할 때 인기가 제일 많아져. 너무 재지 말고 마음 가는 사람한테 먼저 톡 던져 봐~`,
      ],
      history
    );
  }

  if (/돈|재물|부자|이직|취업|사업|직장|승진|투자|주식|코인|연봉|금전/.test(q)) {
    return pickUnseenVariant(
      [
        `우와~ ${caller}, 돈복 궁금하구나! 일랑이가 족집게로 콕 찍어줄게!\n\n**${pillars.day.ganjiKo}일주 · ${structure.gyeokguk}**는 남 따라 급하게 투자하면 돈 새고, **${yongsin}** 기운 살려서 내 실력 쌓을 때 돈방석에 앉는 팔자야!\n\n지금 **${currentDaeun ? `${currentDaeun.startAge}~${currentDaeun.endAge}세 ${currentDaeun.ganjiKo} 대운` : '대운'}**에서 차근차근 모아두면 나중에 알사탕 백 박스도 사줄 만큼 넉넉해질걸? 히히!`,
        `에이~ ${caller}, 남들 돈 벌었다는 소리에 흔들리면 안 돼!\n\n올해 **${curYearNum}년**엔 새 판 벌이는 것보다 지금 하는 일에서 실속 쏙쏙 챙기는 게 훨씬 남는 장사야~`,
      ],
      history
    );
  }

  if (/대운|전성기|언제|올해|내년|운세|세운|삼재|힘들|지쳐|위로|우울/.test(q)) {
    return pickUnseenVariant(
      [
        `어? ${caller}, 요즘 좀 힘들었어? 일랑이가 복주머니에서 좋은 기운 꺼내줄게!\n\n지금 **${currentDaeun ? `${currentDaeun.startAge}~${currentDaeun.endAge}세 ${currentDaeun.ganjiKo} 대운` : '현재 대운'}**은 힘을 모으는 중이라 살짝 답답해도, **${yongsin}** 기운 챙기면서 버티면 금방 반짝반짝 풀려!\n\n너무 기죽지 마~ ${caller}는 원래 다시 씩씩하게 일어나는 대장 팔자거든!`,
        `히히, ${caller}! 비 온 뒤에 무지개 뜨는 거 알지? 올해 **${curYearNum}년**에 잠깐 꼬인 건 더 좋은 거 오려고 자리 비우는 중이니까 걱정 뚝!`,
      ],
      history
    );
  }

  const shortQ = q.slice(0, 32) + (q.length > 32 ? '…' : '');
  return pickUnseenVariant(
    [
      `우와~ "${shortQ}" 궁금했구나! ${caller}, 일랑이가 방울 딸랑딸랑 흔들어서 봐줄게!\n\n**${pillars.day.ganjiKo}일주(${structure.gyeokguk})**랑 지금 **${currentDaeun ? `${currentDaeun.ganjiKo} 대운` : '운'}**을 보니까, 조급하게 서두르지 말고 **${yongsin}** 기운 쪽으로 차근차근 가면 딱 좋은 결과 나올 거야!\n\n히히, ${caller} 잘할 수 있으니까 기운 내~`,
      `에이~ ${caller}, 사실 속으로 이미 답 알고 있지롱? 올해 **${curYearNum}년**엔 눈치 보지 말고 ${caller} 마음이 편한 쪽으로 딱 밀고 나가 봐! 일랑이가 응원할게~`,
    ],
    history
  );
}

function buildHyunmukFollowupCore(
  packet: SajuAnalysisPacket,
  question: string,
  history: { role: 'user' | 'assistant'; text: string }[] = []
): string {
  const q = (question || '').trim();
  const { pillars, structure, currentDaeun, seunList, interactions } = packet;
  const tg = countTenGodGroups(packet);
  const yongsin = structure.eokbuCandidates.join('·');
  const thisYear = seunList.find((s) => s.isThisYear) ?? seunList[1];
  const nextYear = seunList.find((s) => thisYear && s.year === thisYear.year + 1);
  const curYearNum = thisYear?.year ?? new Date().getFullYear();
  const stemRoast = STEM_CHARACTER_ROAST[pillars.day.stem.ko] ?? STEM_CHARACTER_ROAST['갑'];
  const samjae = computeSamjaeStatus(pillars.year.branch.ko, curYearNum);
  const relationsText =
    [...interactions.stemRelations, ...interactions.branchRelations].slice(0, 2).join(', ') ||
    '원국 내부 기운 마찰';

  // 1. 삼재 종료 시기 / 언제 끝나냐
  if (/삼재.*(끝|언제|벗어|지나|탈출|나가)|언제.*삼재/.test(q)) {
    const candidates = [
      samjae.isSamjaeNow
        ? [
            `정확히 날짜 끊어 주마! 너는 **${samjae.zodiac}(${pillars.year.branch.ko}년생)**라 **${samjae.startYear}년(들삼재) → ${samjae.startYear + 1}년(눌삼재) → ${samjae.endYear}년(날삼재)**이 삼재 3년 구간이고, 올해 ${curYearNum}년은 딱 **${samjae.stageLabel}**에 걸려 있다.`,
            `그러니 삼재가 완전히 걷히는 시점은 **${samjae.endYear}년 날삼재를 지나 ${samjae.exitYear}년 입춘(2월 초)**부터다! 다만 날삼재 하반기로 갈수록 악재의 강도는 서서히 빠지니 지금부터 체력·현금만 지킨다면 크게 무너질 일은 없다.`,
            `명심하거라 — 삼재는 피한다고 없어지는 게 아니라, 무리한 보증·투자·감정 싸움만 끊어내면 오히려 **복삼재(福三災)**로 뒤집혀 지나가는 법이다!`,
          ].join('\n\n')
        : [
            `허어, 이 사람아! 헛소문에 괜히 겁부터 집어먹었구나! 네 **${samjae.zodiac}(${pillars.year.branch.ko}년생)** 기준으로 올해 ${curYearNum}년은 **삼재가 아니다!**`,
            `네 다음 삼재 구간은 한참 뒤인 **${samjae.startYear}~${samjae.endYear}년**이니 삼재 핑계는 당장 집어치우거라. 요즘 일이 꼬였다면 삼재 탓이 아니라 올해 **${thisYear ? `${thisYear.year}년 ${thisYear.ganjiKo}(${thisYear.stemTenGod}/${thisYear.branchTenGod})` : '세운'}**이 네 원국의 [${relationsText}] 자리를 건드렸기 때문이다!`,
            `올해 하반기를 지나 **${nextYear ? `${nextYear.year}년 ${nextYear.ganjiKo}` : '내년'}** 입춘부터 기류가 확 바뀌니, 지금은 남 탓·삼재 탓 말고 네 용신(**${yongsin}**) 방향부터 챙기거라!`,
          ].join('\n\n'),
      [
        `삼재 끝날 날만 달력에 동그라미 치고 앉아 있으면 시간만 버리는 법이다!`,
        `${samjae.isSamjaeNow ? `네 ${samjae.zodiac} 삼재는 **${samjae.endYear}년**이 마지막 고비이고 **${samjae.exitYear}년 입춘**에 완전히 막이 내린다.` : `올해 ${curYearNum}년은 애초에 네 삼재가 아니며, 다음 삼재는 **${samjae.startYear}년**에나 돌아온다.`}`,
        `진짜 중요한 건 삼재 간판이 아니라 네 **${currentDaeun ? `${currentDaeun.ganjiKo}(${currentDaeun.stemTenGod}/${currentDaeun.branchTenGod}) 대운` : '현재 대운'}**과 **${yongsin}** 용신 관리다. 큰 계약과 인간관계 정리만 차분히 넘기면 내년 봄부터는 숨통이 확 트일 것이렷다!`,
      ].join('\n\n'),
    ];
    return pickUnseenVariant(candidates, history);
  }

  // 2. 삼재 / 액운 / 안 좋은 일 / 힘들다 / 슬럼프
  if (/삼재|액운|안\s*좋|재수|꼬이|힘들|우울|지쳐|슬럼프|망했|악재|사고|구설/.test(q)) {
    const candidates = [
      [
        `쯧… 마음고생이 꽤 깊었구나. 네가 **${samjae.zodiac}(${pillars.year.branch.ko}년생)**이니 삼재부터 딱 짚어 주마 — 올해 ${curYearNum}년은 **${samjae.stageLabel}**${samjae.isSamjaeNow ? `(${samjae.startYear}~${samjae.endYear}년 삼재 기간)` : ' 구간으로, 사실 삼재 자체보다 세운의 충돌이 더 크게 작용하고 있다'}.`,
        `네 **${pillars.day.ganjiKo}일주(${structure.gyeokguk})** 원국에 올해 **${thisYear ? `${thisYear.year}년 ${thisYear.ganjiKo}(${thisYear.stemTenGod}/${thisYear.branchTenGod})` : '세운'}** 기운이 들어오면서 [${relationsText}]가 자극받아 예상치 못한 변수나 사람 스트레스가 연달아 터진 것이다.`,
        `이럴 때 억지로 판을 뒤집으려 들면 늪에 더 깊이 빠진다! 당분간은 **새 동업·큰 투자·감정적 단절** 세 가지만 딱 멈추고, 네 용신 기운인 **[${yongsin}]**으로 숨을 고르며 수비 모드로 버티는 게 최상의 개운법이렷다.`,
      ].join('\n\n'),
      [
        `안 좋은 일이 겹치니 세상이 다 네 편이 아닌 것 같지? 그래도 명리학적으로 보면 악재가 몰아치는 해는 낡은 껍질을 강제로 털어내는 시기이기도 하다.`,
        `지금 지나는 **${currentDaeun ? `${currentDaeun.startAge}~${currentDaeun.endAge}세 ${currentDaeun.ganjiKo} 대운` : '현재 대운'}**과 올해 **${thisYear ? `${thisYear.ganjiKo}` : '세운'}**이 맞물려 네 약점인 "${stemRoast.blindspot.slice(0, 48)}…" 부분을 정면으로 시험하고 있구나.`,
        `사람 때문에 속 썩는 일은 올해 안에 정리될 인연이 떨어져 나가는 과정이니 억지로 붙잡지 마라. 내 몸과 현금 흐름만 지켜내면 **${nextYear ? `${nextYear.year}년(${nextYear.ganjiKo})` : '내년'}**부터는 분명히 반등의 물길이 열린다!`,
      ].join('\n\n'),
    ];
    return pickUnseenVariant(candidates, history);
  }

  // 3. 이별 / 재회 / 전남친 / 전여친
  if (/이별|헤어|재회|전남친|전여친|연락|미련|차였|바람/.test(q)) {
    const candidates = [
      [
        `허어… 끊어진 인연의 끝자락을 아직도 손에 쥐고 피를 흘리고 있구나!`,
        `네 배우자궁 **일지 ${pillars.day.branch.ko}(${pillars.day.branchTenGod})**와 [${relationsText}] 구조를 보면, 너는 정이 깊으면서도 한 번 상처받으면 자존심 때문에 진심을 거꾸로 말하는 버릇이 있다. 지금 재회를 고민한다면 그 사람이 진짜 내 짝이어서인지, 아니면 진 것 같은 억울함과 외로움 때문인지부터 냉정히 가려야 한다!`,
        `올해 **${thisYear ? `${thisYear.year}년(${thisYear.ganjiKo})` : '세운'}**에는 억지로 붙잡은 인연은 같은 이유로 두 번 깨지기 쉬우니, 상대가 먼저 진정성 있게 다가오지 않는다면 깔끔하게 손 털고 네 용신(**${yongsin}**)에 맞는 새 인연을 맞는 게 백 배 낫다!`,
      ].join('\n\n'),
      [
        `지나간 인연에 미련을 두는 순간, 앞으로 들어올 귀인의 자리까지 네 손으로 막아버리는 꼴이 된다!`,
        `네 **${pillars.day.ganjiKo}일주**는 한 번 마음을 꺾고 돌아서면 회복하는 데 시간이 오래 걸리지만, 막상 끊어내고 나면 이전보다 훨씬 단단해지는 팔자다. 감정 소모만 반복하는 연락은 오늘부로 접고, 네 일과 일상을 먼저 세우거라!`,
      ].join('\n\n'),
    ];
    return pickUnseenVariant(candidates, history);
  }

  // 4. 연애 / 결혼 / 배우자 / 궁합
  if (/연애|결혼|남자|여자|이성|배우자|궁합|썸|사랑|애인|소개팅/.test(q)) {
    const candidates = [
      [
        `쯧… 결국 사람 인연과 연애 문제로 속이 시커멓게 타들어 가고 있었구나!`,
        `네 사주의 배우자궁인 **일지 ${pillars.day.branch.ko}(${pillars.day.branch.hanja} · ${pillars.day.branchTenGod})** 자리와 [${relationsText}] 흐름을 대조해 보면, 너는 처음엔 다 맞춰줄 것처럼 굴다가도 내 기준에 어긋나면 속으로 점수를 깎고 한순간에 문을 닫아버리는 버릇이 인연을 꼬이게 만든다.`,
        `특히 올해 **${thisYear ? `${thisYear.year}년(${thisYear.ganjiKo})` : '세운'}** 흐름에서는 외로움이나 오기로 급하게 잡은 인연은 독이 되기 쉬우니, 화려한 말발보다 감정 기복이 적고 네 용신 기운(**${yongsin}**)처럼 묵직하게 완충해 주는 사람을 골라야 평안하렷다!`,
      ].join('\n\n'),
      [
        `연애운이 안 풀리는 진짜 이유를 한 꺼풀 더 까발려 주마!`,
        `네 사주는 **${structure.strengthLabel}(${structure.supportScore}점)** 성향이라, 상대가 나보다 너무 약하면 금방 답답해하고 반대로 나만큼 기가 세면 자존심 싸움으로 번지기 쉽다. **${nextYear ? `${nextYear.year}년(${nextYear.ganjiKo})` : '내년'}** 인연운이 열릴 때는 '날 설레게 하는 사람'보다 '대화할 때 내 숨통이 트이는 사람'을 고르거라!`,
      ].join('\n\n'),
    ];
    return pickUnseenVariant(candidates, history);
  }

  // 5. 투자 / 주식 / 코인 / 부동산
  if (/투자|주식|코인|부동산|집|매매|청약|로또|복권|비트코인/.test(q)) {
    const candidates = [
      [
        `허어, 한 방에 판을 키울 투자처가 눈에 밟히는 모양이구나! 내 똑똑히 경고하마.`,
        `네 원국은 **${structure.gyeokguk} · ${structure.strengthLabel}** 구조에 ${tg.bigeop >= 2.2 ? '비겁(경쟁·군겁쟁재) 기운이 강해 남들 다 뛰어드는 테마주·코인·지인 추천 종목에 들어갔다간 고점에 물리기 십상이다!' : tg.jaeseong < 0.8 ? '재성 글자가 얇아 단타·레버리지로 흔들리면 멘탈부터 무너지는 구조다!' : '재물 감각은 있으나 확증편향으로 한 종목에 몰빵할 위험이 도사리고 있다!'}`,
        `올해 **${thisYear ? `${thisYear.year}년(${thisYear.ganjiKo} · ${thisYear.stemTenGod})` : '세운'}**에는 단기 급등 추격 매수를 딱 끊고, 문서가 확실한 우량 적립·현금 비중 확보처럼 네 용신(**${yongsin}**)에 맞는 느리고 단단한 자산만 쥐고 가거라!`,
      ].join('\n\n'),
      [
        `돈을 불리는 기술보다 **번 돈을 안 잃는 방어막**이 네 사주에선 열 배 중요하다!`,
        `지금 지나는 **${currentDaeun ? `${currentDaeun.ganjiKo} 대운` : '현재 대운'}**에서는 남의 수익 인증 보고 조급해져 들어간 돈은 반드시 수업료로 빠져나간다. 3년 이상 묶어둘 수 있는 여유 자금 외에는 절대 모험하지 마라!`,
      ].join('\n\n'),
    ];
    return pickUnseenVariant(candidates, history);
  }

  // 6. 직장 / 이직 / 사업 / 창업 / 돈 / 재물
  if (/돈|재물|부자|이직|취업|사업|직장|승진|퇴사|연봉|금전|창업|동업|직업/.test(q)) {
    const candidates = [
      [
        `허어, 돈줄과 밥줄, 움직여야 할 때가 궁금하단 말이렷다!`,
        `네 사주는 **${structure.gyeokguk} · ${structure.strengthLabel}(${structure.supportScore}점)** 구조라, ${tg.siksang >= 1.5 ? '남이 시키는 틀에 박힌 일만 하면 병이 나고 네 전문 기술과 기획력·언변으로 직접 성과를 만들어낼 때 재물복이 크게 터진다.' : '감정적으로 직장을 박차고 나오거나 무리하게 레버리지를 쓰기보다, 확실한 자격·문서·시스템 안에서 권한을 넓혀 갈 때 돈이 차곡차곡 쌓이는 그릇이다.'}`,
        `올해 **${thisYear ? `${thisYear.year}년 ${thisYear.ganjiKo}(${thisYear.stemTenGod}/${thisYear.branchTenGod})` : '세운'}**에는 성급하게 판을 다 엎는 묻지마 퇴사나 지인 동업은 금물이며, 이직·확장을 노린다면 철저히 계약 조건과 실익 문서를 먼저 손에 쥔 뒤 움직여야 뒤탈이 없다!`,
      ].join('\n\n'),
      [
        `밥줄과 재물운을 한 단계 더 깊이 짚어 주마!`,
        `네 **${pillars.day.ganjiKo}일주**는 체면이나 인간적 의리 때문에 손해 보는 거래를 거절 못 해서 돈이 새는 경우가 많다. 네 용신인 **[${yongsin}]** 기운처럼 정산과 역할을 계약서에 칼같이 박아 두고, 개인 브랜드나 전문 파이프라인을 하나씩 쌓아 올려야 큰돈이 네 금고에 머문다!`,
      ].join('\n\n'),
    ];
    return pickUnseenVariant(candidates, history);
  }

  // 7. 건강 / 몸 / 스트레스 / 병원
  if (/건강|몸|아파|아프|병|수술|스트레스|피곤|잠|불면|체력|다이어트/.test(q)) {
    const zeroElems = (['목', '화', '토', '금', '수'] as const).filter(
      (e) => structure.rawCharCounts[e] === 0
    );
    const weakElem = zeroElems[0] ?? structure.eokbuCandidates[0] ?? '수';
    const organMap: Record<string, string> = {
      목: '간·담·눈·근육 피로와 신경성 긴장',
      화: '심혈관·혈압·수면 리듬과 화병(가슴 답답함)',
      토: '위장·소화기·만성 피로와 식습관 불균형',
      금: '호흡기·기관지·피부와 면역력 저하',
      수: '신장·허리·하체 순환과 수면 부족으로 인한 기력 고갈',
    };
    const candidates = [
      [
        `쯧… 사주가 아무리 좋아도 몸뚱이가 무너지면 다 헛거란 말이다!`,
        `네 오행 분포(목${structure.rawCharCounts.목}·화${structure.rawCharCounts.화}·토${structure.rawCharCounts.토}·금${structure.rawCharCounts.금}·수${structure.rawCharCounts.수})를 보니 **[${weakElem}]** 기운 쪽 균형이 가장 취약해 **${organMap[weakElem]}** 증상이 스트레스를 받을 때 제일 먼저 신호를 보내는 체질이다.`,
        `올해 **${thisYear ? `${thisYear.year}년(${thisYear.ganjiKo})` : '세운'}**에는 밤늦게 스마트폰 붙잡고 머릿속 잡생각 굴리는 습관부터 끊어내거라. 정기 검진과 규칙적인 수면·유산소 운동이 그 어떤 보약보다 네 운기를 끌어올리는 특효약이렷다!`,
      ].join('\n\n'),
    ];
    return pickUnseenVariant(candidates, history);
  }

  // 8. 시험 / 합격 / 공부 / 자격증
  if (/시험|합격|공부|자격증|수능|공무원|면접|승급|학교/.test(q)) {
    const candidates = [
      [
        `합격운과 문서운을 물었구나! 네 원국의 **인성(학업·문서)**과 **관성(합격·명예)** 기운을 바로 짚어 주마.`,
        `${tg.inseong + tg.gwanseong >= 2.2 ? '원국에 문서와 명예의 뿌리가 살아 있어 꾸준히 정면 돌파하면 충분히 합격 도장을 찍을 그릇이다!' : '책상에 오래 앉아만 있는 벼락치기보다 기출 패턴을 분석하고 실전 감각을 반복하는 전략형 공부가 훨씬 잘 맞는 팔자다!'}`,
        `올해 **${thisYear ? `${thisYear.year}년(${thisYear.ganjiKo} · ${thisYear.stemTenGod})` : '세운'}**에는 주변 잡음과 비교 심리를 차단하고, 네 용신(**${yongsin}**)에 맞는 규칙적인 루틴으로 밀어붙이면 귀인의 도움과 문서운이 따를 것이렷다!`,
      ].join('\n\n'),
    ];
    return pickUnseenVariant(candidates, history);
  }

  // 9. 이사 / 이동 / 해외 / 여행
  if (/이사|이동|해외|이민|유학|여행|차|운전|집\s*옮/.test(q)) {
    const candidates = [
      [
        `자리를 옮길지 말지 역마의 기운이 꿈틀거리고 있구나!`,
        `네 **${pillars.day.ganjiKo}일주**와 [${relationsText}] 흐름을 보면, 한 곳에 오래 고여 답답할 때 환경 변화가 오히려 막힌 운을 뚫어 주는 약이 되기도 한다. 다만 올해 **${thisYear ? `${thisYear.year}년(${thisYear.ganjiKo})` : '세운'}**에는 충동적인 이동보다 계약서·생활 동선·자금 여력을 꼼꼼히 따진 계획된 이동이어야 복이 붙는다!`,
        `네 용신 기운인 **[${yongsin}]** 방향(채광·통풍·수맥 정리)을 우선으로 챙겨 자리를 잡거라.`,
      ].join('\n\n'),
    ];
    return pickUnseenVariant(candidates, history);
  }

  // 10. 가족 / 부모 / 자식 / 자녀
  if (/가족|부모|엄마|아빠|어머니|아버지|자식|자녀|아이|아들|딸|형제/.test(q)) {
    const candidates = [
      [
        `핏줄과 가족 문제는 사주에서도 가장 마음이 쓰이는 자리이지.`,
        `네 **년주(${pillars.year.ganjiKo} · 조상/부모궁)**와 **월주(${pillars.month.ganjiKo} · 사회/가정궁)**${pillars.hour ? `, 그리고 **시주(${pillars.hour.ganjiKo} · 자녀/말년궁)**` : ''}의 흐름을 보면, 네가 겉으로는 무뚝뚝하거나 강한 척해도 속으로는 가족 책임을 혼자 다 짊어지려다 지치는 성향이 강하다.`,
        `가까운 핏줄일수록 '내가 다 해결해야 한다'는 과한 책임감을 조금 내려놓고, 감정이 격해질 때 한 박자 쉬어 말할 때 집안 기운이 훨씬 평안해진다!`,
      ].join('\n\n'),
    ];
    return pickUnseenVariant(candidates, history);
  }

  // 11. 대운 / 전성기 / 내년 / 올해 운세 / 타이밍
  if (/대운|전성기|언제|올해|내년|운세|세운|말년|시기|타이밍/.test(q)) {
    const best = packet.daeunList.filter(
      (d) =>
        structure.eokbuCandidates.includes(d.stem.element) ||
        structure.eokbuCandidates.includes(d.branch.element)
    );
    const futureBest = best.filter(
      (d) => !currentDaeun || d.endAge >= currentDaeun.startAge
    );
    const targetBest = futureBest.length > 0 ? futureBest : best;
    const bestLabel =
      targetBest.length > 0
        ? targetBest.slice(0, 2).map((d) => `${d.startAge}~${d.endAge}세(${d.ganjiKo} 대운)`).join(', ')
        : packet.daeunList.slice(2, 4).map((d) => `${d.startAge}~${d.endAge}세(${d.ganjiKo} 대운)`).join(', ');

    const candidates = [
      [
        `허어… 네 인생의 큰 물줄기가 언제 트이는지 기어이 끝까지 짚어 보려 하는구나!`,
        `지금 네가 지나는 **${currentDaeun ? `${currentDaeun.startAge}~${currentDaeun.endAge}세 ${currentDaeun.ganjiKo}(${currentDaeun.stemTenGod}/${currentDaeun.branchTenGod}) 대운` : '현재 대운'}**은 내실과 무기를 벼리는 구간이고, 앞으로 사주의 억부용신(**${yongsin}**) 물길이 가장 힘차게 들어오는 핵심 승부처는 **${bestLabel}** 시기다!`,
        `당장 올해 **${thisYear ? `${thisYear.year}년(${thisYear.ganjiKo} · ${thisYear.stemTenGod})` : '세운'}** 운기가 네 원국을 자극하고 있으니, 운이 오기만 팔짱 끼고 기다리지 말고 올해 하반기부터 전문 자격과 현금 실탄을 미리 장전해 두거라.`,
      ].join('\n\n'),
      [
        `시기를 좀 더 좁혀서 **올해 vs 내년** 흐름만 딱 비교해 주마!`,
        `올해 **${thisYear ? `${thisYear.year}년 ${thisYear.ganjiKo}(${thisYear.stemTenGod}/${thisYear.branchTenGod})` : '올해'}**는 낡은 습관과 불필요한 인연을 정리하며 체질을 바꾸는 해이고, 이어지는 **${nextYear ? `${nextYear.year}년 ${nextYear.ganjiKo}(${nextYear.stemTenGod}/${nextYear.branchTenGod})` : '내년'}**은 올해 다져둔 기반 위에서 실질적인 문서·성과가 눈앞에 떨어지는 해다!`,
        `성급하게 오늘 다 이루려 하지 말고, 내년 상반기 결실을 목표로 지금 당장 실행할 한 가지에만 화력을 집중하거라!`,
      ].join('\n\n'),
    ];
    return pickUnseenVariant(candidates, history);
  }

  // 12. 개운법 / 어떻게 해야 / 조언 / 해결
  if (/어떻게|개운|방법|해결|조언|부적|팁|도움|살길/.test(q)) {
    const remedy = structure.eokbuCandidates
      .map((e) => ELEMENT_REMEDY_TIP[e])
      .filter(Boolean)
      .join(' / ');
    const candidates = [
      [
        `좋다! 막연한 위로 대신 당장 오늘부터 써먹을 **${pillars.day.ganjiKo}일주 맞춤 개운 처방**을 내려주마.`,
        `1. **용신([${yongsin}]) 보완 습관:** ${remedy || '규칙적인 생활 리듬과 현금 흐름 관리'}\n2. **감정 브레이크:** 화나거나 조급한 날에는 절대 큰 결정·결제·이별 통보를 하지 말고 사흘을 묵혀라.\n3. **관계 다이어트:** 내 에너지를 빨아먹는 인연과는 거리를 두고, 실력과 신뢰로 엮인 2~3명의 귀인에게 집중하거라.`,
        `운명은 가만히 앉아 점괘만 듣는다고 바뀌지 않는다 — 오늘 당장 위 세 가지 중 하나만 실천해도 흐름이 달라지기 시작한다!`,
      ].join('\n\n'),
    ];
    return pickUnseenVariant(candidates, history);
  }

  // 13. 성격 / 약점 / 팩폭
  if (/성격|약점|단점|멘탈|고집|문제|패줘|팩폭/.test(q)) {
    const candidates = [
      [
        `하하, 제 발로 회초리를 더 세게 쳐 달라고 들어오다니 배짱 한번 두둑하구나!`,
        `네 **${pillars.day.ganjiKo}(${pillars.day.ganjiHanja})일주**에서 제일 답 없는 급소는 바로 이것이다 — ${stemRoast.blindspot}`,
        `게다가 **${structure.strengthLabel}(${structure.supportScore}점)** 기운까지 겹쳐 있으니, 머릿속으로는 무엇이 정답인지 훤히 알면서도 막상 자존심이 건드려지면 오기와 감정으로 판을 흔들어 놓는 자기모순이 네 발목을 잡는다!`,
        `뼈에 새겨라: "${stemRoast.punch}" 오늘부터 이 버릇 하나만 꺾어도 네 인생 난이도가 절반으로 줄어들 것이다!`,
      ].join('\n\n'),
      [
        `아직 덜 맞았나 보구나? 네 사주에서 두 번째로 위험한 함정도 마저 까발려 주마!`,
        `네 **${structure.gyeokguk}** 구조는 추진력과 몰입력이 뛰어난 대신, 한 번 '내 방식이 맞다'고 꽂히면 주변의 좋은 충고마저 잔소리로 흘려듣는 고집이 있다. 올해 **${thisYear ? `${thisYear.year}년(${thisYear.ganjiKo})` : '세운'}**에는 '내가 틀릴 수도 있다'는 여백 한 스푼만 남겨도 큰 손실을 막을 수 있렷다!`,
      ].join('\n\n'),
    ];
    return pickUnseenVariant(candidates, history);
  }

  // 14. 일반 자유 질문 (중복 방지 3종 변주)
  const shortQ = q.slice(0, 38) + (q.length > 38 ? '…' : '');
  const fallbackCandidates = [
    [
      `허어, 네가 물은 "${shortQ}" 문제 말이지? 네 만세력 원국과 대운을 대조해 단칼에 일러주마!`,
      `네 **${pillars.day.ganjiKo}일주(${structure.gyeokguk} · ${structure.strengthLabel})** 구조와 현재 **${currentDaeun ? `${currentDaeun.ganjiKo}(${currentDaeun.stemTenGod}/${currentDaeun.branchTenGod}) 대운` : '운의 흐름'}**을 비추어 보면, 지금 조급하게 감정이나 체면으로 밀어붙이면 손해가 따르고 네 용신 오행인 **[${yongsin}]** 방향(철저한 실익 점검과 호흡 조절)으로 한 박자 늦춰 잡아야 승산이 확실히 선다.`,
      `특히 올해 **${thisYear ? `${thisYear.year}년(${thisYear.ganjiKo})` : '세운'}**에는 남의 말이나 허울 좋은 명분에 흔들리지 말고, 문서와 데이터로 확인된 길만 밟아 나가거라.`,
    ].join('\n\n'),
    [
      `"${shortQ}" — 결국 네 마음속에 이미 답이 반쯤 서 있는데, 확신이 부족해 신당 문을 두드린 거로구나!`,
      `네 원국의 [${relationsText}] 작용을 보면 고민이 길어질수록 오히려 본질을 놓치고 불안만 커지는 성향이 있다. **${thisYear ? `${thisYear.year}년(${thisYear.ganjiKo})` : '올해'}** 흐름에서는 100점짜리 완벽한 때를 기다리지 말고, 리스크가 통제되는 작은 한 걸음부터 먼저 시험해 보며 방향을 잡는 것이 현명하렷다!`,
    ].join('\n\n'),
    [
      `또 궁금한 게 생겼구나! "${shortQ}"에 대해서는 네 **용신([${yongsin}])** 기준으로 딱 잘라 말해 주마.`,
      `지금 지나는 **${currentDaeun ? `${currentDaeun.startAge}~${currentDaeun.endAge}세 ${currentDaeun.ganjiKo} 대운` : '현재 대운'}**은 겉화려함보다 실속과 내공을 쌓을 때 빛나는 구간이다. 남과 비교하며 조급해질수록 손해가 나니, 오직 내 페이스로 밀고 나가거라!`,
    ].join('\n\n'),
  ];
  return pickUnseenVariant(fallbackCandidates, history);
}
