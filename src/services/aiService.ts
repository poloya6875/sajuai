import { Platform, Linking } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as Crypto from 'expo-crypto';
import * as ExpoLinking from 'expo-linking';
import * as Clipboard from 'expo-clipboard';
import AsyncStorage from '@react-native-async-storage/async-storage';

WebBrowser.maybeCompleteAuthSession();

const STORAGE_KEYS = {
  OPENROUTER_TOKEN: '@sajuai_openrouter_token',
  PKCE_VERIFIER: '@sajuai_pkce_verifier',
  SELECTED_MODEL: '@sajuai_selected_model',
  DIRECT_GEMINI_KEY: '@sajuai_direct_gemini_key',
};

const ENV_DEFAULT_GEMINI_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY || '';

export const FREE_INSTANT_MODEL_ID = 'free/instant-auto';

export interface AiModelOption {
  id: string;
  provider: 'InstantFree' | 'Gemini' | 'Claude' | 'OpenAI' | 'Free';
  name: string;
  badge: string;
  desc: string;
}

export const CURATED_MODELS: AiModelOption[] = [
  {
    id: FREE_INSTANT_MODEL_ID,
    provider: 'InstantFree',
    name: 'Gemini 3 Flash 자동 엔진 (기본 · 로그인 없음)',
    badge: '기본 탑재 · 무료',
    desc: '심층 추론(Thinking)이 탑재된 최신 Gemini 3 Flash가 로그인 없이 즉시 사주를 해부합니다',
  },
  {
    id: 'anthropic/claude-sonnet-4',
    provider: 'Claude',
    name: 'Claude Sonnet 4',
    badge: '통합로그인 · 매운맛 장인',
    desc: '인간 심리를 후벼 파는 냉소적 문장력과 비유 표현 최강자 (OpenRouter 연결 시)',
  },
  {
    id: 'openai/gpt-4.1',
    provider: 'OpenAI',
    name: 'GPT-4.1',
    badge: '통합로그인 · 구조적 팩폭',
    desc: '논리 정연하고 빈틈없는 항목별 분석과 현실 처방에 강점 (OpenRouter 연결 시)',
  },
];

export interface ExternalBridgeTarget {
  id: string;
  name: string;
  subtitle: string;
  accentColor: string;
  url: string;
}

export const EXTERNAL_AI_BRIDGES: ExternalBridgeTarget[] = [
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    subtitle: '내 ChatGPT 로그인 계정으로 열기',
    accentColor: '#10A37F',
    url: 'https://chatgpt.com/',
  },
  {
    id: 'claude',
    name: 'Claude',
    subtitle: '내 Claude 로그인 계정으로 열기',
    accentColor: '#D97757',
    url: 'https://claude.ai/new',
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    subtitle: '내 구글 Gemini 계정으로 열기',
    accentColor: '#4F8EF7',
    url: 'https://gemini.google.com/app',
  },
  {
    id: 'perplexity',
    name: 'Perplexity',
    subtitle: '웹 출처 검색 + 교차검증 특화',
    accentColor: '#20B8CD',
    url: 'https://www.perplexity.ai/',
  },
  {
    id: 'wrtn',
    name: '뤼튼 (Wrtn)',
    subtitle: '한국어 무료 AI 계정으로 열기',
    accentColor: '#FF4F6E',
    url: 'https://wrtn.ai/',
  },
];

function toBase64Url(base64: string): string {
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function bytesToBase64Url(bytes: Uint8Array): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  let result = '';
  for (let i = 0; i < bytes.length; i++) {
    result += chars[bytes[i] % 64];
  }
  return result;
}

export async function getSavedAuthState(): Promise<{
  openRouterToken: string | null;
  directGeminiKey: string | null;
  selectedModel: string;
}> {
  const [openRouterToken, directGeminiKey, selectedModel] = await Promise.all([
    AsyncStorage.getItem(STORAGE_KEYS.OPENROUTER_TOKEN),
    AsyncStorage.getItem(STORAGE_KEYS.DIRECT_GEMINI_KEY),
    AsyncStorage.getItem(STORAGE_KEYS.SELECTED_MODEL),
  ]);
  return {
    openRouterToken,
    directGeminiKey,
    selectedModel: selectedModel || FREE_INSTANT_MODEL_ID,
  };
}

export async function saveSelectedModel(modelId: string): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.SELECTED_MODEL, modelId);
}

export async function saveDirectGeminiKey(key: string): Promise<void> {
  if (!key.trim()) {
    await AsyncStorage.removeItem(STORAGE_KEYS.DIRECT_GEMINI_KEY);
  } else {
    await AsyncStorage.setItem(STORAGE_KEYS.DIRECT_GEMINI_KEY, key.trim());
  }
}

