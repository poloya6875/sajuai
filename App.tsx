import React, { useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Image,
  TouchableOpacity,
  KeyboardAvoidingView,
  Keyboard,
  Platform,
  SafeAreaView,
  Modal,
  Linking,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';
import * as Clipboard from 'expo-clipboard';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  BirthInput,
  SajuAnalysisPacket,
  calculatePrecisionSaju,
} from './src/engine/sajuEngine';
import {
  DraftBirthState,
  evaluateNextInterviewStep,
  finalizeDraftToBirthInput,
  formatDraftStatusBadge,
  mergeNaturalInputIntoDraft,
} from './src/engine/naturalBirthParser';
import { buildInstantRoastPreview } from './src/engine/instantRoastPreview';
import { buildHardRoastPrompt } from './src/engine/roastPrompt';
import {
  DirectProviderId,
  generateHardRoastAnalysis,
  generateHyunmukDialogueReply,
  getSavedAiConfig,
  saveActiveProvider,
  saveProviderKeys,
  UserProviderKeys,
} from './src/services/aiService';
import {
  pickFollowupShamanClip,
  ShamanVoiceClipId,
  speakHyunmukLine,
  stopHyunmukSpeech,
} from './src/services/voiceService';
import {
  initDivinationAds,
  showNativeDivinationVideoAd,
} from './src/services/adService';
import {
  getSlotMarkdownForPersona,
  loadRecentSajuSlots,
  removeRecentSajuSlot,
  SavedSajuSlot,
  upsertRecentSajuSlot,
} from './src/services/recentSajuStorage';
import { PersonaId } from './src/personas/personaTypes';
import { getPersonaConfig } from './src/personas/personaRegistry';
import {
  loadActivePersonaId,
  saveActivePersonaId,
} from './src/personas/personaStorage';
import { GameIntroAndLobby } from './src/components/GameIntroAndLobby';
import { AnimeDialogueStage, HyunmukMood } from './src/components/AnimeDialogueStage';
import { VoicePromptBar } from './src/components/VoicePromptBar';
import { BirthInputCard } from './src/components/BirthInputCard';
import { SajuPillarBoard } from './src/components/SajuPillarBoard';
import { RoastHubAndReport } from './src/components/RoastHubAndReport';
import { AiSettingsModal } from './src/components/AiSettingsModal';
import { AdTriggerReason, DivinationAdModal } from './src/components/DivinationAdModal';
import { DailyFortuneModal } from './src/components/DailyFortuneModal';
import { CompatibilityModal } from './src/components/CompatibilityModal';
import { MarkdownBody } from './src/components/MarkdownBody';
import { ADMOB_CONFIG } from './src/config/adConfig';
import {
  DailyAlarmSetting,
  disableDailyFortuneAlarm,
  formatAlarmTimeKo,
  loadDailyAlarmSetting,
  markAlarmPromptAsked,
  scheduleDailyFortuneAlarm,
} from './src/services/dailyNotificationService';
import {
  buyAdFree,
  fetchAdFreePriceLabel,
  loadCachedAdFreeState,
  restoreAdFreePurchase,
  syncAdFreePurchaseFromStore,
} from './src/services/billingService';

const IMG_AVATAR = require('./assets/characters/master_roast_avatar.jpg');
const VOICE_PREF_KEY = '@sajuai_voice_enabled';
const CHAT_AD_TURN_KEY = '@sajuai_chat_turns_since_ad_v1';

interface DialogueMessage {
  id: string;
  sender: 'hyunmuk' | 'user';
  personaId?: PersonaId;
  text: string;
  clipId?: ShamanVoiceClipId;
  fromVoice?: boolean;
  mood?: HyunmukMood;
  attachedSajuCard?: boolean;
}

const OPENING_LINE =
  '쯧… 문지방 넘기도 전부터 네 어깨 위에 내려앉은 한숨과 객기가 먼저 코끝을 찌르는구나.\n달콤한 빈말로 속이나 달래러 왔거든 당장 발길 돌리고, 네 팔자가 어째서 늘 같은 자리에서 헛도는지 기어이 끝장을 보려거든 그 자리에 똑바로 앉거라!\n태어난 해와 달, 날과 생시, 그리고 태어난 고을과 남녀 구분까지 숨김없이 고해 봐라!';

const STARTER_CHIPS = [
  '95년 5월 15일 양력 오후 2시 반 서울 남자',
  '98년 11월 3일 양력 밤 10시 경기 여자 연애운 패줘',
  '65년 3월 20일 음력 아침 7시 부산 여자',
];

const FOLLOWUP_CHIPS = [
  '내 성격에서 제일 답 없는 약점 더 세게 패줘',
  '내 연애가 왜 맨날 꼬이는지 직설적으로 말해봐',
  '올해 이직·사업·재물 타이밍 냉정하게 봐줘',
  '내 인생 전성기 대운은 대체 언제 오냐?',
  '다른 사람 사주 새로 볼래',
];

const DEFAULT_MANUAL_INPUT: BirthInput = {
  name: '',
  year: 1995,
  month: 5,
  day: 15,
  calendarType: 'solar',
  isLeapMonth: false,
  hour: 14,
  minute: 30,
  hourUnknown: false,
  cityId: 'seoul',
  gender: 'male',
  jasiMode: 'yajasi_split',
  useTrueSolarTime: true,
  focusTopic: '전반적인 인생 팩트폭격',
  roastIntensity: 3,
};

function buildCompactSajuSummaryForChat(p: SajuAnalysisPacket): string {
  const { pillars, structure, currentDaeun, seunList } = p;
  const thisYearSeun = seunList.find((s) => s.isThisYear);
  return [
    `원국: ${pillars.year.ganjiKo}(${pillars.year.ganjiHanja})년 ${pillars.month.ganjiKo}(${pillars.month.ganjiHanja})월 ${pillars.day.ganjiKo}(${pillars.day.ganjiHanja})일 ${
      pillars.hour ? `${pillars.hour.ganjiKo}(${pillars.hour.ganjiHanja})시` : '(시주 미상)'
    }`,
    `일간/격국/강약: ${pillars.day.stem.ko}${pillars.day.stem.element} 일간, ${structure.gyeokguk}, ${structure.strengthLabel}(${structure.supportScore}점)`,
    `오행분포: 목${structure.rawCharCounts.목} 화${structure.rawCharCounts.화} 토${structure.rawCharCounts.토} 금${structure.rawCharCounts.금} 수${structure.rawCharCounts.수} / 억부용신 후보: ${structure.eokbuCandidates.join('·')}`,
    `합충작용: ${[...p.interactions.stemRelations, ...p.interactions.branchRelations].join(', ') || '없음'}`,
    `현재 대운: ${currentDaeun ? `${currentDaeun.startAge}~${currentDaeun.endAge}세 ${currentDaeun.ganjiKo}(${currentDaeun.stemTenGod}/${currentDaeun.branchTenGod})` : '정보없음'} / 올해 세운: ${
      thisYearSeun ? `${thisYearSeun.year}년 ${thisYearSeun.ganjiKo}` : ''
    }`,
  ].join('\n');
}

