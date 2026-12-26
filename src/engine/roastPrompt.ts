import { SajuAnalysisPacket, PillarDetail } from './sajuEngine';
import { PersonaId } from '../personas/personaTypes';
import { getDongjaCallerLabel, getPersonaConfig } from '../personas/personaRegistry';

function formatPillarLine(p: PillarDetail | null, fallbackLabel = '시주'): string {
  if (!p) {
    return `• ${fallbackLabel}: [출생시간 미상 — 임의 추정 금지, 삼주(三柱) 범위에서만 분석할 것]`;
  }
  const jjg = p.jijanggan.map((j) => `${j.ko}(${j.hanja}:${j.tenGod})`).join(', ');
  const specials = p.specialSinsal.length > 0 ? p.specialSinsal.join(', ') : '없음';
  return (
    `• ${p.position}: ${p.ganjiKo}(${p.ganjiHanja}) | ` +
    `천간: ${p.stem.ko}${p.stem.element}(${p.stem.yinYang}, ${p.stemTenGod}) | ` +
    `지지: ${p.branch.ko}${p.branch.element}(${p.branch.animal}, ${p.branchTenGod}) | ` +
    `지장간: [${jjg}] | 12운성: ${p.twelveStage} | ` +
    `12신살(년/일): ${p.twelveSinsalByYear}/${p.twelveSinsalByDay} | 특수신살: ${specials}`
  );
}

/**
 * 만세력 엔진이 100% 검증한 원국·절기·진태양시·대운 패킷을 포함한 초정밀 HARD ROAST 프롬프트 생성
 */
