import { Platform } from 'react-native';
import { createAudioPlayer, AudioPlayer, AudioSource } from 'expo-audio';
import * as Speech from 'expo-speech';
import { PersonaId } from '../personas/personaTypes';

export type ShamanVoiceClipId =
  | 'opening'
  | 'ask_date'
  | 'ask_calendar'
  | 'ask_time'
  | 'ask_gender_city'
  | 'ask_gender'
  | 'ask_city'
  | 'reset'
  | 'stem_0'
  | 'stem_1'
  | 'stem_2'
  | 'stem_3'
  | 'stem_4'
  | 'stem_5'
  | 'stem_6'
  | 'stem_7'
  | 'stem_8'
  | 'stem_9'
  | 'topic_weakness'
  | 'topic_love'
  | 'topic_wealth'
  | 'topic_daeun'
  | 'topic_health'
  | 'daily_fortune'
  | 'alarm_confirm'
  | 'react_0'
  | 'react_1'
  | 'react_2';

// 전 구간 100% 동일한 단일 박수무당 성우(Charon 원본, 1.24배속 경쾌 마스터링, 프롬프트 혼입 0건 청취 검증 완료!)
const BUNDLED_VOICE_CLIPS: Record<ShamanVoiceClipId, AudioSource> = {
  opening: require('../../assets/voices/opening.wav'),
  ask_date: require('../../assets/voices/ask_date.wav'),
  ask_calendar: require('../../assets/voices/ask_calendar.wav'),
  ask_time: require('../../assets/voices/ask_time.wav'),
  ask_gender_city: require('../../assets/voices/ask_gender_city.wav'),
  ask_gender: require('../../assets/voices/ask_gender.wav'),
  ask_city: require('../../assets/voices/ask_city.wav'),
  reset: require('../../assets/voices/reset.wav'),
  stem_0: require('../../assets/voices/stem_0_gap.wav'),
  stem_1: require('../../assets/voices/stem_1_eul.wav'),
  stem_2: require('../../assets/voices/stem_common.wav'),
  stem_3: require('../../assets/voices/stem_common.wav'),
  stem_4: require('../../assets/voices/stem_4_mu.wav'),
  stem_5: require('../../assets/voices/stem_common.wav'),
  stem_6: require('../../assets/voices/stem_common.wav'),
  stem_7: require('../../assets/voices/stem_7_sin.wav'),
  stem_8: require('../../assets/voices/stem_common.wav'),
  stem_9: require('../../assets/voices/stem_common.wav'),
  topic_weakness: require('../../assets/voices/topic_weakness.wav'),
  topic_love: require('../../assets/voices/topic_love.wav'),
  topic_wealth: require('../../assets/voices/topic_wealth.wav'),
  topic_daeun: require('../../assets/voices/topic_daeun.wav'),
  topic_health: require('../../assets/voices/topic_daeun.wav'),
  daily_fortune: require('../../assets/voices/daily_fortune.wav'),
  alarm_confirm: require('../../assets/voices/alarm_confirm.wav'),
  react_0: require('../../assets/voices/react_0.wav'),
  react_1: require('../../assets/voices/topic_weakness.wav'),
  react_2: require('../../assets/voices/topic_daeun.wav'),
};

const SEONNYEO_OPENING = require('../../assets/voices/seonnyeo/opening.m4a');
const SEONNYEO_ASK_DATE = require('../../assets/voices/seonnyeo/ask_date.m4a');
const SEONNYEO_ASK_CAL = require('../../assets/voices/seonnyeo/ask_calendar.m4a');
const SEONNYEO_STEM = require('../../assets/voices/seonnyeo/stem_common.m4a');
const SEONNYEO_LOVE = require('../../assets/voices/seonnyeo/topic_love.m4a');
const SEONNYEO_WEALTH = require('../../assets/voices/seonnyeo/topic_wealth.m4a');
const SEONNYEO_DAEUN = require('../../assets/voices/seonnyeo/topic_daeun.m4a');
const SEONNYEO_DAILY = require('../../assets/voices/seonnyeo/daily_fortune.m4a');

