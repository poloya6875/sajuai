import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  Image,
  Keyboard,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  BirthInput,
  calculatePrecisionSaju,
  Gender,
  SajuAnalysisPacket,
} from '../engine/sajuEngine';
import {
  CompatibilityReport,
  computeSajuCompatibility,
} from '../engine/compatibilityEngine';
import { DEMO_PRESET_SLOTS, SavedSajuSlot } from '../services/recentSajuStorage';
import {
  speakHyunmukLine,
  stopHyunmukSpeech,
} from '../services/voiceService';
import { PersonaId } from '../personas/personaTypes';
import { getPersonaConfig } from '../personas/personaRegistry';

interface Props {
  visible: boolean;
  personaId?: PersonaId;
  currentPacket: SajuAnalysisPacket | null;
  recentSlots: SavedSajuSlot[];
  onClose: () => void;
}

type ModalPhase = 'input' | 'analyzing' | 'result';

const PERSONA_COMPAT_COPY: Record<
  PersonaId,
  { analyzeLines: string[]; needA: string; needB: string; manualHint: string }
> = {
  hyunmuk: {
    analyzeLines: [
      '두 사람의 일간과 배우자궁을 펼쳐 보는 중이다...',
      '오행의 합(合)과 충(沖), 원진살을 대조하는 중이다...',
      '좋다. 두 사람 인연의 결이 선명히 잡혔다!',
    ],
    needA: '먼저 네 기준 사주부터 골라 오거라.',
    needB: '상대방 생년월일(양력 1920~2026년)을 똑바로 대거라.',
    manualHint: '상대방 양력 생년월일과 성별을 대보거라',
  },
  seonnyeo: {
    analyzeLines: [
      '두 분의 일간과 배우자궁을 조용히 펼쳐 보고 있어요...',
      '오행의 합(合)과 충(沖), 원진의 결을 하나하나 살피고 있어요...',
      '두 분 인연의 결이 고이 비쳐 왔어요.',
    ],
    needA: '먼저 기준이 될 내 사주를 골라 주셔요.',
    needB: '상대분의 생년월일(양력 1920~2026년)을 다시 한 번 살펴 주셔요.',
    manualHint: '상대분의 양력 생년월일과 성별을 알려 주셔요',
  },
  dongja: {
    analyzeLines: [
      '딸랑딸랑~ 둘의 일간이랑 마음 자리 펼쳐 보는 중이야!',
      '합(合)인지 충(沖)인지 방울 흔들면서 콕콕 보는 중~',
      '우와, 다 보였어! 둘이 어떤 사이인지 일랑이가 알아냈지롱!',
    ],
    needA: '먼저 누구 사주로 볼지 골라 줘!',
    needB: '상대방 생일(양력 1920~2026년)을 다시 잘 넣어 줘~',
    manualHint: '상대방 양력 생일이랑 남자인지 여자인지 알려 줘!',
  },
};

