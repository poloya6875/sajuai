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
      `✅ 정밀 만세력+팩폭 프롬프트 복사 완료! 열린 ${target.name} 입력창에 '붙여넣기'만 누르세요.`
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
      showToast('🔥 AI 답변을 성공적으로 불러와 프리미엄 리포트 카드로 변환했습니다!');
    } else {
      setShowPasteBox(true);
      showToast('클립보드가 비어 있거나 짧습니다. 아래 입력창에 직접 붙여넣어 주세요.');
    }
  };

  const handleShareRoast = async () => {
    const oneLiner = parsed.finalOneLiner || preview.spicyOneLiner;
    const shareText =
      `🔥 [현묵 도사 — 초정밀 사주 HARD ROAST]\n` +
      `• 원국: ${packet.pillars.year.ganjiKo}년 ${packet.pillars.month.ganjiKo}월 ${packet.pillars.day.ganjiKo}일 ${
        packet.pillars.hour ? packet.pillars.hour.ganjiKo + '시' : '(삼주)'
      }\n` +
      `• 구조: ${packet.structure.gyeokguk} / ${packet.structure.strengthLabel}\n` +
      `💥 한 줄 뼈 때리기:\n"${oneLiner}"`;

    await Clipboard.setStringAsync(shareText);
    try {
      await Share.share({ message: shareText });
    } catch {
      showToast('✅ 뼈 때리기 요약 카드가 클립보드에 복사되었습니다!');
    }
  };

  const hasConnectedCredential = Boolean(openRouterToken || directGeminiKey);

  return (
    <View style={styles.container}>
      {/* 1. 현묵 도사의 즉시 원국 선제 팩폭 브리핑 */}
      <View style={styles.previewCard}>
        <View style={styles.previewHeader}>
          <Image source={IMG_AVATAR} style={styles.avatarImg} />
          <View style={{ flex: 1 }}>
            <View style={styles.badgeRow}>
              <Text style={styles.masterTag}>현묵(玄墨) 도사의 선제 스캔</Text>
              <Text style={styles.instantTag}>만세력 직결 0.01초 판독</Text>
            </View>
            <Text style={styles.previewEvidence}>{preview.evidenceLine}</Text>
          </View>
        </View>

        <Text style={styles.previewHeadline}>{preview.headline}</Text>
        <Text style={styles.previewBody}>{preview.behaviorPattern}</Text>

        <View style={styles.spicyBox}>
          <Text style={styles.spicyLabel}>🔥 선제 ROAST 한마디</Text>
          <Text style={styles.spicyQuote}>{`“${preview.spicyOneLiner}”`}</Text>
        </View>

        <View style={styles.flagsWrap}>
          {preview.structuralFlags.map((f, idx) => (
            <View key={idx} style={styles.flagItem}>
              <Text style={styles.flagBadge}>▸ {f.badge}</Text>
              <Text style={styles.flagDetail}>{f.detail}</Text>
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

      {/* 2. AI 연동 허브 (로그인 멀티모델 vs 내 구독 AI 브릿지) */}
      <View style={styles.hubCard}>
        <Text style={styles.hubTitle}>⚡ 8단계 초정밀 HARD ROAST AI 엔진</Text>
        <Text style={styles.hubSub}>
          정통 명리학(자평진전·궁통보감) + 현대 실전 심리 + 속설 교차검증 풀 리포트를 생성합니다.
        </Text>

        {/* 모드 스위치 탭 */}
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
              🔐 로그인 통합 호출 (GPT·Claude·Gemini)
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
              🚀 내 구독 AI 앱 바로 연결
            </Text>
          </TouchableOpacity>
        </View>

        {connectionTab === 'oauth' ? (
          <View style={styles.tabBody}>
            {/* OpenRouter OAuth 로그인 상태 카드 */}
            {openRouterToken ? (
              <View style={styles.connectedRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.connectedTitle}>✅ 통합 AI 계정 로그인 연결됨</Text>
                  <Text style={styles.connectedSub}>
                    API 키 입력 없이 원하는 모델을 골라 즉시 팩폭 리포트를 생성합니다.
                  </Text>
                </View>
                <TouchableOpacity style={styles.logoutBtn} onPress={onLogoutOpenRouter}>
                  <Text style={styles.logoutText}>연결 해제</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.oauthPromoBox}>
                <Text style={styles.oauthPromoTitle}>
                  API 키 복사 없이 1초 로그인으로 모든 AI 모델 연결
                </Text>
                <Text style={styles.oauthPromoDesc}>
                  Google / GitHub 계정으로 OpenRouter에 로그인하면 Gemini, Claude, GPT 및 무료 크레딧 모델을 이 앱 안에서 바로 실행할 수 있습니다.
                </Text>
                <TouchableOpacity
                  style={styles.oauthLoginBtn}
                  onPress={onLoginOpenRouter}
                  activeOpacity={0.85}
                >
                  <Text style={styles.oauthLoginBtnText}>
                    🔑 구글 / 계정 로그인으로 AI 통합 연결하기
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {/* 모델 선택 리스트 */}
            <Text style={styles.modelPickLabel}>해석에 사용할 AI 모델 선택</Text>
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

            {/* 선택적 Gemini 직접 연결 토글 */}
            <TouchableOpacity
              onPress={() => setShowKeyInput((v) => !v)}
              style={styles.directKeyToggle}
            >
              <Text style={styles.directKeyToggleText}>
                {directGeminiKey
                  ? '✅ 직접 입력한 Gemini 키 활성 중 (변경하려면 터치)'
                  : '⚙️ 또는 Google AI Studio 무료 Gemini 키로 직접 호출 (선택)'}
              </Text>
            </TouchableOpacity>

            {showKeyInput && (
              <View style={styles.keyInputRow}>
                <TextInput
                  style={styles.keyInput}
                  placeholder="AIza... (Google AI Studio 무료 키)"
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
                    showToast(keyDraft.trim() ? '✅ Gemini 키가 저장되었습니다.' : '키가 삭제되었습니다.');
                  }}
                >
                  <Text style={styles.keySaveBtnText}>저장</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* 에러 표시 */}
            {errorMessage && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>⚠️ {errorMessage}</Text>
              </View>
            )}

            {/* 메인 실행 CTA */}
            <TouchableOpacity
              style={[
                styles.runRoastBtn,
                (!hasConnectedCredential || isAnalyzing) && styles.runRoastBtnDim,
              ]}
              disabled={isAnalyzing}
              onPress={() => {
                if (!hasConnectedCredential) {
                  onLoginOpenRouter();
                  return;
                }
                onRunInAppRoast(prompts.systemPrompt, prompts.userPrompt);
              }}
              activeOpacity={0.85}
            >
              <Text style={styles.runRoastBtnText}>
                {isAnalyzing
                  ? '🔥 현묵 도사가 사주 원국을 해부하는 중...'
                  : hasConnectedCredential
                  ? '🔥 현묵 도사의 8단계 HARD ROAST 즉시 실행'
                  : '🔐 먼저 로그인 연결 후 HARD ROAST 시작하기'}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.tabBody}>
            <Text style={styles.bridgeGuideText}>
              이미 구독 중인 <Text style={{ color: '#F3CF7A', fontWeight: '800' }}>ChatGPT Plus · Claude Pro · Gemini · 뤼튼</Text> 계정이 있다면 추가 비용 0원! 아래 버튼을 누르면{' '}
              <Text style={{ color: '#FDA4AF', fontWeight: '700' }}>
                [100% 검증된 만세력 원국 + 초정밀 팩폭 프롬프트]
              </Text>
              가 자동 복사되고 해당 AI 화면이 바로 열립니다.
            </Text>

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
                <Text style={styles.utilBtnText}>📄 정밀 프롬프트 전문만 복사</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.utilBtn, styles.utilBtnHighlight]}
                onPress={handlePasteFromClipboard}
              >
                <Text style={styles.utilBtnHighlightText}>
                  📥 복사한 AI 답변 → 리포트 카드 변환
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={() => setShowPasteBox((v) => !v)}
              style={{ alignSelf: 'center', paddingVertical: 4 }}
            >
              <Text style={{ color: '#94A3B8', fontSize: 12 }}>
                {showPasteBox ? '직접 붙여넣기 창 닫기 ▲' : '직접 텍스트 상자에 답변 붙여넣기 ▼'}
              </Text>
            </TouchableOpacity>

            {showPasteBox && (
              <View style={styles.pasteContainer}>
                <TextInput
                  style={styles.pasteTextarea}
                  multiline
                  placeholder="ChatGPT / Claude / Gemini에서 받은 답변 전체를 여기에 붙여넣으세요..."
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
                  <Text style={styles.applyPasteBtnText}>🔥 프리미엄 팩폭 리포트 카드로 렌더링</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
      </View>

      {/* 3. 분석 중 현묵 도사 일러스트 연출 */}
      {isAnalyzing && (
        <View style={styles.analyzingCard}>
          <Image source={IMG_ANALYZING} style={styles.analyzingHeroImg} resizeMode="cover" />
          <View style={styles.analyzingOverlay}>
            <ActivityIndicator size="large" color="#FF3358" />
            <Text style={styles.analyzingTitle}>
              {`“변명할 생각 마라. 원국 지장간까지 다 까보는 중이다.”`}
            </Text>
            <Text style={styles.analyzingSub}>
              자평진전 격국 · 억부/조후 용신 · 십성 행동 패턴 · 대운 흐름 교차검증 중 (약 15~35초 소요)
            </Text>
          </View>
        </View>
      )}

      {/* 4. 완료된 8단계 초정밀 HARD ROAST 리포트 뷰어 */}
      {!isAnalyzing && parsed.sections.length > 0 && (
        <View style={styles.reportWrapper}>
          <View style={styles.reportTopHeader}>
            <Text style={styles.reportMainTitle}>📜 현묵 도사의 초정밀 HARD ROAST 감정서</Text>
            <TouchableOpacity style={styles.shareMiniBtn} onPress={handleShareRoast}>
              <Text style={styles.shareMiniBtnText}>공유 / 복사</Text>
            </TouchableOpacity>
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
                  전체 연속 보기 ({parsed.sections.length})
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
                <Text style={styles.sectionCardTitle}>{sec.title}</Text>
                <View style={styles.sectionTitleBar} />
                <MarkdownBody content={sec.body} />
              </View>
            ))}

          {/* 5. 바이럴 공유용 '한 줄 뼈 때리기 부적 카드' */}
          <View style={styles.talismanCard}>
            <View style={styles.talismanHeader}>
              <Image source={IMG_AVATAR} style={styles.talismanAvatar} />
              <View style={{ flex: 1 }}>
                <Text style={styles.talismanLabel}>현묵(玄墨) 최종 뼈 때리기 요약 부적</Text>
                <Text style={styles.talismanMeta}>
                  {packet.pillars.day.ganjiKo}({packet.pillars.day.ganjiHanja})일주 ·{' '}
                  {packet.structure.gyeokguk}
                </Text>
              </View>
            </View>

            <Text style={styles.talismanQuote}>
              {`“${parsed.finalOneLiner || preview.spicyOneLiner}”`}
            </Text>

            <TouchableOpacity
              style={styles.talismanShareBtn}
              onPress={handleShareRoast}
              activeOpacity={0.85}
            >
              <Text style={styles.talismanShareText}>
                🔥 내 한 줄 뼈 때리기 카드 친구에게 공유하기
              </Text>
            </TouchableOpacity>
          </View>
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
    fontSize: 13.5,
    fontWeight: '900',
  },
  instantTag: {
    backgroundColor: '#2B1522',
    color: '#FB7185',
    fontSize: 10,
    fontWeight: '800',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  previewEvidence: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 3,
    fontWeight: '600',
  },
  previewHeadline: {
    color: '#F8FAFC',
    fontSize: 15.5,
    fontWeight: '800',
    lineHeight: 22,
  },
  previewBody: {
    color: '#CBD5E1',
    fontSize: 13.5,
    lineHeight: 21,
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
    fontSize: 11.5,
    fontWeight: '800',
    marginBottom: 3,
  },
  spicyQuote: {
    color: '#FFE4E9',
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 20,
  },
  flagsWrap: {
    gap: 7,
    marginTop: 2,
  },
  flagItem: {
    backgroundColor: '#10121B',
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: '#23263A',
  },
  flagBadge: {
    color: '#F3CF7A',
    fontSize: 12,
    fontWeight: '800',
  },
  flagDetail: {
    color: '#94A3B8',
    fontSize: 12,
    lineHeight: 18,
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
    fontSize: 12.5,
    fontWeight: '700',
    lineHeight: 18,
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
    fontSize: 17,
    fontWeight: '900',
  },
  hubSub: {
    color: '#94A3B8',
    fontSize: 12.5,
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
    fontSize: 13.5,
    fontWeight: '800',
  },
  connectedSub: {
    color: '#A7F3D0',
    fontSize: 11.5,
    marginTop: 2,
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
  oauthPromoBox: {
    backgroundColor: '#181A28',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#2E334D',
    gap: 8,
  },
  oauthPromoTitle: {
    color: '#F3CF7A',
    fontSize: 14,
    fontWeight: '800',
  },
  oauthPromoDesc: {
    color: '#94A3B8',
    fontSize: 12,
    lineHeight: 18,
  },
  oauthLoginBtn: {
    backgroundColor: '#D4AF37',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  oauthLoginBtnText: {
    color: '#090A0F',
    fontSize: 14,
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
    width: 175,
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
    fontSize: 13.5,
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
  errorBox: {
    backgroundColor: '#2A1018',
    borderRadius: 10,
    padding: 11,
    borderWidth: 1,
    borderColor: '#E11D48',
  },
  errorText: {
    color: '#FDA4AF',
    fontSize: 12.5,
    lineHeight: 18,
  },
  runRoastBtn: {
    backgroundColor: '#E11D48',
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
    shadowColor: '#E11D48',
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 4,
  },
  runRoastBtnDim: {
    backgroundColor: '#9F1239',
  },
  runRoastBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: -0.2,
  },
  bridgeGuideText: {
    color: '#CBD5E1',
    fontSize: 12.5,
    lineHeight: 19,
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
    minHeight: 120,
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
  analyzingCard: {
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: '#D4AF37',
    backgroundColor: '#0A0B10',
  },
  analyzingHeroImg: {
    width: '100%',
    height: 290,
  },
  analyzingOverlay: {
    padding: 18,
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#10111A',
  },
  analyzingTitle: {
    color: '#F3CF7A',
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },
  analyzingSub: {
    color: '#94A3B8',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  reportWrapper: {
    gap: 14,
  },
  reportTopHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reportMainTitle: {
    color: '#F3CF7A',
    fontSize: 17,
    fontWeight: '900',
  },
  shareMiniBtn: {
    backgroundColor: '#261420',
    borderWidth: 1,
    borderColor: '#E11D48',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  shareMiniBtnText: {
    color: '#FDA4AF',
    fontSize: 12,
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
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: '#272C42',
  },
  secChipActive: {
    backgroundColor: '#E11D48',
    borderColor: '#FB7185',
  },
  secChipText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '700',
  },
  secChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  sectionCard: {
    backgroundColor: '#12141F',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#25293E',
  },
  sectionCardTitle: {
    color: '#F3CF7A',
    fontSize: 17,
    fontWeight: '900',
  },
  sectionTitleBar: {
    height: 2,
    width: 42,
    backgroundColor: '#E11D48',
    marginTop: 8,
    marginBottom: 12,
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
    fontSize: 13.5,
    fontWeight: '900',
  },
  talismanMeta: {
    color: '#FDA4AF',
    fontSize: 12,
    marginTop: 2,
    fontWeight: '700',
  },
  talismanQuote: {
    color: '#FFFFFF',
    fontSize: 16.5,
    fontWeight: '900',
    lineHeight: 25,
    textAlign: 'center',
    paddingVertical: 6,
  },
  talismanShareBtn: {
    backgroundColor: '#D4AF37',
    borderRadius: 11,
    paddingVertical: 13,
    alignItems: 'center',
  },
  talismanShareText: {
    color: '#0A0B10',
    fontSize: 14,
    fontWeight: '900',
  },
});
