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
  stem_2: require('../../assets/voices/stem_2_byeong.mp3'),
  stem_3: require('../../assets/voices/stem_3_jeong.mp3'),
  stem_4: require('../../assets/voices/stem_4_mu.mp3'),
  stem_5: require('../../assets/voices/stem_5_gi.mp3'),
  stem_6: require('../../assets/voices/stem_6_gyeong.mp3'),
  stem_7: require('../../assets/voices/stem_7_sin.mp3'),
  stem_8: require('../../assets/voices/stem_8_im.mp3'),
  stem_9: require('../../assets/voices/stem_9_gye.mp3'),
  react_0: require('../../assets/voices/react_0.mp3'),
  react_1: require('../../assets/voices/react_1.mp3'),
  react_2: require('../../assets/voices/react_2.mp3'),
};

let activePlayer: AudioPlayer | null = null;
let activeCleanup: (() => void) | null = null;
let reactRotateCounter = 0;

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

export async function stopHyunmukSpeech(): Promise<void> {
  if (activeCleanup) {
    try {
      activeCleanup();
    } catch {
      // 무시
    }
    activeCleanup = null;
  }
  try {
    if (activePlayer) {
      activePlayer.pause();
      activePlayer.remove();
      activePlayer = null;
    }
  } catch {
    activePlayer = null;
  }
  try {
    await Speech.stop();
  } catch {
    // 무시
  }
}