function buildPersonaVerdictQuote(
  personaId: PersonaId,
  score: number,
  dayA: string,
  dayB: string
): string {
  if (personaId === 'seonnyeo') {
    if (score >= 86) {
      return `${dayA}일주와 ${dayB}일주가 서로의 빈자리를 다정히 채워주는 참 고운 인연이에요. 함께할수록 마음이 편안해질 거예요.`;
    }
    if (score >= 74) {
      return `따뜻하게 이어지는 좋은 궁합이에요. 가까워질수록 서운한 마음만 쌓아두지 않고 부드럽게 나누시면 오래 빛날 인연이에요.`;
    }
    if (score >= 62) {
      return `서로 다른 계절을 품고 있어 가끔 엇갈릴 순 있지만, 그래서 더 마음이 향하는 인연이에요. 다름을 존중해 주셔요.`;
    }
    return `결이 달라 가끔 마음이 부딪힐 수 있지만, 서로의 속도를 조금만 배려해 주면 단단한 동반자가 될 수 있어요.`;
  }
  if (personaId === 'dongja') {
    if (score >= 86) {
      return `우와~ ${dayA}일주랑 ${dayB}일주가 딱 찰떡이네! 둘이 붙어 있으면 웃을 일만 가득하겠다~ 일랑이가 인정하는 최고 짝꿍이야!`;
    }
    if (score >= 74) {
      return `히히, 둘이 꽤 잘 맞네! 가끔 삐질 때 한 사람이 먼저 장난치면서 웃어주면 금방 풀리는 귀여운 궁합이야~`;
    }
    if (score >= 62) {
      return `에이~ 둘이 성격 달라서 투닥거릴 때도 있겠는데, 이상하게 자꾸 생각나는 사이지롱! 서로 조금씩만 양보해 봐~`;
    }
    return `어? 둘 다 고집이 꽤 세네! 같이 있을 때 말 세게 하지 말고 맛있는 거 먹으면서 풀면 오래 갈 거야~`;
  }
  if (score >= 86) {
    return `허어... ${dayA}일주와 ${dayB}일주는 서로 빈 오행을 딱 채워주는 귀한 궁합이로구나. 만나면 시너지가 확 살아난다!`;
  }
  if (score >= 74) {
    return `꽤 궁합이 맞는 편이다. 다만 편해질수록 말투가 거칠어질 수 있으니, 서로 자존심 건드리는 선만 지켜라.`;
  }
  if (score >= 62) {
    return `끌리는 맛은 분명 있는데 생활 리듬과 고집이 부딪히는 구간이 보인다. 맞추려는 의지가 있어야 오래 간다.`;
  }
  return `쯧... 처음엔 묘하게 끌려도 서로 긁어대는 기운이 꽤 섞여 있다. 감정적으로 몰아붙이지 말고 거리를 조절해라!`;
}

function formatPersonMeta(packet: SajuAnalysisPacket): string {
  const g = packet.input.gender === 'male' ? '남' : '여';
  const yy = String(packet.input.year).slice(-2);
  const mm = String(packet.input.month).padStart(2, '0');
  const dd = String(packet.input.day).padStart(2, '0');
  return `${yy}.${mm}.${dd} ${g} · ${packet.pillars.day.ganjiKo}일주`;
}

