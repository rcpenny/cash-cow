import Taro from '@tarojs/taro';

// 平台请求薄适配层（对齐 tech-design.md）：
// - H5 本地开发直连本地 Go 后端（http://127.0.0.1:8080）
// - 微信小程序正式版后续切 wx.cloud.callContainer（微信云托管内网）

const API_BASE = 'http://127.0.0.1:8080';
const DEV_OPENID = 'dev-openid-local';

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export interface RequestOptions {
  path: string;
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  data?: unknown;
  timeoutMs?: number;
}

export async function apiRequest<T>(opts: RequestOptions): Promise<T> {
  const method = opts.method || 'GET';
  const url = `${API_BASE}${opts.path}`;
  const timeout = opts.timeoutMs ?? 2500;

  if (process.env.TARO_ENV === 'weapp') {
    const res = await Taro.request<T & { error?: string }>({
      url,
      method,
      data: opts.data as any,
      timeout,
      header: {
        'Content-Type': 'application/json',
        'X-Dev-OpenID': DEV_OPENID,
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
        'X-Dev-OpenID': DEV_OPENID,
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
