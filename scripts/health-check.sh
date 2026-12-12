#!/usr/bin/env bash
# Daily health check of production (F8-T08), run by .github/workflows/health.yml.
# Uses only the public URL and anon key. Fails (and GitHub emails the owner) when
# the project does not answer, or when ping() is missing after the first release.
#
# Usage: health-check.sh <supabase-url> <anon-key> <has-release: true|false>
set -uo pipefail

url="${1%/}"
key="$2"
has_release="$3"

if [[ ! "$url" =~ ^https://[a-z0-9]+\.supabase\.co$ ]]; then
  echo "::error::PROD_SUPABASE_URL must be the bare project URL (https://<ref>.supabase.co)"
  exit 1
fi

auth_status=$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 \
  -H "apikey: $key" "$url/auth/v1/health")
if [ "$auth_status" != "200" ]; then
  echo "::error::Production does not answer (auth health returned $auth_status). Paused? See docs/runbooks/proyecto-pausado.md"
  exit 1
fi
echo "Auth service answers (200)."

ping_status=$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 -X POST \
  -H "apikey: $key" -H "Authorization: Bearer $key" -H 'Content-Type: application/json' \
  -d '{}' "$url/rest/v1/rpc/ping")
if [ "$ping_status" = "200" ]; then
  echo "ping() answers (200)."
  exit 0
fi
if [ "$has_release" = "true" ]; then
  echo "::error::ping() returned $ping_status. The database is not answering as it should."
  exit 1
fi
echo "::notice::ping() returned $ping_status; expected until the first release creates the schema (v0.1.0)."
