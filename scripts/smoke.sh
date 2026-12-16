#!/usr/bin/env bash
# Read-only smoke test after a deploy (ADR-043). Signs in with nobody and writes nothing.
#   - the site serves the version just built (same entry script as dist/index.html);
#   - the manifest answers;
#   - the security headers are there, with this environment's Supabase in connect-src;
#   - the database answers ping() (scripts/health-check.sh).
#
# Usage: smoke.sh <app-url> <dist-dir> <supabase-url> <anon-key>
set -uo pipefail

app="${1%/}"
dist="$2"
supabase="${3%/}"
key="$4"
fail() { echo "::error::$1"; exit 1; }

expected=$(grep -oE 'src="/assets/index-[^"]+\.js"' "$dist/index.html" | head -n 1)
[ -n "$expected" ] || fail "dist/index.html has no entry script"

# Pages can take a few seconds to serve a new deployment everywhere.
for attempt in $(seq 1 12); do
  served=$(curl -s --max-time 20 "$app/" | grep -oE 'src="/assets/index-[^"]+\.js"' | head -n 1)
  [ "$served" = "$expected" ] && break
  [ "$attempt" = 12 ] && fail "$app does not serve the new version (expected $expected, got ${served:-nothing})"
  sleep 10
done
echo "Serves the new version ($expected)."

manifest=$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 "$app/manifest.webmanifest")
[ "$manifest" = "200" ] || fail "manifest.webmanifest returned $manifest"
echo "Manifest answers (200)."

headers=$(curl -sI --max-time 20 "$app/" | tr -d '\r' | tr '[:upper:]' '[:lower:]')
supabase_lower=$(printf '%s' "$supabase" | tr '[:upper:]' '[:lower:]')
csp=$(grep '^content-security-policy:' <<< "$headers")
[ -n "$csp" ] || fail "No Content-Security-Policy header"
grep -qF "connect-src 'self' ${supabase_lower}" <<< "$csp" || fail "The CSP does not allow this environment's Supabase"
grep -q "frame-ancestors 'none'" <<< "$csp" || fail "The CSP lost frame-ancestors"
grep -q '^x-content-type-options: nosniff' <<< "$headers" || fail "X-Content-Type-Options is missing"
echo "Security headers in place."

bash "$(dirname "$0")/health-check.sh" "$supabase" "$key" true
