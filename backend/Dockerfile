# Multi-stage build for WeChat Cloud Run (fast cold-start, minimal image)
FROM golang:1.23-alpine AS builder
WORKDIR /app
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -ldflags="-s -w" -o /cashcow-server ./cmd/server \
 && CGO_ENABLED=0 GOOS=linux go build -ldflags="-s -w" -o /cashcow-cron ./cmd/cron

FROM alpine:3.20
RUN apk --no-cache add ca-certificates tzdata
ENV TZ=Asia/Shanghai
ENV PORT=8080
WORKDIR /app
COPY --from=builder /cashcow-server /app/cashcow-server
COPY --from=builder /cashcow-cron /app/cashcow-cron
EXPOSE 8080
ENTRYPOINT ["/app/cashcow-server"]
