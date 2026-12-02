/**
 * Google AdMob 광고 설정 파일
 *
 * [중요 안내]
 * - 출시 심사 전 테스트 단계에서는 본인 광고 클릭으로 인한 AdMob 계정 정지(무효 트래픽)를 막기 위해
 *   반드시 아래 Google 공식 샘플 테스트 ID를 유지해야 합니다 (실제 15초 구글 테스트 동영상 광고가 재생됩니다).
 * - Google AdMob 콘솔(https://admob.google.com)에서 실제 앱 ID와 '보상형 동영상(Rewarded)' 광고 단위 ID를 발급받으신 뒤
 *   아래 PRODUCTION 값과 app.json의 androidAppId 두 곳만 교체하면 즉시 실전 수익화가 시작됩니다!
 */
export const ADMOB_CONFIG = {
  // Google AdMob Android App ID (app.json의 react-native-google-mobile-ads 플러그인과 동일하게 유지)
  ANDROID_APP_ID: 'ca-app-pub-3940256099942544~3347511713',

  // 1순위: 보상형 동영상(Rewarded Video, 15~30초 고단가 광고) 단위 ID
  ANDROID_REWARDED_VIDEO_UNIT_ID: 'ca-app-pub-3940256099942544/5224354917',

  // 2순위 폴백: 전면 광고(Interstitial Ad — 보상형 미수신 시 자동 대체 노출) 단위 ID
  ANDROID_INTERSTITIAL_UNIT_ID: 'ca-app-pub-3940256099942544/1033173712',

  // 추가 상담 대화 몇 회마다 복채 광고를 노출할지 설정 (5회마다 광고 1회 송출)
  CHAT_AD_INTERVAL: 5,

  // 웹 버전 또는 광고 네트워크 미응답 시 표시되는 스폰서 복채 영상 길이 (15초)
  FALLBACK_VIDEO_DURATION_SECONDS: 15,
};
