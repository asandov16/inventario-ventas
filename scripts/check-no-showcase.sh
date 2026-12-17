#!/usr/bin/env bash
# Fails if a build meant for staging or production carries the /muestra sample page of the
# Interface v2 components (Stage 6). Only development and the E2E build include it.
# Usage: scripts/check-no-showcase.sh web/dist
set -euo pipefail

dist="${1:?usage: check-no-showcase.sh <dist dir>}"
if find "$dist" -type f -iname '*showcase*' | grep -q .; then
  echo "::error::The sample page (/muestra) is in this build; it must not be published."
  exit 1
fi
echo "No sample page in the build."
