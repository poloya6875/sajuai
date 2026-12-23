import React, { useMemo, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  StyleSheet,
} from 'react-native';
import {
  BirthInput,
  calculatePrecisionSaju,
  Gender,
  SajuAnalysisPacket,
} from '../engine/sajuEngine';
import { computeSajuCompatibility } from '../engine/compatibilityEngine';
import { DEMO_PRESET_SLOTS, SavedSajuSlot } from '../services/recentSajuStorage';

interface Props {
  visible: boolean;
  currentPacket: SajuAnalysisPacket | null;
  recentSlots: SavedSajuSlot[];
  onClose: () => void;
}

export const CompatibilityModal: React.FC<Props> = ({
  visible,
  currentPacket,
  recentSlots,
  onClose,
}) => {
  const availableSlots = recentSlots.length > 0 ? recentSlots : DEMO_PRESET_SLOTS;
  const [slotAId, setSlotAId] = useState<string>(availableSlots[0]?.id ?? '');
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

  const packetA = useMemo(() => {
    if (currentPacket && slotAId === '__current__') return currentPacket;
    const found = availableSlots.find((s) => s.id === slotAId) ?? availableSlots[0];
    if (!found) return currentPacket;
    try {
      return calculatePrecisionSaju(found.input);
    } catch {
      return currentPacket;
    }
  }, [availableSlots, currentPacket, slotAId]);

  const packetB = useMemo(() => {
    if (partnerMode === 'slot') {
      const found = availableSlots.find((s) => s.id === slotBId) ?? availableSlots[1] ?? availableSlots[0];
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
    if (!y || y < 1920 || y > 2026 || !m || m < 1 || m > 12 || !d || d < 1 || d > 31) {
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
  }, [availableSlots, dayStr, genderB, monthStr, partnerMode, slotBId, yearStr]);

  const compat = useMemo(() => {
    if (!packetA || !packetB) return null;
    return computeSajuCompatibility(packetA, packetB);
  }, [packetA, packetB]);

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
            <Text style={styles.headerTitle}>궁합 보기</Text>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Text style={styles.closeText}>닫기</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={{ width: '100%' }}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollBody}
            keyboardShouldPersistTaps="handled"
          >
            {/* 기준 사람 A 선택 */}
            <View style={styles.pickerCard}>
              <Text style={styles.pickerLabel}>나 (기준 사주)</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                {currentPacket && (
                  <TouchableOpacity
                    style={[
                      styles.personChip,
                      slotAId === '__current__' && styles.personChipActive,
                    ]}
                    onPress={() => setSlotAId('__current__')}
                  >
                    <Text style={styles.personChipText}>
                      현재 사주 ({currentPacket.pillars.day.ganjiKo})
                    </Text>
                  </TouchableOpacity>
                )}
                {availableSlots.map((s) => (
                  <TouchableOpacity
                    key={`a-${s.id}`}
                    style={[
                      styles.personChip,
                      slotAId === s.id && styles.personChipActive,
                    ]}
                    onPress={() => setSlotAId(s.id)}
                  >
                    <Text style={styles.personChipText}>
                      {s.ganjiBadge.split('·')[0].trim()} ({s.birthSummary.slice(0, 10)})
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* 상대방 B 선택 (저장된 사주 or 빠른 생년월일 입력) */}
            <View style={styles.pickerCard}>
              <View style={styles.partnerHeaderRow}>
                <Text style={styles.pickerLabel}>상대방</Text>
                <View style={styles.modeToggle}>
                  <TouchableOpacity
                    style={[styles.modeBtn, partnerMode === 'slot' && styles.modeBtnActive]}
                    onPress={() => setPartnerMode('slot')}
                  >
                    <Text style={styles.modeBtnText}>저장 목록</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.modeBtn, partnerMode === 'manual' && styles.modeBtnActive]}
                    onPress={() => setPartnerMode('manual')}
                  >
                    <Text style={styles.modeBtnText}>직접 입력</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {partnerMode === 'slot' ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                  {availableSlots.map((s) => (
                    <TouchableOpacity
                      key={`b-${s.id}`}
                      style={[
                        styles.personChip,
                        slotBId === s.id && styles.personChipActive,
                      ]}
                      onPress={() => setSlotBId(s.id)}
                    >
                      <Text style={styles.personChipText}>
                        {s.ganjiBadge.split('·')[0].trim()} ({s.birthSummary.slice(0, 10)})
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              ) : (
                <View style={styles.manualRow}>
                  <TextInput
                    style={[styles.dateInput, { flex: 1.4 }]}
                    value={yearStr}
                    onChangeText={(v) => {
                      setYearStr(v.replace(/[^0-9]/g, '').slice(0, 4));
                      setManualErr(null);
                    }}
                    keyboardType="number-pad"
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
                    placeholder="일"
                    placeholderTextColor="#64748B"
                  />
                  <TouchableOpacity
                    style={[styles.genderBtn, genderB === 'male' && styles.genderBtnActive]}
                    onPress={() => setGenderB('male')}
                  >
                    <Text style={styles.genderBtnText}>남</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.genderBtn, genderB === 'female' && styles.genderBtnActive]}
                    onPress={() => setGenderB('female')}
                  >
                    <Text style={styles.genderBtnText}>여</Text>
                  </TouchableOpacity>
                </View>
              )}
              {manualErr && <Text style={styles.errText}>{manualErr}</Text>}
            </View>

            {/* 궁합 결과 카드 */}
            {compat && packetA && packetB ? (
              <>
                <View style={styles.scoreHero}>
                  <View style={styles.pairRow}>
                    <Text style={styles.pairBadge}>
                      {packetA.pillars.day.ganjiKo}일주 × {packetB.pillars.day.ganjiKo}일주
                    </Text>
                    <View style={styles.scorePill}>
                      <Text style={styles.scorePillText}>{compat.score}점</Text>
                    </View>
                  </View>
                  <Text style={styles.gradeTitle}>{compat.gradeLabel}</Text>
                  <Text style={styles.summaryLine}>{compat.summaryLine}</Text>
                </View>

                <View style={styles.sectionCard}>
                  <Text style={styles.secLabel}>성향 · 가치관 (일간 궁합)</Text>
                  <Text style={styles.secBody}>{compat.stemRelationText.replace(/\*\*/g, '')}</Text>
                </View>

                <View style={styles.sectionCard}>
                  <Text style={styles.secLabel}>속마음 · 생활 호흡 (일지 궁합)</Text>
                  <Text style={styles.secBody}>{compat.branchRelationText.replace(/\*\*/g, '')}</Text>
                </View>

                <View style={styles.sectionCard}>
                  <Text style={styles.secLabel}>오행 상호 보완</Text>
                  <Text style={styles.secBody}>{compat.elementComplementText.replace(/\*\*/g, '')}</Text>
                </View>

                <View style={styles.sectionCard}>
                  <Text style={styles.secLabel}>주의할 점 · 조언</Text>
                  <Text style={styles.secBody}>
                    {compat.conflictWarningText} {compat.adviceText.replace(/\*\*/g, '')}
                  </Text>
                </View>
              </>
            ) : (
              <View style={styles.sectionCard}>
                <Text style={styles.secBody}>
                  상대방 생년월일(양력)을 정확히 입력하면 즉시 두 사람의 궁합을 계산합니다.
                </Text>
              </View>
            )}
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
  pickerCard: {
    width: '100%',
    minWidth: 0,
    backgroundColor: '#121524',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#252A40',
    gap: 8,
  },
  pickerLabel: {
    color: '#CBD5E1',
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
    gap: 6,
  },
  modeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#1B2036',
  },
  modeBtnActive: {
    backgroundColor: '#D4AF37',
  },
  modeBtnText: {
    color: '#E2E8F0',
    fontSize: 11.5,
    fontWeight: '800',
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
  },
  personChip: {
    backgroundColor: '#1B2036',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2F3758',
  },
  personChipActive: {
    borderColor: '#D4AF37',
    backgroundColor: '#2B2212',
  },
  personChipText: {
    color: '#F8FAFC',
    fontSize: 12,
    fontWeight: '700',
  },
  manualRow: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  dateInput: {
    flex: 1,
    backgroundColor: '#1B2036',
    color: '#F8FAFC',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13.5,
    fontWeight: '700',
    textAlign: 'center',
    borderWidth: 1,
    borderColor: '#2F3758',
  },
  genderBtn: {
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#1B2036',
    borderWidth: 1,
    borderColor: '#2F3758',
  },
  genderBtnActive: {
    borderColor: '#D4AF37',
    backgroundColor: '#2B2212',
  },
  genderBtnText: {
    color: '#F8FAFC',
    fontSize: 12.5,
    fontWeight: '800',
  },
  errText: {
    color: '#FDA4AF',
    fontSize: 12,
  },
  scoreHero: {
    width: '100%',
    minWidth: 0,
    backgroundColor: '#161A2B',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#D4AF37',
    gap: 6,
  },
  pairRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  pairBadge: {
    flex: 1,
    color: '#F3CF7A',
    fontSize: 13,
    fontWeight: '800',
  },
  scorePill: {
    backgroundColor: '#D4AF37',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  scorePillText: {
    color: '#090A10',
    fontSize: 13,
    fontWeight: '900',
  },
  gradeTitle: {
    color: '#F8FAFC',
    fontSize: 16,
    fontWeight: '900',
  },
  summaryLine: {
    color: '#CBD5E1',
    fontSize: 13.5,
    lineHeight: 20,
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
});
