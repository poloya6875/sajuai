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
    name: '기본 무료 AI (무로그인 즉시 실행)',
    badge: '로그인 불필요 · 무료',
    desc: '어르신도 버튼 한 번으로 로그인·키 입력 없이 즉시 사주 풀이를 받아보는 기본 엔진',
  },
  {
    id: 'google/gemini-2.5-flash',
    provider: 'Gemini',
    name: 'Gemini 2.5 Flash',
    badge: '통합로그인 · 초고속',
    desc: '한국어 명리학 교차검증과 장문 팩폭 속도·가성비 최고 밸런스',
  },
  {
    id: 'google/gemini-2.5-pro',
    provider: 'Gemini',
    name: 'Gemini 2.5 Pro',
    badge: '통합로그인 · 최상위',
    desc: '복잡한 격국·용신 학파 비교와 심리 해부에 특화된 플래그십',
  },
  {
    id: 'anthropic/claude-sonnet-4',
    provider: 'Claude',
    name: 'Claude Sonnet 4',
    badge: '통합로그인 · 매운맛 장인',
    desc: '인간 심리를 후벼 파는 냉소적 문장력과 비유 표현 최강자',
  },
  {
    id: 'openai/gpt-4.1',
    provider: 'OpenAI',
    name: 'GPT-4.1',
    badge: '통합로그인 · 구조적 팩폭',
    desc: '논리 정연하고 빈틈없는 항목별 분석과 현실 처방에 강점',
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
 * 무로그인·무인증 무료 AI 즉시 추론 (어르신 원터치 모드 — 실시간 스트리밍 + 자동 폴백 지원)
 */
async function generateZeroLoginFreeRoast(
  systemPrompt: string,
  userPrompt: string,
  onStreamUpdate?: (partialText: string) => void
): Promise<string> {
  const endpoint = 'https://text.pollinations.ai/openai';

  // 웹 환경 등 ReadableStream 지원 시 실시간 타이핑 스트리밍 시도
  if (Platform.OS === 'web' && typeof ReadableStream !== 'undefined' && onStreamUpdate) {
    try {
      const streamRes = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'openai-fast',
          stream: true,
          temperature: 0.7,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
        }),
      });

      if (streamRes.ok && streamRes.body) {
        const reader = streamRes.body.getReader();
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
            const payload = trimmed.slice(5).trim();
            if (!payload || payload === '[DONE]') continue;
            try {
              const parsed = JSON.parse(payload);
              const delta = parsed?.choices?.[0]?.delta?.content;
              if (typeof delta === 'string' && delta.length > 0) {
                accumulated += delta;
                onStreamUpdate(accumulated);
              }
            } catch {
              // 청크 경계 무시
            }
          }
        }

        if (accumulated.trim().length > 50) {
          return accumulated;
        }
      }
    } catch {
      // 스트리밍 실패 시 아래 일반 JSON 호출로 자동 전환
    }
  }

  // 일반 단일 JSON 응답 호출 (안드로이드 네이티브 및 스트리밍 폴백)
  const response = await fetch(endpoint, {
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
    throw new Error(
      `현재 무료 AI 서버 접속자가 많습니다 (${response.status}). 잠시 후 [사주 풀이 다시 받기] 버튼을 눌러주세요.`
    );
  }

  const json = await response.json();
  const content = json?.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error('무료 AI 응답이 비어 있습니다. 다시 한 번 시도해 주세요.');
  }
  if (onStreamUpdate) {
    onStreamUpdate(content);
  }
  return content;
}

/**
 * 통합 AI 호출
 * 1) 기본값(FREE_INSTANT_MODEL_ID)이거나 로그인 토큰이 없으면 무로그인 무료 AI로 즉시 실행!
 * 2) 직접 Gemini 키가 있거나 OpenRouter 로그인 후 특정 고급 모델을 고른 경우 해당 모델로 호출!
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

  // 1. 직접 입력한 Gemini 키가 있고 기본 무료 모드가 아닐 때 (또는 Gemini 직접 사용 원할 때)
  if (directGeminiKey && modelId !== FREE_INSTANT_MODEL_ID && !openRouterToken) {
    const geminiModel = 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${encodeURIComponent(
      directGeminiKey
    )}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: { temperature: 0.72 },
      }),
    });

    if (!response.ok) {
      const errBody = await response.text();
      throw new Error(`Gemini API 오류 (${response.status}): ${errBody.slice(0, 220)}`);
    }

    const json = await response.json();
    const text = json?.candidates?.[0]?.content?.parts
      ?.map((p: { text?: string }) => p.text || '')
      .join('');
    if (!text) {
      throw new Error('Gemini 응답 본문이 비어 있습니다.');
    }
    return text;
  }

  // 2. OpenRouter 로그인 상태이고 고급 모델을 명시적으로 선택한 경우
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
      if (response.status === 402) {
        // 크레딧 부족 시에도 에러 대신 무로그인 무료 엔진이나 안내 제공
        throw new Error(
          '선택한 유료 모델 크레딧이 부족합니다. [기본 무료 AI (무로그인 즉시 실행)] 모델을 선택하시면 무료로 바로 보실 수 있습니다!'
        );
      }
      throw new Error(`AI 응답 오류 (${response.status}): ${errBody.slice(0, 220)}`);
    }

    const json = await response.json();
    const content = json?.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error('AI 응답 본문이 비어 있습니다.');
    }
    return content;
  }

  // 3. 기본값: 어르신도 로그인 없이 100% 무료로 즉시 실행되는 Zero-Login AI!
  return await generateZeroLoginFreeRoast(systemPrompt, userPrompt, onStreamUpdate);
}
