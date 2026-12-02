import mobileAds, {
  AdEventType,
  InterstitialAd,
  MaxAdContentRating,
  RewardedAd,
  RewardedAdEventType,
} from 'react-native-google-mobile-ads';
import { ADMOB_CONFIG } from '../config/adConfig';

export type AdPlayResult = 'shown_native_ad' | 'use_fallback_modal';

let sdkInitialized = false;
let sdkInitPromise: Promise<void> | null = null;

let preloadedRewarded: RewardedAd | null = null;
let isRewardedLoaded = false;
let isLoadingRewarded = false;

let preloadedInterstitial: InterstitialAd | null = null;
let isInterstitialLoaded = false;
let isLoadingInterstitial = false;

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

function preloadRewarded(): void {
  if (isLoadingRewarded || isRewardedLoaded) return;
  try {
    isLoadingRewarded = true;
    const rewarded = RewardedAd.createForAdRequest(
      ADMOB_CONFIG.ANDROID_REWARDED_VIDEO_UNIT_ID,
      { requestNonPersonalizedAdsOnly: false }
    );

    rewarded.addAdEventListener(RewardedAdEventType.LOADED, () => {
      preloadedRewarded = rewarded;
      isRewardedLoaded = true;
      isLoadingRewarded = false;
    });

    rewarded.addAdEventListener(AdEventType.ERROR, () => {
      preloadedRewarded = null;
      isRewardedLoaded = false;
      isLoadingRewarded = false;
    });

    rewarded.load();
  } catch {
    isLoadingRewarded = false;
    isRewardedLoaded = false;
  }
}

function preloadInterstitial(): void {
  if (isLoadingInterstitial || isInterstitialLoaded) return;
  try {
    isLoadingInterstitial = true;
    const interstitial = InterstitialAd.createForAdRequest(
      ADMOB_CONFIG.ANDROID_INTERSTITIAL_UNIT_ID,
      { requestNonPersonalizedAdsOnly: false }
    );

    interstitial.addAdEventListener(AdEventType.LOADED, () => {
      preloadedInterstitial = interstitial;
      isInterstitialLoaded = true;
      isLoadingInterstitial = false;
    });

    interstitial.addAdEventListener(AdEventType.ERROR, () => {
      preloadedInterstitial = null;
      isInterstitialLoaded = false;
      isLoadingInterstitial = false;
    });

    interstitial.load();
  } catch {
    isLoadingInterstitial = false;
    isInterstitialLoaded = false;
  }
}

export function preloadDivinationVideoAd(): void {
  preloadRewarded();
  preloadInterstitial();
}

export async function showNativeDivinationVideoAd(): Promise<AdPlayResult> {
  try {
    if (!sdkInitialized && sdkInitPromise) {
      await Promise.race([
        sdkInitPromise,
        new Promise((r) => setTimeout(r, 1500)),
      ]);
    }

    // 아직 프리로드 완료 전이면 최대 2.2초 대기 후 보상형 -> 전면 순으로 노출 시도
    if (
      (!isRewardedLoaded || !preloadedRewarded) &&
      (!isInterstitialLoaded || !preloadedInterstitial)
    ) {
      preloadDivinationVideoAd();
      await new Promise((r) => setTimeout(r, 2200));
    }

    // 1순위: 고단가 보상형 동영상(Rewarded Video) 노출
    if (isRewardedLoaded && preloadedRewarded) {
      const adInstance = preloadedRewarded;
      return await new Promise<AdPlayResult>((resolve) => {
        let settled = false;
        const finish = (res: AdPlayResult) => {
          if (settled) return;
          settled = true;
          preloadedRewarded = null;
          isRewardedLoaded = false;
          isLoadingRewarded = false;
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
    }

    // 2순위 폴백: 보상형 인벤토리 부족 시 전면 광고(Interstitial Ad) 노출로 수익 누수 방지
    if (isInterstitialLoaded && preloadedInterstitial) {
      const interInstance = preloadedInterstitial;
      return await new Promise<AdPlayResult>((resolve) => {
        let settled = false;
        const finish = (res: AdPlayResult) => {
          if (settled) return;
          settled = true;
          preloadedInterstitial = null;
          isInterstitialLoaded = false;
          isLoadingInterstitial = false;
          setTimeout(() => preloadDivinationVideoAd(), 400);
          resolve(res);
        };

        const unsubClose = interInstance.addAdEventListener(AdEventType.CLOSED, () => {
          unsubClose();
          unsubErr();
          finish('shown_native_ad');
        });

        const unsubErr = interInstance.addAdEventListener(AdEventType.ERROR, () => {
          unsubClose();
          unsubErr();
          finish('use_fallback_modal');
        });

        interInstance.show().catch(() => {
          unsubClose();
          unsubErr();
          finish('use_fallback_modal');
        });
      });
    }

    return 'use_fallback_modal';
  } catch {
    return 'use_fallback_modal';
  }
}
