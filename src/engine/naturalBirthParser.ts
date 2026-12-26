import { BirthInput, CalendarType, Gender } from './sajuEngine';
import { PersonaId } from '../personas/personaTypes';
import { getDongjaCallerLabel } from '../personas/personaRegistry';

export interface DraftBirthState {
  name?: string;
  year?: number;
  month?: number;
  day?: number;
  calendarType?: CalendarType;
  isLeapMonth?: boolean;
  hour?: number;
  minute?: number;
  hourUnknown?: boolean;
  cityId?: string;
  cityLabel?: string;
  gender?: Gender;
  focusTopic?: string;
  roastIntensity?: 1 | 2 | 3;
}

export type BundledVoiceClipKey =
  | 'opening'
  | 'ask_date'
  | 'ask_calendar'
  | 'ask_time'
  | 'ask_gender_city'
  | 'ask_gender'
  | 'ask_city'
  | 'reset';

export interface NextQuestionStep {
  missingKey: 'birthDate' | 'calendarType' | 'birthTime' | 'genderAndCity' | 'gender' | 'city' | 'ready';
  voiceClipKey?: BundledVoiceClipKey;
  hyunmukLine: string;
  mood: 'idle' | 'sigh' | 'analyzing' | 'roast';
  quickChips: string[];
}

const CITY_KEYWORDS: { keywords: string[]; id: string; label: string }[] = [
  { keywords: ['서울', '강남', '강북', '송파', '마포', '영등포', '종로', '서초', '관악', '노원'], id: 'seoul', label: '서울' },
  { keywords: ['부산', '해운대', '서면', '동래', '남포'], id: 'busan', label: '부산' },
  { keywords: ['대구', '수성', '동성로', '달서'], id: 'daegu', label: '대구' },
  { keywords: ['인천', '부평', '송도', '계양', '청라'], id: 'incheon', label: '인천' },
  { keywords: ['광주'], id: 'gwangju', label: '광주' },
  { keywords: ['대전', '유성', '둔산'], id: 'daejeon', label: '대전' },
  { keywords: ['울산'], id: 'ulsan', label: '울산' },
  { keywords: ['세종'], id: 'sejong', label: '세종' },
  { keywords: ['수원', '성남', '분당', '판교', '고양', '일산', '용인', '부천', '안양', '안산', '화성', '동탄', '평택', '남양주', '의정부', '파주', '김포', '광명', '하남', '경기'], id: 'suwon', label: '경기' },
  { keywords: ['춘천', '원주', '영서', '강원'], id: 'chuncheon', label: '강원(춘천·원주)' },
  { keywords: ['강릉', '속초', '동해', '삼척', '양양'], id: 'gangneung', label: '강원(강릉·속초)' },
  { keywords: ['청주', '충주', '제천', '충북', '충청북도'], id: 'cheongju', label: '충북(청주)' },
  { keywords: ['천안', '아산', '서산', '당진', '논산', '홍성', '공주', '충남', '충청남도'], id: 'cheonan', label: '충남(천안)' },
  { keywords: ['전주', '익산', '군산', '정읍', '남원', '전북', '전라북도'], id: 'jeonju', label: '전북(전주)' },
  { keywords: ['목포', '무안', '나주', '해남', '전남', '전라남도'], id: 'mokpo', label: '전남(목포)' },
  { keywords: ['여수', '순천', '광양'], id: 'yeosu', label: '전남(여수·순천)' },
  { keywords: ['포항', '경주', '울진', '영덕'], id: 'pohang', label: '경북(포항·경주)' },
  { keywords: ['안동', '구미', '김천', '영주', '경산', '상주', '경북', '경상북도'], id: 'andong', label: '경북(안동·구미)' },
  { keywords: ['창원', '마산', '진해', '김해', '진주', '양산', '거제', '통영', '경남', '경상남도'], id: 'changwon', label: '경남(창원·김해)' },
  { keywords: ['제주', '서귀포'], id: 'jeju', label: '제주' },
];

