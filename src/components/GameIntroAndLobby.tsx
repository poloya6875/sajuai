import React, { useCallback, useEffect, useState } from 'react';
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
  Linking,
} from 'react-native';
import {
  DEMO_PRESET_SLOTS,
  getSlotMarkdownForPersona,
  SavedSajuSlot,
} from '../services/recentSajuStorage';
import { IntroVideoStage } from './IntroVideoStage';
import { PersonaId } from '../personas/personaTypes';
import {
  getPersonaConfig,
  PERSONA_ORDER,
  PERSONA_REGISTRY,
} from '../personas/personaRegistry';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

const IMG_STUDIO_LOGO = require('../../assets/characters/commute_studio_logo.jpg');
const IMG_BG = require('../../assets/characters/shrine_stage_bg.jpg');

type IntroPhase = 'studio_logo' | 'cinematic_video' | 'game_title';

interface Props {
  recentSlots: SavedSajuSlot[];
  initialPhase?: IntroPhase;
  activePersonaId?: PersonaId;
  onSelectPersona?: (id: PersonaId) => void;
  onPressStartNew: () => void;
  onSelectSlot: (slot: SavedSajuSlot) => void;
  onDeleteSlot: (slotId: string) => void;
  onOpenDailyFortune?: () => void;
  onOpenCompatibility?: () => void;
}

