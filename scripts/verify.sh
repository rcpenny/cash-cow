#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LOCAL_LEDGER="${ROOT_DIR}/backend/data/dev-openid-local.json"
LEDGER_EXISTED_BEFORE=0
LEDGER_SHA_BEFORE=""

if [[ -f "${LOCAL_LEDGER}" ]]; then
  LEDGER_EXISTED_BEFORE=1
  LEDGER_SHA_BEFORE="$(shasum -a 256 "${LOCAL_LEDGER}" | awk '{print $1}')"
fi

echo "============================================================"
echo "OAKTREE CLUB — Full-Stack Verification Gate"
echo "Root: ${ROOT_DIR}"
if [[ "${LEDGER_EXISTED_BEFORE}" -eq 1 ]]; then
  echo "Ledger guard: ${LOCAL_LEDGER} (sha256=${LEDGER_SHA_BEFORE:0:12}...)"
fi
echo "============================================================"

echo ""
echo "[1/7] Backend static analysis (go vet ./...)"
(cd "${ROOT_DIR}/backend" && go vet ./...)

echo ""
echo "[2/7] Backend unit & E2E contract tests with race detector (go test -race ./...)"
(cd "${ROOT_DIR}/backend" && go test -race -count=1 ./...)

echo ""
echo "[3/7] Frontend TypeScript typecheck (npm run typecheck)"
(cd "${ROOT_DIR}/frontend" && npm run typecheck)

echo ""
echo "[4/7] Frontend domain unit tests (node --test scripts/domain.test.mjs)"
(cd "${ROOT_DIR}/frontend" && node --test scripts/domain.test.mjs)

echo ""
echo "[5/7] WeChat Mini Program production build (npm run build:weapp)"
(cd "${ROOT_DIR}/frontend" && npm run build:weapp)

echo ""
echo "[6/7] H5 production build (npm run build:h5)"
(cd "${ROOT_DIR}/frontend" && npm run build:h5)

echo ""
echo "[7/7] Structural invariant linter (node scripts/lint-invariants.mjs)"
(cd "${ROOT_DIR}" && node scripts/lint-invariants.mjs)

if [[ "${LEDGER_EXISTED_BEFORE}" -eq 1 ]]; then
  if [[ ! -f "${LOCAL_LEDGER}" ]]; then
    echo "[FAIL] Local ledger file was deleted during verification: ${LOCAL_LEDGER}" >&2
    exit 1
  fi
  LEDGER_SHA_AFTER="$(shasum -a 256 "${LOCAL_LEDGER}" | awk '{print $1}')"
  if [[ "${LEDGER_SHA_BEFORE}" != "${LEDGER_SHA_AFTER}" ]]; then
    echo "[FAIL] Local ledger file was mutated during verification: ${LOCAL_LEDGER}" >&2
    echo "  before: ${LEDGER_SHA_BEFORE}" >&2
    echo "  after:  ${LEDGER_SHA_AFTER}" >&2
    exit 1
  fi
  echo ""
  echo "[PASS] Local ledger integrity verified (${LOCAL_LEDGER} unchanged)."
elif [[ -f "${LOCAL_LEDGER}" ]]; then
  echo "[FAIL] Local ledger file was unexpectedly created during verification: ${LOCAL_LEDGER}" >&2
  exit 1
fi

echo ""
echo "============================================================"
echo "ALL 7 VERIFICATION GATES PASSED"
echo "============================================================"
