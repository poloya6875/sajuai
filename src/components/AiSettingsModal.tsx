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
  DIRECT_PROVIDERS,
  DirectProviderId,
  EXTERNAL_AI_BRIDGES,
  ExternalBridgeTarget,
  launchExternalAiBridge,
  openExternalUrl,
  UserProviderKeys,
} from '../services/aiService';

interface Props {
  visible: boolean;
  onClose: () => void;
  packet: SajuAnalysisPacket | null;
  activeProvider: DirectProviderId;
  providerKeys: UserProviderKeys;
  onSelectProvider: (id: DirectProviderId) => void;
  onSaveProviderKeys: (keys: UserProviderKeys) => Promise<void>;
  onImportExternalMarkdown: (md: string) => void;
  onBridgeLaunched?: (targetName: string) => void;
  onRerunAnalysis?: () => void;
}

export const AiSettingsModal: React.FC<Props> = ({
  visible,
  onClose,
  packet,
  activeProvider,
  providerKeys,
  onSelectProvider,
  onSaveProviderKeys,
  onImportExternalMarkdown,
  onBridgeLaunched,
  onRerunAnalysis,
}) => {
  // 가장 쉽고 키 발급이 필요 없는 '내 AI 앱 원터치 직통 실행'을 기본 첫 탭으로 배치!
  const [tab, setTab] = useState<'bridge' | 'direct'>('bridge');
  const [editedKeys, setEditedKeys] = useState<Partial<UserProviderKeys>>({});
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteDraft, setPasteDraft] = useState('');

  const mergedKeys: UserProviderKeys = {
    gemini: editedKeys.gemini ?? providerKeys.gemini,
    openai: editedKeys.openai ?? providerKeys.openai,
    claude: editedKeys.claude ?? providerKeys.claude,
    grok: editedKeys.grok ?? providerKeys.grok,
  };

  const prompts = packet ? buildHardRoastPrompt(packet) : null;

  const flashNotice = (msg: string) => {
    setNoticeMsg(msg);
    setTimeout(() => {
      setNoticeMsg((cur) => (cur === msg ? null : cur));
    }, 3800);
  };

  const handleBridgeClick = async (target: ExternalBridgeTarget) => {
    if (!prompts) {
      flashNotice('먼저 생년월일을 입력해 사주 원국을 확정한 뒤 눌러 주세요!');
      return;
    }
    onBridgeLaunched?.(target.name);
    await launchExternalAiBridge(
      target,
      prompts.combinedForBridge,
      prompts.compactAutoUrlPrompt
    );
    flashNotice(
      target.supportsAutoQueryParam
        ? `⚡ ${target.name} 입력창에 사주 데이터가 자동 입력되었습니다! 답변을 복사해 돌아오시면 바로 카드로 입혀집니다.`
        : `📋 사주 프롬프트 자동 복사 완료! 열린 ${target.name} 창에 붙여넣기만 눌러 주세요.`
    );
  };

  const handleCopyPromptOnly = async () => {
    if (!prompts) {
      flashNotice('먼저 생년월일을 입력해 사주 원국을 확정한 뒤 복사할 수 있습니다.');
      return;
    }
    await Clipboard.setStringAsync(prompts.combinedForBridge);
    flashNotice('✅ 초정밀 만세력 + 일월성신 8단계 전체 프롬프트가 복사되었습니다!');
  };

  const handlePasteFromClipboard = async () => {
    const clip = await Clipboard.getStringAsync();
    if (clip && clip.trim().length > 40) {
      onImportExternalMarkdown(clip);
      flashNotice('🔥 외부 AI 답변을 일월성신 감정서 카드로 적용했습니다!');
      setTimeout(() => onClose(), 650);
    } else {
      setShowPasteBox(true);
      flashNotice('클립보드가 비어 있습니다. 아래 입력칸에 직접 붙여넣어 주세요.');
    }
  };

  const selectedProviderMeta =
    DIRECT_PROVIDERS.find((p) => p.id === activeProvider) ?? DIRECT_PROVIDERS[0];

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
            <Text style={styles.title}>🤖 제미나이 · GPT · 클로드 · 뮤즈 · 그록 연동</Text>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Text style={styles.closeText}>닫기 ✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            {noticeMsg && (
              <View style={styles.noticeBanner}>
                <Text style={styles.noticeText}>{noticeMsg}</Text>
              </View>
            )}

            <View style={styles.modeTabs}>
              <TouchableOpacity
                style={[styles.modeTab, tab === 'bridge' && styles.modeTabActive]}
                onPress={() => setTab('bridge')}
              >
                <Text style={[styles.modeTabText, tab === 'bridge' && styles.modeTabTextActive]}>
                  ⚡ 키 없이 1초 바로 열기 (추천)
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modeTab, tab === 'direct' && styles.modeTabActive]}
                onPress={() => setTab('direct')}
              >
                <Text style={[styles.modeTabText, tab === 'direct' && styles.modeTabTextActive]}>
                  🔑 앱 내부 직접 연결
                </Text>
              </TouchableOpacity>
            </View>

            {tab === 'bridge' ? (
              <View style={styles.tabBody}>
                <Text style={styles.subDesc}>
                  복잡한 회원가입이나 키 발급 없이, 내 폰에서 이미 쓰시는{' '}
                  <Text style={{ color: '#F3CF7A', fontWeight: '800' }}>
                    챗GPT · 클로드 · 제미나이 · 그록 · 뮤즈
                  </Text>{' '}
                  앱으로 정밀 만세력 데이터를 바로 쏘고 답변만 복사해 오면 일월성신 감정서 카드로 입혀집니다!
                </Text>

                <View style={styles.bridgeList}>
                  {EXTERNAL_AI_BRIDGES.map((b) => (
                    <TouchableOpacity
                      key={b.id}
                      style={[styles.bridgeBtn, { borderColor: b.accentColor }]}
                      onPress={() => void handleBridgeClick(b)}
                      activeOpacity={0.82}
                    >
                      <View style={[styles.bridgeDot, { backgroundColor: b.accentColor }]} />
                      <View style={{ flex: 1, gap: 2 }}>
                        <View style={styles.bridgeTopRow}>
                          <Text style={styles.bridgeName}>{b.name}</Text>
                          <Text style={[styles.bridgeBadge, { color: b.accentColor }]}>
                            {b.badge}
                          </Text>
                        </View>
                        <Text style={styles.bridgeSub}>{b.subtitle}</Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={styles.utilRow}>
                  <TouchableOpacity style={styles.utilBtn} onPress={handleCopyPromptOnly}>
                    <Text style={styles.utilBtnText}>📄 8단계 풀 프롬프트 복사</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.utilBtn, styles.utilBtnGold]}
                    onPress={handlePasteFromClipboard}
                  >
                    <Text style={styles.utilBtnGoldText}>📥 받아온 답변 → 카드 입히기</Text>
                  </TouchableOpacity>
                </View>

                {showPasteBox && (
                  <View style={styles.pasteBox}>
                    <TextInput
                      style={styles.pasteInput}
                      multiline
                      placeholder="제미나이·GPT·클로드·뮤즈·그록에서 받은 답변을 여기에 붙여넣으세요..."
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
            ) : (
              <View style={styles.tabBody}>
                <Text style={styles.subDesc}>
                  생소한 중계 사이트 없이 공식 서비스에 직접 연결합니다. 특히{' '}
                  <Text style={{ color: '#4F8EF7', fontWeight: '800' }}>Google 제미나이</Text>는 구글 계정만 있으면 무료 키를 10초 만에 받아 쓰실 수 있습니다!
                </Text>

                <View style={styles.modelCol}>
                  {DIRECT_PROVIDERS.map((p) => {
                    const selected = activeProvider === p.id;
                    return (
                      <TouchableOpacity
                        key={p.id}
                        style={[
                          styles.modelCard,
                          selected && { borderColor: p.accentColor, backgroundColor: '#191822' },
                        ]}
                        onPress={() => onSelectProvider(p.id)}
                        activeOpacity={0.85}
                      >
                        <View style={styles.modelTop}>
                          <Text style={styles.modelName}>{p.name}</Text>
                          <Text style={[styles.modelBadge, { color: p.accentColor }]}>
                            {p.badge}
                          </Text>
                        </View>
                        <Text style={styles.modelDesc}>{p.desc}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {selectedProviderMeta.id !== 'free' && (
                  <View style={styles.keyConfigCard}>
                    {selectedProviderMeta.keyPortalUrl && (
                      <TouchableOpacity
                        style={[
                          styles.portalBtn,
                          { borderColor: selectedProviderMeta.accentColor },
                        ]}
                        onPress={() => void openExternalUrl(selectedProviderMeta.keyPortalUrl!)}
                        activeOpacity={0.85}
                      >
                        <Text
                          style={[
                            styles.portalBtnText,
                            { color: selectedProviderMeta.accentColor },
                          ]}
                        >
                          {selectedProviderMeta.keyPortalLabel}
                        </Text>
                      </TouchableOpacity>
                    )}

                    <View style={styles.keyRow}>
                      <TextInput
                        style={styles.keyInput}
                        placeholder={selectedProviderMeta.keyPlaceholder}
                        placeholderTextColor="#64748B"
                        secureTextEntry
                        value={mergedKeys[selectedProviderMeta.id]}
                        onChangeText={(val) =>
                          setEditedKeys((prev) => ({
                            ...prev,
                            [selectedProviderMeta.id]: val,
                          }))
                        }
                      />
                      <TouchableOpacity
                        style={styles.keySaveBtn}
                        onPress={async () => {
                          await onSaveProviderKeys(mergedKeys);
                          flashNotice(`${selectedProviderMeta.name} 키가 내 기기에 안전하게 저장되었습니다!`);
                        }}
                      >
                        <Text style={styles.keySaveText}>저장</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

                {packet && onRerunAnalysis && (
                  <TouchableOpacity
                    style={styles.rerunBtn}
                    onPress={async () => {
                      await onSaveProviderKeys(mergedKeys);
                      onClose();
                      onRerunAnalysis();
                    }}
                  >
                    <Text style={styles.rerunBtnText}>
                      🔥 선택한 AI 엔진으로 현재 사주 다시 풀이하기
                    </Text>
                  </TouchableOpacity>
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
    backgroundColor: 'rgba(3, 4, 9, 0.86)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '90%',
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
    gap: 8,
  },
  title: {
    flex: 1,
    color: '#F3CF7A',
    fontSize: 15,
    fontWeight: '900',
  },
  closeBtn: {
    backgroundColor: '#1E2338',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
  },
  closeText: {
    color: '#E2E8F0',
    fontSize: 12,
    fontWeight: '800',
  },
  scrollContent: {
    gap: 14,
    paddingBottom: 16,
  },
  subDesc: {
    color: '#CBD5E1',
    fontSize: 12.5,
    lineHeight: 19,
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
    lineHeight: 18,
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
    fontSize: 12,
    fontWeight: '800',
  },
  modeTabTextActive: {
    color: '#FDA4AF',
  },
  tabBody: {
    gap: 12,
  },
  bridgeList: {
    gap: 8,
  },
  bridgeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#131726',
    padding: 13,
    borderRadius: 12,
    borderWidth: 1.2,
    gap: 10,
  },
  bridgeDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  bridgeTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
  },
  bridgeName: {
    color: '#F8FAFC',
    fontSize: 14,
    fontWeight: '900',
  },
  bridgeBadge: {
    fontSize: 11,
    fontWeight: '800',
  },
  bridgeSub: {
    color: '#94A3B8',
    fontSize: 11.5,
    lineHeight: 16,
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
    fontSize: 12,
    fontWeight: '800',
  },
  utilBtnGold: {
    backgroundColor: '#241B10',
    borderColor: '#D4AF37',
  },
  utilBtnGoldText: {
    color: '#F3CF7A',
    fontSize: 12,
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
    fontSize: 11,
    fontWeight: '800',
  },
  modelDesc: {
    color: '#94A3B8',
    fontSize: 12,
    lineHeight: 17,
  },
  keyConfigCard: {
    backgroundColor: '#121625',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#2B3353',
    gap: 10,
  },
  portalBtn: {
    backgroundColor: '#181D31',
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  portalBtnText: {
    fontSize: 12.5,
    fontWeight: '900',
  },
  keyRow: {
    flexDirection: 'row',
    gap: 8,
  },
  keyInput: {
    flex: 1,
    height: 42,
    backgroundColor: '#0C0E18',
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
});
