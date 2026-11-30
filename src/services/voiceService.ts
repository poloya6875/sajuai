import { Platform } from 'react-native';
import { createAudioPlayer, AudioPlayer, AudioSource } from 'expo-audio';
import * as Speech from 'expo-speech';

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
  | 'react_0'
  | 'react_1'
  | 'react_2';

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
  stem_2: require('../../assets/voices/stem_2_byeong.wav'),
  stem_3: require('../../assets/voices/stem_3_jeong.wav'),
  stem_4: require('../../assets/voices/stem_4_mu.wav'),
  stem_5: require('../../assets/voices/stem_5_gi.wav'),
  stem_6: require('../../assets/voices/stem_6_gyeong.wav'),
  stem_7: require('../../assets/voices/stem_7_sin.wav'),
  stem_8: require('../../assets/voices/stem_8_im.wav'),
  stem_9: require('../../assets/voices/stem_9_gye.wav'),
  topic_weakness: require('../../assets/voices/topic_weakness.wav'),
  topic_love: require('../../assets/voices/topic_love.wav'),
  topic_wealth: require('../../assets/voices/topic_wealth.wav'),
  topic_daeun: require('../../assets/voices/topic_daeun.wav'),
  topic_health: require('../../assets/voices/topic_health.wav'),
  react_0: require('../../assets/voices/react_0.wav'),
  react_1: require('../../assets/voices/react_1.wav'),
  react_2: require('../../assets/voices/react_2.wav'),
};

const allActivePlayers = new Set<AudioPlayer>();
const allCleanupFns = new Set<() => void>();
const ttsWavCache = new Map<string, Uint8Array>();

let currentSpeechSeq = 0;
let activeAbortController: AbortController | null = null;
let preferredModelIdx = 0;
let reactRotateCounter = 0;

function cacheGet(key: string): Uint8Array | undefined {
  return ttsWavCache.get(key);
}

function cacheSet(key: string, val: Uint8Array): void {
  if (ttsWavCache.size >= 24) {
    const oldestKey = ttsWavCache.keys().next().value;
    if (oldestKey) ttsWavCache.delete(oldestKey);
  }
  ttsWavCache.set(key, val);
}

function trimToSentenceBoundary(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  const sub = text.slice(0, maxChars);
  const lastEnd = Math.max(
    sub.lastIndexOf('. '),
    sub.lastIndexOf('! '),
    sub.lastIndexOf('? '),
    sub.lastIndexOf('다.'),
    sub.lastIndexOf('라!'),
    sub.lastIndexOf('나!')
  );
  if (lastEnd > maxChars * 0.45) {
    return sub.slice(0, lastEnd + 2).trim();
  }
  return sub.trim();
}

/**
 * 첫 문장(약 45~115자)을 먼저 떼어내어 2~3초 만에 즉시 발화를 시작하고,
 * 뒷부분은 첫 문장 재생 중에 백그라운드로 미리 합성해 끊김 없이 이어 붙임
 */
function splitForFastStart(cleanText: string): { first: string; rest: string } {
  const capped = trimToSentenceBoundary(cleanText, 380);
  if (capped.length <= 115) {
    return { first: capped, rest: '' };
  }

  const windowSlice = capped.slice(0, 120);
  const punctRegex = /[.!?]\s+/g;
  let splitIdx = -1;
  let match: RegExpExecArray | null;
  while ((match = punctRegex.exec(windowSlice)) !== null) {
    const endPos = match.index + 1;
    if (endPos >= 30) {
      splitIdx = endPos;
      break;
    }
  }

  if (splitIdx === -1) {
    const commaIdx = windowSlice.indexOf(', ', 40);
    splitIdx = commaIdx !== -1 ? commaIdx + 1 : 95;
  }

  return {
    first: capped.slice(0, splitIdx).trim(),
    rest: capped.slice(splitIdx).trim(),
  };
}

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

function forceKillAllPlayersAndRequests(): void {
  if (activeAbortController) {
    try {
      activeAbortController.abort();
    } catch {
      // 무시
    }
    activeAbortController = null;
  }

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
  forceKillAllPlayersAndRequests();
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
      const player = createAudioPlayer(source, { updateInterval: 250 });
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
          callbacks?.onStart?.();
        }
        if (status.error) {
          finishCleanly(false);
        } else if (status.didJustFinish) {
          finishCleanly(true);
        }
      });

      callbacks?.onStart?.();
      player.play();

      safetyTimer = setTimeout(() => {
        if (!finished) finishCleanly(true);
      }, 180000);
    } catch {
      callbacks?.onDone?.();
      resolve(false);
    }
  });
}

