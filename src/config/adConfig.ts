/**
 * Google AdMob 실전 수익화 설정 파일 (일월성신 : 현묵 사주 — 지름신 스튜디오)
 *
 * - 1순위: 보상형 동영상 (Rewarded Video) — 최고 단가
 * - 2순위: 보상형 전면 광고 (Rewarded Interstitial) — 1순위 미수신 시 즉시 대체
 * - 3순위: 일반 전면 광고 (Interstitial) — 1·2순위 미수신 시 즉시 대체
 * - 4순위: 신규 앱 AdMob 검토 대기 또는 오프라인 시 15초 내장 복채 모달 자동 폴백
 */
export const ADMOB_CONFIG = {
  // Google AdMob 공식 발급 Android App ID (app.json의 androidAppId와 일치)
  ANDROID_APP_ID: 'ca-app-pub-8922456629898750~8644631871',

  // 1순위: 보상형 동영상(Rewarded Video) 광고 단위 ID
  ANDROID_REWARDED_VIDEO_UNIT_ID: 'ca-app-pub-8922456629898750/3668918623',

  // 2순위: 보상형 전면(Rewarded Interstitial) 광고 단위 ID
  ANDROID_REWARDED_INTERSTITIAL_UNIT_ID: 'ca-app-pub-8922456629898750/8345248971',

  // 3순위(초회) / 1순위(5회 대화마다): 진짜 일반 전면(Interstitial, 5초 스킵) 광고 단위 ID
  ANDROID_INTERSTITIAL_UNIT_ID: 'ca-app-pub-8922456629898750/5648960535',

  // 추가 상담 대화 몇 회마다 복채 광고를 노출할지 설정 (5회마다 광고 1회 송출)
  CHAT_AD_INTERVAL: 5,

  // 웹 버전 또는 신규 앱 AdMob 검토 대기(No-fill) 시 표시되는 스폰서 복채 영상 길이 (15초)
  FALLBACK_VIDEO_DURATION_SECONDS: 15,
};
