import Taro from '@tarojs/taro';

// 平台请求薄适配层（对齐 tech-design.md）：
// - 微信小程序 + 配置了 TARO_APP_WX_CLOUD_ENV / TARO_APP_WX_CLOUD_SERVICE：
//   走 wx.cloud.callContainer（云托管内网，网关自动注入真实 X-WX-OPENID）
// - 微信小程序未配置云托管，或 H5 本地开发：
//   直连本地 Go 后端（默认 http://127.0.0.1:8080，带 X-Dev-OpenID）

export const API_BASE = process.env.TARO_APP_API_BASE || 'http://127.0.0.1:8080';
const WX_CLOUD_ENV = process.env.TARO_APP_WX_CLOUD_ENV || '';
const WX_CLOUD_SERVICE = process.env.TARO_APP_WX_CLOUD_SERVICE || '';
const DEFAULT_DEV_OPENID = 'dev-openid-local';

let cloudInited = false;

function getDevOpenID(): string {
  if (process.env.TARO_ENV !== 'weapp' && typeof localStorage !== 'undefined') {
    const custom = localStorage.getItem('cashcow_dev_openid')?.trim();
    if (custom) return custom;
  }
  return DEFAULT_DEV_OPENID;
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

interface RequestOptions {
  path: string;
  method?: 'GET' | 'POST';
  data?: unknown;
  timeoutMs?: number;
}

export async function apiRequest<T>(opts: RequestOptions): Promise<T> {
  const method = opts.method || 'GET';
  const url = `${API_BASE}${opts.path}`;
  const isCloudRun =
    process.env.TARO_ENV === 'weapp' && Boolean(WX_CLOUD_ENV && WX_CLOUD_SERVICE);
  const timeout = opts.timeoutMs ?? (isCloudRun ? 15000 : 8000);

  if (process.env.TARO_ENV === 'weapp') {
    const cloud = (Taro as any).cloud;
    if (WX_CLOUD_ENV && WX_CLOUD_SERVICE && cloud?.callContainer) {
      if (!cloudInited && typeof cloud.init === 'function') {
        cloud.init({ env: WX_CLOUD_ENV, traceUser: true });
        cloudInited = true;
      }
      const res = await cloud.callContainer({
        config: { env: WX_CLOUD_ENV },
        path: opts.path,
        method,
        data: opts.data,
        timeout,
        header: {
          'X-WX-SERVICE': WX_CLOUD_SERVICE,
          'Content-Type': 'application/json',
        },
      });
      let payload: any = res.data;
      if (typeof payload === 'string') {
        try {
          payload = JSON.parse(payload);
        } catch {
          // keep raw string if non-JSON
        }
      }
      if (res.statusCode >= 200 && res.statusCode < 300) {
        return payload as T;
      }
      const errMsg = payload?.error || `HTTP ${res.statusCode}`;
      throw new ApiError(res.statusCode, errMsg);
    }

    const res = await Taro.request<T & { error?: string }>({
      url,
      method,
      data: opts.data as any,
      timeout,
      header: {
        'Content-Type': 'application/json',
        'X-Dev-OpenID': DEFAULT_DEV_OPENID,
      },
    });
    if (res.statusCode >= 200 && res.statusCode < 300) {
      return res.data;
    }
    const errMsg = (res.data as any)?.error || `HTTP ${res.statusCode}`;
    throw new ApiError(res.statusCode, errMsg);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(url, {
      method,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'X-Dev-OpenID': getDevOpenID(),
      },
      body: opts.data !== undefined ? JSON.stringify(opts.data) : undefined,
    });
    if (!res.ok) {
      let errMsg = `HTTP ${res.status}`;
      try {
        const body = await res.json();
        if (body?.error) errMsg = body.error;
      } catch {
        // ignore JSON parse errors
      }
      throw new ApiError(res.status, errMsg);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}