const TRADITIONAL_SI_MAP: { pattern: RegExp; hour: number; minute: number }[] = [
  { pattern: /야자시/, hour: 23, minute: 30 },
  { pattern: /조자시/, hour: 0, minute: 30 },
  { pattern: /(?:^|[^가-힣])자시/, hour: 0, minute: 0 },
  { pattern: /축시/, hour: 2, minute: 0 },
  { pattern: /인시/, hour: 4, minute: 0 },
  { pattern: /묘시/, hour: 6, minute: 0 },
  { pattern: /진시/, hour: 8, minute: 0 },
  { pattern: /사시/, hour: 10, minute: 0 },
  { pattern: /오시/, hour: 12, minute: 0 },
  { pattern: /미시/, hour: 14, minute: 0 },
  { pattern: /신시/, hour: 16, minute: 0 },
  { pattern: /유시/, hour: 18, minute: 0 },
  { pattern: /술시/, hour: 20, minute: 0 },
  { pattern: /해시/, hour: 22, minute: 0 },
];

/**
 * 음성인식(STT)에서 자주 나오는 한글 수사("아홉시", "열두시", "구십사년", "오월", "십오일")를 아라비아 숫자로 전처리
 */
function normalizeSpokenKoreanNumbers(raw: string): string {
  let s = raw;

  // 고유어 시각 ("한 시" ~ "열두 시")
  const nativeHours: [RegExp, string][] = [
    [/열두\s*시/g, '12시'],
    [/열한\s*시/g, '11시'],
    [/열\s*시/g, '10시'],
    [/아홉\s*시/g, '9시'],
    [/여덟\s*시/g, '8시'],
    [/일곱\s*시/g, '7시'],
    [/여섯\s*시/g, '6시'],
    [/다섯\s*시/g, '5시'],
    [/네\s*시/g, '4시'],
    [/세\s*시/g, '3시'],
    [/두\s*시/g, '2시'],
    [/한\s*시/g, '1시'],
  ];
  for (const [re, rep] of nativeHours) {
    s = s.replace(re, rep);
  }

  // 한자어 숫자 변환 보조 (예: 구십오년 -> 95년, 이천이년 -> 2002년, 시월/십월 -> 10월, 유월 -> 6월)
  s = s.replace(/시월/g, '10월').replace(/유월/g, '6월');

  const sinoDigits: Record<string, number> = {
    영: 0, 공: 0, 일: 1, 이: 2, 삼: 3, 사: 4, 오: 5, 육: 6, 칠: 7, 팔: 8, 구: 9,
  };

  // 한자어 2자리~4자리 + (년|월|일|분) 변환
  s = s.replace(/([영공일이삼사오육칠팔구천백십]{1,6})\s*(년|월|일|분)/g, (full, numKor: string, unit: string) => {
    // "일일", "이일" 등 오탐 방지 체크
    let total = 0;
    let current = 0;
    for (const ch of numKor) {
      if (ch === '천') {
        total += (current || 1) * 1000;
        current = 0;
      } else if (ch === '백') {
        total += (current || 1) * 100;
        current = 0;
      } else if (ch === '십') {
        total += (current || 1) * 10;
        current = 0;
      } else if (sinoDigits[ch] !== undefined) {
        // 연속 기수 ("일구구오년", "구오년") 처리
        current = current * 10 + sinoDigits[ch];
      }
    }
    const val = total + current;
    if (val > 0) return `${val}${unit}`;
    return full;
  });

  return s;
}

function expandTwoDigitYear(y: number): number {
  if (y >= 100) return y;
  return y <= 26 ? 2000 + y : 1900 + y;
}

/**
 * 사용자의 자유 발화(채팅 또는 음성 텍스트)에서 출생 조건을 점진적으로 추출·병합
 */