const SEONNYEO_VOICE_CLIPS: Record<ShamanVoiceClipId, AudioSource> = {
  opening: SEONNYEO_OPENING,
  ask_date: SEONNYEO_ASK_DATE,
  ask_calendar: SEONNYEO_ASK_CAL,
  ask_time: SEONNYEO_ASK_DATE,
  ask_gender_city: SEONNYEO_ASK_DATE,
  ask_gender: SEONNYEO_ASK_DATE,
  ask_city: SEONNYEO_ASK_DATE,
  reset: SEONNYEO_OPENING,
  stem_0: SEONNYEO_STEM,
  stem_1: SEONNYEO_STEM,
  stem_2: SEONNYEO_STEM,
  stem_3: SEONNYEO_STEM,
  stem_4: SEONNYEO_STEM,
  stem_5: SEONNYEO_STEM,
  stem_6: SEONNYEO_STEM,
  stem_7: SEONNYEO_STEM,
  stem_8: SEONNYEO_STEM,
  stem_9: SEONNYEO_STEM,
  topic_weakness: SEONNYEO_DAEUN,
  topic_love: SEONNYEO_LOVE,
  topic_wealth: SEONNYEO_WEALTH,
  topic_daeun: SEONNYEO_DAEUN,
  topic_health: SEONNYEO_DAEUN,
  daily_fortune: SEONNYEO_DAILY,
  alarm_confirm: SEONNYEO_DAILY,
  react_0: SEONNYEO_DAEUN,
  react_1: SEONNYEO_LOVE,
  react_2: SEONNYEO_WEALTH,
};

const DONGJA_OPENING = require('../../assets/voices/dongja/opening.m4a');
const DONGJA_ASK_CAL = require('../../assets/voices/dongja/ask_calendar.m4a');
const DONGJA_ASK_TIME = require('../../assets/voices/dongja/ask_time.m4a');
const DONGJA_STEM = require('../../assets/voices/dongja/stem_common.m4a');
const DONGJA_LOVE = require('../../assets/voices/dongja/topic_love.m4a');
const DONGJA_DAEUN = require('../../assets/voices/dongja/topic_daeun.m4a');

const DONGJA_VOICE_CLIPS: Record<ShamanVoiceClipId, AudioSource> = {
  opening: DONGJA_OPENING,
  ask_date: DONGJA_OPENING,
  ask_calendar: DONGJA_ASK_CAL,
  ask_time: DONGJA_ASK_TIME,
  ask_gender_city: DONGJA_ASK_TIME,
  ask_gender: DONGJA_ASK_TIME,
  ask_city: DONGJA_ASK_TIME,
  reset: DONGJA_OPENING,
  stem_0: DONGJA_STEM,
  stem_1: DONGJA_STEM,
  stem_2: DONGJA_STEM,
  stem_3: DONGJA_STEM,
  stem_4: DONGJA_STEM,
  stem_5: DONGJA_STEM,
  stem_6: DONGJA_STEM,
  stem_7: DONGJA_STEM,
  stem_8: DONGJA_STEM,
  stem_9: DONGJA_STEM,
  topic_weakness: DONGJA_DAEUN,
  topic_love: DONGJA_LOVE,
  topic_wealth: DONGJA_DAEUN,
  topic_daeun: DONGJA_DAEUN,
  topic_health: DONGJA_DAEUN,
  daily_fortune: DONGJA_DAEUN,
  alarm_confirm: DONGJA_OPENING,
  react_0: DONGJA_DAEUN,
  react_1: DONGJA_LOVE,
  react_2: DONGJA_STEM,
};

const VOICE_CLIPS_BY_PERSONA: Record<PersonaId, Record<ShamanVoiceClipId, AudioSource>> = {
  hyunmuk: BUNDLED_VOICE_CLIPS,
  seonnyeo: SEONNYEO_VOICE_CLIPS,
  dongja: DONGJA_VOICE_CLIPS,
};

const allActivePlayers = new Set<AudioPlayer>();
const allCleanupFns = new Set<() => void>();

let currentSpeechSeq = 0;
let reactRotateCounter = 0;

