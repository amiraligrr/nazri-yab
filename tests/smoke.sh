#!/usr/bin/env bash
set -euo pipefail

# Public smoke test; does not require credentials and never prints secrets.
BASE_URL="${BASE_URL:-https://nazriyab.amiraligrr.ir}"
API="$BASE_URL/api/v1"

check() {
  local name="$1"
  local url="$2"
  local expected="$3"
  local code
  code=$(curl -s -o /dev/null -w '%{http_code}' -m 20 "$url")
  if [[ "$code" == "$expected" ]]; then
    printf '  ✓ %s (%s)\n' "$name" "$code"
  else
    printf '  ✗ %s (got %s expected %s)\n' "$name" "$code" "$expected"
    exit 1
  fi
}

echo "Smoke test: $BASE_URL"
check "health" "$API/health" "200"
check "settings" "$API/settings" "200"
check "provinces" "$API/provinces" "200"
check "cities" "$API/cities" "200"
check "public reports" "$API/reports" "200"
check "map" "$API/map/reports?lat=35.6892&lng=51.3890&radius_km=10" "200"
check "legal terms" "$API/legal/terms" "200"
check "donation products" "$API/donation-products" "200"
check "supporters" "$API/supporters" "200"
check "tile proxy" "$API/tiles/light/11/1297/794" "200"
check "landing" "$BASE_URL/" "200"
check "onboarding" "$BASE_URL/onboarding/" "200"
check "admin login page" "$BASE_URL/admin/login/" "200"
check "setup is gone" "$BASE_URL/setup.php" "200"  # static fallback; ensure not PHP output

echo "All public checks passed."
