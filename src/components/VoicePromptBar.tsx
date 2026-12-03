import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Platform,
  Animated,
  Keyboard,
} from 'react-native';
import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
} from 'expo-speech-recognition';
import * as Haptics from 'expo-haptics';
import {
  isWebSpeechRecognitionSupported,
  startWebSpeechRecognition,
  stopHyunmukSpeech,
  WebSpeechSession,
} from '../services/voiceService';

const LISTENING_HINT = '🎙️ 현묵 도사가 듣고 있습니다... 지금 말씀해 보세요!';

interface Props {
  quickChips: string[];
  placeholder?: string;
  disabled?: boolean;
  directGeminiKey: string | null;
  onSendPrompt: (text: string, fromVoice?: boolean) => void;
}

interface NativeSpeechMicProps {
  disabled: boolean;
  onListeningChange: (active: boolean) => void;
  onHint: (msg: string | null) => void;
  onInterim: (text: string) => void;
  onFinal: (text: string) => void;
}

const NativeSpeechMicButton: React.FC<NativeSpeechMicProps> = ({
  disabled,
  onListeningChange,
  onHint,
  onInterim,
  onFinal,
}) => {
  const [isListening, setIsListening] = useState(false);
  const [pulseAnim] = useState(() => new Animated.Value(1));
  const latestTranscriptRef = useRef<string>('');
  const sentFinalRef = useRef<boolean>(false);

  useEffect(() => {
    onListeningChange(isListening);
    if (!isListening) {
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
  }, [isListening, onListeningChange, pulseAnim]);

  useSpeechRecognitionEvent('start', () => {
    sentFinalRef.current = false;
    latestTranscriptRef.current = '';
    setIsListening(true);
    onHint(LISTENING_HINT);
  });

  useSpeechRecognitionEvent('result', (event) => {
    const transcript = (event.results?.[0]?.transcript || '').trim();
    if (!transcript) return;
    latestTranscriptRef.current = transcript;
    onInterim(transcript);

    if (event.isFinal && !sentFinalRef.current) {
      sentFinalRef.current = true;
      setIsListening(false);
      onHint(null);
      onFinal(transcript);
    }
  });

  useSpeechRecognitionEvent('end', () => {
    setIsListening(false);
    if (!sentFinalRef.current && latestTranscriptRef.current) {
      sentFinalRef.current = true;
      const textToSend = latestTranscriptRef.current;
      latestTranscriptRef.current = '';
      onHint(null);
      onFinal(textToSend);
    } else {
      onHint(null);
    }
  });

  useSpeechRecognitionEvent('error', (event) => {
    setIsListening(false);
    const code = event?.error || '';
    if (code === 'aborted') {
      onHint(null);
    } else if (code === 'not-allowed' || code === 'service-not-allowed') {
      onHint('마이크 권한을 허용해야 음성으로 말할 수 있습니다.');
    } else if (code === 'no-speech') {
      onHint('음성이 감지되지 않았습니다. 마이크를 누르고 말씀해 보세요!');
    } else {
      onHint('음성을 명확히 인식하지 못했습니다. 다시 눌러 말씀해 주세요.');
    }
  });

  const handlePress = async () => {
    if (disabled) return;
    Keyboard.dismiss();
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await stopHyunmukSpeech();

    try {
      if (isListening) {
        sentFinalRef.current = true;
        latestTranscriptRef.current = '';
        ExpoSpeechRecognitionModule.abort();
        setIsListening(false);
        onHint(null);
        return;
      }

      const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!perm.granted) {
        onHint('마이크 및 음성 인식 권한을 허용해 주세요.');
        return;
      }

      if (!ExpoSpeechRecognitionModule.isRecognitionAvailable()) {
        onHint('이 기기에서는 음성 인식 서비스를 사용할 수 없습니다.');
        return;
      }

      ExpoSpeechRecognitionModule.start({
        lang: 'ko-KR',
        interimResults: true,
        continuous: false,
      });
    } catch {
      setIsListening(false);
      onHint('음성 인식을 시작하지 못했습니다. 다시 시도해 주세요.');
    }
  };

  return (
    <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
      <TouchableOpacity
        style={[styles.micBtn, isListening && styles.micBtnRecording]}
        onPress={handlePress}
        disabled={disabled}
        activeOpacity={0.85}
      >
        <Text style={styles.micIconText}>{isListening ? '⏹️' : '🎙️'}</Text>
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
      setVoiceHint(null);
      return;
    }

    if (!isWebSpeechRecognitionSupported()) {
      showTempHint(
        '현재 브라우저에서는 실시간 음성인식이 제한됩니다. Chrome/삼성 인터넷 또는 안드로이드 앱을 이용해 주세요.'
      );
      return;
    }

    setVoiceHint(LISTENING_HINT);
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
        setVoiceHint((prev) => (prev === LISTENING_HINT ? null : prev));
      },
    });
    webSpeechRef.current = session;
  };

  const handleCancelVoiceBanner = () => {
    if (Platform.OS === 'web') {
      webSpeechRef.current?.stop();
      setIsWebListening(false);
    } else {
      try {
        ExpoSpeechRecognitionModule.abort();
      } catch {
        // 무시
      }
      setIsNativeRecording(false);
    }
    setVoiceHint(null);
  };

  const visibleVoiceHint =
    !isRecordingActive && voiceHint === LISTENING_HINT ? null : voiceHint;

  return (
    <View style={styles.wrapper}>
      {visibleVoiceHint && (
        <TouchableOpacity
          style={styles.voiceHintBanner}
          onPress={handleCancelVoiceBanner}
          activeOpacity={0.85}
        >
          <Text style={styles.voiceHintText}>
            {visibleVoiceHint}
            {isRecordingActive ? '  (터치 시 취소)' : ''}
          </Text>
        </TouchableOpacity>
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
        ) : (
          <NativeSpeechMicButton
            disabled={disabled}
            onListeningChange={setIsNativeRecording}
            onHint={showTempHint}
            onInterim={(interim) => setDraftText(interim)}
            onFinal={(finalText) => {
              setDraftText('');
              onSendPrompt(finalText, true);
            }}
          />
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
