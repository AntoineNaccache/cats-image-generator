#!/bin/bash
# Post-deployment smoke tests
# Usage: BASE_URL=https://your-api.com bash test/smoke.sh

set -e

BASE_URL=${BASE_URL:-http://localhost:3000}
PASS=0
FAIL=0

check() {
  local label=$1
  local expected=$2
  local actual=$3
  if [ "$actual" = "$expected" ]; then
    echo "  PASS: $label → $actual"
    PASS=$((PASS + 1))
  else
    echo "  FAIL: $label → $actual (expected $expected)"
    FAIL=$((FAIL + 1))
  fi
}

echo "Smoke tests against $BASE_URL"
echo "-----------------------------------"

# 1. Health check
STATUS=$(curl -s -o /dev/null -w "%{http_code}" -L "$BASE_URL/")
check "GET /" "200" "$STATUS"

# 2. Public cats list
STATUS=$(curl -s -o /dev/null -w "%{http_code}" -L "$BASE_URL/cats")
check "GET /cats (public)" "200" "$STATUS"

# 3. Protected route — no token must return 401
STATUS=$(curl -s -o /dev/null -w "%{http_code}" -L "$BASE_URL/cats/processed")
check "GET /cats/processed (no token)" "401" "$STATUS"

# 4. Auth profile — no token must return 401
STATUS=$(curl -s -o /dev/null -w "%{http_code}" -L "$BASE_URL/auth/profile")
check "GET /auth/profile (no token)" "401" "$STATUS"

# 5. Renaissance generate — no token must return 401
STATUS=$(curl -s -o /dev/null -w "%{http_code}" -L -X POST "$BASE_URL/cats/generate/renaissance")
check "POST /cats/generate/renaissance (no token)" "401" "$STATUS"

# 6. Fruit generate — no token must return 401
STATUS=$(curl -s -o /dev/null -w "%{http_code}" -L -X POST "$BASE_URL/cats/generate/fruit")
check "POST /cats/generate/fruit (no token)" "401" "$STATUS"

# 7. Name a cat — no token must return 401
STATUS=$(curl -s -o /dev/null -w "%{http_code}" -L -X PATCH "$BASE_URL/cats/some-id")
check "PATCH /cats/:id (no token)" "401" "$STATUS"

echo "-----------------------------------"
echo "Results: $PASS passed, $FAIL failed"

if [ "$FAIL" -gt 0 ]; then
  exit 1
fi
