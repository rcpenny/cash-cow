#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo "============================================================"
echo "OAKTREE CLUB — Full-Stack Verification Gate"
echo "Root: ${ROOT_DIR}"
echo "============================================================"

echo ""
echo "[1/6] Backend static analysis (go vet ./...)"
(cd "${ROOT_DIR}/backend" && go vet ./...)

echo ""
echo "[2/6] Backend unit & E2E contract tests with race detector (go test -race ./...)"
(cd "${ROOT_DIR}/backend" && go test -race -count=1 ./...)

echo ""
echo "[3/6] Frontend TypeScript typecheck (npm run typecheck)"
(cd "${ROOT_DIR}/frontend" && npm run typecheck)

echo ""
echo "[4/6] Frontend domain unit tests (node --test scripts/domain.test.mjs)"
(cd "${ROOT_DIR}/frontend" && node --test scripts/domain.test.mjs)

echo ""
echo "[5/6] WeChat Mini Program production build (npm run build:weapp)"
(cd "${ROOT_DIR}/frontend" && npm run build:weapp)

echo ""
echo "[6/6] Structural invariant linter (node scripts/lint-invariants.mjs)"
(cd "${ROOT_DIR}" && node scripts/lint-invariants.mjs)

echo ""
echo "============================================================"
echo "ALL 6 VERIFICATION GATES PASSED"
echo "============================================================"
