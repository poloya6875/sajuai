import { Platform, Linking } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as Clipboard from 'expo-clipboard';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SajuAnalysisPacket } from '../engine/sajuEngine';
import {
  buildMasterEightStageReport,
  buildMasterFollowupReply,
} from '../engine/offlineMasterEngine';

export type DirectProviderId = 'free' | 'gemini' | 'openai' | 'claude' | 'grok';

export interface UserProviderKeys {
  gemini: string;
  openai: string;
  claude: string;
  grok: string;
}

const STORAGE_KEYS = {
  ACTIVE_PROVIDER: '@sajuai_active_provider_v3',
  PROVIDER_KEYS: '@sajuai_provider_keys_v3',
  LEGACY_GEMINI_KEY: '@sajuai_direct_gemini_key',
};

export interface DirectProviderMeta {
  id: DirectProviderId;
  name: string;
  badge: string;
  accentColor: string;
  desc: string;
  keyPlaceholder?: string;
  keyPortalUrl?: string;
  keyPortalLabel?: string;
}

export const DIRECT_PROVIDERS: DirectProviderMeta[] = [
  {
    id: 'free',
    name: '✨ 현묵 기본 무료 AI',
    badge: '기본 탑재 · 평생 0원',
    accentColor: '#D4AF37',
    desc: '아무 설정이나 로그인 없이 터치 한 번으로 즉시 작동하는 기본 사주 추론 엔진',
  },
  {
    id: 'gemini',
    name: '🔵 Google 제미나이 (Gemini)',
    badge: '구글 무료 키 지원!',
    accentColor: '#4F8EF7',
    desc: '구글 계정만 있으면 AI Studio에서 무료 키를 10초 만에 받아 앱 안에서 정품 제미나이로 바로 실행할 수 있습니다.',
    keyPlaceholder: 'AIza... (구글 AI Studio 무료 키 붙여넣기)',
    keyPortalUrl: 'https://aistudio.google.com/apikey',
    keyPortalLabel: '🔑 구글 계정으로 무료 제미나이 키 10초 만에 받기 ↗',
  },
  {
    id: 'openai',
    name: '🟢 OpenAI 챗GPT (GPT-4.1)',
    badge: '공식 직통 연결',
    accentColor: '#10A37F',
    desc: '본인의 OpenAI API 키를 등록하면 중계 사이트 없이 정품 GPT-4.1로 앱 내부에서 직접 분석합니다.',
    keyPlaceholder: 'sk-... (OpenAI API 키 붙여넣기)',
    keyPortalUrl: 'https://platform.openai.com/api-keys',
    keyPortalLabel: '🔑 OpenAI 공식 키 발급 페이지 열기 ↗',
  },
  {
    id: 'claude',
    name: '🟠 Anthropic 클로드 (Claude Sonnet 4)',
    badge: '매운맛 문장력 최강',
    accentColor: '#D97757',
    desc: '본인의 Anthropic API 키를 등록하면 정품 Claude Sonnet 4가 신당 감정서를 직접 집필합니다.',
    keyPlaceholder: 'sk-ant-... (Anthropic API 키 붙여넣기)',
    keyPortalUrl: 'https://console.anthropic.com/settings/keys',
    keyPortalLabel: '🔑 Claude 공식 키 발급 페이지 열기 ↗',
  },
  {
    id: 'grok',
    name: '⚫ xAI 그록 (Grok 3)',
    badge: '노필터 매운맛 특화',
    accentColor: '#E2E8F0',
    desc: '본인의 xAI API 키를 등록하면 거침없는 입담의 Grok 모델이 사주를 직설 해부합니다.',
    keyPlaceholder: 'xai-... (xAI Grok API 키 붙여넣기)',
    keyPortalUrl: 'https://console.x.ai/',
    keyPortalLabel: '🔑 xAI Grok 공식 콘솔 열기 ↗',
  },
];

export interface ExternalBridgeTarget {
  id: 'gemini' | 'chatgpt' | 'claude' | 'muse' | 'grok';
  name: string;
  badge: string;
  subtitle: string;
  accentColor: string;
  baseUrl: string;
  supportsAutoQueryParam: boolean;
}

