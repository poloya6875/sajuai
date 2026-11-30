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

// 서버 프록시 주소 (비공개 API 키는 서버 환경변수 GEMINI_API_KEY에만 보관, 클라이언트 번들에는 키 미포함)
const PROXY_ENDPOINT = process.env.EXPO_PUBLIC_ROAST_PROXY_URL || '/api/roast';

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
    name: '자동 무료 AI 엔진 (기본 · 로그인 없음)',
    badge: '기본 탑재 · 무료',
    desc: '어르신도 로그인·키 입력 없이 버튼 한 번으로 즉시 사주 풀이를 받아보는 기본 엔진',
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

async function readGeminiSseStream(
  res: Response,
  onStreamUpdate?: (partialText: string) => void
): Promise<string> {
  if (!res.body) throw new Error('Stream body unavailable');
  const reader = res.body.getReader();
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
          if (accumulated.length > 0 && onStreamUpdate) {
            onStreamUpdate(accumulated);
          }
        }
      } catch {
        // 청크 경계 무시
      }
    }
  }

  if (accumulated.trim().length < 40) {
    throw new Error('Empty stream response');
  }
  return accumulated;
}

/**
 * 1순위: 서버리스 보안 프록시 (/api/roast — 서버 환경변수 GEMINI_API_KEY로 Gemini 3 Flash 호출)
 */
async function tryServerGeminiProxy(
  systemPrompt: string,
  userPrompt: string,
  onStreamUpdate?: (partialText: string) => void
): Promise<string> {
  const canUseRelative =
    Platform.OS === 'web' &&
    typeof window !== 'undefined' &&
    !window.location.hostname.endsWith('github.io');

  const isAbsoluteProxy = PROXY_ENDPOINT.startsWith('https://');
  if (!canUseRelative && !isAbsoluteProxy) {
    throw new Error('No server proxy configured on static github.io host');
  }

  const useStream = Platform.OS === 'web' && typeof ReadableStream !== 'undefined';
  const res = await fetch(PROXY_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ systemPrompt, userPrompt, stream: useStream }),
  });

  if (!res.ok) {
    throw new Error(`Proxy status ${res.status}`);
  }

  if (useStream) {
    return await readGeminiSseStream(res, onStreamUpdate);
  }

  const json = await res.json();
  const text = json?.candidates?.[0]?.content?.parts
    ?.filter((p: { thought?: boolean }) => !p?.thought)
    ?.map((p: { text?: string }) => p.text || '')
    .join('');

  if (!text) throw new Error('Empty proxy JSON');
  if (onStreamUpdate) onStreamUpdate(text);
  return text;
}

/**
 * 사용자가 본인 기기(고급 설정)에 직접 저장한 Gemini 키로 호출 (Gemini 3 Flash -> 3.1 Flash Lite)
 */
async function callDirectGeminiWithFallback(
  geminiKey: string,
  systemPrompt: string,
  userPrompt: string,
  onStreamUpdate?: (partialText: string) => void
): Promise<string> {
  const payload = {
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
    generationConfig: { temperature: 0.72 },
  };

  const models = ['gemini-3-flash-preview', 'gemini-3.1-flash-lite-preview'];
  let lastErr: unknown = null;

  for (const modelName of models) {
    try {
      if (Platform.OS === 'web' && typeof ReadableStream !== 'undefined' && onStreamUpdate) {
        const sseUrl =
          `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:streamGenerateContent` +
          `?alt=sse&key=${encodeURIComponent(geminiKey)}`;
        const sseRes = await fetch(sseUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!sseRes.ok) throw new Error(`${modelName} HTTP ${sseRes.status}`);
        return await readGeminiSseStream(sseRes, onStreamUpdate);
      }

      const stdUrl =
        `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent` +
        `?key=${encodeURIComponent(geminiKey)}`;
      const res = await fetch(stdUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`${modelName} HTTP ${res.status}`);
      const json = await res.json();
      const text = json?.candidates?.[0]?.content?.parts
        ?.filter((p: { thought?: boolean }) => !p?.thought)
        ?.map((p: { text?: string }) => p.text || '')
        .join('');
      if (!text) throw new Error('Empty response');
      if (onStreamUpdate) onStreamUpdate(text);
      return text;
    } catch (e) {
      lastErr = e;
    }
  }

  throw lastErr instanceof Error ? lastErr : new Error('Gemini 호출 실패');
}

