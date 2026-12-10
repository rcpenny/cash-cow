import Taro from '@tarojs/taro';

const STORAGE_KEY = 'cash_cow_group_state_v1';

export function loadPersistedState<T>(): T | null {
  try {
    const raw = Taro.getStorageSync(STORAGE_KEY);
    if (!raw) return null;
    return typeof raw === 'string' ? (JSON.parse(raw) as T) : (raw as T);
  } catch {
    return null;
  }
}

export function savePersistedState<T>(data: T): void {
  try {
    Taro.setStorageSync(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}

export function clearPersistedState(): void {
  try {
    Taro.removeStorageSync(STORAGE_KEY);
  } catch {
    // ignore
  }
}