export const EXTERNAL_AI_BRIDGES: ExternalBridgeTarget[] = [
  {
    id: 'chatgpt',
    name: '챗GPT (ChatGPT)',
    badge: '⚡ 자동 입력 · 붙여넣기 불필요',
    subtitle: '열리는 즉시 내 사주 프롬프트가 입력창에 자동으로 채워집니다!',
    accentColor: '#10A37F',
    baseUrl: 'https://chatgpt.com/',
    supportsAutoQueryParam: true,
  },
  {
    id: 'claude',
    name: '클로드 (Claude)',
    badge: '⚡ 자동 입력 · 붙여넣기 불필요',
    subtitle: '내 Claude 앱/웹에 정밀 만세력 프롬프트가 자동으로 들어갑니다!',
    accentColor: '#D97757',
    baseUrl: 'https://claude.ai/new',
    supportsAutoQueryParam: true,
  },
  {
    id: 'gemini',
    name: '제미나이 (Google Gemini)',
    badge: '📋 자동 복사 + 바로 열기',
    subtitle: '프롬프트가 자동 복사된 채 내 구글 제미나이가 열립니다 (붙여넣기 1번)',
    accentColor: '#4F8EF7',
    baseUrl: 'https://gemini.google.com/app',
    supportsAutoQueryParam: false,
  },
  {
    id: 'grok',
    name: '그록 (xAI Grok)',
    badge: '⚡ 자동 입력 · 노필터 팩폭',
    subtitle: '거침없는 그록 입력창에 내 사주 데이터가 자동으로 채워집니다!',
    accentColor: '#E2E8F0',
    baseUrl: 'https://grok.com/',
    supportsAutoQueryParam: true,
  },
  {
    id: 'muse',
    name: '뮤즈 (Meta Muse)',
    badge: '⚡ 메타 AI 에이전트 연동',
    subtitle: 'Meta의 개인 AI 에이전트 Muse를 열고 만세력 프롬프트를 전달합니다',
    accentColor: '#A855F7',
    baseUrl: 'https://muse.ai/',
    supportsAutoQueryParam: true,
  },
];

export async function getSavedAiConfig(): Promise<{
  activeProvider: DirectProviderId;
  keys: UserProviderKeys;
}> {
  const [rawProvider, rawKeys, legacyGemini] = await Promise.all([
    AsyncStorage.getItem(STORAGE_KEYS.ACTIVE_PROVIDER),
    AsyncStorage.getItem(STORAGE_KEYS.PROVIDER_KEYS),
    AsyncStorage.getItem(STORAGE_KEYS.LEGACY_GEMINI_KEY),
  ]);

  let parsedKeys: UserProviderKeys = {
    gemini: legacyGemini || '',
    openai: '',
    claude: '',
    grok: '',
  };

  if (rawKeys) {
    try {
      const obj = JSON.parse(rawKeys);
      parsedKeys = {
        gemini: obj.gemini ?? parsedKeys.gemini,
        openai: obj.openai ?? '',
        claude: obj.claude ?? '',
        grok: obj.grok ?? '',
      };
    } catch {
      // 기본값 유지
    }
  }

  const validProviders: DirectProviderId[] = ['free', 'gemini', 'openai', 'claude', 'grok'];
  const activeProvider: DirectProviderId = validProviders.includes(
    rawProvider as DirectProviderId
  )
    ? (rawProvider as DirectProviderId)
    : 'free';

  return { activeProvider, keys: parsedKeys };
}

export async function saveActiveProvider(provider: DirectProviderId): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.ACTIVE_PROVIDER, provider);
}

export async function saveProviderKeys(keys: UserProviderKeys): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.PROVIDER_KEYS, JSON.stringify(keys));
  if (keys.gemini.trim()) {
    await AsyncStorage.setItem(STORAGE_KEYS.LEGACY_GEMINI_KEY, keys.gemini.trim());
  } else {
    await AsyncStorage.removeItem(STORAGE_KEYS.LEGACY_GEMINI_KEY);
  }
}

