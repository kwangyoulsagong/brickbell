#!/usr/bin/env bash
# DB 를 켜고 웹 · 서버 · 워커 · 스토리북을 띄운다. Ctrl+C 를 누르면 전부 끈다. `pnpm dev` 가 부른다.
set -euo pipefail
cd "$(dirname "$0")/.."

stop_services() {
  trap - EXIT INT TERM HUP
  bash scripts/services.sh stop
}
trap stop_services EXIT
# turbo 가 먼저 끝나기를 기다렸다가 EXIT 에서 DB 를 끈다
trap : INT TERM HUP

bash scripts/setup-env.sh
bash scripts/services.sh start
(cd apps/api && uv run python manage.py migrate --verbosity 0)
echo "웹 http://localhost:3000 · 서버 http://localhost:8000/graphql · 스토리북 http://localhost:6006"
pnpm exec turbo run dev || true
