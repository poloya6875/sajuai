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

export interface AiModelOption {
  id: string;
  provider: 'Gemini' | 'Claude' | 'OpenAI' | 'DeepSeek' | 'Free';
  name: string;
  badge: string;
  desc: string;
}

export const CURATED_MODELS: AiModelOption[] = [
  {
    id: 'google/gemini-2.5-flash',
    provider: 'Gemini',
    name: 'Gemini 2.5 Flash',
    badge: '추천 · 초고속 정밀',
    desc: '한국어 명리학 교차검증과 장문 팩폭 속도·가성비 최고 밸런스',
  },
  {
    id: 'google/gemini-2.5-pro',
    provider: 'Gemini',
    name: 'Gemini 2.5 Pro',
    badge: '최상위 추론',
    desc: '복잡한 격국·용신 학파 비교와 심리 해부에 특화된 플래그십',
  },
  {
    id: 'anthropic/claude-sonnet-4',
    provider: 'Claude',
    name: 'Claude Sonnet 4',
    badge: '필력 · 매운맛 장인',
    desc: '인간 심리를 후벼 파는 냉소적 문장력과 비유 표현 최강자',
  },
  {
    id: 'openai/gpt-4.1',
    provider: 'OpenAI',
    name: 'GPT-4.1',
    badge: '구조적 팩트폭격',
    desc: '논리 정연하고 빈틈없는 항목별 분석과 현실 처방에 강점',
  },
  {
    id: 'deepseek/deepseek-chat-v3-0324:free',
    provider: 'Free',
    name: 'DeepSeek V3 (무료 크레딧)',
    badge: '무료 호출',
    desc: '결제 크레딧 없이 로그인만으로 즉시 테스트 가능한 한자·명리 강자',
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
    selectedModel: selectedModel || CURATED_MODELS[0].id,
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

/**
 * 웹 환경에서 OAuth 리다이렉트 복귀(?code=...) 시 자동 토큰 교환 처리
 */
export async function checkPendingWebOAuthCallback(): Promise<string | null> {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const code = params.get('code');
  if (!code) return null;

  const verifier = await AsyncStorage.getItem(STORAGE_KEYS.PKCE_VERIFIER);
  if (!verifier) return null;

  // URL에서 code 파라미터 깔끔하게 제거
  const cleanUrl = `${window.location.origin}${window.location.pathname}`;
  window.history.replaceState({}, document.title, cleanUrl);

  return await exchangeOpenRouterCode(code, verifier);
}

/**
 * OpenRouter 공식 OAuth PKCE 원클릭 로그인 (Google / GitHub / 이메일 계정 로그인 지원)
 * API 키를 직접 발급·복사할 필요 없이 로그인 한 번으로 GPT·Claude·Gemini 통합 연결
 */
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
    return null; // 페이지 리다이렉트 후 checkPendingWebOAuthCallback에서 완료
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

/**
 * 유저가 이미 구독 중인 외부 AI(ChatGPT / Claude / Gemini 등)로 정밀 만세력 패킷 복사 후 즉시 실행
 */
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
 * 통합 AI 호출 (OpenRouter 로그인 토큰 우선, 또는 직접 입력한 Gemini 키 지원)
 */
export async function generateHardRoastAnalysis(params: {
  systemPrompt: string;
  userPrompt: string;
  modelId: string;
  openRouterToken: string | null;
  directGeminiKey: string | null;
}): Promise<string> {
  const { systemPrompt, userPrompt, modelId, openRouterToken, directGeminiKey } = params;

  if (openRouterToken) {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${openRouterToken}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://sajuai.app',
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
        throw new Error(
          '선택한 유료 모델의 OpenRouter 크레딧이 부족합니다. [무료 크레딧 모델(DeepSeek V3)]을 선택하거나 하단의 [내 구독 AI 원클릭 브릿지(ChatGPT/Claude/Gemini)]를 이용해 보세요!'
        );
      }
      throw new Error(`AI 응답 오류 (${response.status}): ${errBody.slice(0, 220)}`);
    }

    const json = await response.json();
    const content = json?.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error('AI 응답 본문이 비어 있습니다. 다른 모델을 선택해 다시 시도해 주세요.');
    }
    return content;
  }

  if (directGeminiKey) {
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
    const text = json?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || '').join('');
    if (!text) {
      throw new Error('Gemini 응답 본문이 비어 있습니다.');
    }
    return text;
  }

  throw new Error('연결된 AI 계정이 없습니다. 로그인 연동 또는 원클릭 AI 브릿지를 선택해 주세요.');
}