export async function openExternalUrl(url: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
    return;
  }
  try {
    await Linking.openURL(url);
  } catch {
    await WebBrowser.openBrowserAsync(url);
  }
}

/**
 * 제미나이 · 챗GPT · 클로드 · 뮤즈 · 그록 원터치 직통 실행
 * 1) 클립보드에 8단계 전체 초정밀 만세력 프롬프트 자동 복사
 * 2) ?q= 지원 서비스(ChatGPT, Claude, Grok, Muse)에는 URL 파라미터로 프롬프트까지 자동 채워서 오픈!
 */
export async function launchExternalAiBridge(
  target: ExternalBridgeTarget,
  fullCombinedPrompt: string,
  compactAutoUrlPrompt: string
): Promise<void> {
  await Clipboard.setStringAsync(fullCombinedPrompt);

  const finalUrl = target.supportsAutoQueryParam
    ? `${target.baseUrl}?q=${encodeURIComponent(compactAutoUrlPrompt)}`
    : target.baseUrl;

  await openExternalUrl(finalUrl);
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

async function callUserGemini(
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

  const models = ['gemini-3-flash-preview', 'gemini-2.5-flash', 'gemini-3.1-flash-lite-preview'];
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

  throw lastErr instanceof Error ? lastErr : new Error('제미나이 호출 실패');
}

async function callUserOpenAiCompatible(
  endpoint: string,
  apiKey: string,
  models: string[],
  systemPrompt: string,
  userPrompt: string,
  onStreamUpdate?: (partialText: string) => void
): Promise<string> {
  let lastErr: unknown = null;
  for (const model of models) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          temperature: 0.72,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
        }),
      });
      if (!res.ok) {
        const body = await res.text();
        throw new Error(`HTTP ${res.status}: ${body.slice(0, 140)}`);
      }
      const json = await res.json();
      const content = json?.choices?.[0]?.message?.content;
      if (!content) throw new Error('응답이 비어 있습니다.');
      if (onStreamUpdate) onStreamUpdate(content);
      return content;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('API 호출 실패');
}

async function callUserClaude(
  claudeKey: string,
  systemPrompt: string,
  userPrompt: string,
  onStreamUpdate?: (partialText: string) => void
): Promise<string> {
  const models = ['claude-sonnet-4-20250514', 'claude-3-7-sonnet-latest'];
  let lastErr: unknown = null;

  for (const model of models) {
    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'x-api-key': claudeKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          max_tokens: 4096,
          temperature: 0.72,
          system: systemPrompt,
          messages: [{ role: 'user', content: userPrompt }],
        }),
      });
      if (!res.ok) {
        const body = await res.text();
        throw new Error(`HTTP ${res.status}: ${body.slice(0, 140)}`);
      }
      const json = await res.json();
      const text = Array.isArray(json?.content)
        ? json.content.map((c: { text?: string }) => c.text || '').join('')
        : '';
      if (!text) throw new Error('Claude 응답이 비어 있습니다.');
      if (onStreamUpdate) onStreamUpdate(text);
      return text;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('클로드 호출 실패');
}

