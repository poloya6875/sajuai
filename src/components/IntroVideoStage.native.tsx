import React, { useEffect, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import type { IntroVideoStageProps } from './IntroVideoStage.web';

const INTRO_VIDEO_ASSET = require('../../assets/videos/opening_intro.mp4');

export const IntroVideoStage: React.FC<IntroVideoStageProps> = ({
  onProgress,
  onEnded,
}) => {
  const endedRef = useRef<boolean>(false);

  const player = useVideoPlayer(INTRO_VIDEO_ASSET, (p) => {
    p.loop = false;
    p.muted = false;
    p.timeUpdateEventInterval = 0.2;
    p.play();
  });

  useEffect(() => {
    endedRef.current = false;

    const endSub = player.addListener('playToEnd', () => {
      if (!endedRef.current) {
        endedRef.current = true;
        onProgress?.(1);
        onEnded();
      }
    });

    const timeSub = player.addListener('timeUpdate', (payload) => {
      if (player.duration > 0) {
        onProgress?.(Math.min(1, payload.currentTime / player.duration));
      }
    });

    const errSub = player.addListener('statusChange', (payload) => {
      if (payload.status === 'error' && !endedRef.current) {
        endedRef.current = true;
        onEnded();
      }
    });

    const maxTimer = setTimeout(() => {
      if (!endedRef.current) {
        endedRef.current = true;
        onEnded();
      }
    }, 12500);

    return () => {
      clearTimeout(maxTimer);
      endSub.remove();
      timeSub.remove();
      errSub.remove();
    };
  }, [onEnded, onProgress, player]);

  return (
    <View style={styles.container}>
      <VideoView
        player={player}
        style={styles.video}
        contentFit="cover"
        nativeControls={false}
        surfaceType="textureView"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#030408',
  },
  video: {
    width: '100%',
    height: '100%',
  },
});
