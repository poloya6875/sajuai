export type AdPlayResult = 'shown_native_ad' | 'use_fallback_modal';
export type AdPlacementMode = 'initial_roast' | 'chat_interval';

export function initDivinationAds(): void {
  // 웹 환경에서는 모바일 네이티브 AdMob SDK 초기화 불필요 (모달 광고 플레이어 사용)
}

export function preloadDivinationVideoAd(): void {
  // 웹 환경 노옵
}

export async function showNativeDivinationVideoAd(
  _mode: AdPlacementMode = 'initial_roast'
): Promise<AdPlayResult> {
  return 'use_fallback_modal';
}