export async function logoutOpenRouter(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEYS.OPENROUTER_TOKEN);
  await AsyncStorage.removeItem(STORAGE_KEYS.PKCE_VERIFIER);
}

async function exchangeOpenRouterCode(code: string, codeVerifier: string): Promise<string> {
  const res = await fetch('https://openrouter.ai/api/v1/auth/keys', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      code,
      code_verifier: codeVerifier,
      code_challenge_method: 'S256',
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`인증 토큰 교환 실패 (${res.status}): ${errText}`);
  }

  const data = await res.json();
  if (!data?.key) {
    throw new Error('응답에서 인증 키를 찾을 수 없습니다.');
  }
  await AsyncStorage.setItem(STORAGE_KEYS.OPENROUTER_TOKEN, data.key);
  await AsyncStorage.removeItem(STORAGE_KEYS.PKCE_VERIFIER);
  return data.key;
}

export async function checkPendingWebOAuthCallback(): Promise<string | null> {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const code = params.get('code');
  if (!code) return null;

  const verifier = await AsyncStorage.getItem(STORAGE_KEYS.PKCE_VERIFIER);
  if (!verifier) return null;

  const cleanUrl = `${window.location.origin}${window.location.pathname}`;
  window.history.replaceState({}, document.title, cleanUrl);

  return await exchangeOpenRouterCode(code, verifier);
}

export async function signInWithOpenRouterOAuth(): Promise<string | null> {
  const randomBytes = await Crypto.getRandomBytesAsync(48);
  const codeVerifier = bytesToBase64Url(randomBytes);
  await AsyncStorage.setItem(STORAGE_KEYS.PKCE_VERIFIER, codeVerifier);

  const rawChallenge = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    codeVerifier,
    { encoding: Crypto.CryptoEncoding.BASE64 }
  );
  const codeChallenge = toBase64Url(rawChallenge);

  const callbackUrl =
    Platform.OS === 'web' && typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : ExpoLinking.createURL('oauth-callback');

  const authUrl =
    `https://openrouter.ai/auth?callback_url=${encodeURIComponent(callbackUrl)}` +
    `&code_challenge=${encodeURIComponent(codeChallenge)}&code_challenge_method=S256`;

  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.location.href = authUrl;
    return null;
  }

  const result = await WebBrowser.openAuthSessionAsync(authUrl, callbackUrl);
  if (result.type === 'success' && result.url) {
    const parsed = ExpoLinking.parse(result.url);
    const code = typeof parsed.queryParams?.code === 'string' ? parsed.queryParams.code : null;
    if (code) {
      return await exchangeOpenRouterCode(code, codeVerifier);
    }
  }
  return null;
}

export async function launchExternalAiBridge(
  target: ExternalBridgeTarget,
  combinedPrompt: string
): Promise<void> {
  await Clipboard.setStringAsync(combinedPrompt);
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') {
      window.open(target.url, '_blank', 'noopener,noreferrer');
    }
  } else {
    try {
      await WebBrowser.openBrowserAsync(target.url);
    } catch {
      await Linking.openURL(target.url);
    }
  }
}

/**
 * 단일 Gemini 모델 호출 (웹에서는 실시간 SSE 스트리밍, 모바일/폴백에서는 일반 JSON 호출)
 */