export default function App() {
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);

  // 게임 인트로 & 타이틀 첫 화면(PRESS START + 최근 5개 사주 슬롯) 상태
  const [screenMode, setScreenMode] = useState<'intro_lobby' | 'shrine_main'>('intro_lobby');
  const [lobbyInitialPhase, setLobbyInitialPhase] = useState<
    'studio_logo' | 'cinematic_video' | 'game_title'
  >('studio_logo');
  const [recentSlots, setRecentSlots] = useState<SavedSajuSlot[]>([]);

  // 대화형 출생 정보 수집 & 사주 원국 상태
  const [draft, setDraft] = useState<DraftBirthState>({});
  const [packet, setPacket] = useState<SajuAnalysisPacket | null>(null);
  const [messages, setMessages] = useState<DialogueMessage[]>([
    {
      id: 'opening-1',
      sender: 'hyunmuk',
      text: OPENING_LINE,
      clipId: 'opening',
      mood: 'idle',
    },
  ]);
  const [quickChips, setQuickChips] = useState<string[]>(STARTER_CHIPS);
  const [mood, setMood] = useState<HyunmukMood>('idle');
  const [spotlightLine, setSpotlightLine] = useState<string>(
    '“쯧… 문지방 넘기도 전부터 네 어깨 위에 내려앉은 한숨이 먼저 보이는구나. 생년월일시부터 똑바로 고해 봐라!”'
  );
  const [shakeTrigger, setShakeTrigger] = useState<number>(0);

  // 상단 현묵 캐릭터 스테이지 접기/펼치기 & 메뉴 모달(출생정보 / AI설정) & 점괘 전 15초 광고 모달
  const [stageCollapsed, setStageCollapsed] = useState<boolean>(false);
  const [showFullSheet, setShowFullSheet] = useState<boolean>(true);
  const [showManualModal, setShowManualModal] = useState<boolean>(false);
  const [showAiSettingsModal, setShowAiSettingsModal] = useState<boolean>(false);
  const [showFallbackAdModal, setShowFallbackAdModal] = useState<boolean>(false);
  const [adModalReason, setAdModalReason] = useState<AdTriggerReason>('initial_roast');
  const [isChatAdBgReady, setIsChatAdBgReady] = useState<boolean>(false);
  const [chatTurnsSinceAd, setChatTurnsSinceAd] = useState<number>(0);
  const [isAdFree, setIsAdFree] = useState<boolean>(false);
  const [showRemoveAdsModal, setShowRemoveAdsModal] = useState<boolean>(false);
  const [adFreePriceLabel, setAdFreePriceLabel] = useState<string>('$2.99');
  const [billingBusy, setBillingBusy] = useState<boolean>(false);
  const [billingMsg, setBillingMsg] = useState<string | null>(null);
  const [dailyAlarmSetting, setDailyAlarmSetting] = useState<DailyAlarmSetting>({
    enabled: false,
    hour: 8,
    minute: 0,
    hasAskedInitialPrompt: false,
  });
  const [showDailyFortuneModal, setShowDailyFortuneModal] = useState<boolean>(false);
  const [showCompatibilityModal, setShowCompatibilityModal] = useState<boolean>(false);
  const [showInlineAlarmPrompt, setShowInlineAlarmPrompt] = useState<boolean>(false);
  const pendingAdRevealRef = useRef<(() => void) | null>(null);
  const [manualValidationError, setManualValidationError] = useState<string | null>(null);
  const lastScrollYRef = useRef<number>(0);

  // 음성(TTS) 및 AI 상태
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(true);
  const [voicePhase, setVoicePhase] = useState<'idle' | 'loading' | 'playing'>('idle');
  const [activeVoiceMsgId, setActiveVoiceMsgId] = useState<string | null>(null);
  const isSpeaking = voicePhase === 'playing';
  const isPreparingVoice = voicePhase === 'loading';
  const [activePersonaId, setActivePersonaId] = useState<PersonaId>('hyunmuk');
  const activePersona = getPersonaConfig(activePersonaId);
  const [activeProvider, setActiveProvider] = useState<DirectProviderId>('free');
  const [providerKeys, setProviderKeys] = useState<UserProviderKeys>({
    gemini: '',
    openai: '',
    claude: '',
    grok: '',
  });
  const [pendingBridgeTarget, setPendingBridgeTarget] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [isChatReplying, setIsChatReplying] = useState<boolean>(false);
  const [roastMarkdown, setRoastMarkdown] = useState<string>('');
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        initDivinationAds();

        const [savedVoice, savedTurnRaw, cachedAdFree, savedAlarm, aiConf, savedSlots, savedPersona] =
          await Promise.all([
            AsyncStorage.getItem(VOICE_PREF_KEY),
            AsyncStorage.getItem(CHAT_AD_TURN_KEY),
            loadCachedAdFreeState(),
            loadDailyAlarmSetting(),
            getSavedAiConfig(),
            loadRecentSajuSlots(),
            loadActivePersonaId(),
          ]);
        const voiceOn = savedVoice !== 'false';
        setVoiceEnabled(voiceOn);
        setIsAdFree(cachedAdFree);
        setDailyAlarmSetting(savedAlarm);
        setActivePersonaId(savedPersona);

        const parsedTurns = Number(savedTurnRaw ?? '0');
        if (Number.isFinite(parsedTurns) && parsedTurns >= 0) {
          setChatTurnsSinceAd(parsedTurns % ADMOB_CONFIG.CHAT_AD_INTERVAL);
        }

        setActiveProvider(aiConf.activeProvider);
        setProviderKeys(aiConf.keys);
        setRecentSlots(savedSlots);

        void syncAdFreePurchaseFromStore().then(setIsAdFree);
        void fetchAdFreePriceLabel().then(setAdFreePriceLabel);
      } catch (err) {
        console.warn('Init warning:', err);
      }
    })();

    const notifSub =
      Platform.OS !== 'web'
        ? Notifications.addNotificationResponseReceivedListener(() => {
            setShowDailyFortuneModal(true);
          })
        : null;

    return () => {
      notifSub?.remove();
      void stopHyunmukSpeech();
    };
  }, []);

  const messageYMapRef = useRef<Record<string, number>>({});
  const pendingScrollTopMsgIdRef = useRef<string | null>(null);

  const scrollToBottom = () => {
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 120);
  };

  const scrollToMessageStart = (msgId: string) => {
    pendingScrollTopMsgIdRef.current = msgId;
    const tryScroll = () => {
      const targetY = messageYMapRef.current[msgId];
      if (typeof targetY === 'number') {
        scrollRef.current?.scrollTo({ y: Math.max(0, targetY - 8), animated: true });
      }
    };
    setTimeout(tryScroll, 120);
    setTimeout(tryScroll, 380);
  };

  const stopAllVoice = async () => {
    setVoicePhase('idle');
    setActiveVoiceMsgId(null);
    await stopHyunmukSpeech();
  };

  const triggerVoiceForMessage = (
    msgId: string,
    text: string,
    clipId?: ShamanVoiceClipId,
    personaOverride?: PersonaId
  ) => {
    const pid = personaOverride ?? activePersonaId;
    // 담월선녀·일랑동자 전용 성우 클립은 Phase 2에서 탑재 (현묵 남성 목소리 혼입 방지)
    if (pid !== 'hyunmuk') return;
    setActiveVoiceMsgId(msgId);
    setVoicePhase('playing');
    void speakHyunmukLine(text, {
      clipId,
      directGeminiKey: providerKeys.gemini || null,
      onStart: () => {
        setActiveVoiceMsgId(msgId);
        setVoicePhase('playing');
      },
      onDone: () => {
        setActiveVoiceMsgId((cur) => (cur === msgId ? null : cur));
        setVoicePhase('idle');
      },
    });
  };

  const sayAsHyunmuk = (
    text: string,
    nextMood: HyunmukMood,
    options?: {
      clipId?: ShamanVoiceClipId;
      attachSaju?: boolean;
      triggerShake?: boolean;
      speakNow?: boolean;
      personaId?: PersonaId;
    }
  ) => {
    const speakerId = options?.personaId ?? activePersonaId;
    const newMsg: DialogueMessage = {
      id: `hm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sender: 'hyunmuk',
      personaId: speakerId,
      text,
      clipId: options?.clipId,
      mood: nextMood,
      attachedSajuCard: options?.attachSaju,
    };
    setMessages((prev) => [...prev, newMsg]);
    setMood(nextMood);
    setSpotlightLine(`“${text.replace(/\n+/g, ' ').slice(0, 88)}”`);

    if (options?.triggerShake) {
      setShakeTrigger((n) => n + 1);
      if (Platform.OS !== 'web') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      }
    }

    if (voiceEnabled && options?.speakNow !== false) {
      triggerVoiceForMessage(newMsg.id, text, options?.clipId, speakerId);
    }
    if (options?.attachSaju || text.length > 140) {
      scrollToMessageStart(newMsg.id);
    } else {
      scrollToBottom();
    }
  };

  const runFullEightStageRoast = async (
    computedPacket: SajuAnalysisPacket,
    personaOverride?: PersonaId
  ) => {
    const pid = personaOverride ?? activePersonaId;
    try {
      setIsAnalyzing(true);
      setAiError(null);
      setRoastMarkdown('');
      const builtPrompts = buildHardRoastPrompt(computedPacket, pid);
      const resultMd = await generateHardRoastAnalysis({
        packet: computedPacket,
        personaId: pid,
        systemPrompt: builtPrompts.systemPrompt,
        userPrompt: builtPrompts.userPrompt,
        activeProvider,
        providerKeys,
        onStreamUpdate: (partial) => {
          setRoastMarkdown(partial);
        },
      });
      setRoastMarkdown(resultMd);
      const updatedSlots = await upsertRecentSajuSlot(computedPacket, resultMd, pid);
      setRecentSlots(updatedSlots);
      setMood('roast');
      setShakeTrigger((n) => n + 1);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'AI 감정서 생성 중 오류가 발생했습니다.';
      setAiError(msg);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const revealComputedDivination = (
    computed: SajuAnalysisPacket,
    personaOverride?: PersonaId
  ) => {
    const pid = personaOverride ?? activePersonaId;
    const pConf = getPersonaConfig(pid);
    setPacket(computed);
    setStageCollapsed(true); // 결과 확인 시 상단 박스를 슬림 미니 바로 자동 접어 스크롤 시야 확보
    setShowFullSheet(true);
    setQuickChips(pConf.copy.followupChips);
    void upsertRecentSajuSlot(computed, undefined, pid).then(setRecentSlots);

    const preview = buildInstantRoastPreview(computed, pid);
    const stemClipId = `stem_${computed.pillars.day.stem.index}` as ShamanVoiceClipId;
    const pillarsLine = `${computed.pillars.year.ganjiKo}년 ${computed.pillars.month.ganjiKo}월 ${computed.pillars.day.ganjiKo}일 ${
      computed.pillars.hour ? computed.pillars.hour.ganjiKo + '시' : '삼주'
    } — ${computed.structure.gyeokguk}, ${computed.structure.strengthLabel}`;
    const introRoast =
      pid === 'seonnyeo'
        ? `달빛 아래 원국을 펼쳐 보니 ${pillarsLine} 사주이시네요.\n\n${preview.behaviorPattern}\n\n아래 서신에 8단계 풀이를 정성껏 적어 내려가고 있어요. 읽으시다가 마음이 쓰이는 부분은 편하게 물어보셔요.`
        : pid === 'dongja'
          ? `우와~ 방울 흔들어서 보니까 ${pillarsLine} 팔자네!\n\n${preview.behaviorPattern}\n\n아래에 일랑이가 8단계로 쏙쏙 적어 놓고 있으니까 다 보고 궁금한 거 있으면 또 물어봐~`
          : `허어… 천기를 열어 보니 ${pillarsLine} 팔자로구나!\n\n${preview.behaviorPattern}\n\n🔥 내 공수 한마디 똑바로 새겨들어라: “${preview.spicyOneLiner}”\n아래 두루마리에 8단계 신당 감정서를 낱낱이 적어 내려가고 있으니 읽고 더 물을 것이 있거든 숨김없이 고하거라!`;

    sayAsHyunmuk(introRoast, 'roast', {
      clipId: stemClipId,
      attachSaju: true,
      triggerShake: true,
      speakNow: true,
      personaId: pid,
    });

    if (!dailyAlarmSetting.hasAskedInitialPrompt) {
      setShowInlineAlarmPrompt(true);
    }
  };

  /**
   * 점괘 요청 시 10~20초(15초) Google AdMob 동영상 광고(웹/미응답 시 15초 스폰서 모달)를 먼저 띄우고,
   * 광고가 재생되는 동안 백그라운드에서 8단계 사주 감정서를 동시에 미리 생성해 광고 종료 즉시 결과를 공개!
   */
  const lockInSajuAndRoast = async (finalInput: BirthInput) => {
    try {
      setManualValidationError(null);
      const computed = calculatePrecisionSaju(finalInput);

      // 광고와 현묵 음성이 절대 겹치지 않도록 기존 음성을 멈추고 백그라운드 AI 감정서 생성을 즉시 시작
      await stopAllVoice();
      setAdModalReason('initial_roast');
      setChatTurnsSinceAd(0);
      void AsyncStorage.setItem(CHAT_AD_TURN_KEY, '0');
      setMood('analyzing');
      void runFullEightStageRoast(computed);

      if (isAdFree) {
        revealComputedDivination(computed);
        return;
      }

      setSpotlightLine('“복채 영상이 끝나는 즉시 8단계 신당 점괘가 펼쳐진다...”');
      const adOutcome = await showNativeDivinationVideoAd('initial_roast');
      if (adOutcome === 'shown_native_ad') {
        revealComputedDivination(computed);
      } else {
        pendingAdRevealRef.current = () => {
          revealComputedDivination(computed);
        };
        setShowFallbackAdModal(true);
      }
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : '만세력 계산 오류';
      sayAsHyunmuk(
        activePersonaId === 'seonnyeo'
          ? `어머, 달력 날짜가 조금 어긋났네요. (${errMsg}) 다시 한 번만 확인해서 알려주시겠어요?`
          : activePersonaId === 'dongja'
            ? `어? 달력 날짜가 이상해! (${errMsg}) 다시 정확하게 말해 줘~`
            : `에구, 이 사람아! 역법 달력이 맞질 않는구나. ${errMsg} 다시 똑바로 고해 봐라.`,
        'sigh',
        { clipId: 'ask_date', speakNow: true }
      );
    }
  };

  const handleRerunWithAd = async (targetPacket: SajuAnalysisPacket) => {
    await stopAllVoice();
    setAdModalReason('initial_roast');
    setChatTurnsSinceAd(0);
    void AsyncStorage.setItem(CHAT_AD_TURN_KEY, '0');
    void runFullEightStageRoast(targetPacket);
    if (isAdFree) {
      setMood('roast');
      setShakeTrigger((n) => n + 1);
      return;
    }
    const adOutcome = await showNativeDivinationVideoAd('initial_roast');
    if (adOutcome !== 'shown_native_ad') {
      pendingAdRevealRef.current = () => {
        setMood('roast');
        setShakeTrigger((n) => n + 1);
      };
      setShowFallbackAdModal(true);
    }
  };

  const handleResetSession = () => {
    void stopAllVoice();
    setDraft({});
    setPacket(null);
    setStageCollapsed(false);
    setRoastMarkdown('');
    setAiError(null);
    setMood('idle');
    setQuickChips(activePersona.copy.starterChips);
    const resetLine = activePersona.copy.resetLine;
    const resetId = `reset-${Date.now()}`;
    setMessages([
      {
        id: resetId,
        sender: 'hyunmuk',
        personaId: activePersonaId,
        text: resetLine,
        clipId: 'reset',
        mood: 'idle',
      },
    ]);
    setSpotlightLine(`“${resetLine}”`);
    if (voiceEnabled && activePersonaId === 'hyunmuk') {
      triggerVoiceForMessage(resetId, resetLine, 'reset', activePersonaId);
    }
  };

  const handleUserPrompt = async (userText: string, fromVoice = false) => {
    // 새 질문을 보내는 즉시 기존 재생/대기 중인 음성을 깔끔히 종료
    void stopAllVoice();

    const userMsg: DialogueMessage = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: userText,
      fromVoice,
    };
    setMessages((prev) => [...prev, userMsg]);
    scrollToBottom();

    // "새로 볼래" / "처음부터" 명령 감지
    if (/다른\s*사람\s*사주\s*새로|새로\s*볼래|처음부터\s*다시|초기화/.test(userText)) {
      setTimeout(() => handleResetSession(), 180);
      return;
    }

    // 1. 아직 사주 원국이 확정되기 전 -> 대화형 출생정보 인터뷰 진행
    if (!packet) {
      const merged = mergeNaturalInputIntoDraft(draft, userText);
      setDraft(merged);

      const step = evaluateNextInterviewStep(merged, activePersonaId);
      if (step.missingKey !== 'ready') {
        setQuickChips(step.quickChips);
        sayAsHyunmuk(step.hyunmukLine, step.mood, {
          clipId: step.voiceClipKey,
          speakNow: true,
        });
        return;
      }

      // 모든 필수 출생정보 수집 완료! 15초 광고와 함께 원국 산출 & 팩폭 개시
      const birthInput = finalizeDraftToBirthInput(merged);
      await lockInSajuAndRoast(birthInput);
      return;
    }

    // 2. 이미 사주 원국이 확정된 이후 -> 실시간 사주 상담 (광고제거 미구매 시 대화 5회마다 광고 노출)
    const nextTurnCount = isAdFree ? 0 : chatTurnsSinceAd + 1;
    const triggerChatAd = !isAdFree && nextTurnCount >= ADMOB_CONFIG.CHAT_AD_INTERVAL;
    const updatedTurnCount = triggerChatAd ? 0 : nextTurnCount;
    if (!isAdFree) {
      setChatTurnsSinceAd(updatedTurnCount);
      void AsyncStorage.setItem(CHAT_AD_TURN_KEY, String(updatedTurnCount));
    }

    const replyMsgId = `hm-reply-${Date.now()}`;
    setIsChatReplying(true);
    setMood('analyzing');
    setSpotlightLine(
      triggerChatAd
        ? '“추가 천기누설 복채 영상이 끝나는 즉시 공수 답변이 펼쳐진다...”'
        : '“질문과 원국 대운의 합·충 관계를 대조하는 중이다...”'
    );

    setMessages((prev) => [
      ...prev,
      {
        id: replyMsgId,
        sender: 'hyunmuk',
        personaId: activePersonaId,
        text: triggerChatAd
          ? `🔮 짧은 광고 후 ${activePersona.displayName}의 답변이 즉시 공개됩니다...`
          : '...',
        mood: 'analyzing',
      },
    ]);
    scrollToBottom();

    const historyForAi: { role: 'user' | 'assistant'; text: string }[] = messages
      .slice(-8)
      .map((m) => ({
        role: (m.sender === 'user' ? 'user' : 'assistant') as 'user' | 'assistant',
        text: m.text,
      }));

    if (triggerChatAd) {
      setIsChatAdBgReady(false);
      setAdModalReason('chat_interval');

      const bgReplyPromise = generateHyunmukDialogueReply({
        packet,
        personaId: activePersonaId,
        sajuContextSummary: buildCompactSajuSummaryForChat(packet),
        history: historyForAi,
        question: userText,
        activeProvider,
        providerKeys,
      }).then((res) => {
        setIsChatAdBgReady(true);
        return res;
      });

      const finalizeAdGatedReply = async () => {
        try {
          const finalReply = await bgReplyPromise;
          const followupClip = pickFollowupShamanClip(`${userText} ${finalReply}`);
          setMessages((prev) =>
            prev.map((item) =>
              item.id === replyMsgId
                ? { ...item, text: finalReply, clipId: followupClip, mood: 'roast' }
                : item
            )
          );
          setMood('roast');
          setSpotlightLine(`“${finalReply.replace(/\n+/g, ' ').slice(0, 88)}”`);
          setShakeTrigger((n) => n + 1);
          if (voiceEnabled) {
            triggerVoiceForMessage(replyMsgId, finalReply, followupClip);
          }
          scrollToMessageStart(replyMsgId);
        } catch (e: unknown) {
          const errText = e instanceof Error ? e.message : '응답 지연';
          sayAsHyunmuk(`기류가 잠깐 끊겼다 (${errText}). 다시 한 번 물어봐라.`, 'sigh');
        } finally {
          setIsChatReplying(false);
        }
      };

      const adOutcome = await showNativeDivinationVideoAd('chat_interval');
      if (adOutcome === 'shown_native_ad') {
        await finalizeAdGatedReply();
      } else {
        pendingAdRevealRef.current = () => {
          void finalizeAdGatedReply();
        };
        setShowFallbackAdModal(true);
      }
      return;
    }

    try {
      const finalReply = await generateHyunmukDialogueReply({
        packet,
        personaId: activePersonaId,
        sajuContextSummary: buildCompactSajuSummaryForChat(packet),
        history: historyForAi,
        question: userText,
        activeProvider,
        providerKeys,
        onStreamUpdate: (partial) => {
          setMessages((prev) =>
            prev.map((item) => (item.id === replyMsgId ? { ...item, text: partial } : item))
          );
        },
      });

      const followupClip = pickFollowupShamanClip(`${userText} ${finalReply}`);

      setMessages((prev) =>
        prev.map((item) =>
          item.id === replyMsgId
            ? { ...item, text: finalReply, clipId: followupClip, mood: 'roast' }
            : item
        )
      );
      setMood('roast');
      setSpotlightLine(`“${finalReply.replace(/\n+/g, ' ').slice(0, 88)}”`);
      setShakeTrigger((n) => n + 1);

      if (voiceEnabled) {
        triggerVoiceForMessage(replyMsgId, finalReply, followupClip);
      }
      scrollToMessageStart(replyMsgId);
    } catch (e: unknown) {
      const errText = e instanceof Error ? e.message : '응답 지연';
      sayAsHyunmuk(`기류가 잠깐 끊겼다 (${errText}). 다시 한 번 물어봐라.`, 'sigh');
    } finally {
      setIsChatReplying(false);
    }
  };

  const handleToggleVoice = async () => {
    const next = !voiceEnabled;
    setVoiceEnabled(next);
    await AsyncStorage.setItem(VOICE_PREF_KEY, String(next));
    if (!next) {
      await stopAllVoice();
    }
  };

  const handleSelectPersona = (nextId: PersonaId) => {
    if (nextId === activePersonaId) return;
    void stopAllVoice();
    setActivePersonaId(nextId);
    void saveActivePersonaId(nextId);
    const nextConf = getPersonaConfig(nextId);

    if (screenMode === 'shrine_main') {
      if (packet) {
        // 같은 사주, 다른 캐릭터 시선 — 교차 풀이!
        setQuickChips(nextConf.copy.followupChips);
        const matchedSlot = recentSlots.find(
          (s) =>
            s.input.year === packet.input.year &&
            s.input.month === packet.input.month &&
            s.input.day === packet.input.day &&
            s.input.gender === packet.input.gender
        );
        const cached = matchedSlot
          ? getSlotMarkdownForPersona(matchedSlot, nextId)
          : undefined;
        if (cached) {
          setRoastMarkdown(cached);
          revealComputedDivination(packet, nextId);
        } else {
          setMood('analyzing');
          void runFullEightStageRoast(packet, nextId);
          revealComputedDivination(packet, nextId);
        }
      } else {
        setQuickChips(nextConf.copy.starterChips);
        const openId = `opening-${Date.now()}`;
        setMessages([
          {
            id: openId,
            sender: 'hyunmuk',
            personaId: nextId,
            text: nextConf.copy.openingLine,
            clipId: 'opening',
            mood: 'idle',
          },
        ]);
        setSpotlightLine(nextConf.copy.openingSpotlight);
        if (voiceEnabled && nextId === 'hyunmuk') {
          triggerVoiceForMessage(openId, nextConf.copy.openingLine, 'opening', nextId);
        }
      }
    }
  };

  const handlePressStartNewFromLobby = () => {
    const pConf = getPersonaConfig(activePersonaId);
    setScreenMode('shrine_main');
    setDraft({});
    setPacket(null);
    setStageCollapsed(false);
    setRoastMarkdown('');
    setAiError(null);
    setMood('idle');
    setQuickChips(pConf.copy.starterChips);
    const openId = `opening-${Date.now()}`;
    setMessages([
      {
        id: openId,
        sender: 'hyunmuk',
        personaId: activePersonaId,
        text: pConf.copy.openingLine,
        clipId: 'opening',
        mood: 'idle',
      },
    ]);
    setSpotlightLine(pConf.copy.openingSpotlight);
    if (voiceEnabled && activePersonaId === 'hyunmuk') {
      triggerVoiceForMessage(openId, pConf.copy.openingLine, 'opening', activePersonaId);
    }
  };

  const handleSelectSlotFromLobby = async (slot: SavedSajuSlot) => {
    setScreenMode('shrine_main');
    setDraft({});
    setAiError(null);

    const summaryText = `${slot.birthSummary} 사주 다시 열람`;
    setMessages([{ id: `usr-slot-${Date.now()}`, sender: 'user', text: summaryText }]);

    // 이미 본 사주 슬롯(현재 선택 캐릭터의 저장된 감정서 존재)은 0초 즉시 복원!
    const cachedForPersona = getSlotMarkdownForPersona(slot, activePersonaId);
    if (!slot.isPresetDemo && cachedForPersona) {
      try {
        const computed = calculatePrecisionSaju(slot.input);
        setRoastMarkdown(cachedForPersona);
        revealComputedDivination(computed, activePersonaId);
        return;
      } catch {
        // 예외 시 일반 풀이로 전환
      }
    }

    await lockInSajuAndRoast(slot.input);
  };

  const handleGoTitleLobby = () => {
    void stopAllVoice();
    setLobbyInitialPhase('game_title');
    setScreenMode('intro_lobby');
  };

  const statusBadgeText = packet
    ? `${packet.pillars.day.ganjiKo}(${packet.pillars.day.ganjiHanja})일주 · ${packet.structure.gyeokguk} · ${packet.structure.strengthLabel}`
    : formatDraftStatusBadge(draft);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const showSub = Keyboard.addListener('keyboardDidShow', () => {
      setTimeout(() => {
        if (!packet) {
          scrollRef.current?.scrollToEnd({ animated: true });
        }
      }, 120);
    });
    return () => {
      showSub.remove();
    };
  }, [packet]);

  const fallbackDailyPacket = (() => {
    if (packet) return packet;
    const latestSlot = recentSlots[0];
    if (!latestSlot) return null;
    try {
      return calculatePrecisionSaju(latestSlot.input);
    } catch {
      return null;
    }
  })();

  if (screenMode === 'intro_lobby') {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="light" />
        <GameIntroAndLobby
          recentSlots={recentSlots}
          initialPhase={lobbyInitialPhase}
          activePersonaId={activePersonaId}
          onSelectPersona={handleSelectPersona}
          onPressStartNew={handlePressStartNewFromLobby}
          onSelectSlot={(slot) => void handleSelectSlotFromLobby(slot)}
          onDeleteSlot={async (slotId) => {
            const next = await removeRecentSajuSlot(slotId);
            setRecentSlots(next);
          }}
          onOpenDailyFortune={() => setShowDailyFortuneModal(true)}
          onOpenCompatibility={() => setShowCompatibilityModal(true)}
        />
        <DailyFortuneModal
          visible={showDailyFortuneModal}
          personaId={activePersonaId}
          packet={fallbackDailyPacket}
          recentSlots={recentSlots}
          alarmSetting={dailyAlarmSetting}
          onUpdateAlarm={setDailyAlarmSetting}
          onClose={() => setShowDailyFortuneModal(false)}
        />
        <CompatibilityModal
          visible={showCompatibilityModal}
          personaId={activePersonaId}
          currentPacket={fallbackDailyPacket}
          recentSlots={recentSlots}
          onClose={() => setShowCompatibilityModal(false)}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />
      <KeyboardAvoidingView
        style={styles.flexOne}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.mainShell}>
          {/* 상단 라이브 애니메이션 캐릭터 스테이지 (사주 풀이 시 자동 접힘 지원) */}
          <View style={styles.stagePadding}>
            <AnimeDialogueStage
              personaId={activePersonaId}
              onSelectPersona={handleSelectPersona}
              mood={mood}
              isSpeaking={isSpeaking}
              isPreparingVoice={isPreparingVoice}
              isAnalyzing={isAnalyzing || isChatReplying}
              voiceEnabled={voiceEnabled}
              statusBadgeText={statusBadgeText}
              latestSpotlightLine={spotlightLine}
              shakeTrigger={shakeTrigger}
              onToggleVoice={handleToggleVoice}
              onOpenManualModal={() => setShowManualModal(true)}
              onOpenAiSettingsModal={() => setShowAiSettingsModal(true)}
              onResetSession={handleResetSession}
              onGoTitleLobby={handleGoTitleLobby}
              onOpenDailyFortune={() => setShowDailyFortuneModal(true)}
              onOpenCompatibility={() => setShowCompatibilityModal(true)}
              isAdFree={isAdFree}
              onOpenRemoveAds={() => {
                setBillingMsg(null);
                setShowRemoveAdsModal(true);
              }}
              compactMode={Boolean(packet)}
              collapsed={stageCollapsed}
              onToggleCollapse={() => setStageCollapsed((v) => !v)}
            />
          </View>

          {/* 외부 AI(제미나이·GPT·클로드·뮤즈·그록) 실행 후 복귀 시 원터치 답변 입히기 배너 */}
          {pendingBridgeTarget && (
            <View style={styles.bridgeReturnBar}>
              <Text style={styles.bridgeReturnText} numberOfLines={1}>
                📥 {pendingBridgeTarget} 답변을 복사해 오셨나요?
              </Text>
              <View style={styles.bridgeReturnBtns}>
                <TouchableOpacity
                  style={styles.bridgeApplyBtn}
                  onPress={async () => {
                    const clip = await Clipboard.getStringAsync();
                    if (clip && clip.trim().length > 40) {
                      setRoastMarkdown(clip);
                      setShowFullSheet(true);
                      setPendingBridgeTarget(null);
                    } else {
                      setShowAiSettingsModal(true);
                    }
                  }}
                >
                  <Text style={styles.bridgeApplyBtnText}>카드로 바로 입히기</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.bridgeDismissBtn}
                  onPress={() => setPendingBridgeTarget(null)}
                >
                  <Text style={styles.bridgeDismissText}>✕</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* 중앙 비주얼 노벨 대화 스트림 & 원국/감정서 */}
          <ScrollView
            ref={scrollRef}
            style={styles.chatScroll}
            contentContainerStyle={styles.chatScrollContent}
            keyboardShouldPersistTaps="handled"
            scrollEventThrottle={32}
            onScroll={(e) => {
              const y = e.nativeEvent.contentOffset.y;
              const dy = y - lastScrollYRef.current;
              lastScrollYRef.current = y;
              if (packet && !stageCollapsed && y > 90 && dy > 18) {
                setStageCollapsed(true);
              }
            }}
          >
            <View style={styles.centerCol}>
              {messages.map((msg) => {
                if (msg.sender === 'user') {
                  return (
                    <View key={msg.id} style={styles.userBubbleRow}>
                      <View style={styles.userBubble}>
                        {msg.fromVoice && (
                          <Text style={styles.voiceSentTag}>🎙️ 음성 발화</Text>
                        )}
                        <Text style={styles.userBubbleText}>{msg.text}</Text>
                      </View>
                    </View>
                  );
                }

                return (
                  <View
                    key={msg.id}
                    style={styles.masterBlock}
                    onLayout={(e) => {
                      const y = e.nativeEvent.layout.y;
                      messageYMapRef.current[msg.id] = y;
                      if (pendingScrollTopMsgIdRef.current === msg.id) {
                        pendingScrollTopMsgIdRef.current = null;
                        setTimeout(() => {
                          scrollRef.current?.scrollTo({
                            y: Math.max(0, y - 8),
                            animated: true,
                          });
                        }, 80);
                      }
                    }}
                  >
                    <View style={styles.masterBubbleRow}>
                      {(() => {
                        const msgPersona = getPersonaConfig(msg.personaId ?? activePersonaId);
                        return (
                          <>
                            <Image
                              source={msgPersona.portraits.highlight}
                              style={[
                                styles.chatAvatar,
                                { borderColor: msgPersona.theme.primary },
                              ]}
                            />
                            <View style={styles.masterBubble}>
                              <View style={styles.masterBubbleTop}>
                                <Text
                                  style={[
                                    styles.masterName,
                                    { color: msgPersona.theme.primary },
                                  ]}
                                >
                                  {msgPersona.displayName}
                                </Text>
                                {msgPersona.id === 'hyunmuk' &&
                                  (() => {
                                    const isThisActive =
                                      activeVoiceMsgId === msg.id && voicePhase !== 'idle';
                                    const isThisLoading =
                                      isThisActive && voicePhase === 'loading';
                                    const isThisPlaying =
                                      isThisActive && voicePhase === 'playing';
                                    return (
                                      <TouchableOpacity
                                        style={[
                                          styles.replayVoiceBtn,
                                          isThisLoading && styles.replayVoiceBtnLoading,
                                          isThisPlaying && styles.replayVoiceBtnPlaying,
                                        ]}
                                        onPress={() => {
                                          if (isThisActive) {
                                            void stopAllVoice();
                                          } else {
                                            triggerVoiceForMessage(
                                              msg.id,
                                              msg.text,
                                              msg.clipId,
                                              msgPersona.id
                                            );
                                          }
                                        }}
                                      >
                                        <Text
                                          style={[
                                            styles.replayVoiceText,
                                            isThisLoading && { color: '#FBBF24' },
                                            isThisPlaying && { color: '#FDA4AF' },
                                          ]}
                                        >
                                          {isThisLoading
                                            ? '⏳ 목소리 조율 중… (취소)'
                                            : isThisPlaying
                                              ? '⏹ 육성 멈추기'
                                              : '🔊 육성 공수 듣기'}
                                        </Text>
                                      </TouchableOpacity>
                                    );
                                  })()}
                              </View>
                              <MarkdownBody content={msg.text} largeText={false} />
                            </View>
                          </>
                        );
                      })()}
                    </View>

                    {/* 원국 확정 메시지에 인라인 소환되는 만세력 원국표 & 8단계 풀 감정서 */}
                    {msg.attachedSajuCard && packet && (
                      <View style={styles.inlineSajuDeck}>
                        <TouchableOpacity
                          style={styles.sheetToggleBar}
                          onPress={() => setShowFullSheet((v) => !v)}
                          activeOpacity={0.85}
                        >
                          <Text style={styles.sheetToggleText}>
                            🧭 확정 사주 원국표 & 8단계 정밀 감정서{' '}
                            {showFullSheet ? '접기 ▲' : '펼쳐보기 ▼'}
                          </Text>
                        </TouchableOpacity>

                        {showFullSheet && (
                          <View style={{ gap: 14 }}>
                            <SajuPillarBoard packet={packet} />
                            <RoastHubAndReport
                              packet={packet}
                              personaId={activePersonaId}
                              onCrossReadPersona={handleSelectPersona}
                              onRunInAppRoast={() => void handleRerunWithAd(packet)}
                              isAnalyzing={isAnalyzing}
                              roastMarkdown={roastMarkdown}
                              errorMessage={aiError}
                            />
                          </View>
                        )}
                      </View>
                    )}
                  </View>
                );
              })}

              {showInlineAlarmPrompt && packet && (
                <View style={styles.alarmAskCard}>
                  <Text style={[styles.alarmAskSpeaker, { color: activePersona.theme.primary }]}>
                    {activePersona.displayName}
                  </Text>
                  <Text style={styles.alarmAskText}>
                    “{activePersona.copy.alarmPromptLine}”
                  </Text>
                  <View style={styles.alarmAskRow}>
                    {[
                      { label: '07:30', h: 7, m: 30 },
                      { label: '08:00', h: 8, m: 0 },
                      { label: '09:00', h: 9, m: 0 },
                    ].map((preset) => (
                      <TouchableOpacity
                        key={preset.label}
                        style={styles.alarmAskBtn}
                        onPress={async () => {
                          const ilju = `${packet.pillars.day.ganjiKo}(${packet.pillars.day.ganjiHanja})일주`;
                          const res = await scheduleDailyFortuneAlarm(preset.h, preset.m, ilju);
                          setDailyAlarmSetting(res.setting);
                          setShowInlineAlarmPrompt(false);
                          sayAsHyunmuk(
                            res.ok
                              ? `좋다! 매일 ${formatAlarmTimeKo(preset.h, preset.m)}에 오늘의 일진 운세를 일러주마.`
                              : res.message,
                            'idle',
                            { clipId: 'alarm_confirm', speakNow: true }
                          );
                        }}
                      >
                        <Text style={styles.alarmAskBtnText}>{preset.label}</Text>
                      </TouchableOpacity>
                    ))}
                    <TouchableOpacity
                      style={styles.alarmAskBtn}
                      onPress={async () => {
                        const updated = await markAlarmPromptAsked();
                        setDailyAlarmSetting(updated);
                        setShowInlineAlarmPrompt(false);
                        setShowDailyFortuneModal(true);
                      }}
                    >
                      <Text style={styles.alarmAskBtnText}>직접 선택</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.alarmAskSkipBtn}
                      onPress={async () => {
                        const next = await disableDailyFortuneAlarm();
                        setDailyAlarmSetting(next);
                        setShowInlineAlarmPrompt(false);
                      }}
                    >
                      <Text style={styles.alarmAskSkipText}>안 받음</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              <View style={styles.footerMini}>
                <Text style={styles.footerBrandText}>
                  © 2026 지름신 스튜디오 · COMMUTE STUDIO
                </Text>
                <TouchableOpacity
                  onPress={() =>
                    Linking.openURL('https://poloya6875.github.io/sajuai/privacy.html')
                  }
                >
                  <Text style={styles.privacyMiniText}>
                    개인정보처리방침 · 명리학 엔터테인먼트 안내
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>

          {/* 하단 음성 지원 프롬프트 입력 바 */}
          <View style={styles.bottomBarShell}>
            <View style={styles.centerCol}>
              <VoicePromptBar
                quickChips={quickChips}
                placeholder={
                  packet
                    ? isAdFree
                      ? `${activePersona.shortName}에게 궁금한 걸 물어보세요`
                      : chatTurnsSinceAd === ADMOB_CONFIG.CHAT_AD_INTERVAL - 1
                        ? '💬 다음 질문 시 짧은 복채 광고 후 무료 상담 5회가 연장됩니다'
                        : `${activePersona.shortName}에게 물어보세요 (무료 문답 ${ADMOB_CONFIG.CHAT_AD_INTERVAL - chatTurnsSinceAd}회 후 광고)`
                    : '🎙️ 마이크를 누르거나 생년월일·시간·지역·성별을 말해 보세요'
                }
                disabled={isChatReplying}
                directGeminiKey={providerKeys.gemini || null}
                onSendPrompt={handleUserPrompt}
              />
            </View>
          </View>
        </View>

        {/* 수동 입력 모달 (원하는 분만 사용) */}
        <Modal
          visible={showManualModal}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setShowManualModal(false)}
        >
          <View style={styles.modalBackdrop}>
            <View style={styles.modalSheet}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>📋 수동으로 출생 정보 정확히 넣기</Text>
                <TouchableOpacity
                  style={styles.modalCloseBtn}
                  onPress={() => setShowManualModal(false)}
                >
                  <Text style={styles.modalCloseText}>닫기 ✕</Text>
                </TouchableOpacity>
              </View>
              <ScrollView keyboardShouldPersistTaps="handled">
                <BirthInputCard
                  initialValue={
                    packet ? packet.input : DEFAULT_MANUAL_INPUT
                  }
                  onSubmit={(manualInput) => {
                    try {
                      calculatePrecisionSaju(manualInput);
                      setShowManualModal(false);
                      const summaryMsg = `${manualInput.year}년 ${manualInput.month}월 ${
                        manualInput.day
                      }일 (${manualInput.calendarType === 'solar' ? '양력' : '음력'}) ${
                        manualInput.hourUnknown
                          ? '시간미상'
                          : `${manualInput.hour}시 ${manualInput.minute}분`
                      } · ${manualInput.gender === 'male' ? '남성' : '여성'}`;
                      setMessages((prev) => [
                        ...prev,
                        { id: `usr-m-${Date.now()}`, sender: 'user', text: summaryMsg },
                      ]);
                      void lockInSajuAndRoast(manualInput);
                    } catch (e: unknown) {
                      setManualValidationError(
                        e instanceof Error ? e.message : '입력값 오류'
                      );
                    }
                  }}
                  validationError={manualValidationError}
                />
              </ScrollView>
            </View>
          </View>
        </Modal>

        {/* 상단 [⋮ 메뉴 -> AI설정] 전용 모달 (제미나이·GPT·클로드·뮤즈·그록 직통 연동) */}
        <AiSettingsModal
          visible={showAiSettingsModal}
          onClose={() => setShowAiSettingsModal(false)}
          packet={packet}
          activeProvider={activeProvider}
          providerKeys={providerKeys}
          onSelectProvider={async (id) => {
            setActiveProvider(id);
            await saveActiveProvider(id);
          }}
          onSaveProviderKeys={async (nextKeys) => {
            setProviderKeys(nextKeys);
            await saveProviderKeys(nextKeys);
          }}
          onImportExternalMarkdown={(md) => {
            setRoastMarkdown(md);
            setShowFullSheet(true);
            setPendingBridgeTarget(null);
          }}
          onBridgeLaunched={(targetName) => {
            setPendingBridgeTarget(targetName);
            setShowAiSettingsModal(false);
          }}
          onRerunAnalysis={packet ? () => void handleRerunWithAd(packet) : undefined}
        />

        {/* 점괘 요청 및 5회 대화마다 노출되는 15초 복채 영상 모달 (웹 및 네이티브 폴백 겸용) */}
        <DivinationAdModal
          visible={showFallbackAdModal}
          adReason={adModalReason}
          isAiReadyInBackground={
            adModalReason === 'chat_interval'
              ? isChatAdBgReady
              : Boolean(roastMarkdown) && !isAnalyzing
          }
          onComplete={() => {
            setShowFallbackAdModal(false);
            const cb = pendingAdRevealRef.current;
            pendingAdRevealRef.current = null;
            if (cb) cb();
          }}
        />

        {/* 광고제거 결제 모달 */}
        <Modal
          visible={showRemoveAdsModal}
          animationType="fade"
          transparent={true}
          onRequestClose={() => setShowRemoveAdsModal(false)}
        >
          <View style={styles.removeAdsBackdrop}>
            <View style={styles.removeAdsCard}>
              <Text style={styles.removeAdsTitle}>광고제거</Text>
              <Text style={styles.removeAdsDesc}>
                {isAdFree
                  ? '광고제거가 이미 적용되어 있습니다.'
                  : '1회 결제로 앱 내 모든 광고가 나오지 않습니다.'}
              </Text>

              {billingMsg && (
                <Text style={styles.removeAdsMsg}>{billingMsg}</Text>
              )}

              {!isAdFree && (
                <TouchableOpacity
                  style={[styles.removeAdsBuyBtn, billingBusy && { opacity: 0.6 }]}
                  disabled={billingBusy}
                  onPress={async () => {
                    setBillingBusy(true);
                    setBillingMsg(null);
                    const res = await buyAdFree();
                    setBillingBusy(false);
                    if (res.purchased) {
                      setIsAdFree(true);
                      setBillingMsg(res.message ?? '광고제거가 적용되었습니다.');
                    } else if (res.message) {
                      setBillingMsg(res.message);
                    }
                  }}
                >
                  <Text style={styles.removeAdsBuyBtnText}>
                    {billingBusy ? '처리 중...' : `광고제거 (${adFreePriceLabel})`}
                  </Text>
                </TouchableOpacity>
              )}

              <View style={styles.removeAdsFooterRow}>
                <TouchableOpacity
                  style={styles.removeAdsSubBtn}
                  disabled={billingBusy}
                  onPress={async () => {
                    setBillingBusy(true);
                    setBillingMsg(null);
                    const res = await restoreAdFreePurchase();
                    setBillingBusy(false);
                    if (res.restored) setIsAdFree(true);
                    setBillingMsg(res.message);
                  }}
                >
                  <Text style={styles.removeAdsSubBtnText}>구매 복원</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.removeAdsSubBtn}
                  onPress={() => setShowRemoveAdsModal(false)}
                >
                  <Text style={styles.removeAdsSubBtnText}>닫기</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        <DailyFortuneModal
          visible={showDailyFortuneModal}
          personaId={activePersonaId}
          packet={fallbackDailyPacket}
          recentSlots={recentSlots}
          alarmSetting={dailyAlarmSetting}
          onUpdateAlarm={setDailyAlarmSetting}
          onClose={() => setShowDailyFortuneModal(false)}
        />

        <CompatibilityModal
          visible={showCompatibilityModal}
          personaId={activePersonaId}
          currentPacket={fallbackDailyPacket}
          recentSlots={recentSlots}
          onClose={() => setShowCompatibilityModal(false)}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#07080F',
  },
  flexOne: {
    flex: 1,
  },
  mainShell: {
    flex: 1,
    width: '100%',
    overflow: 'hidden',
    alignItems: 'center',
  },
  stagePadding: {
    width: '100%',
    maxWidth: 560,
    minWidth: 0,
    paddingHorizontal: 10,
    paddingTop: 6,
    paddingBottom: 6,
  },
  bridgeReturnBar: {
    width: '100%',
    maxWidth: 536,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#241B10',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#D4AF37',
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 4,
    gap: 8,
  },
  bridgeReturnText: {
    flex: 1,
    color: '#F3CF7A',
    fontSize: 12,
    fontWeight: '800',
  },
  bridgeReturnBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  bridgeApplyBtn: {
    backgroundColor: '#D4AF37',
    borderRadius: 7,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  bridgeApplyBtnText: {
    color: '#090A10',
    fontSize: 11.5,
    fontWeight: '900',
  },
  bridgeDismissBtn: {
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  bridgeDismissText: {
    color: '#94A3B8',
    fontSize: 13,
    fontWeight: '800',
  },
  chatScroll: {
    flex: 1,
    width: '100%',
  },
  chatScrollContent: {
    width: '100%',
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  centerCol: {
    width: '100%',
    maxWidth: 560,
    minWidth: 0,
    gap: 12,
  },
  masterBlock: {
    gap: 10,
  },
  masterBubbleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
  },
  chatAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#D4AF37',
    marginTop: 2,
  },
  masterBubble: {
    flex: 1,
    backgroundColor: '#131624',
    borderRadius: 18,
    borderTopLeftRadius: 4,
    padding: 14,
    borderWidth: 1,
    borderColor: '#2B304A',
    gap: 6,
  },
  masterBubbleTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  masterName: {
    color: '#F3CF7A',
    fontSize: 13,
    fontWeight: '900',
  },
  replayVoiceBtn: {
    backgroundColor: '#1E2236',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#363D5E',
  },
  replayVoiceBtnLoading: {
    backgroundColor: '#292011',
    borderColor: '#F59E0B',
  },
  replayVoiceBtnPlaying: {
    backgroundColor: '#2C111B',
    borderColor: '#F43F5E',
  },
  replayVoiceText: {
    color: '#CBD5E1',
    fontSize: 11,
    fontWeight: '700',
  },
  userBubbleRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  userBubble: {
    maxWidth: '82%',
    backgroundColor: '#2A111E',
    borderRadius: 18,
    borderTopRightRadius: 4,
    paddingVertical: 11,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: '#E11D48',
    gap: 3,
  },
  voiceSentTag: {
    color: '#F3CF7A',
    fontSize: 10.5,
    fontWeight: '800',
  },
  userBubbleText: {
    color: '#FFF1F2',
    fontSize: 14.5,
    fontWeight: '700',
    lineHeight: 21,
  },
  inlineSajuDeck: {
    marginTop: 4,
    gap: 10,
  },
  sheetToggleBar: {
    backgroundColor: '#1A1626',
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#D4AF37',
    alignItems: 'center',
  },
  sheetToggleText: {
    color: '#F3CF7A',
    fontSize: 13.5,
    fontWeight: '900',
  },
  bottomBarShell: {
    width: '100%',
    backgroundColor: '#0A0C14',
    alignItems: 'center',
  },
  footerMini: {
    paddingVertical: 10,
    alignItems: 'center',
    gap: 3,
  },
  footerBrandText: {
    color: '#94A3B8',
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1.1,
  },
  privacyMiniText: {
    color: '#64748B',
    fontSize: 11,
    textDecorationLine: 'underline',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.78)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    maxHeight: '88%',
    backgroundColor: '#0B0D16',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 16,
    borderTopWidth: 1.5,
    borderColor: '#D4AF37',
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    color: '#F3CF7A',
    fontSize: 16,
    fontWeight: '900',
  },
  modalCloseBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: '#1B1F30',
    borderRadius: 8,
  },
  modalCloseText: {
    color: '#E2E8F0',
    fontSize: 12.5,
    fontWeight: '800',
  },
  removeAdsBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  removeAdsCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#111422',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#2B304A',
    padding: 20,
    gap: 14,
  },
  removeAdsTitle: {
    color: '#F8FAFC',
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
  },
  removeAdsDesc: {
    color: '#CBD5E1',
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
  },
  removeAdsMsg: {
    color: '#F3CF7A',
    fontSize: 12.5,
    fontWeight: '700',
    textAlign: 'center',
  },
  removeAdsBuyBtn: {
    backgroundColor: '#D4AF37',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  removeAdsBuyBtnText: {
    color: '#090A10',
    fontSize: 14.5,
    fontWeight: '900',
  },
  removeAdsFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  removeAdsSubBtn: {
    flex: 1,
    backgroundColor: '#1B1F30',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  removeAdsSubBtnText: {
    color: '#CBD5E1',
    fontSize: 13,
    fontWeight: '700',
  },
  alarmAskCard: {
    backgroundColor: '#15192B',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#D4AF37',
    gap: 10,
  },
  alarmAskSpeaker: {
    color: '#F3CF7A',
    fontSize: 12.5,
    fontWeight: '900',
  },
  alarmAskText: {
    color: '#F8FAFC',
    fontSize: 13.5,
    lineHeight: 20,
    fontWeight: '700',
  },
  alarmAskRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  alarmAskBtn: {
    backgroundColor: '#232842',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#D4AF37',
  },
  alarmAskBtnText: {
    color: '#F3CF7A',
    fontSize: 12.5,
    fontWeight: '800',
  },
  alarmAskSkipBtn: {
    backgroundColor: '#181C2E',
    borderRadius: 8,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#333A56',
  },
  alarmAskSkipText: {
    color: '#94A3B8',
    fontSize: 12.5,
    fontWeight: '700',
  },
});