export function mergeNaturalInputIntoDraft(
  prev: DraftBirthState,
  rawUtterance: string
): DraftBirthState {
  const next: DraftBirthState = { ...prev };
  const text = normalizeSpokenKoreanNumbers(rawUtterance.trim());

  // 1. 역법 (양력 / 음력 / 윤달)
  if (/윤달|윤\s*\d{1,2}\s*월/.test(text)) {
    next.calendarType = 'lunar';
    next.isLeapMonth = true;
  } else if (/음력/.test(text)) {
    next.calendarType = 'lunar';
    if (next.isLeapMonth === undefined) next.isLeapMonth = false;
  } else if (/양력/.test(text)) {
    next.calendarType = 'solar';
    next.isLeapMonth = false;
  } else if (/평달/.test(text)) {
    next.isLeapMonth = false;
  }

  // 2. 생년월일 추출
  // 패턴 A: 1995년 5월 15일 / 95년 윤5월 15일
  const korDateMatch = text.match(/(\d{2,4})\s*년\s*윤?\s*(\d{1,2})\s*월\s*(\d{1,2})\s*일?/);
  // 패턴 B: 1995.05.15 / 1995-05-15 / 95/05/15
  const dotDateMatch = text.match(/(?:^|\D)(\d{2,4})[.\-/](\d{1,2})[.\-/](\d{1,2})(?:\D|$)/);
  // 패턴 C: 8자리 19950515 또는 6자리 950515
  const eightDigitMatch = text.match(/(?:^|\D)((?:19|20)\d{2})(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])(?:\D|$)/);
  const sixDigitMatch = !eightDigitMatch
    ? text.match(/(?:^|\s)(\d{2})(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])(?:\s|[생일]|$)/)
    : null;

  if (korDateMatch) {
    next.year = expandTwoDigitYear(parseInt(korDateMatch[1], 10));
    next.month = parseInt(korDateMatch[2], 10);
    next.day = parseInt(korDateMatch[3], 10);
  } else if (dotDateMatch) {
    next.year = expandTwoDigitYear(parseInt(dotDateMatch[1], 10));
    next.month = parseInt(dotDateMatch[2], 10);
    next.day = parseInt(dotDateMatch[3], 10);
  } else if (eightDigitMatch) {
    next.year = parseInt(eightDigitMatch[1], 10);
    next.month = parseInt(eightDigitMatch[2], 10);
    next.day = parseInt(eightDigitMatch[3], 10);
  } else if (sixDigitMatch) {
    next.year = expandTwoDigitYear(parseInt(sixDigitMatch[1], 10));
    next.month = parseInt(sixDigitMatch[2], 10);
    next.day = parseInt(sixDigitMatch[3], 10);
  } else {
    // 연도만 먼저 말한 경우 + 월일 따로 말한 경우
    const yearOnly = text.match(/(\d{2,4})\s*년(?:\s*생)?/);
    if (yearOnly) {
      const y = expandTwoDigitYear(parseInt(yearOnly[1], 10));
      if (y >= 1901 && y <= 2099) next.year = y;
    }
    const mdOnly = text.match(/윤?\s*(\d{1,2})\s*월\s*(\d{1,2})\s*일/);
    if (mdOnly) {
      next.month = parseInt(mdOnly[1], 10);
      next.day = parseInt(mdOnly[2], 10);
    }
  }

  // 3. 출생시간 추출
  if (/시간\s*모름|시간은?\s*몰라|태어난\s*시간\s*모름|시주\s*모름|몇\s*시인지\s*몰|모르겠/.test(text) && (!next.hour && next.year !== undefined)) {
    next.hourUnknown = true;
  } else {
    let matchedSi = false;
    for (const si of TRADITIONAL_SI_MAP) {
      if (si.pattern.test(text)) {
        next.hour = si.hour;
        next.minute = si.minute;
        next.hourUnknown = false;
        matchedSi = true;
        break;
      }
    }

    if (!matchedSi) {
      if (/자정|밤\s*12\s*시/.test(text)) {
        next.hour = 0;
        next.minute = /반/.test(text) ? 30 : 0;
        next.hourUnknown = false;
      } else if (/정오|낮\s*12\s*시/.test(text)) {
        next.hour = 12;
        next.minute = /반/.test(text) ? 30 : 0;
        next.hourUnknown = false;
      } else {
        const timeMatch = text.match(
          /(새벽|아침|오전|낮|오후|저녁|밤)?\s*(\d{1,2})\s*시(?:\s*(?:(\d{1,2})\s*분|(반)))?/
        );
        const colonTimeMatch = !timeMatch ? text.match(/(?:^|\s)([01]?\d|2[0-3]):([0-5]\d)(?:\s|$)/) : null;

        if (timeMatch) {
          const period = timeMatch[1] || '';
          let h = parseInt(timeMatch[2], 10);
          const min = timeMatch[4] ? 30 : timeMatch[3] ? parseInt(timeMatch[3], 10) : 0;

          if (/오후|저녁|밤|낮/.test(period) && h >= 1 && h <= 11) {
            // 낮 1시~5시는 오후(+12), 낮 12시는 12시
            h += 12;
          } else if (/새벽|오전/.test(period) && h === 12) {
            h = 0;
          }
          if (h >= 0 && h <= 23 && min >= 0 && min <= 59) {
            next.hour = h;
            next.minute = min;
            next.hourUnknown = false;
          }
        } else if (colonTimeMatch) {
          next.hour = parseInt(colonTimeMatch[1], 10);
          next.minute = parseInt(colonTimeMatch[2], 10);
          next.hourUnknown = false;
        }
      }
    }
  }

  // 4. 성별 추출
  if (/남자|남성|남생|사내|건명|아들|총각|남(?:\s|$|,|\.)/.test(text)) {
    next.gender = 'male';
  } else if (/여자|여성|여생|여인|곤명|딸|처녀|여(?:\s|$|,|\.)/.test(text)) {
    next.gender = 'female';
  }

  // 5. 출생 도시 권역 추출
  for (const city of CITY_KEYWORDS) {
    if (city.keywords.some((kw) => text.includes(kw))) {
      next.cityId = city.id;
      next.cityLabel = city.label;
      break;
    }
  }

  // 6. 매운맛 수위 조절 키워드
  if (/살살|순한\s*맛|부드럽게|상처받/.test(text)) {
    next.roastIntensity = 1;
  } else if (/중간\s*맛|적당히/.test(text)) {
    next.roastIntensity = 2;
  } else if (/마라\s*맛|제일\s*맵게|세게|뼈\s*때려|패줘|조져/.test(text)) {
    next.roastIntensity = 3;
  }

  // 7. 궁금한 영역 키워드 감지
  if (/연애|결혼|짝|남친|여친|썸|이별|배우자|애인/.test(text)) {
    next.focusTopic = '연애·결혼과 반복되는 관계 패턴 집중 팩폭';
  } else if (/돈|재물|부자|투자|주식|사업|창업|매출/.test(text)) {
    next.focusTopic = '돈·재물 그릇과 사업·투자 성향 집중 팩폭';
  } else if (/이직|직장|취업|회사|승진|진로|적성|커리어/.test(text)) {
    next.focusTopic = '직장·이직·커리어 성공 전략과 실패 패턴 해부';
  } else if (/올해|내년|대운|신년|운세/.test(text)) {
    next.focusTopic = '현재 대운·세운과 향후 5년 승부처 집중 분석';
  }

  // 8. 이름 추출 ("내 이름은 김철수", "이름은 지민이야")
  const nameMatch = text.match(/이름은?\s*([가-힣]{2,4})(?:이야|입니다|야|이고|요|\s|$)/);
  if (nameMatch) {
    next.name = nameMatch[1];
  }

  return next;
}

