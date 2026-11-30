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

interface NativeMicProps {
  disabled: boolean;
  directGeminiKey: string | null;
  onRecordingChange: (active: boolean) => void;
  onHint: (msg: string | null) => void;
  onTranscript: (text: string) => void;
}

const NativeMicButton: React.FC<NativeMicProps> = ({
  disabled,
  directGeminiKey,
  onRecordingChange,
  onHint,
  onTranscript,
}) => {
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [pulseAnim] = useState(() => new Animated.Value(1));
  const nativeRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(nativeRecorder);

  useEffect(() => {
    onRecordingChange(recorderState.isRecording);
    if (!recorderState.isRecording) {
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
  }, [onRecordingChange, pulseAnim, recorderState.isRecording]);

  const handlePress = async () => {
    if (disabled || isTranscribing) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await stopHyunmukSpeech();

    try {
      if (recorderState.isRecording) {
        await nativeRecorder.stop();
        const uri = nativeRecorder.uri;
        if (!uri) {
          onHint('녹음 파일을 찾을 수 없습니다. 다시 시도해 주세요.');
          return;
        }
        setIsTranscribing(true);
        onHint('✨ 음성을 분석하여 현묵에게 전달 중...');
        try {
          const text = await transcribeNativeAudioUri(uri, directGeminiKey);
          onHint(null);
          if (text) onTranscript(text);
        } catch (err) {
          onHint(err instanceof Error ? err.message : '음성 변환에 실패했습니다.');
        } finally {
          setIsTranscribing(false);
        }
      } else {
        const perm = await requestRecordingPermissionsAsync();
        if (!perm.granted) {
          onHint('마이크 권한을 허용해야 음성으로 말할 수 있습니다.');
          return;
        }
        await setAudioModeAsync({
          allowsRecording: true,
          playsInSilentMode: true,
        });
        await nativeRecorder.prepareToRecordAsync();
        nativeRecorder.record();
        onHint('🔴 말씀하신 뒤 마이크(⏹️) 버튼을 한 번 더 누르면 바로 전송됩니다!');
      }
    } catch {
      onHint('마이크 시작 중 오류가 발생했습니다.');
    }
  };

  return (
    <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
      <TouchableOpacity
        style={[
          styles.micBtn,
          recorderState.isRecording && styles.micBtnRecording,
          isTranscribing && styles.micBtnBusy,
        ]}
        onPress={handlePress}
        disabled={disabled || isTranscribing}
        activeOpacity={0.85}
      >
        {isTranscribing ? (
          <ActivityIndicator size="small" color="#F3CF7A" />
        ) : (
          <Text style={styles.micIconText}>
            {recorderState.isRecording ? '⏹️' : '🎙️'}
          </Text>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
};

export const VoicePromptBar: React.FC<Props> = ({
  quickChips,
  placeholder = '말하거나 입력하세요 (예: 95년 5월 15일 양력 오후 2시 반 서울 남자)',
  disabled = false,
  directGeminiKey,
  onSendPrompt,
}) => {
  const [draftText, setDraftText] = useState('');
  const [isWebListening, setIsWebListening] = useState(false);
  const [isNativeRecording, setIsNativeRecording] = useState(false);
  const [voiceHint, setVoiceHint] = useState<string | null>(null);
  const webSpeechRef = useRef<WebSpeechSession | null>(null);
  const inputRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);
  const [webPulseAnim] = useState(() => new Animated.Value(1));

  const isRecordingActive = isWebListening || isNativeRecording;

  useEffect(() => {
    if (!isWebListening) {
      webPulseAnim.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(webPulseAnim, { toValue: 1.16, duration: 480, useNativeDriver: true }),
        Animated.timing(webPulseAnim, { toValue: 1.0, duration: 480, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [isWebListening, webPulseAnim]);

  const showTempHint = (msg: string | null) => {
    setVoiceHint(msg);
    if (msg) {
      setTimeout(() => {
        setVoiceHint((prev) => (prev === msg ? null : prev));
      }, 3800);
    }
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

  const handleToggleWebMic = async () => {
    if (disabled) return;
    await stopHyunmukSpeech();

    if (isWebListening) {
      webSpeechRef.current?.stop();
      setIsWebListening(false);
      return;
    }

    if (!isWebSpeechRecognitionSupported()) {
      showTempHint(
        '현재 브라우저에서는 실시간 음성인식이 제한됩니다. Chrome/삼성 인터넷 또는 안드로이드 앱을 이용해 주세요.'
      );
      return;
    }

    setVoiceHint('🎙️ 현묵 도사가 듣고 있습니다... 지금 말씀해 보세요!');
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
  };

  return (
    <View style={styles.wrapper}>
      {voiceHint && (
        <View style={styles.voiceHintBanner}>
          <Text style={styles.voiceHintText}>{voiceHint}</Text>
        </View>
      )}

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

      <View style={styles.promptBar}>
        {Platform.OS === 'web' ? (
          <Animated.View style={{ transform: [{ scale: webPulseAnim }] }}>
            <TouchableOpacity
              style={[styles.micBtn, isWebListening && styles.micBtnRecording]}
              onPress={handleToggleWebMic}
              disabled={disabled}
              activeOpacity={0.85}
            >
              <Text style={styles.micIconText}>{isWebListening ? '⏹️' : '🎙️'}</Text>
            </TouchableOpacity>
          </Animated.View>
        ) : (directGeminiKey || '').trim() ? (
          <NativeMicButton
            disabled={disabled}
            directGeminiKey={directGeminiKey}
            onRecordingChange={setIsNativeRecording}
            onHint={showTempHint}
            onTranscript={(text) => onSendPrompt(text, true)}
          />
        ) : (
          <TouchableOpacity
            style={styles.micBtn}
            disabled={disabled}
            activeOpacity={0.85}
            onPress={async () => {
              triggerHaptic();
              await stopHyunmukSpeech();
              inputRef.current?.focus();
              showTempHint('🎙️ 올라온 키보드 상단의 마이크(🎤) 버튼을 누르면 기기 무료 음성인식으로 바로 말할 수 있습니다!');
            }}
          >
            <Text style={styles.micIconText}>🎙️</Text>
          </TouchableOpacity>
        )}

        <TextInput
          ref={inputRef}
          style={styles.promptInput}
          placeholder={isRecordingActive ? '지금 말씀하세요...' : placeholder}
          placeholderTextColor="#64748B"
          value={draftText}
          onChangeText={setDraftText}
          editable={!disabled}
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
    width: '100%',
    maxWidth: '100%',
    overflow: 'hidden',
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
    minWidth: 0,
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
