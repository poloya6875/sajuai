import { NativeModules, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const AD_FREE_PRODUCT_ID = 'saju_remove_ads';
const AD_FREE_STORAGE_KEY = '@sajuai_adfree_owned_v1';

interface NativeAdFreeBilling {
  queryProductPrice: (productId: string) => Promise<string>;
  purchaseAdFree: (productId: string) => Promise<boolean>;
  restorePurchases: (productId: string) => Promise<boolean>;
}

function getNativeBilling(): NativeAdFreeBilling | null {
  if (Platform.OS !== 'android') return null;
  const mod = NativeModules?.AdFreeBilling as NativeAdFreeBilling | undefined;
  return mod ?? null;
}

export async function loadCachedAdFreeState(): Promise<boolean> {
  try {
    const raw = await AsyncStorage.getItem(AD_FREE_STORAGE_KEY);
    return raw === 'true';
  } catch {
    return false;
  }
}

export async function syncAdFreePurchaseFromStore(): Promise<boolean> {
  const native = getNativeBilling();
  if (!native) {
    return await loadCachedAdFreeState();
  }
  try {
    const owned = await native.restorePurchases(AD_FREE_PRODUCT_ID);
    await AsyncStorage.setItem(AD_FREE_STORAGE_KEY, owned ? 'true' : 'false');
    return owned;
  } catch {
    return await loadCachedAdFreeState();
  }
}

export async function fetchAdFreePriceLabel(): Promise<string> {
  const native = getNativeBilling();
  if (!native) return '$2.99';
  try {
    const formatted = await native.queryProductPrice(AD_FREE_PRODUCT_ID);
    return formatted && formatted.trim().length > 0 ? formatted.trim() : '$2.99';
  } catch {
    return '$2.99';
  }
}

export async function buyAdFree(): Promise<{
  purchased: boolean;
  message?: string;
}> {
  const native = getNativeBilling();
  if (!native) {
    return {
      purchased: false,
      message: 'Google Play 앱에서 결제할 수 있습니다.',
    };
  }
  try {
    const ok = await native.purchaseAdFree(AD_FREE_PRODUCT_ID);
    if (ok) {
      await AsyncStorage.setItem(AD_FREE_STORAGE_KEY, 'true');
      return { purchased: true, message: '광고제거가 적용되었습니다.' };
    }
    return { purchased: false };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '결제를 진행할 수 없습니다.';
    return { purchased: false, message: msg };
  }
}

export async function restoreAdFreePurchase(): Promise<{
  restored: boolean;
  message: string;
}> {
  const native = getNativeBilling();
  if (!native) {
    return {
      restored: false,
      message: 'Google Play 앱에서 구매 복원을 이용할 수 있습니다.',
    };
  }
  try {
    const owned = await native.restorePurchases(AD_FREE_PRODUCT_ID);
    await AsyncStorage.setItem(AD_FREE_STORAGE_KEY, owned ? 'true' : 'false');
    return owned
      ? { restored: true, message: '구매 내역이 복원되어 광고가 제거되었습니다.' }
      : { restored: false, message: '복원할 구매 내역이 없습니다.' };
  } catch {
    return { restored: false, message: '구매 내역 확인 중 오류가 발생했습니다.' };
  }
}
