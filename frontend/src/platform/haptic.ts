import Taro from '@tarojs/taro';

export function triggerHaptic(type: 'light' | 'medium' | 'heavy' = 'light'): void {
  try {
    if (process.env.TARO_ENV === 'weapp') {
      Taro.vibrateShort({ type });
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      const map = { light: 10, medium: 16, heavy: [14, 26, 16] as number[] };
      navigator.vibrate(map[type]);
    }
  } catch {
    // ignore unsupported environments
  }
}