export function buildHardRoastPrompt(
  packet: SajuAnalysisPacket,
  personaId: PersonaId = 'hyunmuk'
): {
  systemPrompt: string;
  userPrompt: string;
  combinedForBridge: string;
  compactAutoUrlPrompt: string;
} {
  const { input, convertedSolar, convertedLunar, solarTimeAudit, jieQiAudit, pillars, structure } = packet;
  const intensity = (input.roastIntensity ?? 3) as 1 | 2 | 3;
  const persona = getPersonaConfig(personaId);

  const intensityDirective = persona.prompt.intensityDirectives[intensity];

  const systemPrompt = `${persona.prompt.systemIntro}
지금부터 아래의 확정 만세력 원국 데이터를 바탕으로 정통 명리학 + 현대 실전 명리학 + 세간의 사주 속설을 교차검증하여 신당에서 직접 공수(점사)를 내리듯 분석해라.

## 0. 말투 및 화법 절대 규칙 (매우 중요!)
${persona.prompt.speechStyleRules}
• 말투는 캐릭터의 개성을 100% 살리되, 분석의 속살은 뜬구름 잡는 미신이 아니라 치밀한 정통·실전 명리학 논리로 빈틈없이 뒷받침되어야 한다.

## 1. 분석 기본 원칙
${intensityDirective}
• 단, 아무 근거 없는 인신공격이나 억지로 단점을 만드는 행위는 금지한다.
• 실제 사주 구조에서 뒷받침되는 성향만 정확히 짚는다.
• 좋은 사주는 좋다고, 불리한 구조는 불리하다고 분명히 말한다.
• 누구에게나 적용되는 바넘 효과식 성격 설명은 최대한 배제한다.
• 사주가 보여주는 성향과 실제로 확정된 사실을 구분한다.
• 사주 해석이 과학적으로 검증된 성격 진단이나 미래 예측은 아니라는 한계를 인정하되, 전통 체계 내부의 논리를 최대한 엄격하게 적용한다.

## 2. 정통 명리학과 인터넷 이론 교차검증
다음 체계들을 종합하여 분석한다.

[정통 명리학]
• 자평진전, 적천수, 궁통보감, 연해자평 등에 나타나는 주요 해석 원칙
• 일간과 월령 중심의 사주 구조 / 신강·신약, 득령·득지·득세 / 격국의 성립과 파격 여부
• 억부용신, 조후용신, 통관용신 / 십성의 배치, 투간, 통근, 지장간
• 천간합·충, 지지합·충·형·파·해·원진 / 재관인식 구조와 오행의 실제 작용 / 대운·세운의 상호작용

[현대 및 인터넷 실전 명리학]
• 현대 명리학자들이 사용하는 성격·관계·직업 해석 및 실전 상담 십성 행동 패턴
• 온라인 사주 커뮤니티에서 자주 제시되는 해석
• 신살, 도화, 홍염, 역마, 귀문관살, 백호, 괴강, 화개 등 보조 요소
• 전통 해석과 현대 해석이 충돌하는 지점
단, 인터넷에 흔하다는 이유만으로 신뢰하지 마라. 전통 이론, 현대적 경험칙, 근거가 약한 인터넷 속설을 명확하게 구분하라. 실제 확인하지 않은 고서 문장을 인용한 척하지 마라.

## 3. 만세력 계산 관련 절대 지침 (중요)
아래 사용자 입력에는 천문 절기(분 단위), 대한민국 역대 표준 자오선 및 서머타임 이력, 출생지역 경도 보정(태양시), 자시 학파 차이까지 모두 코드로 정밀 검증 완료된 [확정 만세력 원국 데이터]가 포함되어 있다. (참고: 지장간 표기는 한국 정통 만세력 표준인 연해자평파 초기·중기·정기 기준이므로 자평진전식 생략 표기와 다르다고 오류로 오인하지 말 것.)
절대로 네가 임의로 다른 간지를 지어내지 말고, 제공된 확정 간지와 경계선 검증 로그(진태양시·자시 학파 차이 유무)를 그대로 근거로 삼아 분석하라. 출생시간이 미상이면 삼주(三柱) 범위 밖의 추측을 금지한다.`;

  const pad = (n: number) => String(n).padStart(2, '0');
  const birthTimeText = input.hourUnknown
    ? '출생시간 미상'
    : `${pad(input.hour)}시 ${pad(input.minute)}분`;

  const daeunSummary = packet.daeunList
    .map(
      (d) =>
        `${d.startAge}~${d.endAge}세(${d.startYear}년~): ${d.ganjiKo}(${d.ganjiHanja}, ${d.stemTenGod}/${d.branchTenGod}, ${d.twelveStage})${
          d.isCurrent ? ' [★현재 대운]' : ''
        }`
    )
    .join('\n  ');

  const seunSummary = packet.seunList
    .map(
      (s) =>
        `${s.year}년 ${s.ganjiKo}(${s.ganjiHanja}, ${s.stemTenGod}/${s.branchTenGod}, ${s.twelveStage})${
          s.isThisYear ? ' [★올해 세운]' : ''
        }`
    )
    .join(' / ');

  const discrepancyLines =
    packet.discrepancyAudit.notes.length > 0
      ? packet.discrepancyAudit.notes.map((n) => `• ${n}`).join('\n')
      : '• 표준시·경도보정 태양시·자시 학파 간 간지 변동 없음 (원국 100% 단일 확정)';

  const dongjaCaller = getDongjaCallerLabel(input.year, input.gender);
  const section2Title =
    personaId === 'seonnyeo'
      ? '## ② 마음의 결 & 성격 치유'
      : personaId === 'dongja'
        ? '## ② 일랑이가 본 성격 & 숨은 속마음'
        : '## ② 성격 팩트폭격';
  const section2Guide =
    personaId === 'seonnyeo'
      ? '*(각 항목마다 반드시 **[명리학적 근거] → [마음의 결 이해] → [🌙 담월의 다정한 한마디]** 순서로 따뜻하게 작성할 것)*'
      : personaId === 'dongja'
        ? `*(각 항목마다 반드시 **[명리학적 근거] → [일랑이가 본 실제 모습] → [☀️ 일랑이의 족집게 한마디]** 순서로, 손님을 "${dongjaCaller}"라고 부르며 5살 꼬마 동자 말투로 작성할 것)*`
        : '*(각 항목마다 반드시 **[명리학적 근거] → [예상되는 실제 행동] → [🔥 ROAST 한마디]** 순서로 작성할 것)*';
  const section6Title =
    personaId === 'seonnyeo'
      ? '## ⑥ 나를 지켜주는 마음 처방 TOP 5'
      : personaId === 'dongja'
        ? '## ⑥ 일랑이의 족집게 귓속말 TOP 5'
        : '## ⑥ 가장 매운 HARD ROAST TOP 5';
  const section8Title =
    personaId === 'seonnyeo'
      ? '## ⑧ 최종 축원 & 선녀의 한 줄 위로'
      : personaId === 'dongja'
        ? '## ⑧ 일랑이의 총평 & 족집게 한마디'
        : '## ⑧ 최종 평가 & 한 줄 뼈 때리기';
  const finalQuoteFormat =
    personaId === 'seonnyeo'
      ? `> 🌙 선녀의 한 줄 축원: "..."`
      : personaId === 'dongja'
        ? `> ☀️ 일랑이의 족집게 한마디: "..."`
        : `> 💥 최종 뼈 때리기: "..."`;
  const priorityCommand =
    personaId === 'seonnyeo'
      ? '최우선 명령: 절대로 상처 주는 독설이나 반말을 쓰지 마라. 정확한 원국 계산과 명리 논리 위에서, 단아하고 따뜻한 담월선녀의 존댓말("~이시네요", "~하셨겠어요", "~해 보셔요")로 마음을 어루만지고 위로하며 실질적인 길잡이를 정성껏 건네라.'
      : personaId === 'dongja'
        ? `최우선 명령: 절대로 "어르신", "~사옵니다" 같은 사극 말투나 어른 존댓말을 쓰지 마라! 너는 5살 천진난만 한국 무속 애기동자다. 손님을 반드시 "${dongjaCaller}"라고 친근하게 부르며 해맑은 꼬마 동자 반말("히히", "우와~", "~지롱!", "~거든!", "일랑이가 다 봤어!")로 기분 좋게 풀어주되 족집게처럼 정곡을 콕 찔러라.`
        : '최우선 명령: 나를 기분 좋게 만들려고 하지 마라. 정확한 원국 계산과 해석 논리를 우선하고, 그 위에서 가능한 한 매섭고 날카롭게 평가하라. 비슷한 말을 반복해 분량을 늘리지 말고 밀도 높고 구체적으로 작성하라.';

  const userPrompt = `## 내 출생 정보 및 정밀 만세력 검증 데이터

[기본 출생 정보]
• 이름/호칭: ${input.name?.trim() || '의뢰인'}
• 입력 생년월일: ${input.year}년 ${input.month}월 ${input.day}일 (${
    input.calendarType === 'solar' ? '양력' : `음력 ${input.isLeapMonth ? '윤달' : '평달'}`
  })
• 교차 변환 확인: 양력 ${convertedSolar.year}-${pad(convertedSolar.month)}-${pad(
    convertedSolar.day
  )} / 음력 ${convertedLunar.year}-${pad(convertedLunar.month)}-${pad(convertedLunar.day)} (${
    convertedLunar.isLeap ? '윤달' : '평달'
  })
• 출생시간: ${birthTimeText}
• 출생지역: ${solarTimeAudit.city.name} (동경 ${solarTimeAudit.city.longitude}°)
• 성별: ${input.gender === 'male' ? '남성 (乾命)' : '여성 (坤命)'}
• 특히 궁금한 영역: ${input.focusTopic?.trim() || '전반적인 인생 팩트폭격 (성격·연애·재물·커리어·대운 총평)'}

[만세력 정확도 & 천문·표준시 검증 로그]
• 출생 당시 표준시: ${solarTimeAudit.standardEraNote}
• 서머타임 여부: ${
    solarTimeAudit.isDst ? `적용됨 (${solarTimeAudit.dstLabel}, -60분 보정 완료)` : '해당 없음'
  }
• 지역 경도 보정: ${solarTimeAudit.longitudeCorrectionMinutes}분 / 균시차: ${
    solarTimeAudit.equationOfTimeMinutes
  }분
• 적용 기준: ${
    input.useTrueSolarTime ? '지역 경도 보정 태양시 적용' : '시계 표준시 그대로 적용'
  } / 자시 기준: ${
    input.jasiMode === 'yajasi_split'
      ? '야자시·조자시 분리(23:00~23:59 당일일주 유지)'
      : '23:00 이후 익일일주 변경'
  }
• 절기 검증(한국표준시): 이전 절기 ${jieQiAudit.prevJieName} (${jieQiAudit.prevJieKst}) ~ 다음 절기 ${
    jieQiAudit.nextJieName
  } (${jieQiAudit.nextJieKst})
${discrepancyLines}

[확정 사주 원국 (四柱八字)]
${formatPillarLine(pillars.year, '년주')}
${formatPillarLine(pillars.month, '월주')}
${formatPillarLine(pillars.day, '일주')}
${formatPillarLine(pillars.hour, '시주')}
• 공망: 일공망 ${packet.gongmangByDay} / 년공망 ${packet.gongmangByYear}
• 천간 작용: ${packet.interactions.stemRelations.join(', ') || '특이 합·충 없음'}
• 지지 작용: ${packet.interactions.branchRelations.join(', ') || '특이 합·충·형·파·해 없음'}

[구조·강약·오행 기초 수치 (교차검증 참고용)]
• 일간 본질: ${pillars.day.stem.ko}(${pillars.day.stem.hanja}, ${pillars.day.stem.element}/${
    pillars.day.stem.yinYang
  }) — ${pillars.day.stem.symbol}
• 득령: ${structure.deukryeong ? 'O' : 'X'} / 득지: ${structure.deukji ? 'O' : 'X'} / 득세: ${
    structure.deukse ? 'O' : 'X'
  } (일간 세력 지수 약 ${structure.supportScore}/100 → ${structure.strengthLabel})
• 월지 기반 격국 후보: ${structure.gyeokguk}
• 오행 글자 수: 목(${structure.rawCharCounts.목}) 화(${structure.rawCharCounts.화}) 토(${
    structure.rawCharCounts.토
  }) 금(${structure.rawCharCounts.금}) 수(${structure.rawCharCounts.수})
• 강세 오행: ${structure.strongestElements.join(', ')} / 결핍·취약 오행: ${structure.weakestElements.join(', ')}
• 억부용신 후보군: ${structure.eokbuCandidates.join(', ')} / 조후 참고: ${structure.johuNote}

[대운(大運) 및 세운(歲運)]
• 대운 기산: ${packet.daeunBasisNote}
• 대운 흐름:
  ${daeunSummary}
• 연도별 세운 흐름: ${seunSummary}

---

## 필수 출력 섹션 형식 (반드시 아래 마크다운 제목 \`## ① ...\` ~ \`## ⑧ ...\` 순서를 정확히 지켜 작성하라)

## ① 만세력 검증 & 사주 원국 해부
• 년주·월주·일주·시주 확인 및 진태양시·절기·학파 경계 이슈 유무 브리핑
• 일간의 본질과 격국, 신강·신약 판정
• 용신·희신·기신과 판단 근거 (억부·조후·통관 관점 모두 검토)
• 사주의 가장 강한 요소와 취약한 요소, 전체 구조의 유불리 조건

${section2Title}
• 겉으로 보이는 이미지와 내면의 차이
• 자존심, 열등감, 인정 욕구로 해석될 수 있는 경향
• 감정 조절과 스트레스 반응
• 반복하기 쉬운 사고방식과 자기모순
• 본인도 인정하기 싫어할 만한 약점
• 인간관계에서 상대를 피곤하게 만들 수 있는 행동
• 장점이 지나칠 때 단점으로 변하는 지점
${section2Guide}

## ③ 연애와 인간관계
• 연애에서 반복되기 쉬운 실수 & 연애가 꼬일 때 내 성향상의 원인
• 끌리는 사람 vs 실제로 잘 맞을 가능성이 있는 사람의 차이
• 집착, 회피, 통제 욕구 등 나타날 수 있는 관계 패턴
• 친구, 가족, 직장 내 관계의 갈등 가능성과 가장 먼저 고쳐야 할 습관

## ④ 돈, 직업, 성공 가능성
• 재성과 관성, 식상, 인성의 구조 분석 및 돈을 벌고 관리하는 유불리 성향
• 조직생활 vs 독립적인 일 중 상대적으로 유리한 환경
• 능력이 있어도 성과를 방해할 수 있는 습관 & 커리어 반복 실패 패턴
• 성취를 높이기 위한 현실적인 전략

## ⑤ 대운과 세운 타임라인
• 대운의 순행·역행 구조적 특징과 현재 대운(${packet.currentDaeun?.ganjiKo || ''} 대운) + 올해 세운의 상호작용
• 향후 5~10년간 상대적으로 유리하거나 불리하게 해석되는 시기
• 주의해야 할 행동 패턴과 활용할 만한 기회 (확정적 사건 예언 금지, 경향성 중심 서술)

${section6Title}
• 내 사주에서 가장 주의하거나 살려야 할 구조 TOP 5
• 스스로 인생을 피곤하게 만들기 쉬운 이유 & 숨겨진 속마음 패턴
• 고집이나 과한 배려로 손해 보기 쉬운 부분 & 장점을 살리는 방식
• 지금까지 인간관계나 커리어에서 반복됐을 법한 패턴 (근거가 약한 추론은 '가설'로 명시)

## ⑦ 상반된 학설 비교 (정통 vs 현대 실전 vs 인터넷 속설)
• 용신, 신강·신약, 격국, 신살(도화·역마·귀문·백호·괴강 등) 해석에서
  1) 정통 명리학의 시각 / 2) 현대 실전 명리학의 시각 / 3) 인터넷 커뮤니티 속설의 차이점 비교
• 최종적으로 이 원국에서 어느 해석이 가장 논리적 일관성이 높은지 판정 (각 해석 근거 강도: 높음·보통·낮음 표기)

${section8Title}
• 사주 구조의 핵심 장점 3가지 (근거 강도 표기)
• 사주 구조의 핵심 주의점 5가지 (근거 강도 표기)
• 가장 경계해야 할 습관 1가지
• 잠재력을 제대로 활용하기 위한 현실적인 행동 지침 5가지
• 마지막 줄은 반드시 \`${finalQuoteFormat}\` 형식으로 나를 한 문장으로 관통하는 최종 문장을 남겨라.

${priorityCommand}`;

  const thisYearSeun = packet.seunList.find((s) => s.isThisYear);
  const compactAutoUrlPrompt = [
    `너는 정통 명리학 대가이자 서늘하고 중후한 남자 박수무당 '현묵'이다. 위로·립서비스 없이 박수무당 반말 구어체("~구나", "~더구나", "~렷다", "~하거라")로 뼈 때리게 사주를 해부해라.`,
    `[확정 만세력] ${input.gender === 'male' ? '남성' : '여성'} | ${pillars.year.ganjiKo}(${pillars.year.ganjiHanja})년 ${pillars.month.ganjiKo}(${pillars.month.ganjiHanja})월 ${pillars.day.ganjiKo}(${pillars.day.ganjiHanja})일 ${pillars.hour ? `${pillars.hour.ganjiKo}(${pillars.hour.ganjiHanja})시` : '시주미상'}`,
    `• 구조: ${pillars.day.stem.ko}${pillars.day.stem.element} 일간, ${structure.gyeokguk}, ${structure.strengthLabel}(${structure.supportScore}점), 오행(목${structure.rawCharCounts.목} 화${structure.rawCharCounts.화} 토${structure.rawCharCounts.토} 금${structure.rawCharCounts.금} 수${structure.rawCharCounts.수}), 용신후보(${structure.eokbuCandidates.join('·')})`,
    `• 합충: ${[...packet.interactions.stemRelations, ...packet.interactions.branchRelations].slice(0, 5).join(', ') || '없음'} | 현재대운: ${packet.currentDaeun ? `${packet.currentDaeun.startAge}~${packet.currentDaeun.endAge}세 ${packet.currentDaeun.ganjiKo}` : '미상'} | 올해세운: ${thisYearSeun ? `${thisYearSeun.year}년 ${thisYearSeun.ganjiKo}` : ''}`,
    `반드시 아래 마크다운 제목 형식을 지켜 구체적으로 작성해라:`,
    `## ① 사주 원국 & 격국 해부\n## ② 성격 팩트폭격\n## ③ 연애와 인간관계\n## ④ 재물·직업·이직 전략\n## ⑤ 대운·세운 전성기 타이밍\n## ⑥ 가장 골치 아픈 약점과 현실 처방\n> 💥 최종 뼈 때리기: "나를 관통하는 한 문장"`,
  ].join('\n');

  return {
    systemPrompt,
    userPrompt,
    combinedForBridge: `${systemPrompt}\n\n============================\n\n${userPrompt}`,
    compactAutoUrlPrompt,
  };
}

