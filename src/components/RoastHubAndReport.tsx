import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  ScrollView,
  Share,
  ActivityIndicator,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { SajuAnalysisPacket } from '../engine/sajuEngine';
import { buildInstantRoastPreview } from '../engine/instantRoastPreview';
import { parseRoastReport } from '../engine/roastPrompt';
import { MarkdownBody } from './MarkdownBody';
import { PersonaId } from '../personas/personaTypes';
import {
  getPersonaConfig,
  PERSONA_ORDER,
  PERSONA_REGISTRY,
} from '../personas/personaRegistry';

interface Props {
  packet: SajuAnalysisPacket;
  personaId?: PersonaId;
  onCrossReadPersona?: (id: PersonaId) => void;
  onRunInAppRoast: () => void;
  isAnalyzing: boolean;
  roastMarkdown: string;
  errorMessage: string | null;
}

export const RoastHubAndReport: React.FC<Props> = ({
  packet,
  personaId = 'hyunmuk',
  onCrossReadPersona,
  onRunInAppRoast,
  isAnalyzing,
  roastMarkdown,
  errorMessage,
}) => {
  const persona = getPersonaConfig(personaId);
  const [largeText, setLargeText] = useState<boolean>(true);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [activeSectionId, setActiveSectionId] = useState<string>('ALL');

  const preview = buildInstantRoastPreview(packet, personaId);
  const parsed = parseRoastReport(roastMarkdown, personaId);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3600);
  };

  const handleShareRoast = async () => {
    const oneLiner = parsed.finalOneLiner || preview.spicyOneLiner;
    const shareText =
      `${persona.copy.shareHeader}\n` +
      `• 원국: ${packet.pillars.year.ganjiKo}년 ${packet.pillars.month.ganjiKo}월 ${packet.pillars.day.ganjiKo}일 ${
        packet.pillars.hour ? packet.pillars.hour.ganjiKo + '시' : '(삼주)'
      }\n` +
      `• 구조: ${packet.structure.gyeokguk} / ${packet.structure.strengthLabel}\n` +
      `[${persona.copy.shareSeal}] 한 줄 핵심 평:\n“${oneLiner}”\n` +
      `👉 일월성신 3인 신당 사주 앱 (지름신 스튜디오): https://play.google.com/store/apps/details?id=com.hyunmuk.sajuroast`;

    await Clipboard.setStringAsync(shareText);
    try {
      await Share.share({ message: shareText });
    } catch {
      showToast('✅ 사주 요약 카드가 복사되었습니다! 카카오톡 대화창에 붙여넣어 공유해 보세요.');
    }
  };

  return (
    <View style={styles.container}>
      {/* 1. 선택 캐릭터의 즉시 원국 선제 진단 */}
      <View style={styles.previewCard}>
        <View style={styles.previewHeader}>
          <Image source={persona.portraits.highlight} style={styles.avatarImg} />
          <View style={{ flex: 1 }}>
            <View style={styles.badgeRow}>
              <Text style={[styles.masterTag, { color: persona.theme.primary }]}>
                {persona.displayName} 핵심 원국 진단
              </Text>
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

        <View style={[styles.spicyBox, { borderLeftColor: persona.theme.accent }]}>
          <Text style={[styles.spicyLabel, { color: persona.theme.accent }]}>
            {persona.id === 'seonnyeo'
              ? '🌙 담월선녀의 다정한 한 줄'
              : persona.id === 'dongja'
                ? '☀️ 일랑이의 족집게 한 줄'
                : '🔥 핵심 한 줄 팩폭'}
          </Text>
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

      {toastMsg && (
        <View style={styles.toastBanner}>
          <Text style={styles.toastText}>{toastMsg}</Text>
        </View>
      )}

      {errorMessage && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>⚠️ {errorMessage}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={onRunInAppRoast}>
            <Text style={styles.retryBtnText}>🔄 사주 감정서 다시 불러오기</Text>
          </TouchableOpacity>
        </View>
      )}

      {!isAnalyzing && parsed.sections.length === 0 && (
        <TouchableOpacity
          style={styles.oneTapFreeBtn}
          onPress={onRunInAppRoast}
          activeOpacity={0.85}
        >
          <Text style={styles.oneTapFreeBtnTitle}>🔥 8단계 정밀 사주 감정서 바로 보기</Text>
          <Text style={styles.oneTapFreeBtnSub}>
            터치 한 번으로 전체 대운·재물·연애·처방 감정서가 펼쳐집니다
          </Text>
        </TouchableOpacity>
      )}

      {isAnalyzing && parsed.sections.length === 0 && (
        <View style={styles.analyzingCard}>
          <Image source={persona.portraits.analyzing} style={styles.analyzingHeroImg} resizeMode="cover" />
          <View style={styles.analyzingOverlay}>
            <ActivityIndicator size="large" color="#FF3358" />
            <Text style={styles.analyzingTitle}>
              {`“잠시만 기다려라. 사주 여덟 글자와 대운 흐름을 낱낱이 읽고 있다.”`}
            </Text>
            <Text style={styles.analyzingSub}>
              신당 8단계 상세 감정서를 작성 중입니다...
            </Text>
          </View>
        </View>
      )}

      {/* 2. 8단계 초정밀 사주 감정서 본문 */}
      {parsed.sections.length > 0 && (
        <View style={styles.reportWrapper}>
          <View style={styles.reportTopHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.reportMainTitle}>📜 {persona.copy.reportTitle}</Text>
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
                  {largeText ? '🔍 큰글씨 ON' : '가+ 큰글씨'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.shareMiniBtn} onPress={handleShareRoast}>
                <Text style={styles.shareMiniBtnText}>카톡 공유</Text>
              </TouchableOpacity>
            </View>
          </View>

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

          {!isAnalyzing && (
            <View style={styles.talismanCard}>
              <View style={styles.talismanHeader}>
                <Image source={persona.portraits.highlight} style={styles.talismanAvatar} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.talismanLabel, { color: persona.theme.primary }]}>
                    {persona.displayName} · {persona.copy.shareSeal} 부적
                  </Text>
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

              {/* 같은 사주, 3가지 시선 — 교차 풀이 스위처 */}
              {onCrossReadPersona && (
                <View style={{ width: '100%', gap: 8, marginTop: 6 }}>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    {PERSONA_ORDER.map((pid) => {
                      const p = PERSONA_REGISTRY[pid];
                      const active = pid === persona.id;
                      return (
                        <TouchableOpacity
                          key={pid}
                          style={{
                            flex: 1,
                            backgroundColor: active ? p.theme.badgeBg : '#141829',
                            borderWidth: 1,
                            borderColor: active ? p.theme.primary : '#2C3454',
                            borderRadius: 10,
                            paddingVertical: 8,
                            alignItems: 'center',
                          }}
                          disabled={active}
                          onPress={() => onCrossReadPersona(pid)}
                        >
                          <Text
                            style={{
                              color: active ? p.theme.badgeText : '#CBD5E1',
                              fontSize: 12,
                              fontWeight: active ? '900' : '700',
                            }}
                          >
                            {p.shortName} · {p.badgeTag.slice(0, 2)}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                  <TouchableOpacity
                    style={{
                      backgroundColor: '#1A2036',
                      borderWidth: 1,
                      borderColor: PERSONA_REGISTRY[persona.copy.nextPersonaId].theme.primary,
                      borderRadius: 10,
                      paddingVertical: 11,
                      alignItems: 'center',
                    }}
                    onPress={() => onCrossReadPersona(persona.copy.nextPersonaId)}
                  >
                    <Text
                      style={{
                        color: PERSONA_REGISTRY[persona.copy.nextPersonaId].theme.badgeText,
                        fontSize: 13,
                        fontWeight: '800',
                      }}
                    >
                      {persona.copy.crossReadCta}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}

              <TouchableOpacity style={styles.regenSimpleBtn} onPress={onRunInAppRoast}>
                <Text style={styles.regenSimpleText}>🔄 다른 표현으로 점괘 다시 받기</Text>
              </TouchableOpacity>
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
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  previewEvidence: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 2,
  },
  previewHeadline: {
    color: '#F8FAFC',
    fontSize: 15.5,
    fontWeight: '900',
    lineHeight: 22,
  },
  previewBody: {
    color: '#CBD5E1',
    fontSize: 14,
    lineHeight: 22,
  },
  spicyBox: {
    backgroundColor: '#230F19',
    borderRadius: 12,
    padding: 13,
    borderLeftWidth: 3.5,
    borderLeftColor: '#FF3358',
    gap: 4,
  },
  spicyLabel: {
    color: '#FB7185',
    fontSize: 12,
    fontWeight: '900',
  },
  spicyQuote: {
    color: '#FFF1F2',
    fontSize: 14.5,
    fontWeight: '800',
    lineHeight: 21,
  },
  flagsWrap: {
    gap: 8,
    marginTop: 2,
  },
  flagItem: {
    backgroundColor: '#0E0C15',
    borderRadius: 10,
    padding: 11,
    gap: 3,
  },
  flagBadge: {
    color: '#F3CF7A',
    fontSize: 12.5,
    fontWeight: '800',
  },
  flagDetail: {
    color: '#94A3B8',
    fontSize: 13,
    lineHeight: 19,
  },
  toastBanner: {
    backgroundColor: '#241B10',
    borderRadius: 10,
    padding: 11,
    borderWidth: 1,
    borderColor: '#D4AF37',
  },
  toastText: {
    color: '#F3CF7A',
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
  },
  errorBox: {
    backgroundColor: '#291019',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#F43F5E',
    gap: 10,
  },
  errorText: {
    color: '#FDA4AF',
    fontSize: 13.5,
    lineHeight: 20,
  },
  retryBtn: {
    backgroundColor: '#E11D48',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  retryBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13.5,
  },
  oneTapFreeBtn: {
    backgroundColor: '#26101B',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1.5,
    borderColor: '#FF3358',
    alignItems: 'center',
    gap: 4,
  },
  oneTapFreeBtnTitle: {
    color: '#FFE4E6',
    fontSize: 16,
    fontWeight: '900',
  },
  oneTapFreeBtnSub: {
    color: '#FDA4AF',
    fontSize: 12,
  },
  analyzingCard: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#3B2032',
    backgroundColor: '#0D0B14',
  },
  analyzingHeroImg: {
    width: '100%',
    height: 180,
    opacity: 0.45,
  },
  analyzingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
    gap: 8,
    backgroundColor: 'rgba(8, 9, 15, 0.55)',
  },
  analyzingTitle: {
    color: '#F8FAFC',
    fontSize: 14.5,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 21,
  },
  analyzingSub: {
    color: '#F3CF7A',
    fontSize: 12,
    fontWeight: '700',
  },
  reportWrapper: {
    gap: 14,
  },
  reportTopHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  reportMainTitle: {
    color: '#F3CF7A',
    fontSize: 16.5,
    fontWeight: '900',
  },
  streamingLiveBadge: {
    color: '#38BDF8',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  headerActionRow: {
    flexDirection: 'row',
    gap: 6,
  },
  fontToggleBtn: {
    backgroundColor: '#171B2D',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2F3756',
  },
  fontToggleBtnActive: {
    backgroundColor: '#241B10',
    borderColor: '#D4AF37',
  },
  fontToggleBtnText: {
    color: '#CBD5E1',
    fontSize: 11.5,
    fontWeight: '800',
  },
  fontToggleBtnTextActive: {
    color: '#F3CF7A',
  },
  shareMiniBtn: {
    backgroundColor: '#251523',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E11D48',
  },
  shareMiniBtnText: {
    color: '#FDA4AF',
    fontSize: 11.5,
    fontWeight: '800',
  },
  secFilterRow: {
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 2,
  },
  secChip: {
    backgroundColor: '#131726',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#272E4A',
  },
  secChipActive: {
    backgroundColor: '#26121D',
    borderColor: '#FF3358',
  },
  secChipText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '700',
  },
  secChipTextActive: {
    color: '#FFE4E6',
    fontWeight: '900',
  },
  sectionCard: {
    backgroundColor: '#111421',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#242942',
    gap: 10,
  },
  sectionCardTitle: {
    color: '#F3CF7A',
    fontSize: 17,
    fontWeight: '900',
  },
  sectionTitleBar: {
    height: 1.5,
    backgroundColor: 'rgba(212, 175, 55, 0.25)',
  },
  talismanCard: {
    backgroundColor: '#19111B',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1.5,
    borderColor: '#D4AF37',
    gap: 12,
  },
  talismanHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  talismanAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: '#D4AF37',
  },
  talismanLabel: {
    color: '#F3CF7A',
    fontSize: 13.5,
    fontWeight: '900',
  },
  talismanMeta: {
    color: '#94A3B8',
    fontSize: 12,
  },
  talismanQuote: {
    color: '#FFFBEB',
    fontSize: 16,
    fontWeight: '900',
    lineHeight: 24,
  },
  talismanShareBtn: {
    backgroundColor: '#D4AF37',
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  talismanShareText: {
    color: '#090A10',
    fontSize: 14,
    fontWeight: '900',
  },
  regenSimpleBtn: {
    backgroundColor: '#171B2C',
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2D3553',
    alignItems: 'center',
  },
  regenSimpleText: {
    color: '#CBD5E1',
    fontSize: 13,
    fontWeight: '700',
  },
});