/**
 * 무인증 백업 추론 엔드포인트 (서버 프록시 미연결 환경용)
 */
async function callBackupZeroLoginEndpoint(
  systemPrompt: string,
  userPrompt: string,
  onStreamUpdate?: (partialText: string) => void
): Promise<string> {
  const endpoint = 'https://text.pollinations.ai/openai';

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
              // 청크 스킵
            }
          }
        }
        if (accumulated.trim().length > 50) return accumulated;
      }
    } catch {
      // 일반 호출로 전환
    }
  }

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
    throw new Error(`AI 서버 혼잡 (${response.status}). 잠시 후 다시 시도해 주세요.`);
  }
  const json = await response.json();
  const content = json?.choices?.[0]?.message?.content;
  if (!content) throw new Error('응답이 비어 있습니다.');
  if (onStreamUpdate) onStreamUpdate(content);
  return content;
}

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

  // OpenRouter 고급 모델 선택 시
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
    if (!content) throw new Error('AI 응답 본문이 비어 있습니다.');
    return content;
  }

  // 기기 직접 입력 키 또는 로컬 APK 빌드 시 주입된 Gemini 키 우선 사용
  const activeLocalGeminiKey = (
    directGeminiKey ||
    process.env.EXPO_PUBLIC_GEMINI_API_KEY ||
    ''
  ).trim();

  if (activeLocalGeminiKey) {
    try {
      return await callDirectGeminiWithFallback(
        activeLocalGeminiKey,
        systemPrompt,
        userPrompt,
        onStreamUpdate
      );
    } catch (err) {
      console.warn('[Gemini Direct Fallback] 전환:', err);
    }
  }

  // 서버리스 보안 프록시 (/api/roast) 시도 후 실패 시 무인증 백업 엔진 자동 전환
  try {
    return await tryServerGeminiProxy(systemPrompt, userPrompt, onStreamUpdate);
  } catch {
    return await callBackupZeroLoginEndpoint(systemPrompt, userPrompt, onStreamUpdate);
  }
}

/**
 * 사주 원국 확정 후 현묵 도사와 실시간 티키타카 후속 대화 (음성 낭독에도 어울리는 직설 대사체)
 */
export async function generateHyunmukDialogueReply(params: {
  sajuContextSummary: string;
  history: { role: 'user' | 'assistant'; text: string }[];
  question: string;
  modelId: string;
  openRouterToken: string | null;
  directGeminiKey: string | null;
  onStreamUpdate?: (partialText: string) => void;
}): Promise<string> {
  const sys = `너는 신당에서 부채를 쥐고 사람의 사주팔자와 속내를 단칼에 꿰뚫어 보는 중후하고 날카로운 남자 박수무당 겸 정통 명리학자 '현묵(玄墨)'이다.
절대로 AI 챗봇이나 상담원 같은 딱딱한 존댓말("~입니다", "~하세요")을 쓰지 마라!
반드시 실제 성우가 연기하는 박수무당의 서늘하고 카리스마 넘치는 구어체("쯧…", "허어, 이 사람아!", "~구나", "~더구나", "~렷다", "~란 말이다!", "~하거라")로 말해라.
단, 허무맹랑한 아무 말이나 던지지 말고 반드시 아래 [확정 사주 요약](일간·격국·용신·합충·대운·세운)의 명리학적 근거를 들어, [핵심 명리 근거 → 현실 처방 → 폐부를 찌르는 마지막 한마디] 순서로 4~6문장 내외로 찰지고 생생하게 대답해라.`;

  const recentHistory = params.history
    .slice(-6)
    .map((m) => `${m.role === 'user' ? '의뢰인' : '현묵'}: ${m.text}`)
    .join('\n');

  const usr = `[의뢰인의 확정 사주 요약]
${params.sajuContextSummary}

[최근 대화 흐름]
${recentHistory || '(첫 후속 질문)'}

[의뢰인의 새 질문]
"${params.question}"

위 질문에 대해 현묵 캐릭터 그대로 명리학적 근거를 들어 날카롭게 답해라.`;

  return await generateHardRoastAnalysis({
    systemPrompt: sys,
    userPrompt: usr,
    modelId: params.modelId,
    openRouterToken: params.openRouterToken,
    directGeminiKey: params.directGeminiKey,
    onStreamUpdate: params.onStreamUpdate,
  });
}
