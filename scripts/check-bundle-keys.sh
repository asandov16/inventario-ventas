#!/usr/bin/env bash
# Fails if a built web bundle carries anything but the public Supabase key (F9-T05, CLAUDE.md:
# "the service role key never reaches web/"). Looks for secret-style keys (sb_secret_…) and
# for JWTs whose role is service_role. Prints file names and counts only, never a key.
# Usage: scripts/check-bundle-keys.sh web/dist
set -euo pipefail

dist="${1:?usage: check-bundle-keys.sh <dist dir>}"
[ -d "$dist" ] || { echo "::error::No build at $dist"; exit 1; }

failures=0
# Source maps hold library sources (which mention the words); only what is served as code counts.
while IFS= read -r -d '' file; do
  if grep -qE 'sb_secret_[A-Za-z0-9_-]{10,}' "$file"; then
    echo "::error::A secret key (sb_secret_…) is in ${file#"$dist"/}"
    failures=$((failures + 1))
  fi
  while IFS= read -r payload; do
    [ -n "$payload" ] || continue
    padded="$payload$(printf '%*s' $(((4 - ${#payload} % 4) % 4)) '' | tr ' ' '=')"
    decoded=$(printf '%s' "$padded" | tr '_-' '/+' | base64 -d 2>/dev/null || true)
    if printf '%s' "$decoded" | grep -q '"role"[[:space:]]*:[[:space:]]*"service_role"'; then
      echo "::error::A service_role key is in ${file#"$dist"/}"
      failures=$((failures + 1))
    fi
  done < <(grep -oE 'eyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+' "$file" | cut -d. -f2 | sort -u)
done < <(find "$dist" -type f ! -name '*.map' -print0)

if [ "$failures" -gt 0 ]; then
  exit 1
fi
echo "Bundle check OK: only public keys in $(find "$dist" -type f ! -name '*.map' | wc -l | tr -d ' ') files"
