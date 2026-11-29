import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Platform,
  ActivityIndicator,
  Animated,
  useAnimatedValue,
} from 'react-native';
import {
  useAudioRecorder,
  useAudioRecorderState,
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
} from 'expo-audio';
import * as Haptics from 'expo-haptics';
import {
  isWebSpeechRecognitionSupported,
  startWebSpeechRecognition,
  stopHyunmukSpeech,
  transcribeNativeAudioUri,
  WebSpeechSession,
} from '../services/voiceService';

interface Props {
  quickChips: string[];
  placeholder?: string;
  disabled?: boolean;
  directGeminiKey: string | null;
  onSendPrompt: (text: string, fromVoice?: boolean) => void;
}

export const VoicePromptBar: React.FC<Props> = ({
  quickChips,
  placeholder = '말하거나 입력하세요 (예: 95년 5월 15일 양력 오후 2시 반 서울 남자)',
  disabled = false,
  directGeminiKey,
  onSendPrompt,
}) => {
  const [draftText, setDraftText] = useState('');
  const [isWebListening, setIsWebListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [voiceHint, setVoiceHint] = useState<string | null>(null);
  const webSpeechRef = useRef<WebSpeechSession | null>(null);
  const pulseAnim = useAnimatedValue(1);

  const nativeRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(nativeRecorder);
  const isRecordingActive = isWebListening || recorderState.isRecording;

  useEffect(() => {
    if (!isRecordingActive) {
      pulseAnim.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.16, duration: 480, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1.0, duration: 480, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [isRecordingActive, pulseAnim]);

  const showTempHint = (msg: string) => {
    setVoiceHint(msg);
    setTimeout(() => {
      setVoiceHint((prev) => (prev === msg ? null : prev));
    }, 3600);
  };

  const triggerHaptic = () => {
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
  };

  const handleSubmitText = () => {
    const trimmed = draftText.trim();
    if (!trimmed || disabled) return;
    triggerHaptic();
    setDraftText('');
    onSendPrompt(trimmed, false);
  };

  const handleToggleMic = async () => {
    if (disabled || isTranscribing) return;
    triggerHaptic();
    await stopHyunmukSpeech();

    // 1. 웹 브라우저: Web Speech API 실시간 음성인식
    if (Platform.OS === 'web') {
      if (isWebListening) {
        webSpeechRef.current?.stop();
        setIsWebListening(false);
        return;
      }

      if (!isWebSpeechRecognitionSupported()) {
        showTempHint('이 브라우저는 웹 음성인식을 지원하지 않습니다. Chrome 또는 모바일 앱을 이용해 주세요.');
        return;
      }

      setVoiceHint('🎙️ 현묵 도사가 듣고 있습니다... 말씀해 보세요!');
      setIsWebListening(true);
      const session = startWebSpeechRecognition({
        onInterim: (interim) => {
          setDraftText(interim);
        },
        onFinal: (finalTranscript) => {
          setIsWebListening(false);
          setVoiceHint(null);
          if (finalTranscript) {
            setDraftText('');
            onSendPrompt(finalTranscript, true);
          }
        },
        onError: (msg) => {
          setIsWebListening(false);
          showTempHint(msg);
        },
        onEnd: () => {
          setIsWebListening(false);
        },
      });
      webSpeechRef.current = session;
      return;
    }

    // 2. 안드로이드 / iOS 네이티브: expo-audio 녹음 -> Gemini 멀티모달 한국어 음성 변환
    try {
      if (recorderState.isRecording) {
        await nativeRecorder.stop();
        const uri = nativeRecorder.uri;
        if (!uri) {
          showTempHint('녹음 파일을 찾을 수 없습니다. 다시 시도해 주세요.');
          return;
        }
        setIsTranscribing(true);
        setVoiceHint('✨ 음성을 분석하여 현묵에게 전달 중...');
        try {
          const text = await transcribeNativeAudioUri(uri, directGeminiKey);
          setVoiceHint(null);
          if (text) {
            onSendPrompt(text, true);
          }
        } catch (err) {
          showTempHint(err instanceof Error ? err.message : '음성 변환에 실패했습니다.');
        } finally {
          setIsTranscribing(false);
        }
      } else {
        const perm = await requestRecordingPermissionsAsync();
        if (!perm.granted) {
          showTempHint('마이크 권한을 허용해야 음성으로 말할 수 있습니다.');
          return;
        }
        await setAudioModeAsync({
          allowsRecording: true,
          playsInSilentMode: true,
        });
        await nativeRecorder.prepareToRecordAsync();
        nativeRecorder.record();
        setVoiceHint('🔴 말씀하신 뒤 마이크(⏹️) 버튼을 한 번 더 누르면 바로 전송됩니다!');
      }
    } catch {
      showTempHint('마이크 시작 중 오류가 발생했습니다.');
    }
  };

  return (
    <View style={styles.wrapper}>
      {/* 음성 상태 안내 배너 */}
      {voiceHint && (
        <View style={styles.voiceHintBanner}>
          <Text style={styles.voiceHintText}>{voiceHint}</Text>
        </View>
      )}

      {/* 애니메이션 선택지 칩 (원터치 빠른 대답) */}
      {quickChips.length > 0 && !isRecordingActive && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.chipsRow}
        >
          {quickChips.map((chip) => (
            <TouchableOpacity
              key={chip}
              style={styles.quickChip}
              disabled={disabled}
              onPress={() => {
                triggerHaptic();
                onSendPrompt(chip, false);
              }}
              activeOpacity={0.82}
            >
              <Text style={styles.quickChipText}>⚡ {chip}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* 하단 프롬프트 입력 + 음성 마이크 버튼 바 */}
      <View style={styles.promptBar}>
        <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
          <TouchableOpacity
            style={[
              styles.micBtn,
              isRecordingActive && styles.micBtnRecording,
              isTranscribing && styles.micBtnBusy,
            ]}
            onPress={handleToggleMic}
            disabled={disabled || isTranscribing}
            activeOpacity={0.85}
          >
            {isTranscribing ? (
              <ActivityIndicator size="small" color="#F3CF7A" />
            ) : (
              <Text style={styles.micIconText}>
                {isRecordingActive ? '⏹️' : '🎙️'}
              </Text>
            )}
          </TouchableOpacity>
        </Animated.View>

        <TextInput
          style={styles.promptInput}
          placeholder={isRecordingActive ? '지금 말씀하세요...' : placeholder}
          placeholderTextColor="#64748B"
          value={draftText}
          onChangeText={setDraftText}
          editable={!disabled && !isTranscribing}
          onSubmitEditing={handleSubmitText}
          returnKeyType="send"
          multiline={false}
        />

        <TouchableOpacity
          style={[
            styles.sendBtn,
            (!draftText.trim() || disabled) && styles.sendBtnDisabled,
          ]}
          onPress={handleSubmitText}
          disabled={!draftText.trim() || disabled}
          activeOpacity={0.85}
        >
          <Text style={styles.sendBtnText}>전송</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: '#0A0C14',
    borderTopWidth: 1,
    borderTopColor: '#23273D',
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 20 : 12,
    gap: 8,
  },
  voiceHintBanner: {
    backgroundColor: '#24101C',
    borderRadius: 10,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#E11D48',
  },
  voiceHintText: {
    color: '#FDA4AF',
    fontSize: 12.5,
    fontWeight: '800',
    textAlign: 'center',
  },
  chipsRow: {
    flexDirection: 'row',
    gap: 7,
    paddingVertical: 2,
  },
  quickChip: {
    backgroundColor: '#161A2B',
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#D4AF37',
  },
  quickChipText: {
    color: '#F3CF7A',
    fontSize: 13,
    fontWeight: '800',
  },
  promptBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  micBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#231320',
    borderWidth: 1.5,
    borderColor: '#E11D48',
    alignItems: 'center',
    justifyContent: 'center',
  },
  micBtnRecording: {
    backgroundColor: '#E11D48',
    borderColor: '#FFE4E6',
  },
  micBtnBusy: {
    borderColor: '#D4AF37',
  },
  micIconText: {
    fontSize: 20,
  },
  promptInput: {
    flex: 1,
    height: 46,
    backgroundColor: '#131624',
    borderRadius: 23,
    borderWidth: 1,
    borderColor: '#2B314B',
    paddingHorizontal: 16,
    color: '#F8FAFC',
    fontSize: 14,
  },
  sendBtn: {
    height: 46,
    paddingHorizontal: 18,
    borderRadius: 23,
    backgroundColor: '#D4AF37',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    backgroundColor: '#23273A',
  },
  sendBtnText: {
    color: '#090A10',
    fontSize: 14,
    fontWeight: '900',
  },
});
