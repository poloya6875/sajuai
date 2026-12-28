import React, { useEffect, useMemo, useState } from 'react';
import {
  Animated,
  BackHandler,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  calculatePrecisionSaju,
  SajuAnalysisPacket,
} from '../engine/sajuEngine';
import { computeDailyFortune } from '../engine/dailyFortuneEngine';
import {
  DailyAlarmSetting,
  disableDailyFortuneAlarm,
  formatAlarmTimeKo,
  scheduleDailyFortuneAlarm,
} from '../services/dailyNotificationService';
import { SavedSajuSlot } from '../services/recentSajuStorage';
import {
  speakHyunmukLine,
  stopHyunmukSpeech,
} from '../services/voiceService';
import { PersonaId } from '../personas/personaTypes';
import { getPersonaConfig } from '../personas/personaRegistry';

const PERSONA_DAILY_COPY: Record<
  PersonaId,
  { pickTarget: string; empty: string; alarmOff: string }
> = {
  hyunmuk: {
    pickTarget: '누구의 오늘 일진을 짚어 주랴?',
    empty: '먼저 생년월일시를 대고 사주부터 뽑아 오거라. 그래야 네 팔자에 맞춘 오늘의 일진을 짚어 줄 수 있다.',
    alarmOff: '좋다, 오늘의 운세 알림은 껐다.',
  },
  seonnyeo: {
    pickTarget: '누구의 오늘 하루를 살펴드릴까요?',
    empty: '먼저 생년월일시를 들려주셔요. 사주를 살펴본 뒤, 당신께 꼭 맞춘 오늘의 일진 운세를 다정히 전해 드릴게요.',
    alarmOff: '오늘의 운세 알림을 잠시 꺼 두었어요. 언제든 다시 찾아 주셔요.',
  },
  dongja: {
    pickTarget: '누구 오늘 운세 봐줄까?',
    empty: '먼저 생년월일시 알려 줘! 그럼 일랑이가 방울 흔들어서 오늘 운세 딱 맞춰 봐줄게~',
    alarmOff: '알림 껐어! 보고 싶으면 언제든 다시 불러 줘~',
  },
};

interface Props {
  visible: boolean;
  personaId?: PersonaId;
  packet: SajuAnalysisPacket | null;
  recentSlots: SavedSajuSlot[];
  alarmSetting: DailyAlarmSetting;
  onUpdateAlarm: (next: DailyAlarmSetting) => void;
  onClose: () => void;
}

