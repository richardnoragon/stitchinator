#!/bin/sh
set -eu
cd "$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
docker info >/dev/null
docker compose version >/dev/null
if command -v sha256sum >/dev/null 2>&1; then
  sha256sum -c SHA256SUMS
else
  shasum -a 256 -c SHA256SUMS
fi
docker load --input stitchinator-image.tar.gz
docker compose -f compose.yaml up -d --no-build --pull never
printf '\nStitchinator: http://127.0.0.1:%s\n' "${STITCHINATOR_PORT:-8080}"
printf 'Startup can take a few seconds. Stop with: sh stop.sh\n'
