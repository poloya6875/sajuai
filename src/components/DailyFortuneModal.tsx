import React, { useMemo, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { SajuAnalysisPacket } from '../engine/sajuEngine';
import { computeDailyFortune } from '../engine/dailyFortuneEngine';
import {
  DailyAlarmSetting,
  disableDailyFortuneAlarm,
  formatAlarmTimeKo,
  scheduleDailyFortuneAlarm,
} from '../services/dailyNotificationService';

interface Props {
  visible: boolean;
  packet: SajuAnalysisPacket | null;
  alarmSetting: DailyAlarmSetting;
  onUpdateAlarm: (next: DailyAlarmSetting) => void;
  onClose: () => void;
}

export const DailyFortuneModal: React.FC<Props> = ({
  visible,
  packet,
  alarmSetting,
  onUpdateAlarm,
  onClose,
}) => {
  const [pickHour, setPickHour] = useState<number>(alarmSetting.hour);
  const [pickMinute, setPickMinute] = useState<number>(alarmSetting.minute);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState<boolean>(false);

  const report = useMemo(
    () => (packet ? computeDailyFortune(packet) : null),
    [packet]
  );

  const iljuLabel = packet
    ? `${packet.pillars.day.ganjiKo}(${packet.pillars.day.ganjiHanja})일주`
    : undefined;

  const handleSaveTime = async (h: number, m: number) => {
    setSaving(true);
    setPickHour(h);
    setPickMinute(m);
    const res = await scheduleDailyFortuneAlarm(h, m, iljuLabel);
    setSaving(false);
    onUpdateAlarm(res.setting);
    setStatusMsg(res.message);
  };

  const handleTurnOff = async () => {
    setSaving(true);
    const next = await disableDailyFortuneAlarm();
    setSaving(false);
    onUpdateAlarm(next);
    setStatusMsg('오늘의 운세 알림을 껐습니다.');
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>오늘의 운세</Text>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Text style={styles.closeText}>닫기</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={{ width: '100%' }}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollBody}
          >
            {report ? (
              <>
                <View style={styles.heroCard}>
                  <View style={styles.dateRow}>
                    <Text style={styles.dateText}>
                      {report.dateLabel} · {report.todayGanjiKo}({report.todayGanjiHanja})일
                    </Text>
                    <View style={styles.scoreBadge}>
                      <Text style={styles.scoreText}>{report.score}점</Text>
                    </View>
                  </View>
                  <Text style={styles.headline}>{report.headline}</Text>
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
              </>
            ) : (
              <View style={styles.sectionCard}>
                <Text style={styles.secBody}>
                  먼저 생년월일시를 입력해 사주를 확인하면 내 사주에 맞춘 오늘의 일진 운세를 볼 수 있습니다.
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
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    width: '100%',
    backgroundColor: 'rgba(0,0,0,0.78)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  sheet: {
    width: '100%',
    maxWidth: 560,
    maxHeight: '90%',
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
    paddingBottom: 20,
  },
  heroCard: {
    width: '100%',
    minWidth: 0,
    backgroundColor: '#161A2B',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#D4AF37',
    gap: 8,
  },
  dateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  dateText: {
    flex: 1,
    color: '#CBD5E1',
    fontSize: 12.5,
    fontWeight: '700',
  },
  scoreBadge: {
    backgroundColor: '#D4AF37',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  scoreText: {
    color: '#090A10',
    fontSize: 12.5,
    fontWeight: '900',
  },
  headline: {
    color: '#F8FAFC',
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 22,
  },
  sectionCard: {
    width: '100%',
    minWidth: 0,
    backgroundColor: '#121524',
    borderRadius: 12,
    padding: 13,
    borderWidth: 1,
    borderColor: '#252A40',
    gap: 5,
  },
  secLabel: {
    color: '#F3CF7A',
    fontSize: 13,
    fontWeight: '800',
  },
  secBody: {
    color: '#E2E8F0',
    fontSize: 13.5,
    lineHeight: 20,
  },
  luckyRow: {
    flexDirection: 'row',
    gap: 8,
  },
  luckyBox: {
    flex: 1,
    backgroundColor: '#121524',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#252A40',
    alignItems: 'center',
    gap: 3,
  },
  luckyKey: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '700',
  },
  luckyVal: {
    color: '#F3CF7A',
    fontSize: 12.5,
    fontWeight: '800',
    textAlign: 'center',
  },
  alarmCard: {
    backgroundColor: '#141728',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#333B59',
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
    backgroundColor: '#1C2036',
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2E3554',
  },
  presetBtnActive: {
    borderColor: '#D4AF37',
    backgroundColor: '#292212',
  },
  presetBtnText: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '800',
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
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
    gap: 8,
  },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#1E243B',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#374166',
  },
  stepBtnText: {
    color: '#F8FAFC',
    fontSize: 16,
    fontWeight: '900',
  },
  stepVal: {
    color: '#F3CF7A',
    fontSize: 18,
    fontWeight: '900',
    minWidth: 28,
    textAlign: 'center',
  },
  colon: {
    color: '#94A3B8',
    fontSize: 20,
    fontWeight: '900',
    marginTop: 16,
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
    backgroundColor: '#231722',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#6B2A3E',
  },
  offAlarmBtnText: {
    color: '#FDA4AF',
    fontSize: 13,
    fontWeight: '800',
  },
  statusMsg: {
    color: '#93C5FD',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
});
