import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Image,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  BirthInput,
  SajuAnalysisPacket,
  calculatePrecisionSaju,
} from './src/engine/sajuEngine';
import {
  checkPendingWebOAuthCallback,
  generateHardRoastAnalysis,
  getSavedAuthState,
  logoutOpenRouter,
  saveDirectGeminiKey,
  saveSelectedModel,
  signInWithOpenRouterOAuth,
} from './src/services/aiService';
import { BirthInputCard } from './src/components/BirthInputCard';
import { SajuPillarBoard } from './src/components/SajuPillarBoard';
import { RoastHubAndReport } from './src/components/RoastHubAndReport';

const IMG_HERO = require('./assets/characters/master_hero.jpg');
const LAST_BIRTH_STORAGE_KEY = '@sajuai_last_birth_input';

const DEFAULT_BIRTH_INPUT: BirthInput = {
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

export default function App() {
  const [birthInput, setBirthInput] = useState<BirthInput>(DEFAULT_BIRTH_INPUT);
  const [packet, setPacket] = useState<SajuAnalysisPacket | null>(null);
  const [showForm, setShowForm] = useState<boolean>(true);
  const [validationError, setValidationError] = useState<string | null>(null);

  // AI 인증 & 분석 상태
  const [openRouterToken, setOpenRouterToken] = useState<string | null>(null);
  const [directGeminiKey, setDirectGeminiKey] = useState<string | null>(null);
  const [selectedModel, setSelectedModel] = useState<string>('google/gemini-2.5-flash');
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [roastMarkdown, setRoastMarkdown] = useState<string>('');
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        // 1. 저장된 출생 정보 복원 (OAuth 리다이렉트 복귀 시에도 바로 이어지도록)
        const savedInputJson = await AsyncStorage.getItem(LAST_BIRTH_STORAGE_KEY);
        if (savedInputJson) {
          const parsedInput: BirthInput = JSON.parse(savedInputJson);
          setBirthInput(parsedInput);
          const restoredPacket = calculatePrecisionSaju(parsedInput);
          setPacket(restoredPacket);
        }

        // 2. 저장된 AI 인증 토큰 복원
        const auth = await getSavedAuthState();
        setOpenRouterToken(auth.openRouterToken);
        setDirectGeminiKey(auth.directGeminiKey);
        setSelectedModel(auth.selectedModel);

        // 3. 웹 OAuth 콜백(?code=...) 확인 및 자동 토큰 교환
        const exchangedToken = await checkPendingWebOAuthCallback();
        if (exchangedToken) {
          setOpenRouterToken(exchangedToken);
          if (savedInputJson) {
            setShowForm(false);
          }
        }
      } catch (err) {
        console.warn('Init restore warning:', err);
      }
    })();
  }, []);

  const handleCalculateSaju = async (newInput: BirthInput) => {
    try {
      setValidationError(null);
      const computed = calculatePrecisionSaju(newInput);
      setBirthInput(newInput);
      setPacket(computed);
      setRoastMarkdown('');
      setAiError(null);
      setShowForm(false);
      await AsyncStorage.setItem(LAST_BIRTH_STORAGE_KEY, JSON.stringify(newInput));
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : '만세력 계산 중 오류가 발생했습니다.';
      setValidationError(msg);
    }
  };

  const handleLoginOpenRouter = async () => {
    try {
      setAiError(null);
      const token = await signInWithOpenRouterOAuth();
      if (token) {
        setOpenRouterToken(token);
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : '로그인 연동 중 오류가 발생했습니다.';
      setAiError(msg);
    }
  };

  const handleLogoutOpenRouter = async () => {
    await logoutOpenRouter();
    setOpenRouterToken(null);
  };

  const handleSelectModel = async (modelId: string) => {
    setSelectedModel(modelId);
    await saveSelectedModel(modelId);
  };

  const handleSaveDirectKey = async (key: string) => {
    await saveDirectGeminiKey(key);
    setDirectGeminiKey(key.trim() || null);
  };

  const handleRunInAppRoast = async (systemPrompt: string, userPrompt: string) => {
    try {
      setIsAnalyzing(true);
      setAiError(null);
      const resultMd = await generateHardRoastAnalysis({
        systemPrompt,
        userPrompt,
        modelId: selectedModel,
        openRouterToken,
        directGeminiKey,
      });
      setRoastMarkdown(resultMd);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'AI 분석 요청 중 오류가 발생했습니다.';
      setAiError(msg);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <StatusBar style="light" />
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            {/* 중앙 최대 폭 제한 (태블릿/웹에서도 모바일 앱 비율 유지) */}
            <View style={styles.centerColumn}>
              {/* 히어로 배너 (현묵 도사 메인 캐릭터) */}
              <View style={styles.heroCard}>
                <Image source={IMG_HERO} style={styles.heroImage} resizeMode="cover" />
                <View style={styles.heroTextBox}>
                  <View style={styles.heroTopPillRow}>
                    <Text style={styles.heroModePill}>🔥 HARD ROAST MODE 10/10</Text>
                    <Text style={styles.heroSubPill}>자평진전 × 실전명리 교차검증</Text>
                  </View>
                  <Text style={styles.heroTitle}>현묵(玄墨) 초정밀 사주 감정소</Text>
                  <Text style={styles.heroQuote}>
                    {`“듣기 좋은 위로 따윈 기대하지 마라. 네 사주 원국에 박힌 행동 패턴과 자기모순만 정확히 도려내 주지.”`}
                  </Text>
                </View>
              </View>

              {/* 결과 화면일 때 출생정보 접기/펼치기 전환 바 */}
              {packet && !showForm && (
                <TouchableOpacity
                  style={styles.editBirthBar}
                  onPress={() => setShowForm(true)}
                  activeOpacity={0.85}
                >
                  <Text style={styles.editBirthText}>
                    ✏️ 다른 사주 넣기 / 출생정보·매운맛 수정하기
                  </Text>
                </TouchableOpacity>
              )}

              {/* 출생 정보 입력 폼 */}
              {showForm && (
                <BirthInputCard
                  initialValue={birthInput}
                  onSubmit={handleCalculateSaju}
                  validationError={validationError}
                />
              )}

              {/* 이미 계산된 원국이 있고 폼이 열려 있을 때 결과로 돌아가기 버튼 */}
              {packet && showForm && (
                <TouchableOpacity
                  style={styles.backToResultBtn}
                  onPress={() => setShowForm(false)}
                >
                  <Text style={styles.backToResultText}>
                    기존 산출된 원국 & 리포트 바로 보기 ▼
                  </Text>
                </TouchableOpacity>
              )}

              {/* 정밀 만세력 원국표 + 현묵 도사 팩폭 허브 & 리포트 */}
              {packet && !showForm && (
                <>
                  <SajuPillarBoard packet={packet} />
                  <RoastHubAndReport
                    packet={packet}
                    openRouterToken={openRouterToken}
                    directGeminiKey={directGeminiKey}
                    selectedModel={selectedModel}
                    onSelectModel={handleSelectModel}
                    onLoginOpenRouter={handleLoginOpenRouter}
                    onLogoutOpenRouter={handleLogoutOpenRouter}
                    onSaveDirectKey={handleSaveDirectKey}
                    onRunInAppRoast={handleRunInAppRoast}
                    isAnalyzing={isAnalyzing}
                    roastMarkdown={roastMarkdown}
                    onImportExternalMarkdown={(md) => setRoastMarkdown(md)}
                    errorMessage={aiError}
                  />
                </>
              )}

              <View style={styles.footer}>
                <Text style={styles.footerText}>
                  본 앱의 만세력은 천문 24절기(분 단위)·역대 표준자오선·서머타임·지역 경도 보정을 반영해 산출하며, 사주 해석은 과학적 확정 예언이 아닌 명리학 체계 내부의 성향 분석입니다.
                </Text>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#08090F',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 42,
    alignItems: 'center',
  },
  centerColumn: {
    width: '100%',
    maxWidth: 540,
    gap: 14,
  },
  heroCard: {
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#10121B',
    borderWidth: 1.2,
    borderColor: '#2B253A',
  },
  heroImage: {
    width: '100%',
    height: 250,
    backgroundColor: '#08090F',
  },
  heroTextBox: {
    padding: 16,
    gap: 6,
    backgroundColor: '#10121C',
    borderTopWidth: 1,
    borderTopColor: '#292238',
  },
  heroTopPillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 2,
  },
  heroModePill: {
    backgroundColor: '#2C0F1B',
    color: '#FF4D6D',
    fontSize: 11,
    fontWeight: '900',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E11D48',
  },
  heroSubPill: {
    backgroundColor: '#1F1B12',
    color: '#F3CF7A',
    fontSize: 11,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#69531E',
  },
  heroTitle: {
    color: '#F8FAFC',
    fontSize: 21,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  heroQuote: {
    color: '#94A3B8',
    fontSize: 13,
    lineHeight: 19,
  },
  editBirthBar: {
    backgroundColor: '#171A29',
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#2F3552',
    alignItems: 'center',
  },
  editBirthText: {
    color: '#F3CF7A',
    fontSize: 13,
    fontWeight: '800',
  },
  backToResultBtn: {
    paddingVertical: 8,
    alignItems: 'center',
  },
  backToResultText: {
    color: '#94A3B8',
    fontSize: 12.5,
    fontWeight: '700',
  },
  footer: {
    marginTop: 12,
    paddingHorizontal: 6,
  },
  footerText: {
    color: '#475569',
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
  },
});
