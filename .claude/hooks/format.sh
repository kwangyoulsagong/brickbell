#!/usr/bin/env bash
# PostToolUse(Edit|Write): 편집한 파일만 포맷. 도구가 없으면 조용히 넘어간다(스캐폴딩 전에도 안전).
set -uo pipefail
FILE=$(python3 -I -c 'import json,sys; print(json.load(sys.stdin).get("tool_input",{}).get("file_path",""))' 2>/dev/null || true)
[ -z "$FILE" ] || [ ! -f "$FILE" ] && exit 0
case "$FILE" in
  *.ts|*.tsx|*.js|*.mjs|*.json|*.css|*.md|*.graphql)
    [[ "$FILE" == */__generated__/* ]] && exit 0
    command -v pnpm >/dev/null && [ -f node_modules/.bin/prettier ] && pnpm exec prettier --write "$FILE" >/dev/null 2>&1 || true ;;
  *.py)
    command -v uv >/dev/null && [ -f apps/api/pyproject.toml ] && (cd apps/api && uv run ruff format "$FILE" >/dev/null 2>&1 && uv run ruff check --fix "$FILE" >/dev/null 2>&1) || true ;;
esac
exit 0