function base64ToUint8Array(b64: string): Uint8Array {
  if (typeof atob === 'function') {
    const bin = atob(b64);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return arr;
  }
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const clean = b64.replace(/[^A-Za-z0-9+/]/g, '');
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let p = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const c1 = chars.indexOf(clean[i]);
    const c2 = chars.indexOf(clean[i + 1]);
    const c3 = i + 2 < clean.length ? chars.indexOf(clean[i + 2]) : -1;
    const c4 = i + 3 < clean.length ? chars.indexOf(clean[i + 3]) : -1;
    out[p++] = (c1 << 2) | (c2 >> 4);
    if (c3 !== -1 && p < out.length) out[p++] = ((c2 & 15) << 4) | (c3 >> 2);
    if (c4 !== -1 && p < out.length) out[p++] = ((c3 & 3) << 6) | c4;
  }
  return out;
}

function wrapPcm24kMonoToWavBytes(pcmBytes: Uint8Array): Uint8Array {
  const sampleRate = 24000;
  const dataLen = pcmBytes.length;
  const wav = new Uint8Array(44 + dataLen);
  const view = new DataView(wav.buffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) wav[offset + i] = s.charCodeAt(i);
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataLen, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataLen, true);
  wav.set(pcmBytes, 44);
  return wav;
}

// 초저지연 모델(lite-tts)을 1순위로 배치하여 첫 문장 발화 대기 시간을 ~2.5초로 단축
const GEMINI_CHARON_TTS_MODELS = [
  'gemini-3.8-flash-lite-tts',
  'gemini-3.8-flash-tts',
  'gemini-3.1-flash-tts-preview',
  'gemini-2.5-flash-preview-tts',
  'gemini-2.5-pro-preview-tts',
];

function ensureWavBytes(rawBytes: Uint8Array): Uint8Array {
  if (
    rawBytes.length > 44 &&
    rawBytes[0] === 0x52 &&
    rawBytes[1] === 0x49 &&
    rawBytes[2] === 0x46 &&
    rawBytes[3] === 0x46
  ) {
    return rawBytes;
  }
  return wrapPcm24kMonoToWavBytes(rawBytes);
}

async function fetchCharonWavBytes(
  segmentText: string,
  key: string,
  signal: AbortSignal
): Promise<Uint8Array | null> {
  if (!segmentText || signal.aborted) return null;

  const cached = cacheGet(segmentText);
  if (cached) return cached;

  const prompt =
    '낮고 중후하며 서늘하고 날카로운 카리스마를 지닌 한국 남자 박수무당 성우 연기로, 기계음 없이 실제 신당에서 말하듯 다음 대사만 읽어라:\n' +
    segmentText;

  const totalModels = GEMINI_CHARON_TTS_MODELS.length;
  for (let offset = 0; offset < totalModels; offset++) {
    if (signal.aborted) return null;
    const modelIdx = (preferredModelIdx + offset) % totalModels;
    const modelName = GEMINI_CHARON_TTS_MODELS[modelIdx];

    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(
          key
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal,
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Charon' } },
              },
            },
          }),
        }
      );

      if (!res.ok) continue;
      const json = await res.json();
      const b64 = json?.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!b64) continue;

      preferredModelIdx = modelIdx;
      const wavBytes = ensureWavBytes(base64ToUint8Array(b64));
      cacheSet(segmentText, wavBytes);
      return wavBytes;
    } catch {
      if (signal.aborted) return null;
    }
  }
  return null;
}

async function playWavBytes(
  wavBytes: Uint8Array,
  seq: number,
  callbacks?: { onStart?: () => void; onDone?: () => void }
): Promise<boolean> {
  if (seq !== currentSpeechSeq) {
    callbacks?.onDone?.();
    return false;
  }

  if (Platform.OS === 'web' && typeof Blob !== 'undefined' && typeof URL !== 'undefined') {
    const blob = new Blob([wavBytes.buffer as ArrayBuffer], { type: 'audio/wav' });
    const blobUrl = URL.createObjectURL(blob);
    return await playAudioSource(blobUrl, seq, {
      onStart: callbacks?.onStart,
      onDone: () => {
        URL.revokeObjectURL(blobUrl);
        callbacks?.onDone?.();
      },
    });
  } else {
    const { File: ExpoFile, Paths } = await import('expo-file-system');
    const tmpFile = new ExpoFile(
      Paths.cache,
      `hyunmuk_tts_${seq}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}.wav`
    );
    tmpFile.write(wavBytes);
    return await playAudioSource(tmpFile.uri, seq, callbacks);
  }
}

/**
 * 후속 질문 키워드에 맞춰 앱 내장(과금 0원 · 0ms 즉시 재생) 박수무당 성우 음원을 자동 매칭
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
 * 사용자가 본인 개인 Gemini 키(BYOK)를 직접 입력한 경우에만 실시간 TTS 호출 (개발자 키 절대 미사용 · 개발자 과금 0원 보장)
 */
