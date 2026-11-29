import { Platform } from 'react-native';
import * as Speech from 'expo-speech';

/**
 * TTS가 자연스러운 성우 연기처럼 읽도록 마크다운 기호·이모지·괄호 속 한자 제거
 */
export function sanitizeTextForSpeech(raw: string): string {
  return raw
    .replace(/\([一-龥A-Za-z0-9·\s/]+\)/g, '') // 괄호 안 한자/영문 병기 제거 (예: 현묵(玄墨) -> 현묵)
    .replace(/[#*>_`~]/g, '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '') // 이모지 제거
    .replace(/•/g, ', ')
    .replace(/\n{2,}/g, '. ')
    .replace(/\n/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export async function stopHyunmukSpeech(): Promise<void> {
  try {
    await Speech.stop();
  } catch {
    // 무시
  }
}

export async function speakHyunmukLine(
  text: string,
  callbacks?: { onStart?: () => void; onDone?: () => void }
): Promise<void> {
  const clean = sanitizeTextForSpeech(text);
  if (!clean) {
    callbacks?.onDone?.();
    return;
  }

  // 너무 긴 장문 감정서는 앞부분 핵심 요약(최대 320자)만 낭독하여 피로도 방지
  const spokenSlice =
    clean.length > 340 ? clean.slice(0, 340) + '... 자세한 내용은 아래 감정서를 직접 읽어 봐라.' : clean;

  await stopHyunmukSpeech();

  Speech.speak(spokenSlice, {
    language: 'ko-KR',
    pitch: 0.82, // 중저음의 차갑고 시크한 도사 톤
    rate: 1.03,
    onStart: () => callbacks?.onStart?.(),
    onDone: () => callbacks?.onDone?.(),
    onStopped: () => callbacks?.onDone?.(),
    onError: () => callbacks?.onDone?.(),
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
