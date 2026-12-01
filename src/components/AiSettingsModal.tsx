import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { SajuAnalysisPacket } from '../engine/sajuEngine';
import { buildHardRoastPrompt } from '../engine/roastPrompt';
import {
  CURATED_MODELS,
  EXTERNAL_AI_BRIDGES,
  ExternalBridgeTarget,
  FREE_INSTANT_MODEL_ID,
  launchExternalAiBridge,
} from '../services/aiService';

interface Props {
  visible: boolean;
  onClose: () => void;
  packet: SajuAnalysisPacket | null;
  openRouterToken: string | null;
  directGeminiKey: string | null;
  selectedModel: string;
  onSelectModel: (id: string) => void;
  onLoginOpenRouter: () => Promise<void>;
  onLogoutOpenRouter: () => Promise<void>;
  onSaveDirectKey: (key: string) => Promise<void>;
  onImportExternalMarkdown: (md: string) => void;
  onRerunAnalysis?: () => void;
}

export const AiSettingsModal: React.FC<Props> = ({
  visible,
  onClose,
  packet,
  openRouterToken,
  directGeminiKey,
  selectedModel,
  onSelectModel,
  onLoginOpenRouter,
  onLogoutOpenRouter,
  onSaveDirectKey,
  onImportExternalMarkdown,
  onRerunAnalysis,
}) => {
  const [connectionTab, setConnectionTab] = useState<'oauth' | 'bridge'>('oauth');
  const [showKeyInput, setShowKeyInput] = useState(false);
  const [keyDraft, setKeyDraft] = useState(directGeminiKey || '');
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteDraft, setPasteDraft] = useState('');

  const prompts = packet ? buildHardRoastPrompt(packet) : null;

  const flashNotice = (msg: string) => {
    setNoticeMsg(msg);
    setTimeout(() => {
      setNoticeMsg((cur) => (cur === msg ? null : cur));
    }, 3500);
  };

  const handleBridgeClick = async (target: ExternalBridgeTarget) => {
    if (!prompts) {
      flashNotice('먼저 생년월일을 입력해 사주 원국을 확정한 뒤 이용해 주세요.');
      return;
    }
    await launchExternalAiBridge(target, prompts.combinedForBridge);
    flashNotice(`✅ 만세력+팩폭 프롬프트 복사 완료! 열린 ${target.name} 창에 붙여넣기 하세요.`);
  };

  const handleCopyPromptOnly = async () => {
    if (!prompts) {
      flashNotice('먼저 생년월일을 입력해 사주 원국을 확정한 뒤 복사할 수 있습니다.');
      return;
    }
    await Clipboard.setStringAsync(prompts.combinedForBridge);
    flashNotice('✅ 초정밀 만세력 + HARD ROAST 프롬프트가 복사되었습니다!');
  };

  const handlePasteFromClipboard = async () => {
    const clip = await Clipboard.getStringAsync();
    if (clip && clip.trim().length > 40) {
      onImportExternalMarkdown(clip);
      flashNotice('🔥 외부 AI 답변을 불러와 감정서 카드로 적용했습니다!');
      setTimeout(() => onClose(), 700);
    } else {
      setShowPasteBox(true);
      flashNotice('클립보드가 비어 있습니다. 아래 입력창에 직접 붙여넣어 주세요.');
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>🤖 내 AI 모델 · 외부 앱 연동 설정</Text>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Text style={styles.closeText}>닫기 ✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={styles.subDesc}>
              기본값은 로그인·과금 없이 즉시 작동하는 무료 AI 엔진입니다. 원하는 분만 본인 계정의 유료 AI 모델을 연결해 비교해 볼 수 있습니다.
            </Text>

            {noticeMsg && (
              <View style={styles.noticeBanner}>
                <Text style={styles.noticeText}>{noticeMsg}</Text>
              </View>
            )}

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
                  AI 모델 선택 / 로그인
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
                  내 구독 AI 앱으로 열기
                </Text>
              </TouchableOpacity>
            </View>

            {connectionTab === 'oauth' ? (
              <View style={styles.tabBody}>
                <Text style={styles.sectionLabel}>사용할 AI 엔진 선택</Text>
                <View style={styles.modelCol}>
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
                          <Text style={styles.modelName}>{m.name}</Text>
                          <Text style={styles.modelBadge}>{m.badge}</Text>
                        </View>
                        <Text style={styles.modelDesc}>{m.desc}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {selectedModel !== FREE_INSTANT_MODEL_ID && (
                  <View style={styles.authBox}>
                    {openRouterToken ? (
                      <View style={styles.connectedRow}>
                        <Text style={styles.connectedTitle}>✅ OpenRouter 계정 연결됨</Text>
                        <TouchableOpacity style={styles.logoutBtn} onPress={onLogoutOpenRouter}>
                          <Text style={styles.logoutText}>연결 해제</Text>
                        </TouchableOpacity>
                      </View>
                    ) : (
                      <TouchableOpacity
                        style={styles.oauthBtn}
                        onPress={onLoginOpenRouter}
                        activeOpacity={0.85}
                      >
                        <Text style={styles.oauthBtnText}>
                          🔑 본인 OpenRouter 계정으로 로그인 연결
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}

                <TouchableOpacity
                  onPress={() => setShowKeyInput((v) => !v)}
                  style={styles.keyToggle}
                >
                  <Text style={styles.keyToggleText}>
                    {directGeminiKey
                      ? '✅ 내 개인 Gemini 키 저장됨 (수정하려면 터치)'
                      : '⚙️ 본인 개인 Gemini API 키 직접 등록 (선택)'}
                  </Text>
                </TouchableOpacity>

                {showKeyInput && (
                  <View style={styles.keyRow}>
                    <TextInput
                      style={styles.keyInput}
                      placeholder="본인 개인 키 입력 (비워두면 무료 엔진 사용)"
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
                        flashNotice('개인 키 설정이 기기에 저장되었습니다.');
                      }}
                    >
                      <Text style={styles.keySaveText}>저장</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {packet && onRerunAnalysis && (
                  <TouchableOpacity
                    style={styles.rerunBtn}
                    onPress={() => {
                      onClose();
                      onRerunAnalysis();
                    }}
                  >
                    <Text style={styles.rerunBtnText}>
                      🔥 선택한 AI 설정으로 현재 사주 다시 풀이하기
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            ) : (
              <View style={styles.tabBody}>
                <Text style={styles.sectionLabel}>
                  구독 중인 외부 AI 앱에 정밀 만세력 프롬프트 보내기
                </Text>
                <View style={styles.bridgeList}>
                  {EXTERNAL_AI_BRIDGES.map((b) => (
                    <TouchableOpacity
                      key={b.id}
                      style={[styles.bridgeBtn, { borderColor: b.accentColor }]}
                      onPress={() => handleBridgeClick(b)}
                      activeOpacity={0.82}
                    >
                      <View style={[styles.bridgeDot, { backgroundColor: b.accentColor }]} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.bridgeName}>{b.name}로 열기</Text>
                        <Text style={styles.bridgeSub}>{b.subtitle}</Text>
                      </View>
                      <Text style={[styles.bridgeArrow, { color: b.accentColor }]}>
                        복사+이동 ↗
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={styles.utilRow}>
                  <TouchableOpacity style={styles.utilBtn} onPress={handleCopyPromptOnly}>
                    <Text style={styles.utilBtnText}>📄 프롬프트만 복사</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.utilBtn, styles.utilBtnGold]}
                    onPress={handlePasteFromClipboard}
                  >
                    <Text style={styles.utilBtnGoldText}>📥 복사한 답변 → 카드 적용</Text>
                  </TouchableOpacity>
                </View>

                {showPasteBox && (
                  <View style={styles.pasteBox}>
                    <TextInput
                      style={styles.pasteInput}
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
                          setPasteDraft('');
                          setShowPasteBox(false);
                          onClose();
                        }
                      }}
                    >
                      <Text style={styles.applyPasteText}>감정서 카드로 변환 적용</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(3, 4, 9, 0.85)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '88%',
    backgroundColor: '#0C0E18',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1.5,
    borderColor: '#D4AF37',
    padding: 16,
    paddingBottom: 28,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    color: '#F3CF7A',
    fontSize: 16,
    fontWeight: '900',
  },
  closeBtn: {
    backgroundColor: '#1E2338',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  closeText: {
    color: '#E2E8F0',
    fontSize: 12.5,
    fontWeight: '800',
  },
  scrollContent: {
    gap: 14,
    paddingBottom: 16,
  },
  subDesc: {
    color: '#94A3B8',
    fontSize: 12.5,
    lineHeight: 18,
  },
  noticeBanner: {
    backgroundColor: '#241B10',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#D4AF37',
  },
  noticeText: {
    color: '#F3CF7A',
    fontSize: 12.5,
    fontWeight: '700',
    textAlign: 'center',
  },
  modeTabs: {
    flexDirection: 'row',
    backgroundColor: '#141828',
    borderRadius: 10,
    padding: 4,
    gap: 4,
  },
  modeTab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 8,
    alignItems: 'center',
  },
  modeTabActive: {
    backgroundColor: '#261420',
    borderWidth: 1,
    borderColor: '#E11D48',
  },
  modeTabText: {
    color: '#94A3B8',
    fontSize: 12.5,
    fontWeight: '800',
  },
  modeTabTextActive: {
    color: '#FDA4AF',
  },
  tabBody: {
    gap: 12,
  },
  sectionLabel: {
    color: '#E2E8F0',
    fontSize: 13,
    fontWeight: '800',
  },
  modelCol: {
    gap: 8,
  },
  modelCard: {
    backgroundColor: '#131726',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#28304D',
    gap: 4,
  },
  modelCardActive: {
    borderColor: '#D4AF37',
    backgroundColor: '#1C1914',
  },
  modelTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  modelName: {
    color: '#F8FAFC',
    fontSize: 13.5,
    fontWeight: '900',
    flex: 1,
  },
  modelBadge: {
    color: '#F3CF7A',
    fontSize: 11,
    fontWeight: '800',
  },
  modelDesc: {
    color: '#94A3B8',
    fontSize: 12,
    lineHeight: 17,
  },
  authBox: {
    marginTop: 4,
  },
  connectedRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#11221C',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#10B981',
  },
  connectedTitle: {
    color: '#6EE7B7',
    fontSize: 13,
    fontWeight: '800',
  },
  logoutBtn: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  logoutText: {
    color: '#CBD5E1',
    fontSize: 11.5,
    fontWeight: '700',
  },
  oauthBtn: {
    backgroundColor: '#251523',
    borderWidth: 1,
    borderColor: '#E11D48',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  oauthBtnText: {
    color: '#FDA4AF',
    fontSize: 13,
    fontWeight: '800',
  },
  keyToggle: {
    paddingVertical: 6,
  },
  keyToggleText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  keyRow: {
    flexDirection: 'row',
    gap: 8,
  },
  keyInput: {
    flex: 1,
    height: 42,
    backgroundColor: '#141828',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2E3654',
    paddingHorizontal: 12,
    color: '#F8FAFC',
    fontSize: 13,
  },
  keySaveBtn: {
    backgroundColor: '#D4AF37',
    paddingHorizontal: 16,
    borderRadius: 8,
    justifyContent: 'center',
  },
  keySaveText: {
    color: '#090A10',
    fontWeight: '900',
    fontSize: 13,
  },
  rerunBtn: {
    backgroundColor: '#D4AF37',
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  rerunBtnText: {
    color: '#090A10',
    fontSize: 13.5,
    fontWeight: '900',
  },
  bridgeList: {
    gap: 8,
  },
  bridgeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#131726',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  bridgeDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  bridgeName: {
    color: '#F8FAFC',
    fontSize: 13.5,
    fontWeight: '800',
  },
  bridgeSub: {
    color: '#94A3B8',
    fontSize: 11.5,
  },
  bridgeArrow: {
    fontSize: 12,
    fontWeight: '800',
  },
  utilRow: {
    flexDirection: 'row',
    gap: 8,
  },
  utilBtn: {
    flex: 1,
    backgroundColor: '#181D30',
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2F3756',
    alignItems: 'center',
  },
  utilBtnText: {
    color: '#E2E8F0',
    fontSize: 12.5,
    fontWeight: '800',
  },
  utilBtnGold: {
    backgroundColor: '#241B10',
    borderColor: '#D4AF37',
  },
  utilBtnGoldText: {
    color: '#F3CF7A',
    fontSize: 12.5,
    fontWeight: '900',
  },
  pasteBox: {
    gap: 8,
  },
  pasteInput: {
    minHeight: 100,
    backgroundColor: '#141828',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2E3654',
    padding: 10,
    color: '#F8FAFC',
    fontSize: 13,
    textAlignVertical: 'top',
  },
  applyPasteBtn: {
    backgroundColor: '#D4AF37',
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
  applyPasteText: {
    color: '#090A10',
    fontSize: 13,
    fontWeight: '900',
  },
});