export const GameIntroAndLobby: React.FC<Props> = ({
  recentSlots,
  initialPhase = 'studio_logo',
  activePersonaId = 'hyunmuk',
  onSelectPersona,
  onPressStartNew,
  onSelectSlot,
  onDeleteSlot,
  onOpenDailyFortune,
  onOpenCompatibility,
}) => {
  const activePersona = getPersonaConfig(activePersonaId);
  const [phase, setPhase] = useState<IntroPhase>(initialPhase);
  const [audioUnlocked, setAudioUnlocked] = useState<boolean>(false);
  const [videoRatio, setVideoRatio] = useState<number>(0);

  // 1막: 스튜디오 로고 페이드 애니메이션 (유니티 스플래시 감성)
  const [logoOpacity] = useState(() => new Animated.Value(0));
  const [logoScale] = useState(() => new Animated.Value(0.86));

  // 3막: 게임 타이틀 로비 (캐릭터 숨쉬기 + 팔괘 회전 + PRESS START 점멸)
  const [heroFloat] = useState(() => new Animated.Value(0));
  const [wheelSpin] = useState(() => new Animated.Value(0));
  const [pressBlink] = useState(() => new Animated.Value(1));
  const [ctaPulse] = useState(() => new Animated.Value(1));

  const goGameTitle = useCallback(() => {
    setPhase('game_title');
  }, []);

  // 1막 실행 -> 자동으로 2막 실제 10초 오프닝 동영상으로 전환
  useEffect(() => {
    if (phase !== 'studio_logo') return;

    const anim = Animated.parallel([
      Animated.sequence([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 720,
          useNativeDriver: true,
        }),
        Animated.delay(1100),
        Animated.timing(logoOpacity, {
          toValue: 0,
          duration: 480,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(logoScale, {
        toValue: 1.05,
        duration: 2300,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);

    anim.start();
    const timer = setTimeout(() => {
      setVideoRatio(0);
      setPhase('cinematic_video');
    }, 2350);

    return () => {
      clearTimeout(timer);
      anim.stop();
    };
  }, [logoOpacity, logoScale, phase]);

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
  // [1막] 지름신 스튜디오 (COMMUTE STUDIO) 커스텀 로고 스플래시
  // ---------------------------------------------------------------------------
  if (phase === 'studio_logo') {
    return (
      <TouchableOpacity
        style={styles.studioScreen}
        activeOpacity={1}
        onPress={() => {
          setAudioUnlocked(true);
          setVideoRatio(0);
          setPhase('cinematic_video');
        }}
      >
        <Animated.View
          style={[
            styles.studioCenter,
            { opacity: logoOpacity, transform: [{ scale: logoScale }] },
          ]}
        >
          <Image
            source={IMG_STUDIO_LOGO}
            style={styles.studioLogoImg}
            resizeMode="contain"
          />
          <View style={styles.studioUniverseBadge}>
            <Text style={styles.studioSubEngine}>⚡ 지름신 스튜디오 · OFFICIAL</Text>
          </View>
        </Animated.View>

        <View style={styles.studioBottomFooter}>
          <Text style={styles.studioBottomCopy}>
            © 2026 지름신 스튜디오 · COMMUTE STUDIO
          </Text>
        </View>
      </TouchableOpacity>
    );
  }

  // ---------------------------------------------------------------------------
  // [2막] 실제 10초 시네마틱 오프닝 애니메이션 동영상 (우측 상단 SKIP 지원)
  // ---------------------------------------------------------------------------
  if (phase === 'cinematic_video') {
    const pct = Math.round(Math.min(100, Math.max(0, videoRatio * 100)));

    return (
      <View style={styles.cinemaScreen}>
        {/* 상단 시네마 레터박스 + SKIP 버튼 */}
        <View style={styles.letterboxTop}>
          <View style={styles.cinemaTag}>
            <View style={styles.cinemaLiveDot} />
            <Text style={styles.cinemaTagText}>OPENING MOVIE</Text>
          </View>
          <TouchableOpacity
            style={styles.skipBtn}
            onPress={goGameTitle}
            activeOpacity={0.8}
          >
            <Text style={styles.skipBtnText}>SKIP ⏭</Text>
          </TouchableOpacity>
        </View>

        {/* 실제 제미나이(Veo) 제작 현묵 오프닝 동영상 플레이어 */}
        <View style={styles.cinemaViewport}>
          <IntroVideoStage
            audioUnlockedByGesture={audioUnlocked}
            onProgress={setVideoRatio}
            onEnded={goGameTitle}
          />

          {/* 하단 시네마틱 대사 자막 오버레이 */}
          <View pointerEvents="none" style={styles.cinemaSubtitleOverlay}>
            <Text style={styles.cinemaSpeaker}>박수무당 현묵(玄墨)</Text>
            <Text style={styles.cinemaLine}>
              {videoRatio < 0.48
                ? '“천년의 절기와 태양의 궤도가 맞물리는 자시(子時)의 신당…”'
                : '“네가 애써 외면해 온 팔자의 민낯, 내 신안(神眼)은 못 속인다!”'}
            </Text>
          </View>
        </View>

        {/* 하단 시네마 레터박스 + 진행 바 */}
        <View style={styles.letterboxBottom}>
          <View style={styles.cinemaBarTrack}>
            <View style={[styles.cinemaBarFill, { width: `${pct}%` }]} />
          </View>
          <Text style={styles.cinemaSkipHint}>우측 상단 SKIP 버튼으로 바로 시작할 수 있습니다</Text>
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
          {/* 상단 스튜디오 배지 & 인트로 영상 다시보기 버튼 */}
          <View style={styles.lobbyTopRow}>
            <View style={styles.versionBadge}>
              <Text style={styles.versionBadgeText}>⚡ 지름신 스튜디오 · COMMUTE STUDIO</Text>
            </View>
            <TouchableOpacity
              style={styles.replayIntroBtn}
              onPress={() => {
                setAudioUnlocked(true);
                setVideoRatio(0);
                setPhase('cinematic_video');
              }}
            >
              <Text style={styles.replayIntroText}>🎬 인트로 영상</Text>
            </TouchableOpacity>
          </View>

          {/* 중앙 선택 캐릭터 히어로 & 회전 천문 링 + 일월성신(日月星神) 타이틀 로고 */}
          <View style={styles.heroShowcase}>
            <Animated.View
              pointerEvents="none"
              style={[
                styles.lobbyWheel,
                {
                  borderColor: `${activePersona.theme.ringColor}66`,
                  transform: [{ rotate: spinDeg }],
                },
              ]}
            >
              <View
                style={[
                  styles.lobbyWheelInner,
                  { borderColor: `${activePersona.theme.ringColor}44` },
                ]}
              />
            </Animated.View>

            <Animated.View style={{ transform: [{ translateY: heroFloat }] }}>
              <Image
                source={activePersona.portraits.idle}
                style={[
                  styles.lobbyHeroPortrait,
                  { borderColor: activePersona.theme.primary },
                ]}
              />
            </Animated.View>

            <View style={styles.titlePlaque}>
              <Text style={[styles.gameGenreTag, { color: activePersona.theme.primary }]}>
                {activePersona.copy.lobbyGenreTag}
              </Text>
              <Text style={styles.gameMainTitle}>{activePersona.copy.lobbyTitle}</Text>
              <Text style={styles.gameSubTitle}>{activePersona.copy.lobbySubTitle}</Text>
              <Text style={styles.personaPitchQuote}>
                “{activePersona.oneLinePitch}”
              </Text>
            </View>
          </View>

          {/* 일월성신 3인 신당 캐릭터 1-Tap 선택 도크 */}
          {onSelectPersona && (
            <View style={styles.personaDockRow}>
              {PERSONA_ORDER.map((pid) => {
                const p = PERSONA_REGISTRY[pid];
                const selected = pid === activePersona.id;
                return (
                  <TouchableOpacity
                    key={pid}
                    style={[
                      styles.personaDockCard,
                      selected && {
                        borderColor: p.theme.primary,
                        backgroundColor: p.theme.badgeBg,
                      },
                    ]}
                    activeOpacity={0.84}
                    onPress={() => onSelectPersona(pid)}
                  >
                    <Image
                      source={p.portraits.idle}
                      style={[
                        styles.personaDockAvatar,
                        selected && { borderColor: p.theme.primary, borderWidth: 2 },
                      ]}
                    />
                    <Text
                      style={[
                        styles.personaDockName,
                        selected && { color: p.theme.badgeText },
                      ]}
                    >
                      {p.shortName}
                    </Text>
                    <Text style={styles.personaDockTag}>{p.badgeTag}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {/* 메인 게임 시작 버튼 (PRESS START!) */}
          <Animated.View style={{ width: '100%', transform: [{ scale: ctaPulse }] }}>
            <TouchableOpacity
              style={[
                styles.pressStartBtn,
                { borderColor: activePersona.theme.primary },
              ]}
              onPress={onPressStartNew}
              activeOpacity={0.86}
            >
              <Animated.Text
                style={[
                  styles.pressStartBlink,
                  { color: activePersona.theme.primary, opacity: pressBlink },
                ]}
              >
                ▶ PRESS START ◀
              </Animated.Text>
              <Text style={styles.pressStartMainText}>
                {activePersona.copy.pressStartMain}
              </Text>
              <Text style={styles.pressStartSubText}>
                {activePersona.copy.pressStartSub}
              </Text>
            </TouchableOpacity>
          </Animated.View>

          {(onOpenDailyFortune || onOpenCompatibility) && (
            <View style={{ flexDirection: 'row', width: '100%', gap: 8 }}>
              {onOpenDailyFortune && (
                <TouchableOpacity
                  style={{
                    flex: 1,
                    backgroundColor: '#15192B',
                    borderRadius: 12,
                    paddingVertical: 11,
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: '#363E61',
                  }}
                  onPress={onOpenDailyFortune}
                  activeOpacity={0.82}
                >
                  <Text style={{ color: '#F3CF7A', fontSize: 13.5, fontWeight: '800' }}>
                    오늘의 운세
                  </Text>
                </TouchableOpacity>
              )}
              {onOpenCompatibility && (
                <TouchableOpacity
                  style={{
                    flex: 1,
                    backgroundColor: '#15192B',
                    borderRadius: 12,
                    paddingVertical: 11,
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: '#363E61',
                  }}
                  onPress={onOpenCompatibility}
                  activeOpacity={0.82}
                >
                  <Text style={{ color: '#F3CF7A', fontSize: 13.5, fontWeight: '800' }}>
                    궁합 보기
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* 최근 5개 사주 세이브 슬롯 (누르면 즉시 자동 시작!) */}
          <View style={styles.recentDeckCard}>
            <View style={styles.recentHeaderRow}>
              <Text style={styles.recentDeckTitle}>
                📜{' '}
                {isShowingDemo
                  ? '빠른 체험 사주 명부 (누르면 즉시 시작)'
                  : `최근 점지한 사주 명부 (${recentSlots.length}/5)`}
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

                    <Image source={activePersona.portraits.highlight} style={styles.slotMiniAvatar} />

                    <View style={styles.slotInfoCol}>
                      <View style={styles.slotTopLine}>
                        <Text style={styles.slotGanjiText} numberOfLines={1}>
                          {slot.ganjiBadge}
                        </Text>
                        {getSlotMarkdownForPersona(slot, activePersona.id) && (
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

          {/* 타이틀 화면 하단 브랜드 & 안내 문구 */}
          <View style={styles.lobbyFooterBox}>
            <Text style={styles.lobbyFooterBrand}>
              © 2026 지름신 스튜디오 · COMMUTE STUDIO
            </Text>
            <TouchableOpacity
              onPress={() =>
                Linking.openURL('https://poloya6875.github.io/sajuai/privacy.html')
              }
            >
              <Text style={styles.lobbyFooterSub}>
                개인정보처리방침 · 정통 명리학 엔터테인먼트 안내
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </ImageBackground>
  );
};

const styles = StyleSheet.create({
  studioScreen: {
    flex: 1,
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  studioCenter: {
    alignItems: 'center',
    gap: 10,
  },
  studioLogoImg: {
    width: 270,
    height: 270,
  },
  studioUniverseBadge: {
    backgroundColor: 'rgba(36, 27, 16, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.5)',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 5,
  },
  studioSubEngine: {
    color: '#F3CF7A',
    fontSize: 11.5,
    fontWeight: '900',
    letterSpacing: 2,
  },
  studioBottomFooter: {
    position: 'absolute',
    bottom: 28,
    alignItems: 'center',
  },
  studioBottomCopy: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.5,
  },

  cinemaScreen: {
    flex: 1,
    backgroundColor: '#030408',
    justifyContent: 'space-between',
  },
  letterboxTop: {
    height: 60,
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
    backgroundColor: 'rgba(22, 26, 42, 0.94)',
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
    backgroundColor: '#030408',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.35)',
  },
  cinemaSubtitleOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 20,
    paddingVertical: 18,
    backgroundColor: 'rgba(4, 5, 11, 0.68)',
    gap: 4,
  },
  cinemaSpeaker: {
    color: '#F3CF7A',
    fontSize: 12.5,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  cinemaLine: {
    color: '#F8FAFC',
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 22,
  },
  letterboxBottom: {
    height: 58,
    paddingHorizontal: 20,
    justifyContent: 'center',
    gap: 7,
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
    fontSize: 11,
    textAlign: 'center',
    fontWeight: '600',
  },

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
    backgroundColor: 'rgba(36, 27, 16, 0.92)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#D4AF37',
  },
  replayIntroText: {
    color: '#F3CF7A',
    fontSize: 11.5,
    fontWeight: '900',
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
  lobbyFooterBox: {
    alignItems: 'center',
    gap: 3,
    paddingTop: 4,
    paddingBottom: 10,
  },
  lobbyFooterBrand: {
    color: '#94A3B8',
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  lobbyFooterSub: {
    color: '#64748B',
    fontSize: 11,
    textDecorationLine: 'underline',
  },
  personaPitchQuote: {
    color: '#CBD5E1',
    fontSize: 12.5,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 4,
    paddingHorizontal: 10,
  },
  personaDockRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 8,
  },
  personaDockCard: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: 'rgba(18, 22, 38, 0.88)',
    borderRadius: 14,
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderWidth: 1,
    borderColor: '#2B3250',
    gap: 4,
  },
  personaDockAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    borderColor: '#3B4468',
  },
  personaDockName: {
    color: '#E2E8F0',
    fontSize: 13,
    fontWeight: '900',
  },
  personaDockTag: {
    color: '#94A3B8',
    fontSize: 10.5,
    fontWeight: '700',
  },
});
