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
} from 'react-native';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

const IMG_BG = require('../../assets/characters/shrine_stage_bg.jpg');
const IMG_IDLE = require('../../assets/characters/master_hero.jpg');
const IMG_SIGH = require('../../assets/characters/master_sigh_smirk.jpg');
const IMG_ANALYZING = require('../../assets/characters/master_analyzing.jpg');
const IMG_ROAST = require('../../assets/characters/master_roast_avatar.jpg');

export type HyunmukMood = 'idle' | 'sigh' | 'analyzing' | 'roast';

interface Props {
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
  onResetSession: () => void;
  compactMode?: boolean;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

const MOOD_IMAGES: Record<HyunmukMood, ReturnType<typeof require>> = {
  idle: IMG_IDLE,
  sigh: IMG_SIGH,
  analyzing: IMG_ANALYZING,
  roast: IMG_ROAST,
};

const MOOD_LABELS: Record<HyunmukMood, { text: string; color: string }> = {
  idle: { text: '신안(神眼) 탐색', color: '#F3CF7A' },
  sigh: { text: '혀를 차며 한심해함', color: '#FB923C' },
  analyzing: { text: '천기·지장간 해부 중', color: '#38BDF8' },
  roast: { text: '🔥 신내림 팩폭 공수', color: '#FF3358' },
};

export const AnimeDialogueStage: React.FC<Props> = ({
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
  onResetSession,
  compactMode = false,
  collapsed = false,
  onToggleCollapse,
}) => {
  const [floatAnim] = useState(() => new Animated.Value(0));
  const [ringRotate] = useState(() => new Animated.Value(0));
  const [emberAnim] = useState(() => new Animated.Value(0));
  const [shakeAnim] = useState(() => new Animated.Value(0));
  const [wave1] = useState(() => new Animated.Value(0.3));
  const [wave2] = useState(() => new Animated.Value(0.8));
  const [wave3] = useState(() => new Animated.Value(0.5));

  // 캐릭터 숨쉬기(부유) + 황금 혼천의 링 회전 + 불꽃 파티클 루프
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

  // 팩폭 대사 타격감 화면 흔들림(Screen Shake) 연출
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

  // 음성 발화(TTS) 중 보이스 이퀄라이저 파동 애니메이션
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

  const moodMeta = MOOD_LABELS[mood];
  const stageMinHeight = compactMode ? 220 : 284;

  // 접힘 모드: 사주 풀이 스크롤 시 화면을 가리지 않도록 1줄 슬림 미니 바로 축소
  if (collapsed) {
    return (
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
            source={MOOD_IMAGES[mood]}
            style={[
              styles.collapsedAvatar,
              { borderColor: moodMeta.color },
            ]}
          />
          <View style={styles.collapsedTextCol}>
            <View style={styles.collapsedTitleRow}>
              <Text style={styles.collapsedName}>현묵(玄墨)</Text>
              {isPreparingVoice && !isSpeaking && (
                <Text style={styles.preparingMiniTag}>⏳ 음성 준비중</Text>
              )}
              {isSpeaking && (
                <View style={styles.miniEqWrap}>
                  <Animated.View style={[styles.miniEqBar, { transform: [{ scaleY: wave1 }] }]} />
                  <Animated.View style={[styles.miniEqBar, { transform: [{ scaleY: wave2 }] }]} />
                  <Animated.View style={[styles.miniEqBar, { transform: [{ scaleY: wave3 }] }]} />
                </View>
              )}
            </View>
            <Text style={styles.collapsedSub} numberOfLines={1}>
              {statusBadgeText}
            </Text>
          </View>
        </TouchableOpacity>

        <View style={styles.collapsedBtnRow}>
          <TouchableOpacity
            style={[styles.miniHudBtn, voiceEnabled && styles.hudBtnVoiceOn]}
            onPress={onToggleVoice}
            activeOpacity={0.8}
          >
            <Text style={[styles.miniHudBtnText, voiceEnabled && { color: '#F3CF7A' }]}>
              {voiceEnabled ? '🔊' : '🔇'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.miniHudBtn}
            onPress={onOpenManualModal}
            activeOpacity={0.8}
          >
            <Text style={styles.miniHudBtnText}>📋</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.miniHudBtn}
            onPress={onResetSession}
            activeOpacity={0.8}
          >
            <Text style={styles.miniHudBtnText}>🔄</Text>
          </TouchableOpacity>

          {onToggleCollapse && (
            <TouchableOpacity
              style={styles.expandBtn}
              onPress={onToggleCollapse}
              activeOpacity={0.8}
            >
              <Text style={styles.expandBtnText}>▼ 현묵 펼치기</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  }

  return (
    <Animated.View
      style={[
        styles.stageContainer,
        { minHeight: stageMinHeight, transform: [{ translateX: shakeAnim }] },
        mood === 'roast' && styles.stageRoastBorder,
      ]}
    >
      <ImageBackground source={IMG_BG} style={styles.bgImage} resizeMode="cover">
        {/* 어두운 비네팅 오버레이 */}
        <View style={styles.vignetteOverlay} />

        {/* 상단 HUD 컨트롤 바 */}
        <View style={styles.hudTopBar}>
          <View style={styles.statusChip}>
            <View style={[styles.moodDot, { backgroundColor: moodMeta.color }]} />
            <Text style={styles.statusChipText} numberOfLines={1}>
              {statusBadgeText}
            </Text>
          </View>

          <View style={styles.hudBtnRow}>
            <TouchableOpacity
              style={[styles.hudBtn, voiceEnabled && styles.hudBtnVoiceOn]}
              onPress={onToggleVoice}
              activeOpacity={0.8}
            >
              <Text style={[styles.hudBtnText, voiceEnabled && { color: '#F3CF7A' }]}>
                {voiceEnabled ? '🔊 음성ON' : '🔇 OFF'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.hudBtn}
              onPress={onOpenManualModal}
              activeOpacity={0.8}
            >
              <Text style={styles.hudBtnText}>📋 수동</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.hudBtn}
              onPress={onResetSession}
              activeOpacity={0.8}
            >
              <Text style={styles.hudBtnText}>🔄 리셋</Text>
            </TouchableOpacity>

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
        </View>

        {/* 중앙 회전하는 황금 천문 혼천의 링 이펙트 */}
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

        {/* 떠오르는 붉은 불꽃 파티클 */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.emberDot,
            { left: '22%', bottom: 30, opacity: emberOpacity, transform: [{ translateY: emberTranslateY }] },
          ]}
        />
        <Animated.View
          pointerEvents="none"
          style={[
            styles.emberDot,
            { right: '20%', bottom: 45, backgroundColor: '#F3CF7A', opacity: emberOpacity, transform: [{ translateY: emberTranslateY }] },
          ]}
        />

        {/* 살아 움직이는 현묵 도사 캐릭터 포트레이트 */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.characterWrap,
            { transform: [{ translateY: floatAnim }] },
          ]}
        >
          <Image
            source={MOOD_IMAGES[mood]}
            style={[
              styles.characterImg,
              compactMode && { width: 156, height: 156, borderRadius: 78 },
              mood === 'roast' && styles.characterImgRoast,
              isAnalyzing && styles.characterImgAnalyzing,
            ]}
            resizeMode="cover"
          />
        </Animated.View>

        {/* 하단 비주얼 노벨 네임플레이트 & 실시간 대사 자막 바 */}
        <View style={styles.vnCaptionPlate}>
          <View style={styles.vnNameRow}>
            <View style={styles.vnNameBadge}>
              <Text style={styles.vnNameText}>현묵 (玄墨)</Text>
            </View>
            <Text style={[styles.vnMoodTag, { color: moodMeta.color }]}>
              • {moodMeta.text}
            </Text>

            {isPreparingVoice && !isSpeaking && (
              <View style={styles.equalizerWrap}>
                <Text style={styles.speakingLabel}>⏳ 음성 조율 중</Text>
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
  );
};

const styles = StyleSheet.create({
  collapsedBar: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0D101B',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.45)',
    paddingHorizontal: 10,
    paddingVertical: 7,
    gap: 8,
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
    color: '#CBD5E1',
    fontSize: 11,
    fontWeight: '700',
  },
  collapsedBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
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
    fontSize: 12,
    fontWeight: '800',
  },
  expandBtn: {
    backgroundColor: '#241B10',
    borderRadius: 8,
    paddingHorizontal: 9,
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
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: '#D4AF37',
  },
  foldBtnText: {
    color: '#F3CF7A',
    fontSize: 11,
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
  statusChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(11, 13, 22, 0.85)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.4)',
    gap: 6,
  },
  moodDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusChipText: {
    flex: 1,
    color: '#E2E8F0',
    fontSize: 11,
    fontWeight: '700',
  },
  hudBtnRow: {
    flexDirection: 'row',
    gap: 5,
  },
  hudBtn: {
    backgroundColor: 'rgba(15, 18, 30, 0.88)',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: '#2E344E',
  },
  hudBtnVoiceOn: {
    borderColor: '#D4AF37',
    backgroundColor: 'rgba(38, 30, 16, 0.9)',
  },
  hudBtnText: {
    color: '#CBD5E1',
    fontSize: 11,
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
    gap: 8,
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
