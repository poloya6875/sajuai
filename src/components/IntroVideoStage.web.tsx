import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

const INTRO_VIDEO_ASSET = require('../../assets/videos/opening_intro.mp4');

export interface IntroVideoStageProps {
  audioUnlockedByGesture?: boolean;
  onProgress?: (ratio: number) => void;
  onEnded: () => void;
}

function resolveWebVideoUrl(assetModule: unknown): string {
  if (typeof assetModule === 'string') return assetModule;
  if (assetModule && typeof assetModule === 'object') {
    const obj = assetModule as Record<string, unknown>;
    if (typeof obj.uri === 'string') return obj.uri;
    if (typeof obj.default === 'string') return obj.default;
  }
  return '/sajuai/videos/opening_intro.mp4';
}

export const IntroVideoStage: React.FC<IntroVideoStageProps> = ({
  audioUnlockedByGesture = false,
  onProgress,
  onEnded,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(!audioUnlockedByGesture);
  const endedRef = useRef<boolean>(false);

  const srcUrl = resolveWebVideoUrl(INTRO_VIDEO_ASSET);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;

    endedRef.current = false;
    let safetyTimer: ReturnType<typeof setTimeout> | null = null;

    const startPlayback = async () => {
      try {
        el.muted = !audioUnlockedByGesture;
        await el.play();
        setIsMuted(el.muted);
      } catch {
        // 모바일 브라우저 자동재생 정책으로 유음 재생 차단 시 즉시 무음 자동재생으로 폴백하여 멈춤 방지
        try {
          el.muted = true;
          setIsMuted(true);
          await el.play();
        } catch {
          // 비디오 코덱/네트워크 예외 시 3초 후 타이틀로 안전 이동
          safetyTimer = setTimeout(() => {
            if (!endedRef.current) {
              endedRef.current = true;
              onEnded();
            }
          }, 3000);
        }
      }
    };

    void startPlayback();

    // 최대 12초 안전 종료 가드
    const maxTimer = setTimeout(() => {
      if (!endedRef.current) {
        endedRef.current = true;
        onEnded();
      }
    }, 12500);

    return () => {
      if (safetyTimer) clearTimeout(safetyTimer);
      clearTimeout(maxTimer);
      try {
        el.pause();
      } catch {
        // 무시
      }
    };
  }, [audioUnlockedByGesture, onEnded]);

  const handleUnmuteTap = () => {
    const el = videoRef.current;
    if (!el) return;
    el.muted = false;
    el.volume = 1;
    setIsMuted(false);
    void el.play().catch(() => {});
  };

  return (
    <View style={styles.container}>
      {React.createElement('video', {
        ref: videoRef,
        src: srcUrl,
        playsInline: true,
         'webkit-playsinline': 'true',
        preload: 'auto',
        muted: isMuted,
        onTimeUpdate: (e: { currentTarget: HTMLVideoElement }) => {
          const v = e.currentTarget;
          if (v && v.duration > 0) {
            onProgress?.(Math.min(1, v.currentTime / v.duration));
          }
        },
        onEnded: () => {
          if (!endedRef.current) {
            endedRef.current = true;
            onProgress?.(1);
            onEnded();
          }
        },
        onError: () => {
          if (!endedRef.current) {
            endedRef.current = true;
            onEnded();
          }
        },
        style: {
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          backgroundColor: '#030408',
        },
      })}

      {isMuted && (
        <TouchableOpacity
          style={styles.unmutePill}
          onPress={handleUnmuteTap}
          activeOpacity={0.85}
        >
          <Text style={styles.unmutePillText}>🔇 터치하여 북소리·사운드 켜기</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#030408',
    overflow: 'hidden',
  },
  unmutePill: {
    position: 'absolute',
    top: 14,
    left: 16,
    backgroundColor: 'rgba(20, 16, 28, 0.88)',
    borderWidth: 1,
    borderColor: '#D4AF37',
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 7,
    zIndex: 10,
  },
  unmutePillText: {
    color: '#F3CF7A',
    fontSize: 12,
    fontWeight: '900',
  },
});
