import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { KOREAN_CITIES } from '../engine/koreanGeoAndTime';
import { BirthInput, Gender, JasiMode } from '../engine/sajuEngine';

interface Props {
  initialValue: BirthInput;
  onSubmit: (input: BirthInput) => void;
  validationError: string | null;
}

const FOCUS_PRESETS = [
  '전반적인 인생 팩트폭격',
  '연애가 반복해서 꼬이는 이유',
  '돈·직장·독립사업 적합도',
  '내 성격의 자기모순과 단점',
  '향후 5년 대운·세운 승부처',
];

export const BirthInputCard: React.FC<Props> = ({
  initialValue,
  onSubmit,
  validationError,
}) => {
  const [name, setName] = useState(initialValue.name || '');
  const [gender, setGender] = useState<Gender>(initialValue.gender);
  const [calMode, setCalMode] = useState<'solar' | 'lunar_normal' | 'lunar_leap'>(
    initialValue.calendarType === 'solar'
      ? 'solar'
      : initialValue.isLeapMonth
      ? 'lunar_leap'
      : 'lunar_normal'
  );
  const [yearStr, setYearStr] = useState(String(initialValue.year));
  const [monthStr, setMonthStr] = useState(String(initialValue.month));
  const [dayStr, setDayStr] = useState(String(initialValue.day));
  const [hourStr, setHourStr] = useState(String(initialValue.hour));
  const [minStr, setMinStr] = useState(String(initialValue.minute).padStart(2, '0'));
  const [hourUnknown, setHourUnknown] = useState(initialValue.hourUnknown);
  const [cityId, setCityId] = useState(initialValue.cityId);
  const [showCityPicker, setShowCityPicker] = useState(false);
  const [roastIntensity, setRoastIntensity] = useState<1 | 2 | 3>(
    initialValue.roastIntensity ?? 3
  );
  const [focusTopic, setFocusTopic] = useState(initialValue.focusTopic || FOCUS_PRESETS[0]);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [useTrueSolarTime, setUseTrueSolarTime] = useState(initialValue.useTrueSolarTime);
  const [jasiMode, setJasiMode] = useState<JasiMode>(initialValue.jasiMode);
  const [localErr, setLocalErr] = useState<string | null>(null);

  const selectedCity = KOREAN_CITIES.find((c) => c.id === cityId) ?? KOREAN_CITIES[0];

  const handleCalculate = () => {
    setLocalErr(null);
    const y = parseInt(yearStr, 10);
    const m = parseInt(monthStr, 10);
    const d = parseInt(dayStr, 10);
    const h = hourUnknown ? 12 : parseInt(hourStr || '0', 10);
    const mi = hourUnknown ? 0 : parseInt(minStr || '0', 10);

    if (isNaN(y) || y < 1901 || y > 2099) {
      setLocalErr('출생 연도는 1901년 ~ 2099년 사이 숫자로 입력해 주세요.');
      return;
    }
    if (isNaN(m) || m < 1 || m > 12) {
      setLocalErr('출생 월은 1 ~ 12 사이 숫자로 입력해 주세요.');
      return;
    }
    if (isNaN(d) || d < 1 || d > 31) {
      setLocalErr('출생 일은 1 ~ 31 사이 숫자로 입력해 주세요.');
      return;
    }
    if (!hourUnknown && (isNaN(h) || h < 0 || h > 23 || isNaN(mi) || mi < 0 || mi > 59)) {
      setLocalErr('출생 시간은 0~23시, 0~59분 범위로 입력해 주세요.');
      return;
    }

    onSubmit({
      name: name.trim(),
      year: y,
      month: m,
      day: d,
      calendarType: calMode === 'solar' ? 'solar' : 'lunar',
      isLeapMonth: calMode === 'lunar_leap',
      hour: h,
      minute: mi,
      hourUnknown,
      cityId,
      gender,
      jasiMode,
      useTrueSolarTime,
      focusTopic,
      roastIntensity,
    });
  };

  return (
    <View style={styles.card}>
      <View style={styles.cardHeaderRow}>
        <Text style={styles.cardTitle}>출생 정보 & 만세력 조건 입력</Text>
        <Text style={styles.cardBadge}>절기·서머타임·경도 자동보정</Text>
      </View>

      {/* 이름 & 성별 */}
      <View style={styles.row}>
        <View style={{ flex: 1.1 }}>
          <Text style={styles.label}>이름 / 호칭 (선택)</Text>
          <TextInput
            style={styles.input}
            placeholder="예: 홍길동"
            placeholderTextColor="#525870"
            value={name}
            onChangeText={setName}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>성별 (대운 순·역행 기준)</Text>
          <View style={styles.segmentRow}>
            <TouchableOpacity
              style={[styles.segBtn, gender === 'male' && styles.segBtnActive]}
              onPress={() => setGender('male')}
            >
              <Text style={[styles.segText, gender === 'male' && styles.segTextActive]}>
                남성
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.segBtn, gender === 'female' && styles.segBtnActive]}
              onPress={() => setGender('female')}
            >
              <Text style={[styles.segText, gender === 'female' && styles.segTextActive]}>
                여성
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* 양력 / 음력 / 윤달 */}
      <View>
        <Text style={styles.label}>역법 구분</Text>
        <View style={styles.segmentRow}>
          {[
            { id: 'solar', label: '양력 (표준)' },
            { id: 'lunar_normal', label: '음력 (평달)' },
            { id: 'lunar_leap', label: '음력 (윤달)' },
          ].map((item) => {
            const active = calMode === item.id;
            return (
              <TouchableOpacity
                key={item.id}
                style={[styles.segBtn, active && styles.segBtnGold]}
                onPress={() => setCalMode(item.id as typeof calMode)}
              >
                <Text style={[styles.segText, active && styles.segTextGold]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* 생년월일 */}
      <View>
        <Text style={styles.label}>생년월일</Text>
        <View style={styles.dateRow}>
          <View style={[styles.dateField, { flex: 1.4 }]}>
            <TextInput
              style={styles.dateInput}
              keyboardType="number-pad"
              maxLength={4}
              value={yearStr}
              onChangeText={setYearStr}
              placeholder="1995"
              placeholderTextColor="#525870"
            />
            <Text style={styles.unitText}>년</Text>
          </View>
          <View style={styles.dateField}>
            <TextInput
              style={styles.dateInput}
              keyboardType="number-pad"
              maxLength={2}
              value={monthStr}
              onChangeText={setMonthStr}
              placeholder="05"
              placeholderTextColor="#525870"
            />
            <Text style={styles.unitText}>월</Text>
          </View>
          <View style={styles.dateField}>
            <TextInput
              style={styles.dateInput}
              keyboardType="number-pad"
              maxLength={2}
              value={dayStr}
              onChangeText={setDayStr}
              placeholder="15"
              placeholderTextColor="#525870"
            />
            <Text style={styles.unitText}>일</Text>
          </View>
        </View>
      </View>

      {/* 출생시간 & 시간 미상 토글 */}
      <View>
        <View style={styles.labelBetween}>
          <Text style={styles.label}>출생시간 (24시간제)</Text>
          <TouchableOpacity
            style={[styles.unknownCheck, hourUnknown && styles.unknownCheckActive]}
            onPress={() => setHourUnknown((v) => !v)}
          >
            <Text
              style={[
                styles.unknownCheckText,
                hourUnknown && styles.unknownCheckTextActive,
              ]}
            >
              {hourUnknown ? '✓ 출생시간 모름 (삼주 분석)' : '출생시간 모름 선택'}
            </Text>
          </TouchableOpacity>
        </View>

        {!hourUnknown && (
          <View style={styles.dateRow}>
            <View style={styles.dateField}>
              <TextInput
                style={styles.dateInput}
                keyboardType="number-pad"
                maxLength={2}
                value={hourStr}
                onChangeText={setHourStr}
                placeholder="14"
                placeholderTextColor="#525870"
              />
              <Text style={styles.unitText}>시 (0~23)</Text>
            </View>
            <View style={styles.dateField}>
              <TextInput
                style={styles.dateInput}
                keyboardType="number-pad"
                maxLength={2}
                value={minStr}
                onChangeText={setMinStr}
                placeholder="30"
                placeholderTextColor="#525870"
              />
              <Text style={styles.unitText}>분 (0~59)</Text>
            </View>
          </View>
        )}
      </View>

      {/* 출생지역 (경도 자동 매핑) */}
      <View>
        <Text style={styles.label}>출생지역 (진태양시 경도 보정용)</Text>
        <TouchableOpacity
          style={styles.citySelectBtn}
          onPress={() => setShowCityPicker((v) => !v)}
          activeOpacity={0.85}
        >
          <Text style={styles.citySelectText}>
            📍 {selectedCity.name} (동경 {selectedCity.longitude}°)
          </Text>
          <Text style={styles.citySelectArrow}>{showCityPicker ? '닫기 ▲' : '변경 ▼'}</Text>
        </TouchableOpacity>

        {showCityPicker && (
          <View style={styles.cityGrid}>
            {KOREAN_CITIES.map((c) => {
              const active = c.id === cityId;
              return (
                <TouchableOpacity
                  key={c.id}
                  style={[styles.cityChip, active && styles.cityChipActive]}
                  onPress={() => {
                    setCityId(c.id);
                    setShowCityPicker(false);
                  }}
                >
                  <Text style={[styles.cityChipText, active && styles.cityChipTextActive]}>
                    {c.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>

      {/* ROAST 매운맛 강도 슬라이더 버튼 */}
      <View>
        <Text style={styles.label}>🔥 ROAST 매운맛 수위 조절</Text>
        <View style={styles.segmentRow}>
          {[
            { lv: 1 as const, title: '순한 팩트 (6/10)' },
            { lv: 2 as const, title: '직설 독설 (8/10)' },
            { lv: 3 as const, title: '마라맛 10/10 🔥' },
          ].map((item) => {
            const active = roastIntensity === item.lv;
            return (
              <TouchableOpacity
                key={item.lv}
                style={[styles.segBtn, active && styles.segBtnActive]}
                onPress={() => setRoastIntensity(item.lv)}
              >
                <Text style={[styles.segText, active && styles.segTextActive]}>
                  {item.title}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* 특히 궁금한 영역 */}
      <View>
        <Text style={styles.label}>특히 집중 해부할 영역</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
          <View style={styles.presetRow}>
            {FOCUS_PRESETS.map((preset) => {
              const active = focusTopic === preset;
              return (
                <TouchableOpacity
                  key={preset}
                  style={[styles.presetChip, active && styles.presetChipActive]}
                  onPress={() => setFocusTopic(preset)}
                >
                  <Text
                    style={[styles.presetChipText, active && styles.presetChipTextActive]}
                  >
                    {preset}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>
        <TextInput
          style={styles.input}
          value={focusTopic}
          onChangeText={setFocusTopic}
          placeholder="직접 궁금한 고민을 적으셔도 됩니다 (예: 올해 퇴사하고 창업해도 될까?)"
          placeholderTextColor="#525870"
        />
      </View>

      {/* 고급 학파 설정 */}
      <TouchableOpacity
        onPress={() => setShowAdvanced((v) => !v)}
        style={styles.advToggle}
      >
        <Text style={styles.advToggleText}>
          ⚙️ 정통 만세력 학파 세부 기준 설정 {showAdvanced ? '▲' : '▼'}
        </Text>
      </TouchableOpacity>

      {showAdvanced && (
        <View style={styles.advBox}>
          <View style={styles.advItem}>
            <Text style={styles.advLabel}>태양시 경도 보정 (서울 기준 약 -32분)</Text>
            <View style={styles.segmentRow}>
              <TouchableOpacity
                style={[styles.segBtn, useTrueSolarTime && styles.segBtnGold]}
                onPress={() => setUseTrueSolarTime(true)}
              >
                <Text style={[styles.segText, useTrueSolarTime && styles.segTextGold]}>
                  보정 적용 (정통 표준)
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.segBtn, !useTrueSolarTime && styles.segBtnGold]}
                onPress={() => setUseTrueSolarTime(false)}
              >
                <Text style={[styles.segText, !useTrueSolarTime && styles.segTextGold]}>
                  시계 시간 그대로
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.advItem}>
            <Text style={styles.advLabel}>야자시(23:00~23:59) 일주 변경 기준</Text>
            <View style={styles.segmentRow}>
              <TouchableOpacity
                style={[styles.segBtn, jasiMode === 'yajasi_split' && styles.segBtnGold]}
                onPress={() => setJasiMode('yajasi_split')}
              >
                <Text style={[styles.segText, jasiMode === 'yajasi_split' && styles.segTextGold]}>
                  야자시 당일일주 유지
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.segBtn, jasiMode === 'midnight_change' && styles.segBtnGold]}
                onPress={() => setJasiMode('midnight_change')}
              >
                <Text style={[styles.segText, jasiMode === 'midnight_change' && styles.segTextGold]}>
                  23시 즉시 익일변경
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {(localErr || validationError) && (
        <View style={styles.errBanner}>
          <Text style={styles.errText}>⚠️ {localErr || validationError}</Text>
        </View>
      )}

      <TouchableOpacity
        style={styles.submitBtn}
        onPress={handleCalculate}
        activeOpacity={0.85}
      >
        <Text style={styles.submitBtnText}>🔥 내 사주 풀이 바로 보기 (무료 · 로그인 없음)</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#12141F',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#262A40',
    gap: 14,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  cardTitle: {
    color: '#F8FAFC',
    fontSize: 16.5,
    fontWeight: '900',
  },
  cardBadge: {
    color: '#F3CF7A',
    fontSize: 11,
    fontWeight: '700',
    backgroundColor: '#221E14',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#5C481B',
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  label: {
    color: '#CBD5E1',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
  },
  labelBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#0A0C13',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#25293E',
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#F8FAFC',
    fontSize: 13.5,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: 6,
  },
  segBtn: {
    flex: 1,
    backgroundColor: '#0A0C13',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#25293E',
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segBtnActive: {
    backgroundColor: '#2A111C',
    borderColor: '#E11D48',
  },
  segBtnGold: {
    backgroundColor: '#231D12',
    borderColor: '#D4AF37',
  },
  segText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '700',
  },
  segTextActive: {
    color: '#FDA4AF',
    fontWeight: '800',
  },
  segTextGold: {
    color: '#F3CF7A',
    fontWeight: '800',
  },
  dateRow: {
    flexDirection: 'row',
    gap: 8,
  },
  dateField: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0A0C13',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#25293E',
    paddingHorizontal: 10,
  },
  dateInput: {
    flex: 1,
    color: '#F8FAFC',
    fontSize: 15,
    fontWeight: '800',
    paddingVertical: 10,
  },
  unitText: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '700',
  },
  unknownCheck: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#191C2B',
    borderWidth: 1,
    borderColor: '#2D324A',
  },
  unknownCheckActive: {
    backgroundColor: '#261420',
    borderColor: '#E11D48',
  },
  unknownCheckText: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '700',
  },
  unknownCheckTextActive: {
    color: '#FDA4AF',
  },
  citySelectBtn: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#0A0C13',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#25293E',
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  citySelectText: {
    color: '#F8FAFC',
    fontSize: 13.5,
    fontWeight: '700',
  },
  citySelectArrow: {
    color: '#F3CF7A',
    fontSize: 12,
    fontWeight: '800',
  },
  cityGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
    backgroundColor: '#0C0E16',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#22263A',
  },
  cityChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#171A28',
    borderWidth: 1,
    borderColor: '#272C42',
  },
  cityChipActive: {
    backgroundColor: '#241D12',
    borderColor: '#D4AF37',
  },
  cityChipText: {
    color: '#94A3B8',
    fontSize: 11.5,
    fontWeight: '600',
  },
  cityChipTextActive: {
    color: '#F3CF7A',
    fontWeight: '800',
  },
  presetRow: {
    flexDirection: 'row',
    gap: 6,
  },
  presetChip: {
    backgroundColor: '#171A28',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#282D44',
  },
  presetChipActive: {
    backgroundColor: '#2A121E',
    borderColor: '#E11D48',
  },
  presetChipText: {
    color: '#94A3B8',
    fontSize: 11.5,
    fontWeight: '700',
  },
  presetChipTextActive: {
    color: '#FDA4AF',
  },
  advToggle: {
    alignSelf: 'flex-start',
  },
  advToggleText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '700',
  },
  advBox: {
    backgroundColor: '#0C0E16',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#22263A',
    gap: 10,
  },
  advItem: {
    gap: 6,
  },
  advLabel: {
    color: '#94A3B8',
    fontSize: 11.5,
    fontWeight: '700',
  },
  errBanner: {
    backgroundColor: '#2B1019',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#E11D48',
  },
  errText: {
    color: '#FDA4AF',
    fontSize: 12.5,
    fontWeight: '700',
  },
  submitBtn: {
    backgroundColor: '#E11D48',
    borderRadius: 13,
    paddingVertical: 15,
    alignItems: 'center',
    shadowColor: '#E11D48',
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 4,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: -0.2,
  },
});
