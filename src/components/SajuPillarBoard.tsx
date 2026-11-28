import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SajuAnalysisPacket, PillarDetail } from '../engine/sajuEngine';
import { ELEMENT_COLORS, FiveElement } from '../engine/myungriTables';

interface Props {
  packet: SajuAnalysisPacket;
}

const PILLAR_ORDER: { key: 'hour' | 'day' | 'month' | 'year'; label: string; sub: string }[] = [
  { key: 'hour', label: '시주(時柱)', sub: '말년·자녀·내면' },
  { key: 'day', label: '일주(日柱)', sub: '본원·배우자궁' },
  { key: 'month', label: '월주(月柱)', sub: '사회궁·부모·격국' },
  { key: 'year', label: '년주(年柱)', sub: '초년·조상·외면' },
];

export const SajuPillarBoard: React.FC<Props> = ({ packet }) => {
  const [showAuditDetail, setShowAuditDetail] = useState(
    packet.discrepancyAudit.hasHourOrDayChangeBySolarTime ||
      packet.discrepancyAudit.hasJasiSchoolDifference
  );

  const { pillars, structure, solarTimeAudit, jieQiAudit, discrepancyAudit } = packet;
  const pad = (n: number) => String(n).padStart(2, '0');

  const renderPillarColumn = (
    p: PillarDetail | null,
    headerLabel: string,
    subLabel: string,
    isDay: boolean
  ) => {
    if (!p) {
      return (
        <View key={headerLabel} style={[styles.pillarCol, styles.unknownCol]}>
          <Text style={styles.colHeader}>{headerLabel}</Text>
          <Text style={styles.colSub}>{subLabel}</Text>
          <View style={styles.unknownBox}>
            <Text style={styles.unknownTitle}>미상</Text>
            <Text style={styles.unknownDesc}>삼주 추명</Text>
          </View>
        </View>
      );
    }

    const stemColor = ELEMENT_COLORS[p.stem.element];
    const branchColor = ELEMENT_COLORS[p.branch.element];

    return (
      <View
        key={headerLabel}
        style={[styles.pillarCol, isDay && styles.dayPillarHighlight]}
      >
        <Text style={[styles.colHeader, isDay && { color: '#F3CF7A' }]}>{headerLabel}</Text>
        <Text style={styles.colSub}>{subLabel}</Text>

        {/* 천간 십성 */}
        <View style={styles.tenGodPill}>
          <Text style={[styles.tenGodText, isDay && { color: '#F3CF7A', fontWeight: '800' }]}>
            {p.stemTenGod}
          </Text>
        </View>

        {/* 천간 카드 */}
        <View
          style={[
            styles.charCard,
            { backgroundColor: stemColor.bg, borderColor: stemColor.border },
          ]}
        >
          <Text style={[styles.hanjaBig, { color: stemColor.text }]}>{p.stem.hanja}</Text>
          <Text style={[styles.koSub, { color: stemColor.text }]}>
            {p.stem.ko} · {p.stem.yinYang}
            {p.stem.element}
          </Text>
        </View>

        {/* 지지 카드 */}
        <View
          style={[
            styles.charCard,
            { backgroundColor: branchColor.bg, borderColor: branchColor.border, marginTop: 6 },
          ]}
        >
          <Text style={[styles.hanjaBig, { color: branchColor.text }]}>{p.branch.hanja}</Text>
          <Text style={[styles.koSub, { color: branchColor.text }]}>
            {p.branch.ko}({p.branch.animal}) · {p.branch.element}
          </Text>
        </View>

        {/* 지지 십성 */}
        <View style={[styles.tenGodPill, { marginTop: 6 }]}>
          <Text style={styles.tenGodText}>{p.branchTenGod}</Text>
        </View>

        {/* 지장간 */}
        <View style={styles.metaBlock}>
          <Text style={styles.metaLabel}>지장간</Text>
          <Text style={styles.metaValue}>
            {p.jijanggan.map((j) => j.ko).join(' · ')}
          </Text>
        </View>

        {/* 12운성 & 12신살 */}
        <View style={styles.metaBlock}>
          <Text style={styles.metaLabel}>12운성 / 신살</Text>
          <Text style={styles.metaValue}>{p.twelveStage}</Text>
          <Text style={styles.metaSubValue}>{p.twelveSinsalByDay}</Text>
        </View>

        {/* 특수신살 */}
        {p.specialSinsal.length > 0 && (
          <View style={styles.specialBadgeWrap}>
            {p.specialSinsal.slice(0, 2).map((s) => (
              <View key={s} style={styles.specialBadge}>
                <Text style={styles.specialBadgeText}>{s}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
    );
  };

  const elements: FiveElement[] = ['목', '화', '토', '금', '수'];
  const maxElemScore = Math.max(...elements.map((e) => structure.elementCounts[e]), 1);

  return (
    <View style={styles.wrapper}>
      {/* 상단 요약 헤더 */}
      <View style={styles.summaryHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.userTitle}>
            {packet.input.name?.trim() || '의뢰인'}님의 확정 사주 원국
          </Text>
          <Text style={styles.dateMeta}>
            양력 {packet.convertedSolar.year}.{pad(packet.convertedSolar.month)}.
            {pad(packet.convertedSolar.day)} (음력 {packet.convertedLunar.year}.
            {pad(packet.convertedLunar.month)}.{pad(packet.convertedLunar.day)}
            {packet.convertedLunar.isLeap ? ' 윤달' : ''}) ·{' '}
            {packet.input.hourUnknown
              ? '시간 미상'
              : `${pad(packet.input.hour)}:${pad(packet.input.minute)}`}{' '}
            · {solarTimeAudit.city.name}
          </Text>
        </View>
        <View style={styles.gyeokBadge}>
          <Text style={styles.gyeokBadgeText}>{structure.strengthLabel}</Text>
        </View>
      </View>

      {/* 경계 시간대 / 자시 학파 이슈 자동 경고 배너 */}
      {(discrepancyAudit.hasHourOrDayChangeBySolarTime ||
        discrepancyAudit.hasJasiSchoolDifference ||
        solarTimeAudit.isDst) && (
        <View style={styles.alertBanner}>
          <Text style={styles.alertTitle}>⚠️ 정밀 만세력 시간 경계 검증 감지</Text>
          {discrepancyAudit.notes.map((n, i) => (
            <Text key={i} style={styles.alertItem}>
              • {n}
            </Text>
          ))}
        </View>
      )}

      {/* 4주 8자 원국표 (시 - 일 - 월 - 년) */}
      <View style={styles.pillarsRow}>
        {PILLAR_ORDER.map((item) =>
          renderPillarColumn(
            pillars[item.key],
            item.label,
            item.sub,
            item.key === 'day'
          )
        )}
      </View>

      {/* 오행 분포 & 격국/용신 요약 카드 */}
      <View style={styles.structureCard}>
        <View style={styles.structureTopRow}>
          <Text style={styles.sectionMiniTitle}>오행 세력 & 격국 판정</Text>
          <Text style={styles.gongmangText}>일공망: {packet.gongmangByDay}</Text>
        </View>

        <View style={styles.elemBarsWrap}>
          {elements.map((el) => {
            const c = ELEMENT_COLORS[el];
            const score = structure.elementCounts[el];
            const count = structure.rawCharCounts[el];
            const widthPct = Math.max(8, Math.round((score / maxElemScore) * 100));
            return (
              <View key={el} style={styles.elemRow}>
                <View style={[styles.elemDot, { backgroundColor: c.bg, borderColor: c.border }]}>
                  <Text style={[styles.elemDotText, { color: c.text }]}>
                    {el}({c.hanja})
                  </Text>
                </View>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      { width: `${widthPct}%`, backgroundColor: c.border },
                    ]}
                  />
                </View>
                <Text style={[styles.elemCountText, count === 0 && { color: '#FF4D6D' }]}>
                  {count}자 {count === 0 ? '(결핍)' : ''}
                </Text>
              </View>
            );
          })}
        </View>

        <View style={styles.chipRow}>
          <View style={styles.infoChip}>
            <Text style={styles.infoChipLabel}>격국</Text>
            <Text style={styles.infoChipVal}>{structure.gyeokguk}</Text>
          </View>
          <View style={styles.infoChip}>
            <Text style={styles.infoChipLabel}>득령·득지·득세</Text>
            <Text style={styles.infoChipVal}>
              {structure.deukryeong ? '령O' : '령X'} · {structure.deukji ? '지O' : '지X'} ·{' '}
              {structure.deukse ? '세O' : '세X'} ({structure.supportScore}점)
            </Text>
          </View>
          <View style={styles.infoChip}>
            <Text style={styles.infoChipLabel}>억부용신 후보</Text>
            <Text style={styles.infoChipVal}>{structure.eokbuCandidates.join(' · ')}</Text>
          </View>
        </View>

        {/* 합·충·형·파·해 태그 */}
        {(packet.interactions.stemRelations.length > 0 ||
          packet.interactions.branchRelations.length > 0) && (
          <View style={styles.relationBox}>
            <Text style={styles.relationLabel}>원국 합·충·형·원진 작용:</Text>
            <Text style={styles.relationVal}>
              {[
                ...packet.interactions.stemRelations,
                ...packet.interactions.branchRelations,
              ].join('  |  ')}
            </Text>
          </View>
        )}
      </View>

      {/* 대운(10년 운) 가로 스크롤 타임라인 */}
      <View style={styles.structureCard}>
        <View style={styles.structureTopRow}>
          <Text style={styles.sectionMiniTitle}>
            대운(大運) 흐름 — {packet.daeunStartAge}대운 ({packet.daeunDirection})
          </Text>
          <Text style={styles.gongmangText}>올해 세운: {packet.seunList.find((s) => s.isThisYear)?.ganjiKo}년</Text>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
          <View style={styles.daeunRow}>
            {packet.daeunList.map((d) => {
              const sc = ELEMENT_COLORS[d.stem.element];
              const bc = ELEMENT_COLORS[d.branch.element];
              return (
                <View
                  key={d.order}
                  style={[styles.daeunCard, d.isCurrent && styles.daeunCardActive]}
                >
                  {d.isCurrent && <Text style={styles.currentDaeunTag}>현재 대운</Text>}
                  <Text style={styles.daeunAge}>{d.startAge}세~</Text>
                  <Text style={styles.daeunYear}>{d.startYear}년</Text>
                  <View style={styles.daeunGanjiRow}>
                    <Text style={[styles.daeunHanja, { color: sc.text }]}>{d.stem.hanja}</Text>
                    <Text style={[styles.daeunHanja, { color: bc.text }]}>{d.branch.hanja}</Text>
                  </View>
                  <Text style={styles.daeunKo}>{d.ganjiKo}</Text>
                  <Text style={styles.daeunTenGod}>
                    {d.stemTenGod}/{d.branchTenGod}
                  </Text>
                </View>
              );
            })}
          </View>
        </ScrollView>
      </View>

      {/* 천문·절기·표준시·자시 학파 교차검증 토글 */}
      <TouchableOpacity
        style={styles.auditToggleBtn}
        onPress={() => setShowAuditDetail((prev) => !prev)}
        activeOpacity={0.8}
      >
        <Text style={styles.auditToggleText}>
          🔍 만세력 천문 절기 · 진태양시 · 학파 교차검증 로그 {showAuditDetail ? '접기 ▲' : '열기 ▼'}
        </Text>
      </TouchableOpacity>

      {showAuditDetail && (
        <View style={styles.auditPanel}>
          <Text style={styles.auditLine}>• 표준시 기준: {solarTimeAudit.standardEraNote}</Text>
          <Text style={styles.auditLine}>
            • 서머타임 검증: {solarTimeAudit.isDst ? `${solarTimeAudit.dstLabel} (-60분 역보정)` : '해당 기간 아님'}
          </Text>
          <Text style={styles.auditLine}>
            • 지역 경도 보정: {solarTimeAudit.city.name} (동경 {solarTimeAudit.city.longitude}°) →{' '}
            {solarTimeAudit.longitudeCorrectionMinutes}분 보정 (균시차 {solarTimeAudit.equationOfTimeMinutes}분)
          </Text>
          <Text style={styles.auditLine}>
            • 절입 시각(KST): 이전 절기 {jieQiAudit.prevJieName} [{jieQiAudit.prevJieKst}] / 다음 절기{' '}
            {jieQiAudit.nextJieName} [{jieQiAudit.nextJieKst}]
          </Text>
          {!packet.input.hourUnknown && (
            <>
              <Text style={styles.auditLine}>
                • 시간 기준별 일·시주 비교: 시계표준시[{discrepancyAudit.rawClockHourPillar}] vs 평균태양시[
                {discrepancyAudit.meanSolarHourPillar}] vs 진태양시[{discrepancyAudit.trueSolarWithEotHourPillar}]
              </Text>
              <Text style={styles.auditLine}>
                • 자시 학파 비교: 야자시분리파[{discrepancyAudit.yajasiSplitDayAndHour}] vs 23시일진변경파[
                {discrepancyAudit.midnightChangeDayAndHour}]
              </Text>
            </>
          )}
          <Text style={styles.auditLine}>• 대운 산출 근거: {packet.daeunBasisNote}</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    gap: 12,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#131520',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#26293C',
    gap: 10,
  },
  userTitle: {
    color: '#F8FAFC',
    fontSize: 17,
    fontWeight: '800',
  },
  dateMeta: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 4,
    lineHeight: 17,
  },
  gyeokBadge: {
    backgroundColor: '#2A121D',
    borderWidth: 1,
    borderColor: '#E11D48',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  gyeokBadgeText: {
    color: '#FDA4AF',
    fontSize: 12,
    fontWeight: '800',
  },
  alertBanner: {
    backgroundColor: '#29180F',
    borderWidth: 1,
    borderColor: '#F59E0B',
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  alertTitle: {
    color: '#FCD34D',
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 2,
  },
  alertItem: {
    color: '#FDE68A',
    fontSize: 12,
    lineHeight: 18,
  },
  pillarsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  pillarCol: {
    flex: 1,
    backgroundColor: '#12141E',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderWidth: 1,
    borderColor: '#232638',
    alignItems: 'center',
  },
  dayPillarHighlight: {
    borderColor: '#D4AF37',
    backgroundColor: '#171622',
  },
  unknownCol: {
    justifyContent: 'flex-start',
    opacity: 0.75,
  },
  unknownBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 36,
  },
  unknownTitle: {
    color: '#64748B',
    fontSize: 18,
    fontWeight: '800',
  },
  unknownDesc: {
    color: '#475569',
    fontSize: 11,
    marginTop: 4,
  },
  colHeader: {
    color: '#E2E8F0',
    fontSize: 12.5,
    fontWeight: '800',
  },
  colSub: {
    color: '#64748B',
    fontSize: 10,
    marginTop: 1,
    marginBottom: 6,
  },
  tenGodPill: {
    backgroundColor: '#1B1E2E',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 3,
    marginBottom: 6,
  },
  tenGodText: {
    color: '#CBD5E1',
    fontSize: 11,
    fontWeight: '700',
  },
  charCard: {
    width: '100%',
    borderRadius: 10,
    borderWidth: 1.2,
    paddingVertical: 8,
    alignItems: 'center',
  },
  hanjaBig: {
    fontSize: 25,
    fontWeight: '900',
    lineHeight: 30,
  },
  koSub: {
    fontSize: 10.5,
    fontWeight: '700',
    marginTop: 2,
  },
  metaBlock: {
    marginTop: 7,
    alignItems: 'center',
  },
  metaLabel: {
    color: '#64748B',
    fontSize: 9.5,
  },
  metaValue: {
    color: '#E2E8F0',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 1,
  },
  metaSubValue: {
    color: '#94A3B8',
    fontSize: 10,
  },
  specialBadgeWrap: {
    marginTop: 6,
    gap: 3,
    alignItems: 'center',
  },
  specialBadge: {
    backgroundColor: '#2B1321',
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  specialBadgeText: {
    color: '#FB7185',
    fontSize: 9.5,
    fontWeight: '700',
  },
  structureCard: {
    backgroundColor: '#12141E',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#232638',
    gap: 10,
  },
  structureTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionMiniTitle: {
    color: '#F3CF7A',
    fontSize: 13.5,
    fontWeight: '800',
  },
  gongmangText: {
    color: '#94A3B8',
    fontSize: 11.5,
    fontWeight: '600',
  },
  elemBarsWrap: {
    gap: 6,
  },
  elemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  elemDot: {
    width: 54,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
  },
  elemDotText: {
    fontSize: 11,
    fontWeight: '800',
  },
  barTrack: {
    flex: 1,
    height: 8,
    backgroundColor: '#1E2233',
    borderRadius: 999,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 999,
  },
  elemCountText: {
    width: 62,
    textAlign: 'right',
    color: '#CBD5E1',
    fontSize: 11,
    fontWeight: '700',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 2,
  },
  infoChip: {
    backgroundColor: '#191C2B',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#2A2F45',
  },
  infoChipLabel: {
    color: '#64748B',
    fontSize: 10,
  },
  infoChipVal: {
    color: '#F1F5F9',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 1,
  },
  relationBox: {
    backgroundColor: '#181422',
    borderRadius: 8,
    padding: 9,
    borderWidth: 1,
    borderColor: '#312544',
  },
  relationLabel: {
    color: '#C084FC',
    fontSize: 11,
    fontWeight: '700',
  },
  relationVal: {
    color: '#E9D5FF',
    fontSize: 12,
    marginTop: 2,
    lineHeight: 18,
  },
  daeunRow: {
    flexDirection: 'row',
    gap: 8,
    paddingBottom: 2,
  },
  daeunCard: {
    width: 78,
    backgroundColor: '#181B28',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#272B3F',
  },
  daeunCardActive: {
    borderColor: '#E11D48',
    backgroundColor: '#24111B',
  },
  currentDaeunTag: {
    color: '#FF4D6D',
    fontSize: 9.5,
    fontWeight: '900',
    marginBottom: 2,
  },
  daeunAge: {
    color: '#F8FAFC',
    fontSize: 12,
    fontWeight: '800',
  },
  daeunYear: {
    color: '#64748B',
    fontSize: 10,
  },
  daeunGanjiRow: {
    flexDirection: 'row',
    gap: 3,
    marginTop: 4,
  },
  daeunHanja: {
    fontSize: 17,
    fontWeight: '900',
  },
  daeunKo: {
    color: '#CBD5E1',
    fontSize: 11,
    fontWeight: '700',
  },
  daeunTenGod: {
    color: '#94A3B8',
    fontSize: 9.5,
    marginTop: 2,
  },
  auditToggleBtn: {
    backgroundColor: '#141724',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#262B40',
    alignItems: 'center',
  },
  auditToggleText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '700',
  },
  auditPanel: {
    backgroundColor: '#0E1018',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#222638',
    gap: 5,
  },
  auditLine: {
    color: '#94A3B8',
    fontSize: 11.5,
    lineHeight: 17,
  },
});