export async function generateHardRoastAnalysis(params: {
  packet: SajuAnalysisPacket;
  systemPrompt: string;
  userPrompt: string;
  activeProvider: DirectProviderId;
  providerKeys: UserProviderKeys;
  onStreamUpdate?: (partialText: string) => void;
}): Promise<string> {
  const { packet, systemPrompt, userPrompt, activeProvider, providerKeys, onStreamUpdate } = params;

  if (activeProvider === 'gemini' && providerKeys.gemini.trim()) {
    return await callUserGemini(
      providerKeys.gemini.trim(),
      systemPrompt,
      userPrompt,
      onStreamUpdate
    );
  }

  if (activeProvider === 'openai' && providerKeys.openai.trim()) {
    return await callUserOpenAiCompatible(
      'https://api.openai.com/v1/chat/completions',
      providerKeys.openai.trim(),
      ['gpt-4.1', 'gpt-4o', 'gpt-4o-mini'],
      systemPrompt,
      userPrompt,
      onStreamUpdate
    );
  }

  if (activeProvider === 'claude' && providerKeys.claude.trim()) {
    return await callUserClaude(
      providerKeys.claude.trim(),
      systemPrompt,
      userPrompt,
      onStreamUpdate
    );
  }

  if (activeProvider === 'grok' && providerKeys.grok.trim()) {
    return await callUserOpenAiCompatible(
      'https://api.x.ai/v1/chat/completions',
      providerKeys.grok.trim(),
      ['grok-3-mini', 'grok-3'],
      systemPrompt,
      userPrompt,
      onStreamUpdate
    );
  }

  // 기본 무료 모드 (과금 0원 100% 보장):
  // 무료 공용 서버를 6초 제한으로 시도하되, 402(45초 쿨타임)/503(혼잡) 발생 시 에러를 띄우지 않고
  // 내장 초정밀 만세력 8단계 현묵 마스터 엔진으로 0.01초 만에 무결점 풀이를 즉시 생성!
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6500);
    try {
      const res = await fetch('https://text.pollinations.ai/openai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          model: 'openai-fast',
          temperature: 0.7,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
        }),
      });
      if (res.ok) {
        const json = await res.json();
        const content = json?.choices?.[0]?.message?.content;
        if (typeof content === 'string' && content.trim().length > 120) {
          onStreamUpdate?.(content);
          return content;
        }
      }
    } finally {
      clearTimeout(timer);
    }
  } catch {
    // 공용 무료 서버 쿨타임(402) 또는 혼잡(503) 시 내장 정통 명리 엔진으로 즉시 자동 전환
  }

  const localMasterReport = buildMasterEightStageReport(packet);
  onStreamUpdate?.(localMasterReport);
  return localMasterReport;
}

export async function generateHyunmukDialogueReply(params: {
  packet: SajuAnalysisPacket;
  sajuContextSummary: string;
  history: { role: 'user' | 'assistant'; text: string }[];
  question: string;
  activeProvider: DirectProviderId;
  providerKeys: UserProviderKeys;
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

  // 사용자가 본인 개인 API 키를 직접 연결한 경우에는 해당 모델로 우선 호출
  if (
    (params.activeProvider === 'gemini' && params.providerKeys.gemini.trim()) ||
    (params.activeProvider === 'openai' && params.providerKeys.openai.trim()) ||
    (params.activeProvider === 'claude' && params.providerKeys.claude.trim()) ||
    (params.activeProvider === 'grok' && params.providerKeys.grok.trim())
  ) {
    try {
      return await generateHardRoastAnalysis({
        packet: params.packet,
        systemPrompt: sys,
        userPrompt: usr,
        activeProvider: params.activeProvider,
        providerKeys: params.providerKeys,
        onStreamUpdate: params.onStreamUpdate,
      });
    } catch {
      // 개인 키 오류 시에도 끊김 없이 로컬 명리 엔진으로 폴백
    }
  }

  // 기본 무료 모드: 무료 공용 서버를 시도하고 402/503 발생 시 에러 없이 즉시 내장 현묵 대화 엔진으로 응답!
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5500);
    try {
      const res = await fetch('https://text.pollinations.ai/openai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          model: 'openai-fast',
          temperature: 0.72,
          messages: [
            { role: 'system', content: sys },
            { role: 'user', content: usr },
          ],
        }),
      });
      if (res.ok) {
        const json = await res.json();
        const content = json?.choices?.[0]?.message?.content;
        if (typeof content === 'string' && content.trim().length > 30) {
          params.onStreamUpdate?.(content);
          return content;
        }
      }
    } finally {
      clearTimeout(timer);
    }
  } catch {
    // 내장 명리 대화 엔진 자동 전환
  }

  const localReply = buildMasterFollowupReply(
    params.packet,
    params.question,
    params.history
  );
  params.onStreamUpdate?.(localReply);
  return localReply;
}