export const CompatibilityModal: React.FC<Props> = ({
  visible,
  personaId = 'hyunmuk',
  currentPacket,
  recentSlots,
  onClose,
}) => {
  const persona = getPersonaConfig(personaId);
  const availableSlots = recentSlots.length > 0 ? recentSlots : DEMO_PRESET_SLOTS;
  const [phase, setPhase] = useState<ModalPhase>('input');
  const [slotAId, setSlotAId] = useState<string>(
    currentPacket ? '__current__' : availableSlots[0]?.id ?? ''
  );
  const [partnerMode, setPartnerMode] = useState<'slot' | 'manual'>(
    availableSlots.length >= 2 ? 'slot' : 'manual'
  );
  const [slotBId, setSlotBId] = useState<string>(
    availableSlots[1]?.id ?? availableSlots[0]?.id ?? ''
  );

  // 상대방 빠른 직접 입력
  const [yearStr, setYearStr] = useState<string>('1996');
  const [monthStr, setMonthStr] = useState<string>('8');
  const [dayStr, setDayStr] = useState<string>('15');
  const [genderB, setGenderB] = useState<Gender>('female');
  const [manualErr, setManualErr] = useState<string | null>(null);

  // 분석 연출 & 결과 상태
  const [analyzeStep, setAnalyzeStep] = useState<number>(0);
  const [speaking, setSpeaking] = useState<boolean>(false);
  const [resultPackets, setResultPackets] = useState<{
    packetA: SajuAnalysisPacket;
    packetB: SajuAnalysisPacket;
  } | null>(null);
  // 결과 화면에서 캐릭터를 바꿔도 즉시 그 캐릭터 말투로 다시 풀이되도록 personaId 기준으로 재계산
  const resultBundle = useMemo<{
    packetA: SajuAnalysisPacket;
    packetB: SajuAnalysisPacket;
    compat: CompatibilityReport;
  } | null>(
    () =>
      resultPackets
        ? {
            ...resultPackets,
            compat: computeSajuCompatibility(resultPackets.packetA, resultPackets.packetB, personaId),
          }
        : null,
    [resultPackets, personaId]
  );
  const copy = PERSONA_COMPAT_COPY[persona.id];

  const [pulseAnim] = useState(() => new Animated.Value(1));
  const [revealOpacity] = useState(() => new Animated.Value(0));
  const [revealTranslate] = useState(() => new Animated.Value(20));
  const [scoreBarAnim] = useState(() => new Animated.Value(0));
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearAllTimers = () => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
  };

  // 로비→신당 전환 시 로비 트리의 이 모달이 언마운트되므로, 자기 음성일 때만 끊어야 신당 첫 오프닝 음성을 죽이지 않는다
  const speakingRef = useRef<boolean>(false);
  useEffect(() => {
    speakingRef.current = speaking;
  }, [speaking]);

  useEffect(() => {
    return () => {
      clearAllTimers();
      if (speakingRef.current) void stopHyunmukSpeech();
    };
  }, []);

  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      clearAllTimers();
      Keyboard.dismiss();
      void stopHyunmukSpeech();
      setSpeaking(false);
      setPhase('input');
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [visible, onClose]);

  useEffect(() => {
    if (phase !== 'analyzing') return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.07,
          duration: 520,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.96,
          duration: 520,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [phase, pulseAnim]);

  const resolvedPacketA = useMemo(() => {
    if (currentPacket && slotAId === '__current__') return currentPacket;
    const found =
      availableSlots.find((s) => s.id === slotAId) ?? availableSlots[0];
    if (!found) return currentPacket;
    try {
      return calculatePrecisionSaju(found.input);
    } catch {
      return currentPacket;
    }
  }, [availableSlots, currentPacket, slotAId]);

  const resolvePacketB = (): SajuAnalysisPacket | null => {
    if (partnerMode === 'slot') {
      const found =
        availableSlots.find((s) => s.id === slotBId) ??
        availableSlots[1] ??
        availableSlots[0];
      if (!found) return null;
      try {
        return calculatePrecisionSaju(found.input);
      } catch {
        return null;
      }
    }
    const y = Number(yearStr);
    const m = Number(monthStr);
    const d = Number(dayStr);
    if (
      !y ||
      y < 1920 ||
      y > 2026 ||
      !m ||
      m < 1 ||
      m > 12 ||
      !d ||
      d < 1 ||
      d > 31
    ) {
      return null;
    }
    try {
      const inputB: BirthInput = {
        year: y,
        month: m,
        day: d,
        calendarType: 'solar',
        isLeapMonth: false,
        hour: 12,
        minute: 0,
        hourUnknown: true,
        cityId: 'seoul',
        gender: genderB,
        jasiMode: 'yajasi_split',
        useTrueSolarTime: true,
      };
      return calculatePrecisionSaju(inputB);
    } catch {
      return null;
    }
  };

  const handleRunCompatibility = () => {
    Keyboard.dismiss();
    if (!resolvedPacketA) {
      setManualErr(copy.needA);
      return;
    }
    const packetB = resolvePacketB();
    if (!packetB) {
      setManualErr(copy.needB);
      return;
    }
    setManualErr(null);

    const compat = computeSajuCompatibility(resolvedPacketA, packetB, persona.id);
    setResultPackets({ packetA: resolvedPacketA, packetB });

    clearAllTimers();
    setAnalyzeStep(0);
    setPhase('analyzing');

    // 선택 캐릭터 전용 육성 재생
    setSpeaking(true);
    void speakHyunmukLine('연애 궁합', {
      clipId: 'topic_love',
      personaId: persona.id,
      onDone: () => setSpeaking(false),
    });

    const t1 = setTimeout(() => setAnalyzeStep(1), 520);
    const t2 = setTimeout(() => setAnalyzeStep(2), 1040);
    const t3 = setTimeout(() => {
      setPhase('result');
      revealOpacity.setValue(0);
      revealTranslate.setValue(22);
      scoreBarAnim.setValue(0);
      Animated.parallel([
        Animated.timing(revealOpacity, {
          toValue: 1,
          duration: 360,
          useNativeDriver: true,
        }),
        Animated.timing(revealTranslate, {
          toValue: 0,
          duration: 360,
          useNativeDriver: true,
        }),
        Animated.timing(scoreBarAnim, {
          toValue: Math.max(12, Math.min(100, compat.score)),
          duration: 680,
          useNativeDriver: false,
        }),
      ]).start();
    }, 1520);

    timersRef.current = [t1, t2, t3];
  };

  const handleToggleVoice = async () => {
    if (speaking) {
      await stopHyunmukSpeech();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    await speakHyunmukLine('연애 궁합', {
      clipId: 'topic_love',
      personaId: persona.id,
      onDone: () => setSpeaking(false),
    });
  };

  const handleClose = () => {
    clearAllTimers();
    Keyboard.dismiss();
    void stopHyunmukSpeech();
    setSpeaking(false);
    setPhase('input');
    setManualErr(null);
    onClose();
  };

  const analyzeLines = copy.analyzeLines;

  if (!visible) return null;

  return (
    <View style={styles.overlayRoot}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>궁합 보기</Text>
            <TouchableOpacity style={styles.closeBtn} onPress={handleClose}>
              <Text style={styles.closeText}>닫기</Text>
            </TouchableOpacity>
          </View>

          {/* 1단계: 대상 선택 & 직접 입력 */}
          {phase === 'input' && (
            <ScrollView
              style={{ width: '100%' }}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.scrollBody}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.masterIntroCard}>
                <Image
                  source={persona.portraits.highlight}
                  style={[styles.masterThumb, { borderColor: persona.theme.primary }]}
                />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[styles.masterName, { color: persona.theme.primary }]}>
                    {persona.displayName}
                  </Text>
                  <Text style={styles.masterIntroText}>
                    {persona.id === 'seonnyeo'
                      ? '“두 분의 생년월일을 알려주셔요. 서로를 비추는 인연의 결을 조용히 살펴드릴게요.”'
                      : persona.id === 'dongja'
                        ? '“히히, 두 사람 생년월일 말해 줘! 일랑이가 방울 흔들어서 딱 맞는지 봐줄게~”'
                        : '“두 사람의 생년월일을 대보거라. 합인지 충인지 내가 직접 갈라주지.”'}
                  </Text>
                </View>
              </View>

              {/* 기준 사람 A 선택 */}
              <View style={styles.pickerCard}>
                <Text style={styles.pickerLabel}>나 (기준 사주)</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.chipRow}
                >
                  {currentPacket && (
                    <TouchableOpacity
                      style={[
                        styles.personChip,
                        slotAId === '__current__' && styles.personChipActive,
                      ]}
                      onPress={() => setSlotAId('__current__')}
                    >
                      <Text
                        style={[
                          styles.personChipText,
                          slotAId === '__current__' && styles.personChipTextActive,
                        ]}
                      >
                        현재 사주 ({currentPacket.pillars.day.ganjiKo})
                      </Text>
                    </TouchableOpacity>
                  )}
                  {availableSlots.map((s) => {
                    const active = slotAId === s.id;
                    const g = s.input.gender === 'male' ? '남' : '여';
                    const shortDate = `${String(s.input.year).slice(-2)}.${String(s.input.month).padStart(2, '0')}.${String(s.input.day).padStart(2, '0')}`;
                    return (
                      <TouchableOpacity
                        key={`a-${s.id}`}
                        style={[styles.personChip, active && styles.personChipActive]}
                        onPress={() => setSlotAId(s.id)}
                      >
                        <Text
                          style={[
                            styles.personChipText,
                            active && styles.personChipTextActive,
                          ]}
                        >
                          {s.ganjiBadge.split('·')[0].trim()} · {shortDate} {g}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              {/* 상대방 B 선택 (저장된 사주 or 빠른 생년월일 입력) */}
              <View style={styles.pickerCard}>
                <View style={styles.partnerHeaderRow}>
                  <Text style={styles.pickerLabel}>상대방</Text>
                  <View style={styles.modeToggle}>
                    <TouchableOpacity
                      style={[
                        styles.modeBtn,
                        partnerMode === 'slot' && styles.modeBtnActive,
                      ]}
                      onPress={() => {
                        Keyboard.dismiss();
                        setPartnerMode('slot');
                        setManualErr(null);
                      }}
                    >
                      <Text
                        style={[
                          styles.modeBtnText,
                          partnerMode === 'slot' && styles.modeBtnTextActive,
                        ]}
                      >
                        저장 목록
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.modeBtn,
                        partnerMode === 'manual' && styles.modeBtnActive,
                      ]}
                      onPress={() => {
                        setPartnerMode('manual');
                        setManualErr(null);
                      }}
                    >
                      <Text
                        style={[
                          styles.modeBtnText,
                          partnerMode === 'manual' && styles.modeBtnTextActive,
                        ]}
                      >
                        직접 입력
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {partnerMode === 'slot' ? (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.chipRow}
                  >
                    {availableSlots.map((s) => {
                      const active = slotBId === s.id;
                      const g = s.input.gender === 'male' ? '남' : '여';
                      const shortDate = `${String(s.input.year).slice(-2)}.${String(s.input.month).padStart(2, '0')}.${String(s.input.day).padStart(2, '0')}`;
                      return (
                        <TouchableOpacity
                          key={`b-${s.id}`}
                          style={[styles.personChip, active && styles.personChipActive]}
                          onPress={() => setSlotBId(s.id)}
                        >
                          <Text
                            style={[
                              styles.personChipText,
                              active && styles.personChipTextActive,
                            ]}
                          >
                            {s.ganjiBadge.split('·')[0].trim()} · {shortDate} {g}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                ) : (
                  <View style={{ gap: 8 }}>
                    <Text style={styles.manualHint}>
                      {copy.manualHint}
                    </Text>
                    <View style={styles.manualRow}>
                      <TextInput
                        style={[styles.dateInput, { flex: 1.5 }]}
                        value={yearStr}
                        onChangeText={(v) => {
                          setYearStr(v.replace(/[^0-9]/g, '').slice(0, 4));
                          setManualErr(null);
                        }}
                        keyboardType="number-pad"
                        returnKeyType="done"
                        onSubmitEditing={() => Keyboard.dismiss()}
                        placeholder="년(1996)"
                        placeholderTextColor="#64748B"
                      />
                      <TextInput
                        style={styles.dateInput}
                        value={monthStr}
                        onChangeText={(v) => {
                          setMonthStr(v.replace(/[^0-9]/g, '').slice(0, 2));
                          setManualErr(null);
                        }}
                        keyboardType="number-pad"
                        returnKeyType="done"
                        onSubmitEditing={() => Keyboard.dismiss()}
                        placeholder="월"
                        placeholderTextColor="#64748B"
                      />
                      <TextInput
                        style={styles.dateInput}
                        value={dayStr}
                        onChangeText={(v) => {
                          setDayStr(v.replace(/[^0-9]/g, '').slice(0, 2));
                          setManualErr(null);
                        }}
                        keyboardType="number-pad"
                        returnKeyType="done"
                        onSubmitEditing={() => Keyboard.dismiss()}
                        placeholder="일"
                        placeholderTextColor="#64748B"
                      />
                      <TouchableOpacity
                        style={[
                          styles.genderBtn,
                          genderB === 'male' && styles.genderBtnActive,
                        ]}
                        onPress={() => {
                          Keyboard.dismiss();
                          setGenderB('male');
                        }}
                      >
                        <Text style={styles.genderBtnText}>남</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[
                          styles.genderBtn,
                          genderB === 'female' && styles.genderBtnActive,
                        ]}
                        onPress={() => {
                          Keyboard.dismiss();
                          setGenderB('female');
                        }}
                      >
                        <Text style={styles.genderBtnText}>여</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
                {manualErr && <Text style={styles.errText}>{manualErr}</Text>}
              </View>

              <TouchableOpacity
                style={[styles.runBtn, { backgroundColor: persona.theme.primary }]}
                activeOpacity={0.86}
                onPress={handleRunCompatibility}
              >
                <Text style={styles.runBtnText}>
                  {persona.shortName}에게 궁합 물어보기
                </Text>
              </TouchableOpacity>
            </ScrollView>
          )}

          {/* 2단계: 선택 캐릭터 점괘 분석 연출 */}
          {phase === 'analyzing' && resultBundle && (
            <View style={styles.analyzingStage}>
              <Animated.View
                style={[
                  styles.auraRing,
                  {
                    borderColor: persona.theme.primary,
                    transform: [{ scale: pulseAnim }],
                  },
                ]}
              >
                <Image
                  source={persona.portraits.analyzing}
                  style={styles.analyzingPortrait}
                />
              </Animated.View>

              <View style={[styles.matchupPill, { borderColor: persona.theme.primary }]}>
                <Text style={[styles.matchupText, { color: persona.theme.primary }]}>
                  {resultBundle.packetA.pillars.day.ganjiKo}일주  ×  {resultBundle.packetB.pillars.day.ganjiKo}일주
                </Text>
              </View>

              <Text style={styles.analyzingTitle}>
                {persona.displayName} 궁합을 짚는 중...
              </Text>
              <Text style={styles.analyzingStepText}>
                “{analyzeLines[analyzeStep]}”
              </Text>
            </View>
          )}

          {/* 3단계: 드라마틱 결과 공개 */}
          {phase === 'result' && resultBundle && (
            <ScrollView
              style={{ width: '100%' }}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.scrollBody}
            >
              <Animated.View
                style={{
                  opacity: revealOpacity,
                  transform: [{ translateY: revealTranslate }],
                  gap: 10,
                }}
              >
                {/* 선택 캐릭터 직설/위로/아부 한마디 + 육성 */}
                <View style={[styles.verdictSpeechCard, { borderColor: persona.theme.primary }]}>
                  <Image
                    source={persona.portraits.highlight}
                    style={[styles.masterThumbLg, { borderColor: persona.theme.primary }]}
                  />
                  <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
                    <View style={styles.verdictTopRow}>
                      <Text style={[styles.masterName, { color: persona.theme.primary }]}>
                        {persona.shortName}의 궁합 한마디
                      </Text>
                      <TouchableOpacity
                        style={[styles.voiceBtn, speaking && styles.voiceBtnActive]}
                        onPress={() => void handleToggleVoice()}
                      >
                        <Text style={styles.voiceBtnText}>
                          {speaking ? '■ 멈추기' : '▶ 육성'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                    <Text style={styles.verdictQuote}>
                      “
                      {buildPersonaVerdictQuote(
                        persona.id,
                        resultBundle.compat.score,
                        resultBundle.packetA.pillars.day.ganjiKo,
                        resultBundle.packetB.pillars.day.ganjiKo
                      )}
                      ”
                    </Text>
                  </View>
                </View>

                {/* 궁합 점수 히어로 + 게이지 바 */}
                <View style={styles.scoreHero}>
                  <Text style={styles.peopleMetaLine}>
                    나({formatPersonMeta(resultBundle.packetA)}) × 상대({formatPersonMeta(resultBundle.packetB)})
                  </Text>
                  <View style={styles.pairRow}>
                    <Text style={styles.gradeTitle}>
                      {resultBundle.compat.gradeLabel}
                    </Text>
                    <View style={styles.scorePill}>
                      <Text style={styles.scorePillText}>
                        {resultBundle.compat.score}점
                      </Text>
                    </View>
                  </View>

                  <View style={styles.gaugeTrack}>
                    <Animated.View
                      style={[
                        styles.gaugeFill,
                        {
                          width: scoreBarAnim.interpolate({
                            inputRange: [0, 100],
                            outputRange: ['0%', '100%'],
                          }),
                        },
                      ]}
                    />
                  </View>

                  <Text style={styles.summaryLine}>
                    {resultBundle.compat.summaryLine}
                  </Text>
                </View>

                <View style={styles.sectionCard}>
                  <Text style={styles.secLabel}>성향 · 가치관 (일간 궁합)</Text>
                  <Text style={styles.secBody}>
                    {resultBundle.compat.stemRelationText.replace(/\*\*/g, '')}
                  </Text>
                </View>

                <View style={styles.sectionCard}>
                  <Text style={styles.secLabel}>속마음 · 생활 호흡 (일지 궁합)</Text>
                  <Text style={styles.secBody}>
                    {resultBundle.compat.branchRelationText.replace(/\*\*/g, '')}
                  </Text>
                </View>

                <View style={styles.sectionCard}>
                  <Text style={styles.secLabel}>오행 상호 보완</Text>
                  <Text style={styles.secBody}>
                    {resultBundle.compat.elementComplementText.replace(/\*\*/g, '')}
                  </Text>
                </View>

                <View style={styles.sectionCard}>
                  <Text style={styles.secLabel}>주의할 점 · {persona.shortName}의 조언</Text>
                  <Text style={styles.secBody}>
                    {resultBundle.compat.conflictWarningText}{' '}
                    {resultBundle.compat.adviceText.replace(/\*\*/g, '')}
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.retryBtn}
                  onPress={() => {
                    void stopHyunmukSpeech();
                    setSpeaking(false);
                    setPhase('input');
                  }}
                >
                  <Text style={styles.retryBtnText}>다른 사람과 다시 궁합 보기</Text>
                </TouchableOpacity>
              </Animated.View>
            </ScrollView>
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  overlayRoot: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
    elevation: 99,
  },
  backdrop: {
    flex: 1,
    width: '100%',
    backgroundColor: 'rgba(0,0,0,0.82)',
    paddingTop: 18,
    alignItems: 'center',
  },
  sheet: {
    flex: 1,
    width: '100%',
    maxWidth: 560,
    backgroundColor: '#0B0D16',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1.2,
    borderColor: '#D4AF37',
    padding: 16,
    gap: 12,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    color: '#F3CF7A',
    fontSize: 17,
    fontWeight: '900',
  },
  closeBtn: {
    backgroundColor: '#1B1F30',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  closeText: {
    color: '#E2E8F0',
    fontSize: 12.5,
    fontWeight: '700',
  },
  scrollBody: {
    width: '100%',
    gap: 12,
    paddingBottom: 28,
  },
  masterIntroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: '#14182B',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#31395A',
  },
  masterThumb: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.3,
    borderColor: '#D4AF37',
  },
  masterThumbLg: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 1.5,
    borderColor: '#D4AF37',
  },
  masterName: {
    color: '#F3CF7A',
    fontSize: 12.5,
    fontWeight: '800',
    marginBottom: 2,
  },
  masterIntroText: {
    color: '#E2E8F0',
    fontSize: 13,
    lineHeight: 19,
  },
  pickerCard: {
    width: '100%',
    minWidth: 0,
    backgroundColor: '#121524',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#252B42',
    gap: 9,
  },
  pickerLabel: {
    color: '#F3CF7A',
    fontSize: 12.5,
    fontWeight: '800',
  },
  partnerHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modeToggle: {
    flexDirection: 'row',
    backgroundColor: '#1A1F33',
    borderRadius: 8,
    padding: 2,
    gap: 2,
  },
  modeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  modeBtnActive: {
    backgroundColor: '#D4AF37',
  },
  modeBtnText: {
    color: '#94A3B8',
    fontSize: 11.5,
    fontWeight: '700',
  },
  modeBtnTextActive: {
    color: '#090A10',
    fontWeight: '900',
  },
  chipRow: {
    gap: 7,
    paddingRight: 8,
  },
  personChip: {
    backgroundColor: '#181C2E',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: '#2D344E',
  },
  personChipActive: {
    backgroundColor: '#2A2210',
    borderColor: '#D4AF37',
  },
  personChipText: {
    color: '#CBD5E1',
    fontSize: 12,
    fontWeight: '700',
  },
  personChipTextActive: {
    color: '#F3CF7A',
    fontWeight: '800',
  },
  manualHint: {
    color: '#94A3B8',
    fontSize: 11.5,
  },
  manualRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dateInput: {
    flex: 1,
    minWidth: 0,
    backgroundColor: '#191E31',
    borderWidth: 1,
    borderColor: '#313958',
    borderRadius: 9,
    paddingHorizontal: 8,
    paddingVertical: 10,
    color: '#F8FAFC',
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  genderBtn: {
    backgroundColor: '#191E31',
    borderWidth: 1,
    borderColor: '#313958',
    borderRadius: 9,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  genderBtnActive: {
    backgroundColor: '#2A2210',
    borderColor: '#D4AF37',
  },
  genderBtnText: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '800',
  },
  errText: {
    color: '#FB7185',
    fontSize: 12,
    fontWeight: '700',
  },
  runBtn: {
    backgroundColor: '#D4AF37',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  runBtnText: {
    color: '#090A10',
    fontSize: 15,
    fontWeight: '900',
  },
  analyzingStage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  auraRing: {
    width: 152,
    height: 152,
    borderRadius: 76,
    borderWidth: 2.5,
    borderColor: '#D4AF37',
    padding: 5,
    backgroundColor: 'rgba(212, 175, 55, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  analyzingPortrait: {
    width: 138,
    height: 138,
    borderRadius: 69,
  },
  matchupPill: {
    backgroundColor: '#1A1F33',
    borderWidth: 1,
    borderColor: '#D4AF37',
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  matchupText: {
    color: '#F3CF7A',
    fontSize: 14,
    fontWeight: '900',
  },
  analyzingTitle: {
    color: '#F8FAFC',
    fontSize: 16,
    fontWeight: '800',
  },
  analyzingStepText: {
    color: '#CBD5E1',
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
  },
  verdictSpeechCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    backgroundColor: '#191426',
    borderRadius: 14,
    padding: 13,
    borderWidth: 1,
    borderColor: '#D4AF37',
  },
  verdictTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  verdictQuote: {
    color: '#F8FAFC',
    fontSize: 13.5,
    fontWeight: '700',
    lineHeight: 20,
  },
  voiceBtn: {
    backgroundColor: '#242B47',
    borderWidth: 1,
    borderColor: '#3E4870',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  voiceBtnActive: {
    backgroundColor: '#3B1926',
    borderColor: '#E11D48',
  },
  voiceBtnText: {
    color: '#E2E8F0',
    fontSize: 11,
    fontWeight: '700',
  },
  scoreHero: {
    width: '100%',
    minWidth: 0,
    backgroundColor: '#161A2B',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#343D5E',
    gap: 8,
  },
  peopleMetaLine: {
    color: '#94A3B8',
    fontSize: 11.5,
    fontWeight: '700',
  },
  pairRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  gradeTitle: {
    flex: 1,
    color: '#F8FAFC',
    fontSize: 16,
    fontWeight: '900',
  },
  scorePill: {
    backgroundColor: '#D4AF37',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  scorePillText: {
    color: '#090A10',
    fontSize: 14,
    fontWeight: '900',
  },
  gaugeTrack: {
    width: '100%',
    height: 9,
    borderRadius: 999,
    backgroundColor: '#232942',
    overflow: 'hidden',
  },
  gaugeFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#D4AF37',
  },
  summaryLine: {
    color: '#E2E8F0',
    fontSize: 13.5,
    lineHeight: 20,
  },
  sectionCard: {
    width: '100%',
    minWidth: 0,
    backgroundColor: '#121524',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#252B42',
    gap: 5,
  },
  secLabel: {
    color: '#F3CF7A',
    fontSize: 12.5,
    fontWeight: '800',
  },
  secBody: {
    color: '#E2E8F0',
    fontSize: 13.5,
    lineHeight: 20.5,
  },
  retryBtn: {
    backgroundColor: '#1C2238',
    borderWidth: 1,
    borderColor: '#D4AF37',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 4,
  },
  retryBtnText: {
    color: '#F3CF7A',
    fontSize: 14,
    fontWeight: '800',
  },
});
