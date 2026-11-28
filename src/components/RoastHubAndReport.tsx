import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Share,
  ActivityIndicator,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { SajuAnalysisPacket } from '../engine/sajuEngine';
import { buildInstantRoastPreview } from '../engine/instantRoastPreview';
import { buildHardRoastPrompt, parseRoastReport } from '../engine/roastPrompt';
import {
  CURATED_MODELS,
  EXTERNAL_AI_BRIDGES,
  ExternalBridgeTarget,
  FREE_INSTANT_MODEL_ID,
  launchExternalAiBridge,
} from '../services/aiService';
import { MarkdownBody } from './MarkdownBody';

const IMG_ANALYZING = require('../../assets/characters/master_analyzing.jpg');
const IMG_AVATAR = require('../../assets/characters/master_roast_avatar.jpg');

interface Props {
  packet: SajuAnalysisPacket;
  openRouterToken: string | null;
  directGeminiKey: string | null;
  selectedModel: string;
  onSelectModel: (id: string) => void;
  onLoginOpenRouter: () => Promise<void>;
  onLogoutOpenRouter: () => Promise<void>;
  onSaveDirectKey: (key: string) => Promise<void>;
  onRunInAppRoast: (systemPrompt: string, userPrompt: string) => Promise<void>;
  isAnalyzing: boolean;
  roastMarkdown: string;
  onImportExternalMarkdown: (md: string) => void;
  errorMessage: string | null;
}