function playAudioSource(
  source: AudioSource,
  callbacks?: { onStart?: () => void; onDone?: () => void }
): Promise<boolean> {
  return new Promise((resolve) => {
    try {
      const player = createAudioPlayer(source, { updateInterval: 250 });
      activePlayer = player;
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
        if (activeCleanup === cleanupFn) {
          activeCleanup = null;
        }
        if (activePlayer === player) {
          try {
            player.pause();
            player.remove();
          } catch {
            // 무시
          }
          activePlayer = null;
        }
        callbacks?.onDone?.();
        resolve(ok);
      };

      const cleanupFn = () => finishCleanly(true);
      activeCleanup = cleanupFn;

      player.addListener('playbackStatusUpdate', (status) => {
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

      // 장문 오디오(37초 이상 오프닝·공수 포함)가 절대 중간에 끊기지 않도록 넉넉한 180초 안전 타임아웃 설정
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

/**
 * 실시간 Gemini 2.5 Neural TTS ('Charon' 중후한 남성 박수무당 성우 보이스) 호출
 */
async function tryLiveGeminiMaleShamanTts(
  cleanText: string,
  directGeminiKey: string | null,
  callbacks?: { onStart?: () => void; onDone?: () => void }
): Promise<boolean> {
  const key = (
    directGeminiKey ||
    process.env.EXPO_PUBLIC_GEMINI_API_KEY ||
    ''
  ).trim();
  if (!key) return false;

  const sliced = trimToSentenceBoundary(cleanText, 520);
  const prompt =
    '낮고 중후하며 서늘하고 날카로운 카리스마를 지닌 한국 남자 박수무당 성우 연기로, 기계음 없이 실제 신당에서 말하듯 다음 대사만 읽어라:\n' +
    sliced;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(
        key
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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

    if (!res.ok) return false;
    const json = await res.json();
    const b64 = json?.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!b64) return false;

    const wavBytes = wrapPcm24kMonoToWavBytes(base64ToUint8Array(b64));

    if (Platform.OS === 'web' && typeof Blob !== 'undefined' && typeof URL !== 'undefined') {
      const blob = new Blob([wavBytes.buffer as ArrayBuffer], { type: 'audio/wav' });
      const blobUrl = URL.createObjectURL(blob);
      return await playAudioSource(blobUrl, {
        onStart: callbacks?.onStart,
        onDone: () => {
          URL.revokeObjectURL(blobUrl);
          callbacks?.onDone?.();
        },
      });
    } else {
      const { File: ExpoFile, Paths } = await import('expo-file-system');
      const tmpFile = new ExpoFile(Paths.cache, `hyunmuk_tts_${Date.now()}.wav`);
      tmpFile.write(wavBytes);
      return await playAudioSource(tmpFile.uri, callbacks);
    }
  } catch {
    return false;
  }
}

/**
 * 기기에 '검증된 한국어 남성 신경망 음성(InJoon, Hyunsu, ko-kr-x-koc, ko-kr-x-kod)'이 있을 때만 재생
 * 여성 음성(Heami, SunHi, ism, kob)은 절대 선택하지 않음!
 */
async function tryVerifiedMaleSystemVoiceOnly(
  cleanText: string,
  callbacks?: { onStart?: () => void; onDone?: () => void }
): Promise<boolean> {
  try {
    const voices = await Speech.getAvailableVoicesAsync();
    const koVoices = voices.filter((v) =>
      (v.language || '').toLowerCase().startsWith('ko')
    );

    const malePatterns = /injoon|hyunsu|bongjin|gookmin|x-koc|x-kod|smg01|male/i;
    const femaleBlockPatterns = /heami|sunhi|x-ism|x-kob|yuna|sora|female|woman/i;

    const verifiedMale = koVoices.find(
      (v) =>
        malePatterns.test(`${v.identifier} ${v.name}`) &&
        !femaleBlockPatterns.test(`${v.identifier} ${v.name}`)
    );

    if (!verifiedMale) {
      return false; // 남성 음성이 없으면 여성 기계음(Heami 등)이 절대 나오지 않도록 차단!
    }

    const spokenSlice = trimToSentenceBoundary(cleanText, 550);

    return await new Promise((resolve) => {
      Speech.speak(spokenSlice, {
        language: 'ko-KR',
        voice: verifiedMale.identifier,
        pitch: 0.72,
        rate: 1.04,
        onStart: () => callbacks?.onStart?.(),
        onDone: () => {
          callbacks?.onDone?.();
          resolve(true);
        },
        onStopped: () => {
          callbacks?.onDone?.();
          resolve(true);
        },
        onError: () => {
          callbacks?.onDone?.();
          resolve(false);
        },
      });
    });
  } catch {
    return false;
  }
}

/**
 * 현묵 박수무당 음성 발화 통합 함수 (여성 기계음 원천 차단 보장!)
 * 1순위: 사전 녹음된 스튜디오 남성 박수무당 성우 파일 (0ms 즉시 재생)
 * 2순위: 실시간 Gemini 'Charon' 남성 박수무당 신경망 성우 합성
 * 3순위: 기기 내 검증된 남성 신경망 보이스 (InJoon / Hyunsu / Android Google Male koc·kod)
 * 4순위: 남성 OS 보이스가 없는 PC 브라우저(Heami만 있는 환경)에서는 내장된 중저음 박수무당 추임새 성우 클립 재생
 */
export async function speakHyunmukLine(
  text: string,
  options?: {
    clipId?: ShamanVoiceClipId;
    directGeminiKey?: string | null;
    onStart?: () => void;
    onDone?: () => void;
  }
): Promise<void> {
  await stopHyunmukSpeech();

  // 1순위: 매칭되는 스튜디오 녹음 클립이 있으면 즉시 재생 (웹·모바일 100% 남성 박수무당 성우!)
  if (options?.clipId && BUNDLED_VOICE_CLIPS[options.clipId]) {
    const played = await playAudioSource(BUNDLED_VOICE_CLIPS[options.clipId], {
      onStart: options.onStart,
      onDone: options.onDone,
    });
    if (played) return;
  }

  const clean = sanitizeTextForSpeech(text);
  if (!clean) {
    options?.onDone?.();
    return;
  }

  // 2순위: 실시간 Gemini 2.5 'Charon' 남성 성우 보이스 합성
  const liveOk = await tryLiveGeminiMaleShamanTts(clean, options?.directGeminiKey ?? null, {
    onStart: options?.onStart,
    onDone: options?.onDone,
  });
  if (liveOk) return;

  // 3순위: 검증된 한국어 남성 신경망 음성(Edge InJoon / Android Google Male 등)만 허용
  const sysMaleOk = await tryVerifiedMaleSystemVoiceOnly(clean, {
    onStart: options?.onStart,
    onDone: options?.onDone,
  });
  if (sysMaleOk) return;

  // 4순위: 여성 기계음(Heami)밖에 없는 PC Chrome 등에서는 내장된 중저음 박수무당 성우 공수 클립 재생!
  const reactClips: ShamanVoiceClipId[] = ['react_0', 'react_1', 'react_2'];
  const fallbackClip = reactClips[reactRotateCounter % reactClips.length];
  reactRotateCounter += 1;
  await playAudioSource(BUNDLED_VOICE_CLIPS[fallbackClip], {
    onStart: options?.onStart,
    onDone: options?.onDone,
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
 * 안드로이드 네이티브 녹음 파일(.m4a)을 Gemini 3 Flash 멀티모달 오디오 인식으로 한국어 텍스트 변환
 */
export async function transcribeNativeAudioUri(
  fileUri: string,
  directGeminiKey: string | null
): Promise<string> {
  const activeKey = (
    directGeminiKey ||
    process.env.EXPO_PUBLIC_GEMINI_API_KEY ||
    ''
  ).trim();

  if (!activeKey) {
    throw new Error('음성 인식을 위한 AI 키가 설정되지 않았습니다.');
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