async function tryLiveGeminiMaleShamanTts(
  cleanText: string,
  directGeminiKey: string | null,
  seq: number,
  signal: AbortSignal,
  callbacks?: { onLoading?: () => void; onStart?: () => void; onDone?: () => void }
): Promise<boolean> {
  const key = (directGeminiKey || '').trim();
  if (!key || signal.aborted || seq !== currentSpeechSeq) return false;

  callbacks?.onLoading?.();

  const { first, rest } = splitForFastStart(cleanText);

  // 첫 문장과 뒷부분 합성을 동시에 병렬 요청 (첫 문장은 짧아서 약 2.5~3초 만에 먼저 도착!)
  const firstPromise = fetchCharonWavBytes(first, key, signal);
  const restPromise = rest ? fetchCharonWavBytes(rest, key, signal) : Promise.resolve(null);

  const firstWav = await firstPromise;
  if (!firstWav || signal.aborted || seq !== currentSpeechSeq) {
    return false;
  }

  if (!rest) {
    return await playWavBytes(firstWav, seq, {
      onStart: callbacks?.onStart,
      onDone: callbacks?.onDone,
    });
  }

  // 1단계: 첫 문장 즉시 재생 (사용자가 첫 문장을 듣는 7~10초 동안 뒷부분 합성이 이미 완료됨)
  let notifiedStart = false;
  const playedFirst = await playWavBytes(firstWav, seq, {
    onStart: () => {
      if (!notifiedStart) {
        notifiedStart = true;
        callbacks?.onStart?.();
      }
    },
  });

  if (!playedFirst || signal.aborted || seq !== currentSpeechSeq) {
    callbacks?.onDone?.();
    return playedFirst;
  }

  // 2단계: 이미 백그라운드에서 준비된 뒷부분을 끊김 없이 이어서 재생
  const restWav = await restPromise;
  if (!restWav || signal.aborted || seq !== currentSpeechSeq) {
    callbacks?.onDone?.();
    return true;
  }

  await playWavBytes(restWav, seq, {
    onStart: () => {
      if (!notifiedStart) {
        notifiedStart = true;
        callbacks?.onStart?.();
      }
    },
    onDone: callbacks?.onDone,
  });
  return true;
}

/**
 * 현묵 박수무당 음성 발화 통합 함수
 * - 단일 'Charon' 성우 100% 통일 & 중복 클릭 시 이전 네트워크 요청/오디오 즉시 강제 종료 (절대 음성 겹침 없음!)
 */
export async function speakHyunmukLine(
  text: string,
  options?: {
    clipId?: ShamanVoiceClipId;
    directGeminiKey?: string | null;
    onLoading?: () => void;
    onStart?: () => void;
    onDone?: () => void;
  }
): Promise<void> {
  // 새 발화 요청 즉시 시퀀스 번호 증가 및 진행 중인 모든 요청·플레이어 즉시 차단
  currentSpeechSeq += 1;
  const mySeq = currentSpeechSeq;
  forceKillAllPlayersAndRequests();

  const abortController = new AbortController();
  activeAbortController = abortController;

  // 1순위: 매칭되는 스튜디오 'Charon' 성우 클립이 있으면 0ms 즉시 재생
  if (options?.clipId && BUNDLED_VOICE_CLIPS[options.clipId]) {
    const played = await playAudioSource(BUNDLED_VOICE_CLIPS[options.clipId], mySeq, {
      onStart: options.onStart,
      onDone: options.onDone,
    });
    if (played || mySeq !== currentSpeechSeq) return;
  }

  const clean = sanitizeTextForSpeech(text);
  if (!clean) {
    if (mySeq === currentSpeechSeq) options?.onDone?.();
    return;
  }

  // 2순위: 실시간 Gemini 'Charon' 남성 성우 보이스 (첫 문장 초고속 선발화 + 뒷문장 병렬 프리페치 + 메모리 캐시)
  const liveOk = await tryLiveGeminiMaleShamanTts(
    clean,
    options?.directGeminiKey ?? null,
    mySeq,
    abortController.signal,
    {
      onLoading: () => {
        if (mySeq === currentSpeechSeq) options?.onLoading?.();
      },
      onStart: () => {
        if (mySeq === currentSpeechSeq) options?.onStart?.();
      },
      onDone: () => {
        if (mySeq === currentSpeechSeq) options?.onDone?.();
      },
    }
  );
  if (liveOk || mySeq !== currentSpeechSeq) return;

  // 기본(과금 0원 · 대기 0초): 질문 주제에 맞춘 내장 스튜디오 'Charon' 박수무당 성우 클립 즉시 재생
  const matchedClip = pickFollowupShamanClip(clean);
  await playAudioSource(BUNDLED_VOICE_CLIPS[matchedClip], mySeq, {
    onStart: () => {
      if (mySeq === currentSpeechSeq) options?.onStart?.();
    },
    onDone: () => {
      if (mySeq === currentSpeechSeq) options?.onDone?.();
    },
  });
}

/**
 * 웹 브라우저 내장 음성인식(Web Speech API) 지원 여부 확인 및 실행기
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
