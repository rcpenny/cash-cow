package middleware

import (
	"context"
	"net/http"
	"strings"
)

type ctxKey string

const (
	openIDKey  ctxKey = "wx_openid"
	unionIDKey ctxKey = "wx_unionid"
)

func isPublicOrAdminPath(path string) bool {
	return path == "/api/v1/health" ||
		path == "/admin/feedbacks" ||
		strings.HasPrefix(path, "/api/v1/admin/")
}

// Auth 独立鉴权中间件（对齐 tech-design.md 解耦约定）：
// - 微信云托管生产环境自动注入 X-WX-OPENID / X-WX-UNIONID
// - 生产模式（allowDev=false）严禁通过 X-Dev-OpenID 伪造身份
// - 管理端接口（/admin/feedbacks, /api/v1/admin/*）由 X-Admin-Token 独立鉴权
func Auth(allowDev bool, defaultOpenID string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.Method == http.MethodOptions || isPublicOrAdminPath(r.URL.Path) {
				next.ServeHTTP(w, r)
				return
			}

			openID := r.Header.Get("X-WX-OPENID")
			if openID == "" && allowDev {
				openID = r.Header.Get("X-Dev-OpenID")
			}
			if openID == "" && allowDev {
				openID = defaultOpenID
			}
			if openID == "" {
				w.Header().Set("Content-Type", "application/json; charset=utf-8")
				w.WriteHeader(http.StatusUnauthorized)
				_, _ = w.Write([]byte(`{"error":"missing X-WX-OPENID"}`))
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
