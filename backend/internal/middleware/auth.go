package middleware

import (
	"context"
	"net/http"
)

type ctxKey string

const (
	openIDKey  ctxKey = "wx_openid"
	unionIDKey ctxKey = "wx_unionid"
)

// Auth 独立鉴权中间件（对齐 tech-design.md 解耦约定）：
// - 微信云托管生产环境自动注入 X-WX-OPENID / X-WX-UNIONID
// - 本地开发模式允许回退到默认测试 OpenID，业务代码零感知
// - 健康检查与微信支付异步回调跳过用户 OpenID 鉴权
func Auth(allowDev bool, defaultOpenID string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.Method == http.MethodOptions ||
				r.URL.Path == "/api/v1/health" ||
				r.URL.Path == "/api/v1/webhooks/wxpay" {
				next.ServeHTTP(w, r)
				return
			}

			openID := r.Header.Get("X-WX-OPENID")
			if openID == "" {
				openID = r.Header.Get("X-Dev-OpenID")
			}
			if openID == "" && allowDev {
				openID = defaultOpenID
			}
			if openID == "" {
				w.Header().Set("Content-Type", "application/json; charset=utf-8")
				w.WriteHeader(http.StatusUnauthorized)
				_, _ = w.Write([]byte(`{"code":"UNAUTHORIZED","error":"missing X-WX-OPENID"}`))
				return
			}

			ctx := context.WithValue(r.Context(), openIDKey, openID)
			if unionID := r.Header.Get("X-WX-UNIONID"); unionID != "" {
				ctx = context.WithValue(ctx, unionIDKey, unionID)
			}
			next.ServeHTTP(w, r.WithContext(ctx))
		})
	}
}

func OpenIDFromContext(ctx context.Context) string {
	v, _ := ctx.Value(openIDKey).(string)
	return v
}