export const DailyFortuneModal: React.FC<Props> = ({
  visible,
  personaId = 'hyunmuk',
  packet,
  recentSlots,
  alarmSetting,
  onUpdateAlarm,
  onClose,
}) => {
  const persona = getPersonaConfig(personaId);
  const copy = PERSONA_DAILY_COPY[persona.id];
  const [selectedId, setSelectedId] = useState<string>(
    packet ? '__current__' : recentSlots[0]?.id ?? '__current__'
  );
  const [pickHour, setPickHour] = useState<number>(alarmSetting.hour);
  const [pickMinute, setPickMinute] = useState<number>(alarmSetting.minute);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState<boolean>(false);
  const [speaking, setSpeaking] = useState<boolean>(false);

  const [fadeAnim] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      void stopHyunmukSpeech();
      setSpeaking(false);
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [visible, onClose]);

  const { activePacket, activeOwnerLabel } = useMemo(() => {
    if (selectedId === '__current__' && packet) {
      const g = packet.input.gender === 'male' ? '남' : '여';
      return {
        activePacket: packet,
        activeOwnerLabel: `${packet.input.year}.${String(packet.input.month).padStart(2, '0')}.${String(packet.input.day).padStart(2, '0')} ${g} · ${packet.pillars.day.ganjiKo}(${packet.pillars.day.ganjiHanja})일주`,
      };
    }
    const found =
      recentSlots.find((s) => s.id === selectedId) ?? recentSlots[0] ?? null;
    if (found) {
      try {
        const calc = calculatePrecisionSaju(found.input);
        const g = found.input.gender === 'male' ? '남' : '여';
        return {
          activePacket: calc,
          activeOwnerLabel: `${found.input.year}.${String(found.input.month).padStart(2, '0')}.${String(found.input.day).padStart(2, '0')} ${g} · ${calc.pillars.day.ganjiKo}(${calc.pillars.day.ganjiHanja})일주`,
        };
      } catch {
        // fallback below
      }
    }
    if (packet) {
      const g = packet.input.gender === 'male' ? '남' : '여';
      return {
        activePacket: packet,
        activeOwnerLabel: `${packet.input.year}.${String(packet.input.month).padStart(2, '0')}.${String(packet.input.day).padStart(2, '0')} ${g} · ${packet.pillars.day.ganjiKo}(${packet.pillars.day.ganjiHanja})일주`,
      };
    }
    return { activePacket: null, activeOwnerLabel: '' };
  }, [packet, recentSlots, selectedId]);

  const report = useMemo(
    () => (activePacket ? computeDailyFortune(activePacket, new Date(), personaId) : null),
    [activePacket, personaId]
  );

  const iljuLabel = activePacket
    ? `${activePacket.pillars.day.ganjiKo}(${activePacket.pillars.day.ganjiHanja})일주`
    : undefined;

  const handleSelectTarget = (id: string) => {
    if (id === selectedId) return;
    setSelectedId(id);
    fadeAnim.setValue(0.35);
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 240,
      useNativeDriver: true,
    }).start();
  };

  const handleToggleVoice = async () => {
    if (speaking) {
      await stopHyunmukSpeech();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    await speakHyunmukLine('오늘의 일진 운세', {
      clipId: 'daily_fortune',
      personaId: persona.id,
      onDone: () => setSpeaking(false),
    });
  };

  const handleSaveTime = async (h: number, m: number) => {
    setSaving(true);
    setPickHour(h);
    setPickMinute(m);
    const res = await scheduleDailyFortuneAlarm(h, m, iljuLabel);
    setSaving(false);
    onUpdateAlarm(res.setting);
    // 성공 안내는 캐릭터 말투로, 실패(권한 거부·오류) 안내는 서비스 원문 유지
    setStatusMsg(res.ok ? persona.copy.alarmConfirmLine(formatAlarmTimeKo(h, m)) : res.message);
  };

  const handleTurnOff = async () => {
    setSaving(true);
    const next = await disableDailyFortuneAlarm();
    setSaving(false);
    onUpdateAlarm(next);
    setStatusMsg(copy.alarmOff);
  };

  const handleClose = () => {
    void stopHyunmukSpeech();
    setSpeaking(false);
    onClose();
  };

  if (!visible) return null;

  return (
    <View style={styles.overlayRoot}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>오늘의 운세</Text>
            <TouchableOpacity style={styles.closeBtn} onPress={handleClose}>
              <Text style={styles.closeText}>닫기</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={{ width: '100%' }}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollBody}
          >
            {/* 저장된 사주 목록에서 대상 선택 */}
            {(packet || recentSlots.length > 0) && (
              <View style={styles.targetBox}>
                <Text style={styles.targetLabel}>{copy.pickTarget}</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.chipRow}
                >
                  {packet && (
                    <TouchableOpacity
                      style={[
                        styles.targetChip,
                        selectedId === '__current__' && styles.targetChipActive,
                      ]}
                      onPress={() => handleSelectTarget('__current__')}
                    >
                      <Text
                        style={[
                          styles.targetChipText,
                          selectedId === '__current__' && styles.targetChipTextActive,
                        ]}
                      >
                        현재 사주 ({packet.pillars.day.ganjiKo})
                      </Text>
                    </TouchableOpacity>
                  )}
                  {recentSlots.map((slot) => {
                    const active = selectedId === slot.id;
                    const g = slot.input.gender === 'male' ? '남' : '여';
                    const shortDate = `${String(slot.input.year).slice(-2)}.${String(slot.input.month).padStart(2, '0')}.${String(slot.input.day).padStart(2, '0')}`;
                    return (
                      <TouchableOpacity
                        key={slot.id}
                        style={[styles.targetChip, active && styles.targetChipActive]}
                        onPress={() => handleSelectTarget(slot.id)}
                      >
                        <Text
                          style={[
                            styles.targetChipText,
                            active && styles.targetChipTextActive,
                          ]}
                        >
                          {slot.ganjiBadge.split('·')[0].trim()} · {shortDate} {g}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            )}

            {report ? (
              <Animated.View style={{ opacity: fadeAnim, gap: 10 }}>
                <View style={styles.heroCard}>
                  <View style={styles.ownerRow}>
                    <Image
                      source={persona.portraits.highlight}
                      style={[styles.masterThumb, { borderColor: persona.theme.primary }]}
                    />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={[styles.ownerBadge, { color: persona.theme.primary }]} numberOfLines={1}>
                        {persona.shortName} · {activeOwnerLabel}
                      </Text>
                      <Text style={styles.dateText}>
                        {report.dateLabel} · {report.todayGanjiKo}({report.todayGanjiHanja})일
                      </Text>
                    </View>
                    <View style={styles.scoreBadge}>
                      <Text style={styles.scoreText}>{report.score}점</Text>
                    </View>
                  </View>

                  <Text style={styles.headline}>{report.headline}</Text>

                  <TouchableOpacity
                    style={[styles.voiceBtn, speaking && styles.voiceBtnActive]}
                    onPress={() => void handleToggleVoice()}
                  >
                    <Text style={styles.voiceBtnText}>
                      {speaking
                        ? `■ ${persona.shortName} 육성 멈추기`
                        : `▶ ${persona.shortName} 육성 듣기`}
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.sectionCard}>
                  <Text style={styles.secLabel}>총운</Text>
                  <Text style={styles.secBody}>{report.overallText}</Text>
                </View>

                <View style={styles.sectionCard}>
                  <Text style={styles.secLabel}>재물 · 일</Text>
                  <Text style={styles.secBody}>{report.wealthWorkText}</Text>
                </View>

                <View style={styles.sectionCard}>
                  <Text style={styles.secLabel}>사람 · 연애</Text>
                  <Text style={styles.secBody}>{report.lovePeopleText}</Text>
                </View>

                <View style={styles.sectionCard}>
                  <Text style={styles.secLabel}>오늘 피할 것</Text>
                  <Text style={styles.secBody}>{report.cautionText}</Text>
                </View>

                <View style={styles.sectionCard}>
                  <Text style={styles.secLabel}>
                    이달의 월운 ({report.monthGanjiKo}월)
                  </Text>
                  <Text style={styles.secBody}>{report.monthlyNote}</Text>
                </View>

                <View style={styles.luckyRow}>
                  <View style={styles.luckyBox}>
                    <Text style={styles.luckyKey}>행운 색</Text>
                    <Text style={styles.luckyVal}>{report.luckyColor}</Text>
                  </View>
                  <View style={styles.luckyBox}>
                    <Text style={styles.luckyKey}>좋은 방향</Text>
                    <Text style={styles.luckyVal}>{report.luckyDirection}</Text>
                  </View>
                  <View style={styles.luckyBox}>
                    <Text style={styles.luckyKey}>행운 숫자</Text>
                    <Text style={styles.luckyVal}>{report.luckyNumber}</Text>
                  </View>
                </View>
              </Animated.View>
            ) : (
              <View style={styles.sectionCard}>
                <Text style={styles.secBody}>
                  {copy.empty}
                </Text>
              </View>
            )}

            {/* 매일 운세 알림 시간 설정 */}
            <View style={styles.alarmCard}>
              <View style={styles.alarmHeaderRow}>
                <Text style={styles.alarmTitle}>매일 운세 알림</Text>
                <Text style={styles.alarmStatus}>
                  {alarmSetting.enabled
                    ? `${formatAlarmTimeKo(alarmSetting.hour, alarmSetting.minute)} 켜짐`
                    : '꺼짐'}
                </Text>
              </View>

              <View style={styles.presetRow}>
                {[
                  { label: '07:30', h: 7, m: 30 },
                  { label: '08:00', h: 8, m: 0 },
                  { label: '09:00', h: 9, m: 0 },
                ].map((p) => (
                  <TouchableOpacity
                    key={p.label}
                    style={[
                      styles.presetBtn,
                      alarmSetting.enabled &&
                        alarmSetting.hour === p.h &&
                        alarmSetting.minute === p.m &&
                        styles.presetBtnActive,
                    ]}
                    disabled={saving}
                    onPress={() => void handleSaveTime(p.h, p.m)}
                  >
                    <Text style={styles.presetBtnText}>{p.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.stepperRow}>
                <View style={styles.stepperCol}>
                  <Text style={styles.stepperLabel}>시</Text>
                  <View style={styles.stepperControls}>
                    <TouchableOpacity
                      style={styles.stepBtn}
                      onPress={() => setPickHour((h) => (h + 23) % 24)}
                    >
                      <Text style={styles.stepBtnText}>-</Text>
                    </TouchableOpacity>
                    <Text style={styles.stepVal}>
                      {String(pickHour).padStart(2, '0')}
                    </Text>
                    <TouchableOpacity
                      style={styles.stepBtn}
                      onPress={() => setPickHour((h) => (h + 1) % 24)}
                    >
                      <Text style={styles.stepBtnText}>+</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <Text style={styles.colon}>:</Text>

                <View style={styles.stepperCol}>
                  <Text style={styles.stepperLabel}>분</Text>
                  <View style={styles.stepperControls}>
                    <TouchableOpacity
                      style={styles.stepBtn}
                      onPress={() => setPickMinute((m) => (m + 55) % 60)}
                    >
                      <Text style={styles.stepBtnText}>-</Text>
                    </TouchableOpacity>
                    <Text style={styles.stepVal}>
                      {String(pickMinute).padStart(2, '0')}
                    </Text>
                    <TouchableOpacity
                      style={styles.stepBtn}
                      onPress={() => setPickMinute((m) => (m + 5) % 60)}
                    >
                      <Text style={styles.stepBtnText}>+</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              <View style={styles.alarmBtnRow}>
                <TouchableOpacity
                  style={styles.saveAlarmBtn}
                  disabled={saving}
                  onPress={() => void handleSaveTime(pickHour, pickMinute)}
                >
                  <Text style={styles.saveAlarmBtnText}>
                    {saving
                      ? '저장 중...'
                      : `${formatAlarmTimeKo(pickHour, pickMinute)} 알림 설정`}
                  </Text>
                </TouchableOpacity>

                {alarmSetting.enabled && (
                  <TouchableOpacity
                    style={styles.offAlarmBtn}
                    disabled={saving}
                    onPress={() => void handleTurnOff()}
                  >
                    <Text style={styles.offAlarmBtnText}>끄기</Text>
                  </TouchableOpacity>
                )}
              </View>

              {statusMsg && <Text style={styles.statusMsg}>{statusMsg}</Text>}
            </View>
          </ScrollView>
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
    gap: 10,
    paddingBottom: 24,
  },
  targetBox: {
    width: '100%',
    minWidth: 0,
    backgroundColor: '#121524',
    borderRadius: 12,
    padding: 11,
    borderWidth: 1,
    borderColor: '#252B42',
    gap: 8,
  },
  targetLabel: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '700',
  },
  chipRow: {
    gap: 7,
    paddingRight: 8,
  },
  targetChip: {
    backgroundColor: '#181C2E',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: '#2D344E',
  },
  targetChipActive: {
    backgroundColor: '#2A2210',
    borderColor: '#D4AF37',
  },
  targetChipText: {
    color: '#CBD5E1',
    fontSize: 12,
    fontWeight: '700',
  },
  targetChipTextActive: {
    color: '#F3CF7A',
    fontWeight: '800',
  },
  heroCard: {
    width: '100%',
    minWidth: 0,
    backgroundColor: '#161A2B',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#D4AF37',
    gap: 10,
  },
  ownerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  masterThumb: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1.2,
    borderColor: '#D4AF37',
  },
  ownerBadge: {
    color: '#F3CF7A',
    fontSize: 12.5,
    fontWeight: '800',
  },
  dateText: {
    color: '#94A3B8',
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 2,
  },
  scoreBadge: {
    backgroundColor: '#D4AF37',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 4,
  },
  scoreText: {
    color: '#090A10',
    fontSize: 13,
    fontWeight: '900',
  },
  headline: {
    color: '#F8FAFC',
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 22,
  },
  voiceBtn: {
    alignSelf: 'flex-start',
    backgroundColor: '#1F253D',
    borderWidth: 1,
    borderColor: '#3B456B',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  voiceBtnActive: {
    backgroundColor: '#3B1926',
    borderColor: '#E11D48',
  },
  voiceBtnText: {
    color: '#E2E8F0',
    fontSize: 11.5,
    fontWeight: '700',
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
  luckyRow: {
    flexDirection: 'row',
    gap: 8,
  },
  luckyBox: {
    flex: 1,
    backgroundColor: '#121524',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: '#252B42',
    alignItems: 'center',
    gap: 4,
  },
  luckyKey: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '700',
  },
  luckyVal: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
  },
  alarmCard: {
    width: '100%',
    minWidth: 0,
    backgroundColor: '#141829',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#323A58',
    gap: 10,
    marginTop: 4,
  },
  alarmHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  alarmTitle: {
    color: '#F8FAFC',
    fontSize: 14,
    fontWeight: '800',
  },
  alarmStatus: {
    color: '#F3CF7A',
    fontSize: 12,
    fontWeight: '700',
  },
  presetRow: {
    flexDirection: 'row',
    gap: 8,
  },
  presetBtn: {
    flex: 1,
    backgroundColor: '#1C2237',
    borderRadius: 9,
    paddingVertical: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2E3652',
  },
  presetBtnActive: {
    backgroundColor: '#2E2612',
    borderColor: '#D4AF37',
  },
  presetBtnText: {
    color: '#E2E8F0',
    fontSize: 13,
    fontWeight: '700',
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    paddingVertical: 4,
  },
  stepperCol: {
    alignItems: 'center',
    gap: 4,
  },
  stepperLabel: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '700',
  },
  stepperControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: '#1F253D',
    borderWidth: 1,
    borderColor: '#353F60',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnText: {
    color: '#F8FAFC',
    fontSize: 18,
    fontWeight: '800',
  },
  stepVal: {
    color: '#F3CF7A',
    fontSize: 20,
    fontWeight: '900',
    minWidth: 32,
    textAlign: 'center',
  },
  colon: {
    color: '#94A3B8',
    fontSize: 20,
    fontWeight: '900',
    marginTop: 14,
  },
  alarmBtnRow: {
    flexDirection: 'row',
    gap: 8,
  },
  saveAlarmBtn: {
    flex: 1,
    backgroundColor: '#D4AF37',
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  saveAlarmBtnText: {
    color: '#090A10',
    fontSize: 13.5,
    fontWeight: '900',
  },
  offAlarmBtn: {
    backgroundColor: '#252B42',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 11,
    alignItems: 'center',
  },
  offAlarmBtnText: {
    color: '#CBD5E1',
    fontSize: 13,
    fontWeight: '700',
  },
  statusMsg: {
    color: '#F3CF7A',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
});