export function sanitizeTextForSpeech(raw: string): string {
  return raw
    .replace(/\([一-龥A-Za-z0-9·\s/]+\)/g, '')
    .replace(/[#*>_`~]/g, '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/•/g, ', ')
    .replace(/\n{2,}/g, '. ')
    .replace(/\n/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function forceKillAllPlayers(): void {
  for (const fn of Array.from(allCleanupFns)) {
    try {
      fn();
    } catch {
      // 무시
    }
  }
  allCleanupFns.clear();

  for (const p of Array.from(allActivePlayers)) {
    try {
      p.volume = 0;
      p.pause();
      p.remove();
    } catch {
      // 무시
    }
  }
  allActivePlayers.clear();
}

export async function stopHyunmukSpeech(): Promise<void> {
  currentSpeechSeq += 1;
  forceKillAllPlayers();
  try {
    await Speech.stop();
  } catch {
    // 무시
  }
}

function playAudioSource(
  source: AudioSource,
  seq: number,
  callbacks?: { onStart?: () => void; onDone?: () => void }
): Promise<boolean> {
  if (seq !== currentSpeechSeq) {
    callbacks?.onDone?.();
    return Promise.resolve(false);
  }

  return new Promise((resolve) => {
    try {
      const player = createAudioPlayer(source, { updateInterval: 200 });
      allActivePlayers.add(player);

      if (seq !== currentSpeechSeq) {
        try {
          player.volume = 0;
          player.pause();
          player.remove();
        } catch {
          // 무시
        }
        allActivePlayers.delete(player);
        callbacks?.onDone?.();
        resolve(false);
        return;
      }

      let started = false;
      let finished = false;
      let safetyTimer: ReturnType<typeof setTimeout> | null = null;

      const finishCleanly = (ok: boolean) => {
        if (finished) return;
        finished = true;
        if (safetyTimer) {
          clearTimeout(safetyTimer);
          safetyTimer = null;
        }
        allCleanupFns.delete(cleanupFn);
        allActivePlayers.delete(player);
        try {
          player.volume = 0;
          player.pause();
          player.remove();
        } catch {
          // 무시
        }
        callbacks?.onDone?.();
        resolve(ok);
      };

      const cleanupFn = () => finishCleanly(false);
      allCleanupFns.add(cleanupFn);

      player.addListener('playbackStatusUpdate', (status) => {
        if (seq !== currentSpeechSeq) {
          finishCleanly(false);
          return;
        }
        if (status.playing && !started) {
          started = true;
          // 실제 재생 시작 → 시작 대기 타이머를 최대 길이 안전 타이머로 교체
          if (safetyTimer) clearTimeout(safetyTimer);
          safetyTimer = setTimeout(() => finishCleanly(true), 120000);
          callbacks?.onStart?.();
        }
        if (status.error) {
          finishCleanly(false);
        } else if (status.didJustFinish) {
          finishCleanly(true);
        }
      });

      // onStart는 위 리스너에서 status.playing 확인 후에만 호출 (가짜 '발화 중' 방지)
      player.play();

      // 오디오 포커스 실패 등으로 네이티브가 조용히 재생을 포기하면 상태 이벤트가 오지 않으므로 UI를 풀어준다
      safetyTimer = setTimeout(() => finishCleanly(false), 8000);
    } catch {
      callbacks?.onDone?.();
      resolve(false);
    }
  });
}

/**
 * 후속 질문 키워드에 맞춰 앱 내장(과금 0원 · 0ms 즉시 재생 · 오프닝 100% 동일 성우) 음원 자동 매칭
 */
export function pickFollowupShamanClip(contextText: string): ShamanVoiceClipId {
  const t = contextText || '';
  if (/연애|결혼|남자|여자|이성|배우자|궁합|이별|썸|사랑|애인/.test(t)) {
    return 'topic_love';
  }
  if (/돈|재물|부자|이직|취업|사업|직장|승진|투자|주식|코인|연봉|금전/.test(t)) {
    return 'topic_wealth';
  }
  if (/대운|전성기|언제|올해|내년|운세|세운|말년|시기|타이밍/.test(t)) {
    return 'topic_daeun';
  }
  if (/성격|약점|단점|멘탈|고집|문제|패줘|팩폭/.test(t)) {
    return 'topic_weakness';
  }
  if (/건강|몸|부모|가족|자식|친구|사람|인간관계/.test(t)) {
    return 'topic_health';
  }
  const reactClips: ShamanVoiceClipId[] = ['react_0', 'react_1', 'react_2'];
  const picked = reactClips[reactRotateCounter % reactClips.length];
  reactRotateCounter += 1;
  return picked;
}

/**
 * 현묵 박수무당 음성 발화 통합 함수
 * - 외부 TTS API 일절 미호출 (프롬프트 낭독 버그 0%, 다른 성우 혼입 0%, 개발자·사용자 유료 과금 0원, 대기시간 0ms!)
 * - 전 구간 오프닝과 100% 동일한 성우(1.24배속 마스터링) 오프라인 내장 음원 즉시 재생
 */
export async function speakHyunmukLine(
  text: string,
  options?: {
    clipId?: ShamanVoiceClipId;
    personaId?: PersonaId;
    directGeminiKey?: string | null;
    onLoading?: () => void;
    onStart?: () => void;
    onDone?: () => void;
  }
): Promise<void> {
  currentSpeechSeq += 1;
  const mySeq = currentSpeechSeq;
  forceKillAllPlayers();

  const personaId: PersonaId = options?.personaId ?? 'hyunmuk';
  const bank = VOICE_CLIPS_BY_PERSONA[personaId] ?? BUNDLED_VOICE_CLIPS;
  const targetClipId: ShamanVoiceClipId =
    options?.clipId && bank[options.clipId]
      ? options.clipId
      : pickFollowupShamanClip(text);

  await playAudioSource(bank[targetClipId], mySeq, {
    onStart: () => {
      if (mySeq === currentSpeechSeq) options?.onStart?.();
    },
    onDone: () => {
      if (mySeq === currentSpeechSeq) options?.onDone?.();
    },
  });
}

/**
 * 웹 브라우저 내장 무료 음성인식(Web Speech API) 지원 여부 확인 및 실행기
 */
export function isWebSpeechRecognitionSupported(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
  const w = window as unknown as Record<string, unknown>;
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export interface WebSpeechSession {
  stop: () => void;
}

export function startWebSpeechRecognition(handlers: {
  onInterim: (text: string) => void;
  onFinal: (text: string) => void;
  onError: (msg: string) => void;
  onEnd: () => void;
}): WebSpeechSession | null {
  if (!isWebSpeechRecognitionSupported()) return null;
  const w = window as unknown as Record<string, new () => {
    lang: string;
    interimResults: boolean;
    continuous: boolean;
    onresult: ((e: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
    onerror: ((e: { error?: string }) => void) | null;
    onend: (() => void) | null;
    start: () => void;
    stop: () => void;
  }>;

  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!Ctor) return null;

  const recognition = new Ctor();
  recognition.lang = 'ko-KR';
  recognition.interimResults = true;
  recognition.continuous = false;

  recognition.onresult = (event) => {
    let interimText = '';
    let finalText = '';
    for (let i = 0; i < event.results.length; i++) {
      const res = event.results[i];
      if (res.isFinal) {
        finalText += res[0].transcript;
      } else {
        interimText += res[0].transcript;
      }
    }
    if (interimText) handlers.onInterim(interimText);
    if (finalText) handlers.onFinal(finalText.trim());
  };

  recognition.onerror = (event) => {
    if (event?.error === 'not-allowed') {
      handlers.onError('마이크 권한이 차단되어 있습니다. 브라우저 주소창에서 마이크를 허용해 주세요.');
    } else if (event?.error !== 'aborted' && event?.error !== 'no-speech') {
      handlers.onError('음성을 명확히 인식하지 못했습니다. 다시 말씀해 주세요.');
    }
  };

  recognition.onend = () => {
    handlers.onEnd();
  };

  recognition.start();
  return {
    stop: () => {
      try {
        recognition.stop();
      } catch {
        // 무시
      }
    },
  };
}

/**
 * 사용자가 본인 개인 Gemini 키(BYOK)를 직접 입력한 경우에만 녹음 파일 변환 (개발자 키 내장 없음 · 과금 0원 보장)
 */
export async function transcribeNativeAudioUri(
  fileUri: string,
  directGeminiKey: string | null
): Promise<string> {
  const activeKey = (directGeminiKey || '').trim();

  if (!activeKey) {
    throw new Error('키보드 상단 마이크(🎤) 버튼을 누르면 무료 음성 입력이 가능합니다.');
  }

  const { File: ExpoFile } = await import('expo-file-system');
  const audioFile = new ExpoFile(fileUri);
  const base64Audio = await audioFile.base64();

  const models = ['gemini-3-flash-preview', 'gemini-3.1-flash-lite-preview'];
  for (const modelName of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(
        activeKey
      )}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                {
                  inlineData: {
                    mimeType: 'audio/mp4',
                    data: base64Audio,
                  },
                },
                {
                  text: '이 한국어 음성을 들리는 그대로 정확하게 받아적어라. 생년월일, 시간, 도시명, 질문이 있다면 숫자와 한글로 자연스럽게 적고, 부연 설명이나 따옴표 없이 오직 받아적은 문장만 출력해라.',
                },
              ],
            },
          ],
          generationConfig: { temperature: 0.1 },
        }),
      });

      if (!res.ok) continue;
      const json = await res.json();
      const transcript = json?.candidates?.[0]?.content?.parts
        ?.filter((p: { thought?: boolean }) => !p?.thought)
        ?.map((p: { text?: string }) => p.text || '')
        .join('')
        .trim();

      if (transcript) {
        return transcript;
      }
    } catch {
      // 다음 폴백 모델 시도
    }
  }

  throw new Error('음성을 인식하지 못했습니다. 조금 더 또렷하게 말씀해 주세요.');
}
