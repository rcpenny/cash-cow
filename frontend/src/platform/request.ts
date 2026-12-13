import Taro from '@tarojs/taro';

// 平台请求薄适配层（对齐 tech-design.md）：
// - H5 本地开发直连本地 Go 后端（http://127.0.0.1:8080）
// - 微信小程序正式版后续切 wx.cloud.callContainer（微信云托管内网）

const API_BASE = 'http://127.0.0.1:8080';
const DEV_OPENID = 'dev-openid-local';

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export function isApiError(err: unknown): err is ApiError {
  return err instanceof ApiError;
}

export interface RequestOptions {
  path: string;
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  data?: unknown;
  timeoutMs?: number;
}

function parseErrorBody(status: number, body: unknown): ApiError {
  if (body && typeof body === 'object') {
    const obj = body as Record<string, unknown>;
    const code = typeof obj.code === 'string' && obj.code ? obj.code : `HTTP_${status}`;
    const message =
      typeof obj.error === 'string' && obj.error
        ? obj.error
        : typeof obj.message === 'string' && obj.message
          ? obj.message
          : `HTTP ${status}`;
    return new ApiError(status, code, message);
  }
  return new ApiError(status, `HTTP_${status}`, `HTTP ${status}`);
}

export async function apiRequest<T>(opts: RequestOptions): Promise<T> {
  const method = opts.method || 'GET';
  const url = `${API_BASE}${opts.path}`;
  const timeout = opts.timeoutMs ?? 2500;

  if (process.env.TARO_ENV === 'weapp') {
    const res = await Taro.request<T>({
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
    throw parseErrorBody(res.statusCode, res.data);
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
    const text = await res.text();
    let parsed: unknown = undefined;
    if (text) {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = text;
      }
    }
    if (!res.ok) {
      throw parseErrorBody(res.status, parsed);
    }
    return parsed as T;
  } finally {
    clearTimeout(timer);
  }
}