/**
 * 현재까지 모인 DraftBirthState를 점검해 빠진 항목이 있으면 현묵 도사 캐릭터 대사 + 원터치 선택칩 반환
 */
export function evaluateNextInterviewStep(
  draft: DraftBirthState,
  personaId: PersonaId = 'hyunmuk'
): NextQuestionStep {
  const caller = getDongjaCallerLabel(draft.year, draft.gender);

  if (!draft.year || !draft.month || !draft.day) {
    return {
      missingKey: 'birthDate',
      voiceClipKey: 'ask_date',
      mood: 'sigh',
      hyunmukLine:
        personaId === 'seonnyeo'
          ? '먼저 태어나신 해와 달, 날을 편하게 들려주시겠어요? 생년월일을 알아야 사주 여덟 글자를 조용히 펼쳐 볼 수 있어요.'
          : personaId === 'dongja'
            ? '에이~ 몇 년 몇 월 며칠에 태어났는지 아직 안 알려줬잖아! 생일부터 얼른 말해 줘~ 그래야 일랑이가 방울 흔들어서 봐주지!'
            : '에구, 이 사람아. 태어난 해와 달, 날도 안 일러주고 무슨 천기를 보겠다는 게냐! 몇 년 몇 월 며칠에 세상에 나왔는지부터 똑바로 고하거라.',
      quickChips: [
        '95년 5월 15일 양력',
        '88년 8월 12일 양력',
        '65년 3월 20일 음력',
      ],
    };
  }

  if (!draft.calendarType) {
    return {
      missingKey: 'calendarType',
      voiceClipKey: 'ask_calendar',
      mood: 'sigh',
      hyunmukLine:
        personaId === 'seonnyeo'
          ? '방금 알려주신 생일이 양력인지, 음력(평달·윤달)인지 살짝만 확인해 주시겠어요? 그래야 절기가 어긋나지 않아요.'
          : personaId === 'dongja'
            ? `잠깐만! ${caller}, 방금 말한 생일이 양력이야, 음력이야? 윤달인지 평달인지까지 알려줘야 일랑이가 틀리지 않고 딱 맞춰주지롱!`
            : '잠깐 멈추거라. 방금 고한 그 생일이 양력이더냐, 음력이더냐? 윤달인지 평달인지까지 분명히 일러야 절기가 어긋나지 않는 법이다.',
      quickChips: ['양력이야', '음력 평달이야', '음력 윤달이야'],
    };
  }

  if (draft.hour === undefined && !draft.hourUnknown) {
    return {
      missingKey: 'birthTime',
      voiceClipKey: 'ask_time',
      mood: 'idle',
      hyunmukLine:
        personaId === 'seonnyeo'
          ? '태어나신 시각도 알고 계신가요? 몇 시 몇 분쯤인지 들려주시면 말년 흐름까지 더 세심히 살펴드릴 수 있어요. 모르시면 모른다고 하셔도 괜찮아요.'
          : personaId === 'dongja'
            ? `어? ${caller}, 몇 시에 태어났는지도 알려줘! 태어난 시간까지 알면 일랑이가 숨겨진 복까지 다 찾아줄 수 있거든~ 모르면 모른다고 해도 돼!`
            : '태어난 시(時)를 빼먹었구나. 몇 시 몇 분에 첫울음을 터뜨렸느냐? 시주 기둥을 세워야 네 말년 복록과 숨겨둔 속내까지 다 발라낸다. 정 모르면 모른다고 고하거라.',
      quickChips: ['오전 9시 30분', '오후 2시 30분', '밤 11시 20분', '태어난 시간은 몰라'],
    };
  }

  if (!draft.gender && !draft.cityId) {
    return {
      missingKey: 'genderAndCity',
      voiceClipKey: 'ask_gender_city',
      mood: 'sigh',
      hyunmukLine:
        personaId === 'seonnyeo'
          ? '거의 다 되었어요. 대운의 흐름과 태어난 곳의 태양시를 정확히 맞추려면 성별과 태어나신 지역을 알려주셔야 해요.'
          : personaId === 'dongja'
            ? '히히, 거의 다 왔다! 남자인지 여자인지랑 어느 동네에서 태어났는지만 마저 알려줘~ 그러면 바로 봐줄게!'
            : '거의 다 짚었다. 대운이 순으로 흐르는지 역으로 치는지 보려면 사내인지 여인인지 알아야 하고, 태어난 고을을 알아야 진짜 태양시를 잡는다. 어서 마저 일러라.',
      quickChips: ['서울 남자', '서울 여자', '경기 남자', '경기 여자', '부산 남자', '부산 여자'],
    };
  }

  if (!draft.gender) {
    return {
      missingKey: 'gender',
      voiceClipKey: 'ask_gender',
      mood: 'idle',
      hyunmukLine:
        personaId === 'seonnyeo'
          ? '대운이 흐르는 방향을 살피기 위해 남성이신지 여성이신지 알려주시겠어요?'
          : personaId === 'dongja'
            ? '남자인지 여자인지 알려줘야 오빠·언니인지 삼촌·이모인지 딱 맞춰서 불러주지롱! 말해 줘~'
            : '대운의 순역부터 갈라야 하니, 네가 사내인지 여인인지 마저 고하거라.',
      quickChips: ['남자', '여자'],
    };
  }

  if (!draft.cityId) {
    return {
      missingKey: 'city',
      voiceClipKey: 'ask_city',
      mood: 'idle',
      hyunmukLine:
        personaId === 'seonnyeo'
          ? '어느 지역에서 태어나셨나요? 지역마다 해 뜨는 시각이 조금씩 달라서 태어나신 곳을 알려주시면 더 정확해요.'
          : personaId === 'dongja'
            ? `${caller}, 어느 동네에서 태어났어? 서울이랑 부산은 해 뜨는 시간이 다르거든~ 태어난 곳만 콕 찍어줘!`
            : '어느 고을에서 태어났느냐? 서울과 부산만 해도 해 뜨는 시각이 다르니 태어난 지역을 똑바로 일러라.',
      quickChips: ['서울', '경기', '인천', '부산', '대구', '대전', '광주', '제주'],
    };
  }

  return {
    missingKey: 'ready',
    mood: 'analyzing',
    hyunmukLine:
      personaId === 'seonnyeo'
        ? '고맙습니다. 이제 당신의 사주 여덟 글자가 달빛 아래 고요히 펼쳐지고 있어요. 천천히 마음을 모아 살펴드릴게요.'
        : personaId === 'dongja'
          ? `우와~ 다 모았다! ${caller}, 일랑이가 황금 방울 딸랑딸랑 흔들어서 사주 다 들여다볼게! 잠깐만 기다려~`
          : '허어… 사주 여덟 글자가 눈앞에 쫙 펼쳐지는구나. 합죽선 접고 네 지장간 밑바닥까지 낱낱이 발라낼 터이니 귀 똑바로 열고 들어라!',
    quickChips: [],
  };
}

