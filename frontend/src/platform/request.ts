// 平台请求薄适配层（对齐 tech-design.md）：
// - H5 本地开发走 Mock / fetch
// - 微信小程序正式版走 wx.cloud.callContainer（微信云托管内网）

export interface RequestOptions {
  path: string;
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  data?: Record<string, unknown>;
}

export async function apiRequest<T>(_opts: RequestOptions): Promise<T> {
  throw new Error('Backend API not connected yet — currently running in local mock mode.');
}
