import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
  Platform,
} from 'react-native';
import { ADMOB_CONFIG } from '../config/adConfig';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const IMG_ANALYZING = require('../../assets/characters/master_analyzing.jpg');

export type AdTriggerReason = 'initial_roast' | 'chat_interval';

interface Props {
  visible: boolean;
  durationSeconds?: number;
  isAiReadyInBackground?: boolean;
  adReason?: AdTriggerReason;
  onComplete: () => void;
}

const AdStageContent: React.FC<{
  durationSeconds: number;
  isAiReadyInBackground: boolean;
  adReason: AdTriggerReason;
  onComplete: () => void;
}> = ({ durationSeconds, isAiReadyInBackground, adReason, onComplete }) => {
  const [remaining, setRemaining] = useState<number>(durationSeconds);
  const [spinAnim] = useState(() => new Animated.Value(0));
  const [pulseAnim] = useState(() => new Animated.Value(0.96));

  useEffect(() => {
    const spinLoop = Animated.loop(
      Animated.timing(spinAnim, {
        toValue: 1,
        duration: 9000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.04,
          duration: 900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.96,
          duration: 900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );

    spinLoop.start();
    pulseLoop.start();

    const startAt = Date.now();
    const timer = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startAt) / 1000);
      const left = Math.max(0, durationSeconds - elapsed);
      setRemaining(left);
      if (left <= 0) {
        clearInterval(timer);
        onComplete();
      }
    }, 250);

    return () => {
      clearInterval(timer);
      spinLoop.stop();
      pulseLoop.stop();
    };
  }, [durationSeconds, onComplete, pulseAnim, spinAnim]);

  const rotateDeg = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const progressPct = Math.min(
    100,
    Math.max(0, ((durationSeconds - remaining) / durationSeconds) * 100)
  );

  const isChatInterval = adReason === 'chat_interval';

  return (
    <View style={styles.backdrop}>
      <View style={styles.adCard}>
        <View style={styles.adTopBar}>
          <View style={styles.adTagBadge}>
            <Text style={styles.adTagText}>
              {isChatInterval ? 'AD · 추가 문답 5회 충전 광고' : 'AD · 복채 스폰서 영상'}
            </Text>
          </View>
          <View style={styles.countdownPill}>
            <Text style={styles.countdownText}>
              {remaining > 0 ? `${remaining}초 후 공수 공개` : '공수 열림!'}
            </Text>
          </View>
        </View>

        <View style={styles.videoViewport}>
          <Animated.View
            style={[
              styles.orbitRing,
              { transform: [{ rotate: rotateDeg }] },
            ]}
          />
          <Animated.Image
            source={IMG_ANALYZING}
            style={[
              styles.centerImg,
              { transform: [{ scale: pulseAnim }] },
            ]}
            resizeMode="cover"
          />
          <View style={styles.sponsorBanner}>
            <Text style={styles.sponsorLabel}>PRESENTED BY 지름신 스튜디오 · COMMUTE STUDIO</Text>
            <Text style={styles.sponsorHeadline}>
              {isChatInterval
                ? '일월성신 : 현묵(玄墨) — 광고 후 무료 추가 상담 5회가 이어집니다'
                : '일월성신 : 현묵(玄墨) — 광고 후 전체 점괘가 무료로 공개됩니다'}
            </Text>
          </View>
        </View>

        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
        </View>

        <View style={styles.bottomStatusRow}>
          <Text style={styles.bottomStatusText}>
            {isAiReadyInBackground
              ? isChatInterval
                ? '✨ 현묵 도사의 공수 답변이 완료되었습니다! 곧바로 공개됩니다.'
                : '✨ 8단계 사주 감정서 작성이 완료되었습니다! 곧바로 공개됩니다.'
              : isChatInterval
                ? '🔥 영상을 보시는 동안 뒤에서 질문에 대한 명리학 공수를 풀고 있습니다...'
                : '🔥 영상을 보시는 동안 뒤에서 사주 원국과 8단계 감정서를 동시에 풀고 있습니다...'}
          </Text>
        </View>
      </View>
    </View>
  );
};

export const DivinationAdModal: React.FC<Props> = ({
  visible,
  durationSeconds = ADMOB_CONFIG.FALLBACK_VIDEO_DURATION_SECONDS,
  isAiReadyInBackground = false,
  adReason = 'initial_roast',
  onComplete,
}) => {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => {}}>
      {visible ? (
        <AdStageContent
          durationSeconds={durationSeconds}
          isAiReadyInBackground={isAiReadyInBackground}
          adReason={adReason}
          onComplete={onComplete}
        />
      ) : null}
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(4, 5, 10, 0.94)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  adCard: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: '#0E111D',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#D4AF37',
    overflow: 'hidden',
    padding: 16,
    gap: 14,
  },
  adTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  adTagBadge: {
    backgroundColor: '#292011',
    borderWidth: 1,
    borderColor: '#D4AF37',
    borderRadius: 6,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  adTagText: {
    color: '#F3CF7A',
    fontSize: 11.5,
    fontWeight: '900',
  },
  countdownPill: {
    backgroundColor: '#26111B',
    borderWidth: 1,
    borderColor: '#FF3358',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  countdownText: {
    color: '#FDA4AF',
    fontSize: 12,
    fontWeight: '900',
  },
  videoViewport: {
    height: 250,
    backgroundColor: '#07080F',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#242942',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    padding: 14,
  },
  orbitRing: {
    position: 'absolute',
    width: 196,
    height: 196,
    borderRadius: 98,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(243, 207, 122, 0.5)',
  },
  centerImg: {
    width: 128,
    height: 128,
    borderRadius: 64,
    borderWidth: 2,
    borderColor: '#D4AF37',
    marginBottom: 14,
  },
  sponsorBanner: {
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
  },
  sponsorLabel: {
    color: '#94A3B8',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  sponsorHeadline: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 18,
  },
  progressTrack: {
    width: '100%',
    height: 7,
    backgroundColor: '#1B2035',
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#F3CF7A',
    borderRadius: 999,
  },
  bottomStatusRow: {
    backgroundColor: '#141829',
    borderRadius: 10,
    paddingVertical: 9,
    paddingHorizontal: 12,
  },
  bottomStatusText: {
    color: '#CBD5E1',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 17,
  },
});