export function finalizeDraftToBirthInput(draft: DraftBirthState): BirthInput {
  return {
    name: draft.name || '',
    year: draft.year ?? 1995,
    month: draft.month ?? 5,
    day: draft.day ?? 15,
    calendarType: draft.calendarType ?? 'solar',
    isLeapMonth: draft.isLeapMonth ?? false,
    hour: draft.hour ?? 12,
    minute: draft.minute ?? 0,
    hourUnknown: draft.hourUnknown ?? false,
    cityId: draft.cityId ?? 'seoul',
    gender: draft.gender ?? 'male',
    jasiMode: 'yajasi_split',
    useTrueSolarTime: true,
    focusTopic: draft.focusTopic || '전반적인 인생 팩트폭격',
    roastIntensity: draft.roastIntensity ?? 3,
  };
}

export function formatDraftStatusBadge(draft: DraftBirthState): string {
  const parts: string[] = [];
  if (draft.year && draft.month && draft.day) {
    parts.push(`${draft.year}.${draft.month}.${draft.day}`);
  }
  if (draft.calendarType) {
    parts.push(
      draft.calendarType === 'solar' ? '양력' : draft.isLeapMonth ? '음력(윤달)' : '음력'
    );
  }
  if (draft.hourUnknown) {
    parts.push('시간미상');
  } else if (draft.hour !== undefined) {
    parts.push(`${String(draft.hour).padStart(2, '0')}:${String(draft.minute ?? 0).padStart(2, '0')}`);
  }
  if (draft.cityLabel) {
    parts.push(draft.cityLabel);
  }
  if (draft.gender) {
    parts.push(draft.gender === 'male' ? '남성' : '여성');
  }
  return parts.length > 0 ? parts.join(' · ') : '출생 정보 수집 중...';
}