async function callGeminiModelWithStream(
  geminiKey: string,
  geminiModelName: string,
  systemPrompt: string,
  userPrompt: string,
  onStreamUpdate?: (partialText: string) => void
): Promise<string> {
  const payload = {
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
    generationConfig: { temperature: 0.72 },
  };

  if (Platform.OS === 'web' && typeof ReadableStream !== 'undefined' && onStreamUpdate) {
    const sseUrl =
      `https://generativelanguage.googleapis.com/v1beta/models/${geminiModelName}:streamGenerateContent` +
      `?alt=sse&key=${encodeURIComponent(geminiKey)}`;

    const sseRes = await fetch(sseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!sseRes.ok) {
      const errBody = await sseRes.text();
      throw new Error(`Gemini (${geminiModelName}) ${sseRes.status}: ${errBody.slice(0, 180)}`);
    }

    if (sseRes.body) {
      const reader = sseRes.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let accumulated = '';
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const rawLine of lines) {
          const trimmed = rawLine.trim();
          if (!trimmed.startsWith('data:')) continue;
          const dataStr = trimmed.slice(5).trim();
          if (!dataStr || dataStr === '[DONE]') continue;
          try {
            const parsed = JSON.parse(dataStr);
            const parts = parsed?.candidates?.[0]?.content?.parts;
            if (Array.isArray(parts)) {
              for (const part of parts) {
                if (typeof part?.text === 'string' && !part?.thought) {
                  accumulated += part.text;
                }
              }
              if (accumulated.length > 0) {
                onStreamUpdate(accumulated);
              }
            }
          } catch {
            // 청크 경계 파싱 스킵
          }
        }
      }

      if (accumulated.trim().length > 40) {
        return accumulated;
      }
    }
  }

  // 안드로이드 네이티브 또는 스트리밍 미지원 환경 JSON 호출
  const stdUrl =
    `https://generativelanguage.googleapis.com/v1beta/models/${geminiModelName}:generateContent` +
    `?key=${encodeURIComponent(geminiKey)}`;
  const response = await fetch(stdUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errBody = await response.text();
    throw new Error(`Gemini (${geminiModelName}) ${response.status}: ${errBody.slice(0, 180)}`);
  }

  const json = await response.json();
  const text = json?.candidates?.[0]?.content?.parts
    ?.filter((p: { thought?: boolean }) => !p?.thought)
    ?.map((p: { text?: string }) => p.text || '')
    .join('');

  if (!text) {
    throw new Error('Gemini 응답 본문이 비어 있습니다.');
  }
  if (onStreamUpdate) {
    onStreamUpdate(text);
  }
  return text;
}

/**
 * Gemini 키 한도 초과 시 최후 안전망 무료 AI 엔드포인트
 */
async function callBackupZeroLoginEndpoint(
  systemPrompt: string,
  userPrompt: string,
  onStreamUpdate?: (partialText: string) => void
): Promise<string> {
  const response = await fetch('https://text.pollinations.ai/openai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'openai-fast',
      temperature: 0.7,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`AI 서버 혼잡 (${response.status}). 잠시 후 다시 시도해 주세요.`);
  }
  const json = await response.json();
  const content = json?.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error('응답이 비어 있습니다.');
  }
  if (onStreamUpdate) {
    onStreamUpdate(content);
  }
  return content;
}

/**
 * 3중 무중단 AI 호출 엔진:
 * 1순위: Gemini 3 Flash (내장 키 또는 사용자 키 — 심층 추론 & 초고속 스트리밍)
 * 2순위: Gemini 3.1 Flash Lite (일시적 트래픽 스파이크 시 즉시 자동 전환)
 * 3순위: 무인증 백업 추론 서버 (일일 할당량 소진 시에도 서비스 무중단 보장)
 */
export async function generateHardRoastAnalysis(params: {
  systemPrompt: string;
  userPrompt: string;
  modelId: string;
  openRouterToken: string | null;
  directGeminiKey: string | null;
  onStreamUpdate?: (partialText: string) => void;
}): Promise<string> {
  const {
    systemPrompt,
    userPrompt,
    modelId,
    openRouterToken,
    directGeminiKey,
    onStreamUpdate,
  } = params;

  // OpenRouter 로그인 후 Claude / GPT 모델을 명시적으로 선택한 경우
  if (openRouterToken && modelId !== FREE_INSTANT_MODEL_ID) {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${openRouterToken}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://poloya6875.github.io/sajuai/',
        'X-Title': 'HyunMuk Saju Hard Roast',
      },
      body: JSON.stringify({
        model: modelId,
        temperature: 0.72,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });

    if (!response.ok) {
      const errBody = await response.text();
      throw new Error(`OpenRouter 응답 오류 (${response.status}): ${errBody.slice(0, 200)}`);
    }

    const json = await response.json();
    const content = json?.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error('AI 응답 본문이 비어 있습니다.');
    }
    return content;
  }

  // 기본 모드: 사용자 지정 Gemini 키 우선, 없으면 앱 내장 Gemini 키 자동 사용!
  const activeGeminiKey = (directGeminiKey || ENV_DEFAULT_GEMINI_KEY).trim();

  if (activeGeminiKey) {
    const geminiFallbackChain = ['gemini-3-flash-preview', 'gemini-3.1-flash-lite-preview'];
    for (const modelName of geminiFallbackChain) {
      try {
        return await callGeminiModelWithStream(
          activeGeminiKey,
          modelName,
          systemPrompt,
          userPrompt,
          onStreamUpdate
        );
      } catch (err) {
        console.warn(`[Gemini Fallback] ${modelName} 호출 전환:`, err);
      }
    }
  }

  // 모든 Gemini 모델이 일시 한도 초과일 때 최후 백업 엔드포인트로 자동 연결
  return await callBackupZeroLoginEndpoint(systemPrompt, userPrompt, onStreamUpdate);
}