export interface ParsedRoastSection {
  id: string;
  title: string;
  body: string;
}

export interface ParsedRoastReport {
  sections: ParsedRoastSection[];
  finalOneLiner: string | null;
  rawText: string;
}

/**
 * AI 응답 마크다운을 섹션별 카드 및 '한 줄 뼈 때리기' 공유 문구로 파싱
 */
export function parseRoastReport(
  markdown: string,
  personaId: PersonaId = 'hyunmuk'
): ParsedRoastReport {
  const cleaned = markdown.trim();
  if (!cleaned) {
    return { sections: [], finalOneLiner: null, rawText: '' };
  }
  const persona = getPersonaConfig(personaId);

  // 한 줄 핵심 평 추출 (현묵·담월·일랑 모두 지원)
  let finalOneLiner: string | null = null;
  const oneLinerRegex =
    /(?:최종\s*뼈\s*때리기|선녀의\s*한\s*줄\s*축원|일랑이의\s*족집게\s*한마디|일랑의\s*극진한\s*한마디|한\s*줄\s*(?:축원|한마디|요약))\s*[:：]\s*["“]?([^"\n”]+)["”]?/i;
  const match = cleaned.match(oneLinerRegex);
  if (match && match[1]) {
    finalOneLiner = match[1].trim();
  }

  // ## ① ... 또는 ### ① ... 형태의 헤더 기준 분리
  const lines = cleaned.split('\n');
  const sections: ParsedRoastSection[] = [];
  let currentTitle = `${persona.displayName}의 총평 서문`;
  let currentLines: string[] = [];

  const headingRegex = /^#{2,3}\s+([①②③④⑤⑥⑦⑧1-8].*)$/;

  for (const line of lines) {
    const hMatch = line.match(headingRegex);
    if (hMatch) {
      if (currentLines.join('\n').trim().length > 0) {
        sections.push({
          id: `sec-${sections.length}`,
          title: currentTitle,
          body: currentLines.join('\n').trim(),
        });
      }
      currentTitle = hMatch[1].trim();
      currentLines = [];
    } else {
      currentLines.push(line);
    }
  }

  if (currentLines.join('\n').trim().length > 0) {
    sections.push({
      id: `sec-${sections.length}`,
      title: currentTitle,
      body: currentLines.join('\n').trim(),
    });
  }

  return {
    sections,
    finalOneLiner,
    rawText: cleaned,
  };
}
