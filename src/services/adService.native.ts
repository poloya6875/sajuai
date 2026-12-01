import mobileAds, {
  AdEventType,
  MaxAdContentRating,
  RewardedAd,
  RewardedAdEventType,
} from 'react-native-google-mobile-ads';
import { ADMOB_CONFIG } from '../config/adConfig';

export type AdPlayResult = 'shown_native_ad' | 'use_fallback_modal';

let sdkInitialized = false;
let sdkInitPromise: Promise<void> | null = null;
let preloadedRewarded: RewardedAd | null = null;
let isAdLoaded = false;
let isLoadingAd = false;

export function initDivinationAds(): void {
  if (sdkInitialized || sdkInitPromise) return;
  sdkInitPromise = (async () => {
    try {
      await mobileAds().setRequestConfiguration({
        maxAdContentRating: MaxAdContentRating.T,
        tagForChildDirectedTreatment: false,
        tagForUnderAgeOfConsent: false,
      });
      await mobileAds().initialize();
      sdkInitialized = true;
      preloadDivinationVideoAd();
    } catch (err) {
      console.warn('[AdMob Init Warning]:', err);
    }
  })();
}

export function preloadDivinationVideoAd(): void {
  if (isLoadingAd || isAdLoaded) return;
  try {
    isLoadingAd = true;
    const rewarded = RewardedAd.createForAdRequest(
      ADMOB_CONFIG.ANDROID_REWARDED_VIDEO_UNIT_ID,
      {
        requestNonPersonalizedAdsOnly: false,
      }
    );

    rewarded.addAdEventListener(RewardedAdEventType.LOADED, () => {
      preloadedRewarded = rewarded;
      isAdLoaded = true;
      isLoadingAd = false;
    });

    rewarded.addAdEventListener(AdEventType.ERROR, () => {
      preloadedRewarded = null;
      isAdLoaded = false;
      isLoadingAd = false;
    });

    rewarded.load();
  } catch {
    isLoadingAd = false;
    isAdLoaded = false;
  }
}

export async function showNativeDivinationVideoAd(): Promise<AdPlayResult> {
  try {
    if (!sdkInitialized && sdkInitPromise) {
      await Promise.race([
        sdkInitPromise,
        new Promise((r) => setTimeout(r, 1500)),
      ]);
    }

    // 아직 프리로드 완료 전이면 최대 2.2초 대기 후 안 뜨면 즉시 내장 15초 모달로 폴백
    if (!isAdLoaded || !preloadedRewarded) {
      preloadDivinationVideoAd();
      await new Promise((r) => setTimeout(r, 2200));
    }

    const adInstance = preloadedRewarded;
    if (!isAdLoaded || !adInstance) {
      return 'use_fallback_modal';
    }

    return await new Promise<AdPlayResult>((resolve) => {
      let settled = false;
      const finish = (res: AdPlayResult) => {
        if (settled) return;
        settled = true;
        preloadedRewarded = null;
        isAdLoaded = false;
        isLoadingAd = false;
        // 다음 점괘 요청을 위해 즉시 새 동영상 광고 예열
        setTimeout(() => preloadDivinationVideoAd(), 400);
        resolve(res);
      };

      const unsubClose = adInstance.addAdEventListener(AdEventType.CLOSED, () => {
        unsubClose();
        unsubErr();
        finish('shown_native_ad');
      });

      const unsubErr = adInstance.addAdEventListener(AdEventType.ERROR, () => {
        unsubClose();
        unsubErr();
        finish('use_fallback_modal');
      });

      adInstance.show().catch(() => {
        unsubClose();
        unsubErr();
        finish('use_fallback_modal');
      });
    });
  } catch {
    return 'use_fallback_modal';
  }
}
