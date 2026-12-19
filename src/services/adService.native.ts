import mobileAds, {
  AdEventType,
  InterstitialAd,
  MaxAdContentRating,
  RewardedAd,
  RewardedAdEventType,
  RewardedInterstitialAd,
} from 'react-native-google-mobile-ads';
import { ADMOB_CONFIG } from '../config/adConfig';

export type AdPlayResult = 'shown_native_ad' | 'use_fallback_modal';
export type AdPlacementMode = 'initial_roast' | 'chat_interval';

let sdkInitialized = false;
let sdkInitPromise: Promise<void> | null = null;

let preloadedRewarded: RewardedAd | null = null;
let isRewardedLoaded = false;
let isLoadingRewarded = false;

let preloadedRewardedInterstitial: RewardedInterstitialAd | null = null;
let isRewardedInterstitialLoaded = false;
let isLoadingRewardedInterstitial = false;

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

function preloadRewardedInterstitial(): void {
  if (isLoadingRewardedInterstitial || isRewardedInterstitialLoaded) return;
  try {
    isLoadingRewardedInterstitial = true;
    const rewardedInter = RewardedInterstitialAd.createForAdRequest(
      ADMOB_CONFIG.ANDROID_REWARDED_INTERSTITIAL_UNIT_ID,
      { requestNonPersonalizedAdsOnly: false }
    );

    rewardedInter.addAdEventListener(RewardedAdEventType.LOADED, () => {
      preloadedRewardedInterstitial = rewardedInter;
      isRewardedInterstitialLoaded = true;
      isLoadingRewardedInterstitial = false;
    });

    rewardedInter.addAdEventListener(AdEventType.ERROR, () => {
      preloadedRewardedInterstitial = null;
      isRewardedInterstitialLoaded = false;
      isLoadingRewardedInterstitial = false;
    });

    rewardedInter.load();
  } catch {
    isLoadingRewardedInterstitial = false;
    isRewardedInterstitialLoaded = false;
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
  preloadRewardedInterstitial();
  preloadInterstitial();
}

interface ShowableFullscreenAd {
  addAdEventListener: (type: AdEventType, listener: () => void) => () => void;
  show: () => Promise<void>;
}

function showFullscreenInstance(
  adInstance: ShowableFullscreenAd,
  onClearSlot: () => void
): Promise<AdPlayResult> {
  return new Promise<AdPlayResult>((resolve) => {
    let settled = false;
    const finish = (res: AdPlayResult) => {
      if (settled) return;
      settled = true;
      onClearSlot();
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

export async function showNativeDivinationVideoAd(
  mode: AdPlacementMode = 'initial_roast'
): Promise<AdPlayResult> {
  try {
    if (!sdkInitialized && sdkInitPromise) {
      await Promise.race([
        sdkInitPromise,
        new Promise((r) => setTimeout(r, 1500)),
      ]);
    }

    // 아직 프리로드된 광고가 하나도 없으면 최대 2.4초 대기
    if (
      (!isRewardedLoaded || !preloadedRewarded) &&
      (!isRewardedInterstitialLoaded || !preloadedRewardedInterstitial) &&
      (!isInterstitialLoaded || !preloadedInterstitial)
    ) {
      preloadDivinationVideoAd();
      await new Promise((r) => setTimeout(r, 2400));
    }

    // [하이브리드 모드 A] 추가 상담 5회 대화마다 -> 무조건 5초 스킵 '일반 전면 광고' 최우선 (대화 이탈 방지!)
    if (mode === 'chat_interval') {
      if (isInterstitialLoaded && preloadedInterstitial) {
        return await showFullscreenInstance(preloadedInterstitial, () => {
          preloadedInterstitial = null;
          isInterstitialLoaded = false;
          isLoadingInterstitial = false;
        });
      }
      if (isRewardedInterstitialLoaded && preloadedRewardedInterstitial) {
        return await showFullscreenInstance(preloadedRewardedInterstitial, () => {
          preloadedRewardedInterstitial = null;
          isRewardedInterstitialLoaded = false;
          isLoadingRewardedInterstitial = false;
        });
      }
      return 'use_fallback_modal';
    }

    // [하이브리드 모드 B] 초회 8단계 사주 전체 풀이 -> 15~30초 '보상형 전면' 1순위 -> '5초 일반 전면' 2순위 -> '보상형' 최후 폴백
    if (isRewardedInterstitialLoaded && preloadedRewardedInterstitial) {
      return await showFullscreenInstance(preloadedRewardedInterstitial, () => {
        preloadedRewardedInterstitial = null;
        isRewardedInterstitialLoaded = false;
        isLoadingRewardedInterstitial = false;
      });
    }

    if (isInterstitialLoaded && preloadedInterstitial) {
      return await showFullscreenInstance(preloadedInterstitial, () => {
        preloadedInterstitial = null;
        isInterstitialLoaded = false;
        isLoadingInterstitial = false;
      });
    }

    if (isRewardedLoaded && preloadedRewarded) {
      return await showFullscreenInstance(preloadedRewarded, () => {
        preloadedRewarded = null;
        isRewardedLoaded = false;
        isLoadingRewarded = false;
      });
    }

    return 'use_fallback_modal';
  } catch {
    return 'use_fallback_modal';
  }
}
