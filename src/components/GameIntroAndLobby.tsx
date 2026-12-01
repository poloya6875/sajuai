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
  ScrollView,
  Platform,
} from 'react-native';
import { DEMO_PRESET_SLOTS, SavedSajuSlot } from '../services/recentSajuStorage';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

const IMG_BG = require('../../assets/characters/shrine_stage_bg.jpg');
const IMG_HERO = require('../../assets/characters/master_hero.jpg');
const IMG_ANALYZING = require('../../assets/characters/master_analyzing.jpg');
const IMG_AVATAR = require('../../assets/characters/master_roast_avatar.jpg');

type IntroPhase = 'studio_logo' | 'cinematic_video' | 'game_title';

interface Props {
  recentSlots: SavedSajuSlot[];
  initialPhase?: IntroPhase;
  onPressStartNew: () => void;
  onSelectSlot: (slot: SavedSajuSlot) => void;
  onDeleteSlot: (slotId: string) => void;
}

export const GameIntroAndLobby: React.FC<Props> = ({
  recentSlots,
  initialPhase = 'studio_logo',
  onPressStartNew,
  onSelectSlot,
  onDeleteSlot,
}) => {
  const [phase, setPhase] = useState<IntroPhase>(initialPhase);
  const [cutSceneStep, setCutSceneStep] = useState<0 | 1>(0);

  // 1막: 스튜디오 로고 페이드 애니메이션 (유니티 스플래시 감성)
  const [logoOpacity] = useState(() => new Animated.Value(0));
  const [logoScale] = useState(() => new Animated.Value(0.86));

  // 2막: 시네마틱 오프닝 영상 연출 (Ken Burns 줌·패닝 + 플래시 컷 전환)
  const [camScale] = useState(() => new Animated.Value(1.0));
  const [camTranslateX] = useState(() => new Animated.Value(-10));
  const [flashOpacity] = useState(() => new Animated.Value(0));
  const [videoProgress] = useState(() => new Animated.Value(0));

  // 3막: 게임 타이틀 로비 (캐릭터 숨쉬기 + 팔괘 회전 + PRESS START 점멸)
  const [heroFloat] = useState(() => new Animated.Value(0));
  const [wheelSpin] = useState(() => new Animated.Value(0));
  const [pressBlink] = useState(() => new Animated.Value(1));
  const [ctaPulse] = useState(() => new Animated.Value(1));

  // 1막 실행 -> 자동으로 2막 시네마틱 영상으로 전환
  useEffect(() => {
    if (phase !== 'studio_logo') return;

    const anim = Animated.parallel([
      Animated.sequence([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 650,
          useNativeDriver: true,
        }),
        Animated.delay(750),
        Animated.timing(logoOpacity, {
          toValue: 0,
          duration: 450,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(logoScale, {
        toValue: 1.04,
        duration: 1850,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);

    anim.start();
    const timer = setTimeout(() => {
      setPhase('cinematic_video');
    }, 1900);

    return () => {
      clearTimeout(timer);
      anim.stop();
    };
  }, [logoOpacity, logoScale, phase]);

  // 2막 시네마틱 무비 연출 -> 자동으로 3막 게임 타이틀 화면 전환
  useEffect(() => {
    if (phase !== 'cinematic_video') return;

    camScale.setValue(1.0);
    camTranslateX.setValue(-12);
    videoProgress.setValue(0);

    const camAnim = Animated.parallel([
      Animated.timing(camScale, {
        toValue: 1.18,
        duration: 5400,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(camTranslateX, {
        toValue: 12,
        duration: 5400,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: true,
      }),
      Animated.timing(videoProgress, {
        toValue: 1,
        duration: 5400,
        easing: Easing.linear,
        useNativeDriver: false,
      }),
    ]);

    camAnim.start();

    // 2.6초 지점에 황금빛 섬광과 함께 컷 2(현묵 클로즈업)로 전환
    const cutTimer = setTimeout(() => {
      setCutSceneStep(1);
      flashOpacity.setValue(0.85);
      Animated.timing(flashOpacity, {
        toValue: 0,
        duration: 520,
        useNativeDriver: true,
      }).start();
    }, 2650);

    const endTimer = setTimeout(() => {
      setPhase('game_title');
    }, 5450);

    return () => {
      clearTimeout(cutTimer);
      clearTimeout(endTimer);
      camAnim.stop();
    };
  }, [camScale, camTranslateX, flashOpacity, phase, videoProgress]);

  // 3막 게임 타이틀 로비 루프 애니메이션
  useEffect(() => {
    if (phase !== 'game_title') return;

    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(heroFloat, {
          toValue: -8,
          duration: 2000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(heroFloat, {
          toValue: 0,
          duration: 2000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );

    const spinLoop = Animated.loop(
      Animated.timing(wheelSpin, {
        toValue: 1,
        duration: 24000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );

    const blinkLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pressBlink, {
          toValue: 0.35,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(pressBlink, {
          toValue: 1,
          duration: 750,
          useNativeDriver: true,
        }),
      ])
    );

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(ctaPulse, {
          toValue: 1.03,
          duration: 950,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(ctaPulse, {
          toValue: 1.0,
          duration: 950,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    floatLoop.start();
    spinLoop.start();
    blinkLoop.start();
    pulseLoop.start();

    return () => {
      floatLoop.stop();
      spinLoop.stop();
      blinkLoop.stop();
      pulseLoop.stop();
    };
  }, [ctaPulse, heroFloat, phase, pressBlink, wheelSpin]);

  // ---------------------------------------------------------------------------
  // [1막] 스튜디오 로고 스플래시 (모바일 게임 엔진/스튜디오 로고 감성)
  // ---------------------------------------------------------------------------
  if (phase === 'studio_logo') {
    return (
      <TouchableOpacity
        style={styles.studioScreen}
        activeOpacity={1}
        onPress={() => setPhase('cinematic_video')}
      >
        <Animated.View
          style={[
            styles.studioCenter,
            { opacity: logoOpacity, transform: [{ scale: logoScale }] },
          ]}
        >
          <View style={styles.studioEmblemCircle}>
            <Text style={styles.studioEmblemChar}>玄</Text>
          </View>
          <Text style={styles.studioBrandTitle}>POLOYA STUDIO</Text>
          <Text style={styles.studioSubEngine}>NEO-ORIENTAL DESTINY ENGINE</Text>
        </Animated.View>
      </TouchableOpacity>
    );
  }

  // ---------------------------------------------------------------------------
  // [2막] 시네마틱 오프닝 무비 컷신 (우측 상단 SKIP 지원)
  // ---------------------------------------------------------------------------
  if (phase === 'cinematic_video') {
    const progressWidth = videoProgress.interpolate({
      inputRange: [0, 1],
      outputRange: ['0%', '100%'],
    });

    return (
      <View style={styles.cinemaScreen}>
        {/* 상단 시네마 레터박스 + SKIP 버튼 */}
        <View style={styles.letterboxTop}>
          <View style={styles.cinemaTag}>
            <View style={styles.cinemaLiveDot} />
            <Text style={styles.cinemaTagText}>OPENING CINEMATIC</Text>
          </View>
          <TouchableOpacity
            style={styles.skipBtn}
            onPress={() => setPhase('game_title')}
            activeOpacity={0.8}
          >
            <Text style={styles.skipBtnText}>SKIP ⏭</Text>
          </TouchableOpacity>
        </View>

        {/* 중앙 와이드스크린 무비 캔버스 */}
        <TouchableOpacity
          style={styles.cinemaViewport}
          activeOpacity={0.95}
          onPress={() => setPhase('game_title')}
        >
          <Animated.Image
            source={cutSceneStep === 0 ? IMG_ANALYZING : IMG_HERO}
            style={[
              styles.cinemaFullImg,
              {
                transform: [
                  { scale: camScale },
                  { translateX: camTranslateX },
                ],
              },
            ]}
            resizeMode="cover"
          />
          <View style={styles.cinemaDarkGrad} />

          {/* 대사 자막 오버레이 */}
          <View style={styles.cinemaSubtitleBox}>
            <Text style={styles.cinemaSpeaker}>
              {cutSceneStep === 0 ? '천문 신당(天文神堂) — 자시(子時)' : '박수무당 현묵(玄墨)'}
            </Text>
            <Text style={styles.cinemaLine}>
              {cutSceneStep === 0
                ? '“천년의 절기와 태양의 궤도가 맞물려 돌아가는 밤,\n사주 여덟 글자에 각인된 운명의 봉인이 열린다…”'
                : '“달콤한 위로는 문밖에 버리고 들어오거라.\n네가 애써 외면해 온 팔자의 민낯, 내 신안은 못 속인다!”'}
            </Text>
          </View>

          {/* 컷 전환 섬광 이펙트 */}
          <Animated.View
            pointerEvents="none"
            style={[styles.flashOverlay, { opacity: flashOpacity }]}
          />
        </TouchableOpacity>

        {/* 하단 시네마 레터박스 + 진행 바 */}
        <View style={styles.letterboxBottom}>
          <View style={styles.cinemaBarTrack}>
            <Animated.View style={[styles.cinemaBarFill, { width: progressWidth }]} />
          </View>
          <Text style={styles.cinemaSkipHint}>화면을 터치하면 타이틀로 바로 이동합니다</Text>
        </View>
      </View>
    );
  }

  // ---------------------------------------------------------------------------
  // [3막] 게임 타이틀 첫 화면 (PRESS START + 최근 5개 사주 자동 시작 슬롯!)
  // ---------------------------------------------------------------------------
  const spinDeg = wheelSpin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const displaySlots = recentSlots.length > 0 ? recentSlots : DEMO_PRESET_SLOTS;
  const isShowingDemo = recentSlots.length === 0;

  return (
    <ImageBackground source={IMG_BG} style={styles.lobbyBg} resizeMode="cover">
      <View style={styles.lobbyDarkOverlay} />

      <ScrollView
        contentContainerStyle={styles.lobbyScroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.lobbyCenterCol}>
          {/* 상단 인트로 다시보기 미니 버튼 */}
          <View style={styles.lobbyTopRow}>
            <View style={styles.versionBadge}>
              <Text style={styles.versionBadgeText}>VER 3.3 · 무과금 신당 에디션</Text>
            </View>
            <TouchableOpacity
              style={styles.replayIntroBtn}
              onPress={() => {
                setCutSceneStep(0);
                setPhase('cinematic_video');
              }}
            >
              <Text style={styles.replayIntroText}>🎬 인트로 영상</Text>
            </TouchableOpacity>
          </View>

          {/* 중앙 현묵 히어로 & 회전 천문 링 + 게임 타이틀 로고 */}
          <View style={styles.heroShowcase}>
            <Animated.View
              pointerEvents="none"
              style={[styles.lobbyWheel, { transform: [{ rotate: spinDeg }] }]}
            >
              <View style={styles.lobbyWheelInner} />
            </Animated.View>

            <Animated.View style={{ transform: [{ translateY: heroFloat }] }}>
              <Image source={IMG_HERO} style={styles.lobbyHeroPortrait} />
            </Animated.View>

            <View style={styles.titlePlaque}>
              <Text style={styles.gameGenreTag}>정통 천문 만세력 × 보이스 신당 RPG</Text>
              <Text style={styles.gameMainTitle}>현 묵 (玄墨)</Text>
              <Text style={styles.gameSubTitle}>초정밀 사주 HARD ROAST</Text>
            </View>
          </View>

          {/* 메인 게임 시작 버튼 (PRESS START!) */}
          <Animated.View style={{ width: '100%', transform: [{ scale: ctaPulse }] }}>
            <TouchableOpacity
              style={styles.pressStartBtn}
              onPress={onPressStartNew}
              activeOpacity={0.86}
            >
              <Animated.Text style={[styles.pressStartBlink, { opacity: pressBlink }]}>
                ▶ PRESS START ◀
              </Animated.Text>
              <Text style={styles.pressStartMainText}>🔥 신당 문 열고 새 사주 보기</Text>
              <Text style={styles.pressStartSubText}>
                현묵 도사와 육성 대화로 생년월일시 입력 시작
              </Text>
            </TouchableOpacity>
          </Animated.View>

          {/* 최근 5개 사주 세이브 슬롯 (누르면 즉시 자동 시작!) */}
          <View style={styles.recentDeckCard}>
            <View style={styles.recentHeaderRow}>
              <Text style={styles.recentDeckTitle}>
                📜 {isShowingDemo ? '빠른 체험 사주 명부 (누르면 즉시 시작)' : `최근 점지한 사주 명부 (${recentSlots.length}/5)`}
              </Text>
              <Text style={styles.recentDeckHint}>터치 시 자동 시작</Text>
            </View>

            <View style={styles.slotList}>
              {displaySlots.map((slot, index) => (
                <View key={slot.id} style={styles.slotRowWrap}>
                  <TouchableOpacity
                    style={styles.slotMainTouch}
                    onPress={() => onSelectSlot(slot)}
                    activeOpacity={0.82}
                  >
                    <View style={styles.slotIndexBadge}>
                      <Text style={styles.slotIndexText}>
                        {slot.isPresetDemo ? '예시' : `0${index + 1}`}
                      </Text>
                    </View>

                    <Image source={IMG_AVATAR} style={styles.slotMiniAvatar} />

                    <View style={styles.slotInfoCol}>
                      <View style={styles.slotTopLine}>
                        <Text style={styles.slotGanjiText} numberOfLines={1}>
                          {slot.ganjiBadge}
                        </Text>
                        {slot.cachedMarkdown && (
                          <Text style={styles.instantSavedTag}>⚡ 즉시열람</Text>
                        )}
                      </View>
                      <Text style={styles.slotBirthText} numberOfLines={1}>
                        {slot.birthSummary}
                      </Text>
                    </View>

                    <Text style={styles.slotPlayArrow}>시작 ▶</Text>
                  </TouchableOpacity>

                  {!slot.isPresetDemo && (
                    <TouchableOpacity
                      style={styles.slotDeleteBtn}
                      onPress={() => onDeleteSlot(slot.id)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Text style={styles.slotDeleteText}>✕</Text>
                    </TouchableOpacity>
                  )}
                </View>
              ))}
            </View>
          </View>
        </View>
      </ScrollView>
    </ImageBackground>
  );
};

const styles = StyleSheet.create({
  // 1막: 스튜디오 로고
  studioScreen: {
    flex: 1,
    backgroundColor: '#04050A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  studioCenter: {
    alignItems: 'center',
    gap: 12,
  },
  studioEmblemCircle: {
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 2,
    borderColor: '#D4AF37',
    backgroundColor: '#120E18',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  studioEmblemChar: {
    color: '#F3CF7A',
    fontSize: 36,
    fontWeight: '900',
  },
  studioBrandTitle: {
    color: '#F8FAFC',
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 5,
  },
  studioSubEngine: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2.5,
  },

  // 2막: 시네마틱 오프닝 무비
  cinemaScreen: {
    flex: 1,
    backgroundColor: '#030408',
    justifyContent: 'space-between',
  },
  letterboxTop: {
    height: 68,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#030408',
    zIndex: 5,
  },
  cinemaTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  cinemaLiveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF3358',
  },
  cinemaTagText: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  skipBtn: {
    backgroundColor: 'rgba(22, 26, 42, 0.92)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#D4AF37',
  },
  skipBtnText: {
    color: '#F3CF7A',
    fontSize: 12,
    fontWeight: '900',
  },
  cinemaViewport: {
    flex: 1,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    backgroundColor: '#080912',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.35)',
  },
  cinemaFullImg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  cinemaDarkGrad: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '52%',
    backgroundColor: 'rgba(5, 6, 12, 0.76)',
  },
  cinemaSubtitleBox: {
    paddingHorizontal: 22,
    paddingVertical: 24,
    gap: 8,
  },
  cinemaSpeaker: {
    color: '#F3CF7A',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 1,
  },
  cinemaLine: {
    color: '#F8FAFC',
    fontSize: 16.5,
    fontWeight: '800',
    lineHeight: 25,
  },
  flashOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#FFFBEB',
  },
  letterboxBottom: {
    height: 68,
    paddingHorizontal: 20,
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#030408',
  },
  cinemaBarTrack: {
    width: '100%',
    height: 4,
    backgroundColor: '#1A1F33',
    borderRadius: 999,
    overflow: 'hidden',
  },
  cinemaBarFill: {
    height: '100%',
    backgroundColor: '#D4AF37',
  },
  cinemaSkipHint: {
    color: '#64748B',
    fontSize: 11.5,
    textAlign: 'center',
    fontWeight: '600',
  },

  // 3막: 게임 타이틀 로비
  lobbyBg: {
    flex: 1,
    backgroundColor: '#07080F',
  },
  lobbyDarkOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(6, 7, 13, 0.72)',
  },
  lobbyScroll: {
    flexGrow: 1,
    paddingHorizontal: 14,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lobbyCenterCol: {
    width: '100%',
    maxWidth: 520,
    alignItems: 'center',
    gap: 16,
  },
  lobbyTopRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  versionBadge: {
    backgroundColor: 'rgba(15, 18, 30, 0.85)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.4)',
  },
  versionBadgeText: {
    color: '#CBD5E1',
    fontSize: 11,
    fontWeight: '800',
  },
  replayIntroBtn: {
    backgroundColor: 'rgba(25, 20, 34, 0.9)',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#4A325C',
  },
  replayIntroText: {
    color: '#E2E8F0',
    fontSize: 11.5,
    fontWeight: '800',
  },
  heroShowcase: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    gap: 10,
  },
  lobbyWheel: {
    position: 'absolute',
    top: -10,
    width: 224,
    height: 224,
    borderRadius: 112,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(243, 207, 122, 0.48)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lobbyWheelInner: {
    width: '82%',
    height: '82%',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 51, 88, 0.35)',
  },
  lobbyHeroPortrait: {
    width: 176,
    height: 176,
    borderRadius: 88,
    borderWidth: 3,
    borderColor: '#D4AF37',
    backgroundColor: '#0B0D16',
  },
  titlePlaque: {
    alignItems: 'center',
    gap: 3,
  },
  gameGenreTag: {
    color: '#FDA4AF',
    fontSize: 11.5,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  gameMainTitle: {
    color: '#F3CF7A',
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: 4,
  },
  gameSubTitle: {
    color: '#E2E8F0',
    fontSize: 13.5,
    fontWeight: '800',
    letterSpacing: 2,
  },
  pressStartBtn: {
    width: '100%',
    backgroundColor: '#24101C',
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#D4AF37',
    paddingVertical: 15,
    paddingHorizontal: 18,
    alignItems: 'center',
    gap: 4,
    shadowColor: '#FF3358',
    shadowOpacity: 0.4,
    shadowRadius: 14,
    elevation: 6,
  },
  pressStartBlink: {
    color: '#F3CF7A',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 3,
  },
  pressStartMainText: {
    color: '#FFFBEB',
    fontSize: 18,
    fontWeight: '900',
  },
  pressStartSubText: {
    color: '#CBD5E1',
    fontSize: 12,
    fontWeight: '600',
  },
  recentDeckCard: {
    width: '100%',
    backgroundColor: 'rgba(13, 16, 27, 0.93)',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#2B3250',
    padding: 13,
    gap: 10,
  },
  recentHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  recentDeckTitle: {
    color: '#F3CF7A',
    fontSize: 13,
    fontWeight: '900',
  },
  recentDeckHint: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '700',
  },
  slotList: {
    gap: 7,
  },
  slotRowWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#15192B',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#28304E',
    overflow: 'hidden',
  },
  slotMainTouch: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    paddingHorizontal: 10,
    gap: 9,
  },
  slotIndexBadge: {
    backgroundColor: '#261420',
    borderWidth: 1,
    borderColor: '#E11D48',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 3,
    minWidth: 32,
    alignItems: 'center',
  },
  slotIndexText: {
    color: '#FDA4AF',
    fontSize: 10.5,
    fontWeight: '900',
  },
  slotMiniAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: '#D4AF37',
  },
  slotInfoCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  slotTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  slotGanjiText: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '900',
    flexShrink: 1,
  },
  instantSavedTag: {
    color: '#F3CF7A',
    fontSize: 10,
    fontWeight: '800',
    backgroundColor: '#241B10',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  slotBirthText: {
    color: '#94A3B8',
    fontSize: 11.5,
    fontWeight: '600',
  },
  slotPlayArrow: {
    color: '#F3CF7A',
    fontSize: 11.5,
    fontWeight: '900',
  },
  slotDeleteBtn: {
    paddingHorizontal: 11,
    paddingVertical: 14,
    borderLeftWidth: 1,
    borderLeftColor: '#232A45',
  },
  slotDeleteText: {
    color: '#64748B',
    fontSize: 12.5,
    fontWeight: '900',
  },
});
