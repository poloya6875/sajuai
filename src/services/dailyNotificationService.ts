import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

export interface DailyAlarmSetting {
  enabled: boolean;
  hour: number; // 0~23
  minute: number; // 0~59
  hasAskedInitialPrompt: boolean;
}

const ALARM_STORAGE_KEY = '@sajuai_daily_fortune_alarm_v1';
const ANDROID_CHANNEL_ID = 'daily-fortune-channel';

const DEFAULT_SETTING: DailyAlarmSetting = {
  enabled: false,
  hour: 8,
  minute: 0,
  hasAskedInitialPrompt: false,
};

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

export async function loadDailyAlarmSetting(): Promise<DailyAlarmSetting> {
  try {
    const raw = await AsyncStorage.getItem(ALARM_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTING;
    const parsed = JSON.parse(raw) as Partial<DailyAlarmSetting>;
    return {
      enabled: Boolean(parsed.enabled),
      hour: typeof parsed.hour === 'number' ? parsed.hour : 8,
      minute: typeof parsed.minute === 'number' ? parsed.minute : 0,
      hasAskedInitialPrompt: Boolean(parsed.hasAskedInitialPrompt),
    };
  } catch {
    return DEFAULT_SETTING;
  }
}

export async function markAlarmPromptAsked(): Promise<DailyAlarmSetting> {
  const current = await loadDailyAlarmSetting();
  const next: DailyAlarmSetting = { ...current, hasAskedInitialPrompt: true };
  await AsyncStorage.setItem(ALARM_STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function formatAlarmTimeKo(hour: number, minute: number): string {
  const period = hour < 12 ? '오전' : '오후';
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  const mm = String(minute).padStart(2, '0');
  return `${period} ${h12}:${mm}`;
}

export async function scheduleDailyFortuneAlarm(
  hour: number,
  minute: number,
  userIljuLabel?: string
): Promise<{ ok: boolean; setting: DailyAlarmSetting; message: string }> {
  const nextSetting: DailyAlarmSetting = {
    enabled: true,
    hour,
    minute,
    hasAskedInitialPrompt: true,
  };

  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(ALARM_STORAGE_KEY, JSON.stringify(nextSetting));
    return {
      ok: true,
      setting: nextSetting,
      message: `${formatAlarmTimeKo(hour, minute)}로 저장했습니다. (푸시 알림은 안드로이드 앱에서 울립니다)`,
    };
  }

  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
        name: '오늘의 운세 알림',
        importance: 4, // AndroidImportance.HIGH
        vibrationPattern: [0, 200, 150, 200],
      });
    }

    const perm = await Notifications.getPermissionsAsync();
    let finalStatus = perm.status;
    if (finalStatus !== 'granted') {
      const req = await Notifications.requestPermissionsAsync();
      finalStatus = req.status;
    }

    if (finalStatus !== 'granted') {
      const declined: DailyAlarmSetting = {
        ...nextSetting,
        enabled: false,
      };
      await AsyncStorage.setItem(ALARM_STORAGE_KEY, JSON.stringify(declined));
      return {
        ok: false,
        setting: declined,
        message: '알림 권한이 허용되지 않아 예약할 수 없습니다. 기기 설정에서 알림을 켜 주세요.',
      };
    }

    await Notifications.cancelAllScheduledNotificationsAsync();
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '일월성신 : 현묵 — 오늘의 운세',
        body: userIljuLabel
          ? `${userIljuLabel} 팔자에 맞춰 오늘의 일진과 조심할 점을 확인해 보거라.`
          : '오늘의 일진과 네 사주의 흐름을 확인해 보거라.',
        data: { openScreen: 'daily_fortune' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
        channelId: ANDROID_CHANNEL_ID,
      },
    });

    await AsyncStorage.setItem(ALARM_STORAGE_KEY, JSON.stringify(nextSetting));
    return {
      ok: true,
      setting: nextSetting,
      message: `매일 ${formatAlarmTimeKo(hour, minute)}에 오늘의 운세 알림을 보내드립니다.`,
    };
  } catch {
    return {
      ok: false,
      setting: await loadDailyAlarmSetting(),
      message: '알림 예약 중 오류가 발생했습니다.',
    };
  }
}

export async function disableDailyFortuneAlarm(): Promise<DailyAlarmSetting> {
  if (Platform.OS !== 'web') {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
    } catch {
      // 무시
    }
  }
  const current = await loadDailyAlarmSetting();
  const next: DailyAlarmSetting = {
    ...current,
    enabled: false,
    hasAskedInitialPrompt: true,
  };
  await AsyncStorage.setItem(ALARM_STORAGE_KEY, JSON.stringify(next));
  return next;
}
