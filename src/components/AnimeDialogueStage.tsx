import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  ImageBackground,
  TouchableOpacity,
  Animated,
  Easing,
  Platform,
  Modal,
  Pressable,
} from 'react-native';

import { PersonaId } from '../personas/personaTypes';
import {
  getPersonaConfig,
  PERSONA_ORDER,
  PERSONA_REGISTRY,
} from '../personas/personaRegistry';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

const IMG_BG = require('../../assets/characters/shrine_stage_bg.jpg');

export type HyunmukMood = 'idle' | 'sigh' | 'analyzing' | 'roast';

interface Props {
  personaId?: PersonaId;
  onSelectPersona?: (id: PersonaId) => void;
  mood: HyunmukMood;
  isSpeaking: boolean;
  isPreparingVoice?: boolean;
  isAnalyzing: boolean;
  voiceEnabled: boolean;
  statusBadgeText: string;
  latestSpotlightLine: string;
  shakeTrigger: number;
  onToggleVoice: () => void;
  onOpenManualModal: () => void;
  onOpenAiSettingsModal: () => void;
  onResetSession: () => void;
  onGoTitleLobby?: () => void;
  onOpenDailyFortune?: () => void;
  onOpenCompatibility?: () => void;
  isAdFree?: boolean;
  onOpenRemoveAds?: () => void;
  compactMode?: boolean;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

export const AnimeDialogueStage: React.FC<Props> = ({
  personaId = 'hyunmuk',
  onSelectPersona,
  mood,
  isSpeaking,
  isPreparingVoice = false,
  isAnalyzing,
  voiceEnabled,
  statusBadgeText,
  latestSpotlightLine,
  shakeTrigger,
  onToggleVoice,
  onOpenManualModal,
  onOpenAiSettingsModal,
  onResetSession,
  onGoTitleLobby,
  onOpenDailyFortune,
  onOpenCompatibility,
  isAdFree = false,
  onOpenRemoveAds,
  compactMode = false,
  collapsed = false,
  onToggleCollapse,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [floatAnim] = useState(() => new Animated.Value(0));
  const [ringRotate] = useState(() => new Animated.Value(0));
  const [emberAnim] = useState(() => new Animated.Value(0));
  const [shakeAnim] = useState(() => new Animated.Value(0));
  const [wave1] = useState(() => new Animated.Value(0.3));
  const [wave2] = useState(() => new Animated.Value(0.8));
  const [wave3] = useState(() => new Animated.Value(0.5));

  useEffect(() => {
    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: -7,
          duration: 2100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 2100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );

    const rotateLoop = Animated.loop(
      Animated.timing(ringRotate, {
        toValue: 1,
        duration: 22000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );

    const emberLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(emberAnim, {
          toValue: 1,
          duration: 3200,
          easing: Easing.out(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(emberAnim, {
          toValue: 0,
          duration: 0,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );

    floatLoop.start();
    rotateLoop.start();
    emberLoop.start();

    return () => {
      floatLoop.stop();
      rotateLoop.stop();
      emberLoop.stop();
    };
  }, [emberAnim, floatAnim, ringRotate]);

  useEffect(() => {
    if (shakeTrigger <= 0) return;
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 9, duration: 45, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -9, duration: 45, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 6, duration: 45, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -6, duration: 45, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 45, useNativeDriver: true }),
    ]).start();
  }, [shakeAnim, shakeTrigger]);

  useEffect(() => {
    if (!isSpeaking) {
      wave1.setValue(0.3);
      wave2.setValue(0.4);
      wave3.setValue(0.3);
      return;
    }
    const mkWave = (val: Animated.Value, d: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(val, { toValue: 1, duration: d, useNativeDriver: true }),
          Animated.timing(val, { toValue: 0.25, duration: d, useNativeDriver: true }),
        ])
      );
    const l1 = mkWave(wave1, 220);
    const l2 = mkWave(wave2, 170);
    const l3 = mkWave(wave3, 260);
    l1.start();
    l2.start();
    l3.start();
    return () => {
      l1.stop();
      l2.stop();
      l3.stop();
    };
  }, [isSpeaking, wave1, wave2, wave3]);

  const spinDeg = ringRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const emberTranslateY = emberAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [20, -90],
  });

  const emberOpacity = emberAnim.interpolate({
    inputRange: [0, 0.25, 0.85, 1],
    outputRange: [0, 0.9, 0.6, 0],
  });

  const persona = getPersonaConfig(personaId);
  const moodImage =
    mood === 'analyzing'
      ? persona.portraits.analyzing
      : mood === 'roast'
        ? persona.portraits.highlight
        : mood === 'sigh'
          ? (persona.portraits.sigh ?? persona.portraits.idle)
          : persona.portraits.idle;
  const moodMeta = persona.copy.moodLabels[mood];
  const stageMinHeight = compactMode ? 220 : 284;

  // 삼점/통합 메뉴 팝오버 ("출생정보 | AI설정 | 리셋")
  const renderTopMenuModal = () => (
    <Modal
      visible={menuOpen}
      transparent
      animationType="fade"
      onRequestClose={() => setMenuOpen(false)}
    >
      <Pressable style={styles.menuBackdrop} onPress={() => setMenuOpen(false)}>
        <View style={styles.menuCard}>
          <Text style={styles.menuHeaderLabel}>신당 메뉴 — 출생정보 | AI설정 | 리셋</Text>
          <View style={styles.menuRowGrid}>
            <TouchableOpacity
              style={styles.menuActionBtn}
              onPress={() => {
                setMenuOpen(false);
                onOpenManualModal();
              }}
              activeOpacity={0.82}
            >
              <Text style={styles.menuActionIcon}>📋</Text>
              <Text style={styles.menuActionTitle}>출생정보</Text>
              <Text style={styles.menuActionSub}>수동 입력·수정</Text>
            </TouchableOpacity>

            <View style={styles.menuDividerV} />

            <TouchableOpacity
              style={styles.menuActionBtn}
              onPress={() => {
                setMenuOpen(false);
                onOpenAiSettingsModal();
              }}
              activeOpacity={0.82}
            >
              <Text style={styles.menuActionIcon}>🤖</Text>
              <Text style={styles.menuActionTitle}>AI설정</Text>
              <Text style={styles.menuActionSub}>내 AI 모델 연동</Text>
            </TouchableOpacity>

            <View style={styles.menuDividerV} />

            <TouchableOpacity
              style={styles.menuActionBtn}
              onPress={() => {
                setMenuOpen(false);
                onResetSession();
              }}
              activeOpacity={0.82}
            >
              <Text style={styles.menuActionIcon}>🔄</Text>
              <Text style={[styles.menuActionTitle, { color: '#FDA4AF' }]}>리셋</Text>
              <Text style={styles.menuActionSub}>새 사주 보기</Text>
            </TouchableOpacity>
          </View>

          {onSelectPersona && (
            <View style={{ marginTop: 10, gap: 6 }}>
              <Text style={{ color: '#94A3B8', fontSize: 11.5, fontWeight: '700' }}>
                삼신당 선생님 전환 (같은 사주 교차 풀이)
              </Text>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {PERSONA_ORDER.map((pid) => {
                  const p = PERSONA_REGISTRY[pid];
                  const active = pid === persona.id;
                  return (
                    <TouchableOpacity
                      key={pid}
                      style={[
                        styles.menuLobbyBtn,
                        {
                          flex: 1,
                          marginTop: 0,
                          paddingVertical: 8,
                          borderColor: active ? p.theme.primary : '#2A304A',
                          backgroundColor: active ? p.theme.badgeBg : '#141828',
                        },
                      ]}
                      onPress={() => {
                        setMenuOpen(false);
                        onSelectPersona(pid);
                      }}
                    >
                      <Text
                        style={[
                          styles.menuLobbyBtnText,
                          active && { color: p.theme.badgeText },
                        ]}
                      >
                        {p.shortName} · {p.badgeTag.slice(0, 2)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          {(onOpenDailyFortune || onOpenCompatibility) && (
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
              {onOpenDailyFortune && (
                <TouchableOpacity
                  style={[styles.menuLobbyBtn, { flex: 1, marginTop: 0 }]}
                  onPress={() => {
                    setMenuOpen(false);
                    onOpenDailyFortune();
                  }}
                  activeOpacity={0.82}
                >
                  <Text style={styles.menuLobbyBtnText}>오늘의 운세</Text>
                </TouchableOpacity>
              )}
              {onOpenCompatibility && (
                <TouchableOpacity
                  style={[styles.menuLobbyBtn, { flex: 1, marginTop: 0 }]}
                  onPress={() => {
                    setMenuOpen(false);
                    onOpenCompatibility();
                  }}
                  activeOpacity={0.82}
                >
                  <Text style={styles.menuLobbyBtnText}>궁합 보기</Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {onOpenRemoveAds && (
            <TouchableOpacity
              style={styles.menuLobbyBtn}
              onPress={() => {
                setMenuOpen(false);
                onOpenRemoveAds();
              }}
              activeOpacity={0.82}
            >
              <Text style={styles.menuLobbyBtnText}>
                {isAdFree ? '광고제거 적용됨' : '광고제거'}
              </Text>
            </TouchableOpacity>
          )}

          {onGoTitleLobby && (
            <TouchableOpacity
              style={styles.menuLobbyBtn}
              onPress={() => {
                setMenuOpen(false);
                onGoTitleLobby();
              }}
              activeOpacity={0.82}
            >
              <Text style={styles.menuLobbyBtnText}>
                🏠 첫 타이틀 화면으로 (최근 본 5개 사주 목록)
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </Pressable>
    </Modal>
  );

  // 접힘 모드 (결과 확인 시): 왼쪽 [현묵 + 음성 웨이브 + 넓은 일주/격국 표시] | 오른쪽 ["메뉴 | 음성 | 펼치기"]
  if (collapsed) {
    return (
      <>
        {renderTopMenuModal()}
        <View
          style={[
            styles.collapsedBar,
            mood === 'roast' && styles.collapsedBarRoast,
          ]}
        >
          <TouchableOpacity
            style={styles.collapsedLeft}
            onPress={onToggleCollapse}
            activeOpacity={0.8}
          >
            <Image
              source={moodImage}
              style={[styles.collapsedAvatar, { borderColor: moodMeta.color }]}
            />
            <View style={styles.collapsedTextCol}>
              <View style={styles.collapsedTitleRow}>
                <Text style={styles.collapsedName}>{persona.displayName}</Text>
                {isPreparingVoice && !isSpeaking && (
                  <Text style={styles.preparingMiniTag}>⏳ 준비중</Text>
                )}
                {isSpeaking && (
                  <View style={styles.miniEqWrap}>
                    <Animated.View style={[styles.miniEqBar, { transform: [{ scaleY: wave1 }] }]} />
                    <Animated.View style={[styles.miniEqBar, { transform: [{ scaleY: wave2 }] }]} />
                    <Animated.View style={[styles.miniEqBar, { transform: [{ scaleY: wave3 }] }]} />
                  </View>
                )}
              </View>
              <Text style={styles.collapsedSub} numberOfLines={2}>
                {statusBadgeText}
              </Text>
            </View>
          </TouchableOpacity>

          <View style={styles.collapsedBtnRow}>
            <TouchableOpacity
              style={styles.miniHudBtn}
              onPress={() => setMenuOpen(true)}
              activeOpacity={0.8}
            >
              <Text style={styles.miniHudBtnText}>⋮ 메뉴</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.miniHudBtn, voiceEnabled && styles.hudBtnVoiceOn]}
              onPress={onToggleVoice}
              activeOpacity={0.8}
            >
              <Text style={[styles.miniHudBtnText, voiceEnabled && { color: '#F3CF7A' }]}>
                {voiceEnabled ? '🔊 음성' : '🔇 무음'}
              </Text>
            </TouchableOpacity>

            {onToggleCollapse && (
              <TouchableOpacity
                style={styles.expandBtn}
                onPress={onToggleCollapse}
                activeOpacity={0.8}
              >
                <Text style={styles.expandBtnText}>▼ 펼치기</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </>
    );
  }

  // 펼침 모드 상단 바: "메뉴 | 음성 | [ 현묵 사주 풀이 ] | 접기"
  return (
    <>
      {renderTopMenuModal()}
      <Animated.View
        style={[
          styles.stageContainer,
          { minHeight: stageMinHeight, transform: [{ translateX: shakeAnim }] },
          mood === 'roast' && styles.stageRoastBorder,
        ]}
      >
        <ImageBackground source={IMG_BG} style={styles.bgImage} resizeMode="cover">
          <View style={styles.vignetteOverlay} />

          {/* 깔끔하게 정리된 상단 HUD: 메뉴 | 음성 | [ 현묵 사주 풀이 ] | 접기 */}
          <View style={styles.hudTopBar}>
            <TouchableOpacity
              style={styles.hudBtn}
              onPress={() => setMenuOpen(true)}
              activeOpacity={0.8}
            >
              <Text style={styles.hudBtnText}>⋮ 메뉴</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.hudBtn, voiceEnabled && styles.hudBtnVoiceOn]}
              onPress={onToggleVoice}
              activeOpacity={0.8}
            >
              <Text style={[styles.hudBtnText, voiceEnabled && { color: '#F3CF7A' }]}>
                {voiceEnabled ? '🔊 음성' : '🔇 무음'}
              </Text>
            </TouchableOpacity>

            <View style={styles.centerTitlePlaque}>
              <View style={[styles.moodDot, { backgroundColor: moodMeta.color }]} />
              <Text style={styles.centerTitleText} numberOfLines={1}>
                {persona.copy.lobbyTitle}
              </Text>
            </View>

            {onToggleCollapse && (
              <TouchableOpacity
                style={styles.foldBtn}
                onPress={onToggleCollapse}
                activeOpacity={0.8}
              >
                <Text style={styles.foldBtnText}>▲ 접기</Text>
              </TouchableOpacity>
            )}
          </View>

          <Animated.View
            pointerEvents="none"
            style={[
              styles.celestialRing,
              compactMode && { width: 170, height: 170, top: 28 },
              { transform: [{ rotate: spinDeg }] },
              mood === 'roast' && { borderColor: 'rgba(255, 51, 88, 0.55)' },
            ]}
          >
            <View style={styles.celestialInnerRing} />
          </Animated.View>

          <Animated.View
            pointerEvents="none"
            style={[
              styles.emberDot,
              {
                left: '22%',
                bottom: 30,
                opacity: emberOpacity,
                transform: [{ translateY: emberTranslateY }],
              },
            ]}
          />
          <Animated.View
            pointerEvents="none"
            style={[
              styles.emberDot,
              {
                right: '20%',
                bottom: 45,
                backgroundColor: '#F3CF7A',
                opacity: emberOpacity,
                transform: [{ translateY: emberTranslateY }],
              },
            ]}
          />

          <Animated.View
            pointerEvents="none"
            style={[
              styles.characterWrap,
              { transform: [{ translateY: floatAnim }] },
            ]}
          >
            <Image
              source={moodImage}
              style={[
                styles.characterImg,
                compactMode && { width: 156, height: 156, borderRadius: 78 },
                { borderColor: persona.theme.primary },
                mood === 'roast' && styles.characterImgRoast,
                isAnalyzing && styles.characterImgAnalyzing,
              ]}
              resizeMode="cover"
            />
          </Animated.View>

          <View style={styles.vnCaptionPlate}>
            <View style={styles.vnNameRow}>
              <View
                style={[
                  styles.vnNameBadge,
                  {
                    backgroundColor: persona.theme.badgeBg,
                    borderColor: persona.theme.primary,
                  },
                ]}
              >
                <Text style={[styles.vnNameText, { color: persona.theme.badgeText }]}>
                  {persona.displayName}
                </Text>
              </View>
              <Text style={[styles.vnMoodTag, { color: moodMeta.color }]} numberOfLines={1}>
                • {statusBadgeText}
              </Text>

              {isPreparingVoice && !isSpeaking && (
                <View style={styles.equalizerWrap}>
                  <Text style={styles.speakingLabel}>⏳ 조율 중</Text>
                </View>
              )}

              {isSpeaking && (
                <View style={styles.equalizerWrap}>
                  <Animated.View style={[styles.eqBar, { transform: [{ scaleY: wave1 }] }]} />
                  <Animated.View style={[styles.eqBar, { transform: [{ scaleY: wave2 }] }]} />
                  <Animated.View style={[styles.eqBar, { transform: [{ scaleY: wave3 }] }]} />
                  <Text style={styles.speakingLabel}>발화 중</Text>
                </View>
              )}
            </View>

            <Text style={styles.vnSpotlightText} numberOfLines={2}>
              {latestSpotlightLine}
            </Text>
          </View>
        </ImageBackground>
      </Animated.View>
    </>
  );
};

const styles = StyleSheet.create({
  menuBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(3, 4, 9, 0.65)',
    justifyContent: 'flex-start',
    alignItems: 'center',
    paddingTop: Platform.OS === 'android' ? 56 : 64,
    paddingHorizontal: 14,
  },
  menuCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#101322',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#D4AF37',
    padding: 12,
    gap: 10,
  },
  menuHeaderLabel: {
    color: '#94A3B8',
    fontSize: 11.5,
    fontWeight: '800',
    textAlign: 'center',
  },
  menuRowGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  menuActionBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    gap: 3,
  },
  menuDividerV: {
    width: 1,
    height: 44,
    backgroundColor: '#28304D',
  },
  menuActionIcon: {
    fontSize: 18,
  },
  menuActionTitle: {
    color: '#F3CF7A',
    fontSize: 13.5,
    fontWeight: '900',
  },
  menuActionSub: {
    color: '#94A3B8',
    fontSize: 10.5,
    fontWeight: '600',
  },
  menuLobbyBtn: {
    backgroundColor: '#191522',
    borderRadius: 10,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.45)',
    alignItems: 'center',
  },
  menuLobbyBtnText: {
    color: '#E2E8F0',
    fontSize: 12,
    fontWeight: '800',
  },
  collapsedBar: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0D101B',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.45)',
    paddingHorizontal: 9,
    paddingVertical: 7,
    gap: 6,
  },
  collapsedBarRoast: {
    borderColor: 'rgba(255, 51, 88, 0.7)',
  },
  collapsedLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minWidth: 0,
  },
  collapsedAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1.5,
    backgroundColor: '#0A0B12',
  },
  collapsedTextCol: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  collapsedTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  collapsedName: {
    color: '#F3CF7A',
    fontSize: 12,
    fontWeight: '900',
  },
  preparingMiniTag: {
    color: '#FBBF24',
    fontSize: 10.5,
    fontWeight: '800',
  },
  miniEqWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  miniEqBar: {
    width: 2.5,
    height: 10,
    backgroundColor: '#F3CF7A',
    borderRadius: 2,
  },
  collapsedSub: {
    color: '#E2E8F0',
    fontSize: 11.5,
    fontWeight: '700',
  },
  collapsedBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 0,
  },
  miniHudBtn: {
    backgroundColor: '#141829',
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#2E344E',
  },
  miniHudBtnText: {
    color: '#E2E8F0',
    fontSize: 11,
    fontWeight: '800',
  },
  expandBtn: {
    backgroundColor: '#241B10',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#D4AF37',
  },
  expandBtnText: {
    color: '#F3CF7A',
    fontSize: 11,
    fontWeight: '900',
  },
  foldBtn: {
    backgroundColor: 'rgba(36, 27, 16, 0.92)',
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#D4AF37',
  },
  foldBtnText: {
    color: '#F3CF7A',
    fontSize: 11.5,
    fontWeight: '900',
  },
  stageContainer: {
    width: '100%',
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: '#2E2842',
    backgroundColor: '#07080F',
  },
  stageRoastBorder: {
    borderColor: '#FF3358',
    shadowColor: '#FF3358',
    shadowOpacity: 0.45,
    shadowRadius: 16,
    elevation: 8,
  },
  bgImage: {
    flex: 1,
    justifyContent: 'space-between',
  },
  vignetteOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(6, 7, 13, 0.42)',
  },
  hudTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingTop: 10,
    zIndex: 5,
    gap: 6,
  },
  centerTitlePlaque: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(11, 13, 22, 0.86)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.45)',
    gap: 6,
  },
  moodDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  centerTitleText: {
    color: '#F3CF7A',
    fontSize: 12,
    fontWeight: '900',
  },
  hudBtn: {
    backgroundColor: 'rgba(15, 18, 30, 0.88)',
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#2E344E',
  },
  hudBtnVoiceOn: {
    borderColor: '#D4AF37',
    backgroundColor: 'rgba(38, 30, 16, 0.9)',
  },
  hudBtnText: {
    color: '#CBD5E1',
    fontSize: 11.5,
    fontWeight: '800',
  },
  celestialRing: {
    position: 'absolute',
    alignSelf: 'center',
    top: 34,
    width: 210,
    height: 210,
    borderRadius: 105,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(243, 207, 122, 0.42)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  celestialInnerRing: {
    width: '82%',
    height: '82%',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(225, 29, 72, 0.3)',
  },
  emberDot: {
    position: 'absolute',
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FF3358',
  },
  characterWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    zIndex: 3,
  },
  characterImg: {
    width: 168,
    height: 168,
    borderRadius: 84,
    borderWidth: 2.5,
    borderColor: '#D4AF37',
    backgroundColor: '#0A0B12',
    marginVertical: 6,
  },
  characterImgRoast: {
    borderColor: '#FF3358',
  },
  characterImgAnalyzing: {
    borderColor: '#38BDF8',
  },
  vnCaptionPlate: {
    backgroundColor: 'rgba(10, 11, 19, 0.94)',
    borderTopWidth: 1.5,
    borderTopColor: 'rgba(212, 175, 55, 0.5)',
    paddingHorizontal: 14,
    paddingVertical: 11,
    zIndex: 5,
    gap: 5,
  },
  vnNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  vnNameBadge: {
    backgroundColor: '#26121D',
    borderWidth: 1,
    borderColor: '#E11D48',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  vnNameText: {
    color: '#FDA4AF',
    fontSize: 11.5,
    fontWeight: '900',
  },
  vnMoodTag: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: '800',
  },
  equalizerWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 'auto',
    gap: 3,
  },
  eqBar: {
    width: 3,
    height: 12,
    backgroundColor: '#F3CF7A',
    borderRadius: 2,
  },
  speakingLabel: {
    color: '#F3CF7A',
    fontSize: 10.5,
    fontWeight: '800',
    marginLeft: 3,
  },
  vnSpotlightText: {
    color: '#F8FAFC',
    fontSize: 13.5,
    fontWeight: '700',
    lineHeight: 19,
  },
});
