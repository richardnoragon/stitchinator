#!/bin/sh
set -eu
cd "$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
docker compose -f compose.yaml down
printf 'Stopped. Project and backup volumes have been retained.\n'