export const RoastHubAndReport: React.FC<Props> = ({
  packet,
  openRouterToken,
  directGeminiKey,
  selectedModel,
  onSelectModel,
  onLoginOpenRouter,
  onLogoutOpenRouter,
  onSaveDirectKey,
  onRunInAppRoast,
  isAnalyzing,
  roastMarkdown,
  onImportExternalMarkdown,
  errorMessage,
}) => {
  const [largeText, setLargeText] = useState<boolean>(true); // 어르신 가독성을 위해 큰 글씨 기본 활성화
  const [showAdvancedAi, setShowAdvancedAi] = useState<boolean>(false);
  const [connectionTab, setConnectionTab] = useState<'oauth' | 'bridge'>('oauth');
  const [showKeyInput, setShowKeyInput] = useState(false);
  const [keyDraft, setKeyDraft] = useState(directGeminiKey || '');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteDraft, setPasteDraft] = useState('');
  const [activeSectionId, setActiveSectionId] = useState<string>('ALL');

  const preview = buildInstantRoastPreview(packet);
  const prompts = buildHardRoastPrompt(packet);
  const parsed = parseRoastReport(roastMarkdown);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3800);
  };

  const handleBridgeClick = async (target: ExternalBridgeTarget) => {
    await launchExternalAiBridge(target, prompts.combinedForBridge);
    showToast(
      `✅ 정밀 만세력+팩폭 프롬프트 복사 완료! 열린 ${target.name} 입력창에 붙여넣기만 누르세요.`
    );
  };

  const handleCopyPromptOnly = async () => {
    await Clipboard.setStringAsync(prompts.combinedForBridge);
    showToast('✅ 초정밀 만세력 + HARD ROAST 전체 프롬프트가 클립보드에 복사되었습니다!');
  };

  const handlePasteFromClipboard = async () => {
    const clip = await Clipboard.getStringAsync();
    if (clip && clip.trim().length > 40) {
      onImportExternalMarkdown(clip);
      setActiveSectionId('ALL');
      showToast('🔥 AI 답변을 불러와 프리미엄 리포트 카드로 변환했습니다!');
    } else {
      setShowPasteBox(true);
      showToast('클립보드가 비어 있습니다. 아래 입력창에 직접 붙여넣어 주세요.');
    }
  };

  const handleShareRoast = async () => {
    const oneLiner = parsed.finalOneLiner || preview.spicyOneLiner;
    const shareText =
      `🔥 [현묵 도사 — 초정밀 사주 감정서]\n` +
      `• 원국: ${packet.pillars.year.ganjiKo}년 ${packet.pillars.month.ganjiKo}월 ${packet.pillars.day.ganjiKo}일 ${
        packet.pillars.hour ? packet.pillars.hour.ganjiKo + '시' : '(삼주)'
      }\n` +
      `• 구조: ${packet.structure.gyeokguk} / ${packet.structure.strengthLabel}\n` +
      `💥 한 줄 핵심 평:\n“${oneLiner}”\n` +
      `👉 무료 사주 보러가기: https://poloya6875.github.io/sajuai/`;

    await Clipboard.setStringAsync(shareText);
    try {
      await Share.share({ message: shareText });
    } catch {
      showToast('✅ 사주 요약 카드가 복사되었습니다! 카카오톡 대화창에 붙여넣어 공유해 보세요.');
    }
  };

  const isUsingFreeAuto =
    selectedModel === FREE_INSTANT_MODEL_ID || (!openRouterToken && !directGeminiKey);

  return (
    <View style={styles.container}>
      {/* 1. 현묵 도사의 즉시 원국 선제 브리핑 */}
      <View style={styles.previewCard}>
        <View style={styles.previewHeader}>
          <Image source={IMG_AVATAR} style={styles.avatarImg} />
          <View style={{ flex: 1 }}>
            <View style={styles.badgeRow}>
              <Text style={styles.masterTag}>현묵(玄墨) 도사의 핵심 원국 진단</Text>
              <Text style={styles.instantTag}>즉시 판독</Text>
            </View>
            <Text style={styles.previewEvidence}>{preview.evidenceLine}</Text>
          </View>
        </View>

        <Text style={[styles.previewHeadline, largeText && { fontSize: 17.5, lineHeight: 25 }]}>
          {preview.headline}
        </Text>
        <Text style={[styles.previewBody, largeText && { fontSize: 16, lineHeight: 25 }]}>
          {preview.behaviorPattern}
        </Text>

        <View style={styles.spicyBox}>
          <Text style={styles.spicyLabel}>🔥 핵심 한 줄 팩폭</Text>
          <Text style={[styles.spicyQuote, largeText && { fontSize: 16, lineHeight: 24 }]}>
            {`“${preview.spicyOneLiner}”`}
          </Text>
        </View>

        <View style={styles.flagsWrap}>
          {preview.structuralFlags.map((f, idx) => (
            <View key={idx} style={styles.flagItem}>
              <Text style={[styles.flagBadge, largeText && { fontSize: 14 }]}>▸ {f.badge}</Text>
              <Text style={[styles.flagDetail, largeText && { fontSize: 14.5, lineHeight: 22 }]}>
                {f.detail}
              </Text>
            </View>
          ))}
        </View>
      </View>

      {/* 토스트 알림 */}
      {toastMsg && (
        <View style={styles.toastBanner}>
          <Text style={styles.toastText}>{toastMsg}</Text>
        </View>
      )}

      {/* 에러 발생 시 재시도 안내 카드 */}
      {errorMessage && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>⚠️ {errorMessage}</Text>
          <TouchableOpacity
            style={styles.retryBtn}
            onPress={() => onRunInAppRoast(prompts.systemPrompt, prompts.userPrompt)}
          >
            <Text style={styles.retryBtnText}>🔄 무료 AI 사주 풀이 다시 받기</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* 아직 AI 리포트가 없고 분석 중도 아닐 때 원터치 무료 실행 버튼 표시 */}
      {!isAnalyzing && parsed.sections.length === 0 && (
        <TouchableOpacity
          style={styles.oneTapFreeBtn}
          onPress={() => onRunInAppRoast(prompts.systemPrompt, prompts.userPrompt)}
          activeOpacity={0.85}
        >
          <Text style={styles.oneTapFreeBtnTitle}>
            🔥 무료 AI 정밀 사주 감정서 바로 보기
          </Text>
          <Text style={styles.oneTapFreeBtnSub}>
            로그인 · 회원가입 없이 터치 한 번으로 8단계 상세 풀이가 시작됩니다
          </Text>
        </TouchableOpacity>
      )}

      {/* 2. 분석 중 현묵 도사 일러스트 연출 (스트리밍 시작 전 대기 구간) */}
      {isAnalyzing && parsed.sections.length === 0 && (
        <View style={styles.analyzingCard}>
          <Image source={IMG_ANALYZING} style={styles.analyzingHeroImg} resizeMode="cover" />
          <View style={styles.analyzingOverlay}>
            <ActivityIndicator size="large" color="#FF3358" />
            <Text style={styles.analyzingTitle}>
              {`“잠시만 기다려라. 사주 여덟 글자와 대운 흐름을 낱낱이 읽고 있다.”`}
            </Text>
            <Text style={styles.analyzingSub}>
              로그인 없이 무료 AI가 상세 감정서를 작성 중입니다 (약 10~20초 소요)
            </Text>
          </View>
        </View>
      )}

      {/* 3. 8단계 초정밀 HARD ROAST 리포트 뷰어 (실시간 스트리밍 중에도 즉시 표시!) */}
      {parsed.sections.length > 0 && (
        <View style={styles.reportWrapper}>
          <View style={styles.reportTopHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.reportMainTitle}>
                📜 현묵 도사의 상세 사주 감정서
              </Text>
              {isAnalyzing && (
                <Text style={styles.streamingLiveBadge}>
                  ✍️ 실시간으로 감정서를 써 내려가는 중입니다...
                </Text>
              )}
            </View>

            <View style={styles.headerActionRow}>
              <TouchableOpacity
                style={[styles.fontToggleBtn, largeText && styles.fontToggleBtnActive]}
                onPress={() => setLargeText((v) => !v)}
              >
                <Text
                  style={[
                    styles.fontToggleBtnText,
                    largeText && styles.fontToggleBtnTextActive,
                  ]}
                >
                  {largeText ? '🔍 큰글씨 켜짐' : '가+ 큰글씨'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.shareMiniBtn} onPress={handleShareRoast}>
                <Text style={styles.shareMiniBtnText}>카톡 공유</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* 섹션 필터 탭 */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.secFilterRow}>
              <TouchableOpacity
                style={[
                  styles.secChip,
                  activeSectionId === 'ALL' && styles.secChipActive,
                ]}
                onPress={() => setActiveSectionId('ALL')}
              >
                <Text
                  style={[
                    styles.secChipText,
                    activeSectionId === 'ALL' && styles.secChipTextActive,
                  ]}
                >
                  전체 이어보기 ({parsed.sections.length})
                </Text>
              </TouchableOpacity>
              {parsed.sections.map((sec) => (
                <TouchableOpacity
                  key={sec.id}
                  style={[
                    styles.secChip,
                    activeSectionId === sec.id && styles.secChipActive,
                  ]}
                  onPress={() => setActiveSectionId(sec.id)}
                >
                  <Text
                    style={[
                      styles.secChipText,
                      activeSectionId === sec.id && styles.secChipTextActive,
                    ]}
                  >
                    {sec.title.length > 14 ? sec.title.slice(0, 14) + '…' : sec.title}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>

          {/* 섹션별 카드 렌더링 */}
          {parsed.sections
            .filter((sec) => activeSectionId === 'ALL' || sec.id === activeSectionId)
            .map((sec) => (
              <View key={sec.id} style={styles.sectionCard}>
                <Text style={[styles.sectionCardTitle, largeText && { fontSize: 19.5 }]}>
                  {sec.title}
                </Text>
                <View style={styles.sectionTitleBar} />
                <MarkdownBody content={sec.body} largeText={largeText} />
              </View>
            ))}

          {/* 스트리밍 완료 후 표시되는 하단 요약 부적 & 다시 생성 버튼 */}
          {!isAnalyzing && (
            <View style={styles.talismanCard}>
              <View style={styles.talismanHeader}>
                <Image source={IMG_AVATAR} style={styles.talismanAvatar} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.talismanLabel}>현묵(玄墨) 최종 한 줄 요약 부적</Text>
                  <Text style={styles.talismanMeta}>
                    {packet.pillars.day.ganjiKo}({packet.pillars.day.ganjiHanja})일주 ·{' '}
                    {packet.structure.gyeokguk}
                  </Text>
                </View>
              </View>

              <Text style={[styles.talismanQuote, largeText && { fontSize: 18.5, lineHeight: 28 }]}>
                {`“${parsed.finalOneLiner || preview.spicyOneLiner}”`}
              </Text>

              <TouchableOpacity
                style={styles.talismanShareBtn}
                onPress={handleShareRoast}
                activeOpacity={0.85}
              >
                <Text style={styles.talismanShareText}>
                  📲 가족 · 지인에게 사주 결과 공유하기
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.regenSimpleBtn}
                onPress={() => onRunInAppRoast(prompts.systemPrompt, prompts.userPrompt)}
              >
                <Text style={styles.regenSimpleText}>🔄 다른 표현으로 사주 풀이 다시 받아보기</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}

      {/* 4. 고급 설정 아코디언 (어르신들에게는 혼란을 주지 않도록 접어둠) */}
      <TouchableOpacity
        style={styles.advancedAccordionBtn}
        onPress={() => setShowAdvancedAi((v) => !v)}
        activeOpacity={0.8}
      >
        <Text style={styles.advancedAccordionText}>
          ⚙️ 고급 설정: 다른 AI 모델(Claude·Gemini·ChatGPT) 연결하기{' '}
          {isUsingFreeAuto ? '(현재: 무로그인 자동 무료 모드)' : '(고급 모델 선택됨)'}{' '}
          {showAdvancedAi ? '▲' : '▼'}
        </Text>
      </TouchableOpacity>

      {showAdvancedAi && (
        <View style={styles.hubCard}>
          <Text style={styles.hubTitle}>⚡ 전문가용 멀티 AI 모델 & 외부 앱 연동</Text>
          <Text style={styles.hubSub}>
            기본 무료 AI 외에 본인의 유료 ChatGPT·Claude·Gemini 계정을 연결해 비교해 볼 수 있습니다.
          </Text>

          <View style={styles.modeTabs}>
            <TouchableOpacity
              style={[styles.modeTab, connectionTab === 'oauth' && styles.modeTabActive]}
              onPress={() => setConnectionTab('oauth')}
            >
              <Text
                style={[
                  styles.modeTabText,
                  connectionTab === 'oauth' && styles.modeTabTextActive,
                ]}
              >
                모델 선택 / 통합 로그인
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modeTab, connectionTab === 'bridge' && styles.modeTabActive]}
              onPress={() => setConnectionTab('bridge')}
            >
              <Text
                style={[
                  styles.modeTabText,
                  connectionTab === 'bridge' && styles.modeTabTextActive,
                ]}
              >
                내 구독 AI 앱 열기
              </Text>
            </TouchableOpacity>
          </View>

          {connectionTab === 'oauth' ? (
            <View style={styles.tabBody}>
              <Text style={styles.modelPickLabel}>AI 모델 선택</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.modelRow}>
                  {CURATED_MODELS.map((m) => {
                    const selected = selectedModel === m.id;
                    return (
                      <TouchableOpacity
                        key={m.id}
                        style={[styles.modelCard, selected && styles.modelCardActive]}
                        onPress={() => onSelectModel(m.id)}
                        activeOpacity={0.85}
                      >
                        <View style={styles.modelTop}>
                          <Text style={styles.modelProvider}>{m.provider}</Text>
                          <Text style={styles.modelBadge}>{m.badge}</Text>
                        </View>
                        <Text style={styles.modelName}>{m.name}</Text>
                        <Text style={styles.modelDesc} numberOfLines={2}>
                          {m.desc}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>

              {selectedModel !== FREE_INSTANT_MODEL_ID && (
                <>
                  {openRouterToken ? (
                    <View style={styles.connectedRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.connectedTitle}>✅ OpenRouter 계정 연결됨</Text>
                      </View>
                      <TouchableOpacity style={styles.logoutBtn} onPress={onLogoutOpenRouter}>
                        <Text style={styles.logoutText}>연결 해제</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={styles.oauthLoginBtn}
                      onPress={onLoginOpenRouter}
                      activeOpacity={0.85}
                    >
                      <Text style={styles.oauthLoginBtnText}>
                        🔑 고급 모델용 OpenRouter 로그인 연결
                      </Text>
                    </TouchableOpacity>
                  )}

                  <TouchableOpacity
                    onPress={() => setShowKeyInput((v) => !v)}
                    style={styles.directKeyToggle}
                  >
                    <Text style={styles.directKeyToggleText}>
                      {directGeminiKey
                        ? '✅ 직접 입력한 Gemini 키 활성 중'
                        : '⚙️ 또는 Google Gemini API 키 직접 입력'}
                    </Text>
                  </TouchableOpacity>

                  {showKeyInput && (
                    <View style={styles.keyInputRow}>
                      <TextInput
                        style={styles.keyInput}
                        placeholder="AIza... (Google AI Studio 키)"
                        placeholderTextColor="#64748B"
                        secureTextEntry
                        value={keyDraft}
                        onChangeText={setKeyDraft}
                      />
                      <TouchableOpacity
                        style={styles.keySaveBtn}
                        onPress={async () => {
                          await onSaveDirectKey(keyDraft);
                          setShowKeyInput(false);
                          showToast('설정이 저장되었습니다.');
                        }}
                      >
                        <Text style={styles.keySaveBtnText}>저장</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </>
              )}

              <TouchableOpacity
                style={styles.runRoastBtn}
                disabled={isAnalyzing}
                onPress={() => onRunInAppRoast(prompts.systemPrompt, prompts.userPrompt)}
              >
                <Text style={styles.runRoastBtnText}>
                  {isAnalyzing ? '분석 중...' : '선택한 모델로 사주 다시 분석하기'}
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.tabBody}>
              <View style={styles.bridgeGrid}>
                {EXTERNAL_AI_BRIDGES.map((b) => (
                  <TouchableOpacity
                    key={b.id}
                    style={[styles.bridgeBtn, { borderColor: b.accentColor }]}
                    onPress={() => handleBridgeClick(b)}
                    activeOpacity={0.82}
                  >
                    <View style={[styles.bridgeDot, { backgroundColor: b.accentColor }]} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.bridgeName}>{b.name}로 바로 열기</Text>
                      <Text style={styles.bridgeSub}>{b.subtitle}</Text>
                    </View>
                    <Text style={[styles.bridgeArrow, { color: b.accentColor }]}>복사+이동 ↗</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.bridgeUtilRow}>
                <TouchableOpacity style={styles.utilBtn} onPress={handleCopyPromptOnly}>
                  <Text style={styles.utilBtnText}>📄 프롬프트만 복사</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.utilBtn, styles.utilBtnHighlight]}
                  onPress={handlePasteFromClipboard}
                >
                  <Text style={styles.utilBtnHighlightText}>
                    📥 복사한 답변 → 카드 변환
                  </Text>
                </TouchableOpacity>
              </View>

              {showPasteBox && (
                <View style={styles.pasteContainer}>
                  <TextInput
                    style={styles.pasteTextarea}
                    multiline
                    placeholder="외부 AI 답변을 여기에 붙여넣으세요..."
                    placeholderTextColor="#64748B"
                    value={pasteDraft}
                    onChangeText={setPasteDraft}
                  />
                  <TouchableOpacity
                    style={styles.applyPasteBtn}
                    onPress={() => {
                      if (pasteDraft.trim()) {
                        onImportExternalMarkdown(pasteDraft);
                        setShowPasteBox(false);
                        setActiveSectionId('ALL');
                      }
                    }}
                  >
                    <Text style={styles.applyPasteBtnText}>리포트 카드로 변환</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 16,
    marginTop: 4,
  },
  previewCard: {
    backgroundColor: '#15121D',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1.2,
    borderColor: '#4A1D2F',
    gap: 10,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarImg: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1.5,
    borderColor: '#D4AF37',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  masterTag: {
    color: '#F3CF7A',
    fontSize: 14,
    fontWeight: '900',
  },
  instantTag: {
    backgroundColor: '#2B1522',
    color: '#FB7185',
    fontSize: 10.5,
    fontWeight: '800',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  previewEvidence: {
    color: '#CBD5E1',
    fontSize: 13,
    marginTop: 3,
    fontWeight: '700',
  },
  previewHeadline: {
    color: '#F8FAFC',
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 23,
  },
  previewBody: {
    color: '#DCE0EC',
    fontSize: 14.5,
    lineHeight: 22,
  },
  spicyBox: {
    backgroundColor: '#260E18',
    borderRadius: 10,
    padding: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#FF3358',
  },
  spicyLabel: {
    color: '#FF4D6D',
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 3,
  },
  spicyQuote: {
    color: '#FFE4E9',
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 22,
  },
  flagsWrap: {
    gap: 8,
    marginTop: 2,
  },
  flagItem: {
    backgroundColor: '#10121B',
    borderRadius: 8,
    padding: 11,
    borderWidth: 1,
    borderColor: '#23263A',
  },
  flagBadge: {
    color: '#F3CF7A',
    fontSize: 13,
    fontWeight: '800',
  },
  flagDetail: {
    color: '#CBD5E1',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 3,
  },
  toastBanner: {
    backgroundColor: '#132A20',
    borderWidth: 1,
    borderColor: '#10B981',
    borderRadius: 10,
    padding: 12,
  },
  toastText: {
    color: '#A7F3D0',
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 19,
  },
  errorBox: {
    backgroundColor: '#2A1018',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E11D48',
    gap: 10,
  },
  errorText: {
    color: '#FDA4AF',
    fontSize: 13.5,
    lineHeight: 20,
  },
  retryBtn: {
    backgroundColor: '#E11D48',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  retryBtnText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '900',
  },
  oneTapFreeBtn: {
    backgroundColor: '#E11D48',
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 5,
    borderWidth: 1.5,
    borderColor: '#FDA4AF',
  },
  oneTapFreeBtnTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
  },
  oneTapFreeBtnSub: {
    color: '#FFE4E6',
    fontSize: 12.5,
    fontWeight: '600',
    textAlign: 'center',
  },
  analyzingCard: {
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: '#D4AF37',
    backgroundColor: '#0A0B10',
  },
  analyzingHeroImg: {
    width: '100%',
    height: 280,
  },
  analyzingOverlay: {
    padding: 18,
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#10111A',
  },
  analyzingTitle: {
    color: '#F3CF7A',
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 23,
  },
  analyzingSub: {
    color: '#CBD5E1',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  reportWrapper: {
    gap: 14,
  },
  reportTopHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  reportMainTitle: {
    color: '#F3CF7A',
    fontSize: 18,
    fontWeight: '900',
  },
  streamingLiveBadge: {
    color: '#34D399',
    fontSize: 12.5,
    fontWeight: '700',
    marginTop: 2,
  },
  headerActionRow: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  fontToggleBtn: {
    backgroundColor: '#1B1F30',
    borderWidth: 1,
    borderColor: '#363D5E',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  fontToggleBtnActive: {
    backgroundColor: '#252012',
    borderColor: '#D4AF37',
  },
  fontToggleBtnText: {
    color: '#CBD5E1',
    fontSize: 12.5,
    fontWeight: '800',
  },
  fontToggleBtnTextActive: {
    color: '#F3CF7A',
  },
  shareMiniBtn: {
    backgroundColor: '#261420',
    borderWidth: 1,
    borderColor: '#E11D48',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  shareMiniBtnText: {
    color: '#FDA4AF',
    fontSize: 12.5,
    fontWeight: '800',
  },
  secFilterRow: {
    flexDirection: 'row',
    gap: 7,
    paddingVertical: 2,
  },
  secChip: {
    backgroundColor: '#151826',
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#272C42',
  },
  secChipActive: {
    backgroundColor: '#E11D48',
    borderColor: '#FB7185',
  },
  secChipText: {
    color: '#94A3B8',
    fontSize: 13,
    fontWeight: '700',
  },
  secChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  sectionCard: {
    backgroundColor: '#12141F',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: '#25293E',
  },
  sectionCardTitle: {
    color: '#F3CF7A',
    fontSize: 18,
    fontWeight: '900',
  },
  sectionTitleBar: {
    height: 2,
    width: 46,
    backgroundColor: '#E11D48',
    marginTop: 8,
    marginBottom: 14,
    borderRadius: 2,
  },
  talismanCard: {
    backgroundColor: '#1A0D16',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1.5,
    borderColor: '#D4AF37',
    gap: 14,
  },
  talismanHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  talismanAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: '#FF3358',
  },
  talismanLabel: {
    color: '#F3CF7A',
    fontSize: 14,
    fontWeight: '900',
  },
  talismanMeta: {
    color: '#FDA4AF',
    fontSize: 12.5,
    marginTop: 2,
    fontWeight: '700',
  },
  talismanQuote: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '900',
    lineHeight: 26,
    textAlign: 'center',
    paddingVertical: 6,
  },
  talismanShareBtn: {
    backgroundColor: '#D4AF37',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  talismanShareText: {
    color: '#0A0B10',
    fontSize: 15,
    fontWeight: '900',
  },
  regenSimpleBtn: {
    paddingVertical: 6,
    alignItems: 'center',
  },
  regenSimpleText: {
    color: '#94A3B8',
    fontSize: 13,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  advancedAccordionBtn: {
    backgroundColor: '#10121C',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#22263A',
    alignItems: 'center',
  },
  advancedAccordionText: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  hubCard: {
    backgroundColor: '#12141F',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#262A40',
    gap: 12,
  },
  hubTitle: {
    color: '#F8FAFC',
    fontSize: 16,
    fontWeight: '900',
  },
  hubSub: {
    color: '#94A3B8',
    fontSize: 12,
    lineHeight: 18,
    marginTop: -6,
  },
  modeTabs: {
    flexDirection: 'row',
    backgroundColor: '#0B0C13',
    borderRadius: 10,
    padding: 4,
    gap: 4,
  },
  modeTab: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderRadius: 8,
    alignItems: 'center',
  },
  modeTabActive: {
    backgroundColor: '#251421',
    borderWidth: 1,
    borderColor: '#E11D48',
  },
  modeTabText: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '700',
  },
  modeTabTextActive: {
    color: '#FDA4AF',
    fontWeight: '800',
  },
  tabBody: {
    gap: 12,
  },
  connectedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F241D',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#10B981',
    gap: 10,
  },
  connectedTitle: {
    color: '#6EE7B7',
    fontSize: 13,
    fontWeight: '800',
  },
  logoutBtn: {
    backgroundColor: '#19352B',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  logoutText: {
    color: '#D1FAE5',
    fontSize: 11.5,
    fontWeight: '700',
  },
  oauthLoginBtn: {
    backgroundColor: '#D4AF37',
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  oauthLoginBtnText: {
    color: '#090A0F',
    fontSize: 13.5,
    fontWeight: '900',
  },
  modelPickLabel: {
    color: '#CBD5E1',
    fontSize: 12.5,
    fontWeight: '800',
  },
  modelRow: {
    flexDirection: 'row',
    gap: 8,
  },
  modelCard: {
    width: 180,
    backgroundColor: '#171A27',
    borderRadius: 12,
    padding: 11,
    borderWidth: 1,
    borderColor: '#262B40',
    gap: 4,
  },
  modelCardActive: {
    borderColor: '#F3CF7A',
    backgroundColor: '#201D29',
  },
  modelTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modelProvider: {
    color: '#94A3B8',
    fontSize: 10.5,
    fontWeight: '800',
  },
  modelBadge: {
    color: '#F3CF7A',
    fontSize: 10,
    fontWeight: '800',
  },
  modelName: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '800',
  },
  modelDesc: {
    color: '#94A3B8',
    fontSize: 11,
    lineHeight: 15.5,
  },
  directKeyToggle: {
    paddingVertical: 4,
  },
  directKeyToggleText: {
    color: '#94A3B8',
    fontSize: 11.5,
    textDecorationLine: 'underline',
  },
  keyInputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  keyInput: {
    flex: 1,
    backgroundColor: '#0C0E16',
    borderWidth: 1,
    borderColor: '#2B3048',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    color: '#F8FAFC',
    fontSize: 13,
  },
  keySaveBtn: {
    backgroundColor: '#2B3048',
    paddingHorizontal: 16,
    justifyContent: 'center',
    borderRadius: 8,
  },
  keySaveBtnText: {
    color: '#F8FAFC',
    fontWeight: '800',
    fontSize: 13,
  },
  runRoastBtn: {
    backgroundColor: '#E11D48',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  runRoastBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
  },
  bridgeGrid: {
    gap: 8,
  },
  bridgeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#161926',
    borderRadius: 11,
    paddingVertical: 11,
    paddingHorizontal: 13,
    borderWidth: 1,
    gap: 10,
  },
  bridgeDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  bridgeName: {
    color: '#F8FAFC',
    fontSize: 14,
    fontWeight: '800',
  },
  bridgeSub: {
    color: '#94A3B8',
    fontSize: 11.5,
    marginTop: 1,
  },
  bridgeArrow: {
    fontSize: 12,
    fontWeight: '800',
  },
  bridgeUtilRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  utilBtn: {
    flex: 1,
    backgroundColor: '#1A1E2E',
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2D334D',
  },
  utilBtnText: {
    color: '#E2E8F0',
    fontSize: 12,
    fontWeight: '700',
  },
  utilBtnHighlight: {
    backgroundColor: '#28131E',
    borderColor: '#E11D48',
  },
  utilBtnHighlightText: {
    color: '#FDA4AF',
    fontSize: 12,
    fontWeight: '800',
  },
  pasteContainer: {
    gap: 8,
  },
  pasteTextarea: {
    minHeight: 110,
    backgroundColor: '#0B0D14',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2B3048',
    padding: 12,
    color: '#F8FAFC',
    fontSize: 13,
    textAlignVertical: 'top',
  },
  applyPasteBtn: {
    backgroundColor: '#E11D48',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  applyPasteBtnText: {
    color: '#FFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
});
