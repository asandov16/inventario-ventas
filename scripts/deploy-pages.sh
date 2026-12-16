#!/usr/bin/env bash
# Publishes a built app to the Cloudflare Pages project as a branch deployment (ADR-038).
# Usage: deploy-pages.sh <dist-dir> <branch> <commit-sha>
# Needs CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID, WRANGLER_VERSION and PAGES_PROJECT in the environment.
#
# Wrangler runs from a temporary folder outside the pnpm workspace (it refuses to manage
# Pages projects from a workspace root) and is pinned to an exact version. It is not a
# project dependency so that every CI job does not have to install it.
set -euo pipefail

dist_dir="$1"
branch="$2"
commit="$3"
production_branch="production" # Only release.yml deploys here (ADR-043).

workdir="$(mktemp -d)"
cd "$workdir"
wrangler=(npx --yes "wrangler@${WRANGLER_VERSION}")

# Create the project the first time (Direct Upload).
if ! "${wrangler[@]}" pages project list 2>/dev/null | grep -q "\b${PAGES_PROJECT}\b"; then
  "${wrangler[@]}" pages project create "$PAGES_PROJECT" --production-branch="$production_branch"
fi

log="$workdir/deploy.log"
"${wrangler[@]}" pages deploy "$dist_dir" \
  --project-name="$PAGES_PROJECT" \
  --branch="$branch" \
  --commit-hash="$commit" \
  --commit-dirty=true | tee "$log"

# The project's subdomain is assigned by Cloudflare (inv-web.pages.dev was taken), so the
# stable branch address is read from wrangler's output instead of being assumed.
# Production deployments print no alias line; `|| true` keeps `set -eo pipefail` from
# treating that missing line as a failed deploy (it did on the first release, v0.1.0).
url="$(grep -oE 'Deployment alias URL: https://[^ ]+' "$log" | awk '{print $4}' | tail -n 1 || true)"
if [ -z "$url" ]; then
  url="$(grep -oE 'https://[a-z0-9.-]+\.pages\.dev' "$log" | tail -n 1 || true)"
fi
if [ -z "$url" ]; then
  echo "Wrangler did not print a deployment address; see the log above." >&2
  exit 1
fi
echo "Published at ${url}"
if [ -n "${GITHUB_OUTPUT:-}" ]; then
  echo "url=${url}" >> "$GITHUB_OUTPUT"
fi
