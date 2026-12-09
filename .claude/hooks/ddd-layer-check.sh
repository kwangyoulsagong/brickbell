#!/usr/bin/env bash
# DDD 레이어 검사 (apps/api/contexts). domain 은 프레임워크 금지, application 은 ORM·interfaces 금지.
# PreToolUse(Edit|Write) 훅 또는 --scan <dir>. exit 2 = 위반
set -uo pipefail
check_content() {
  local file="$1" content="$2" bad=0
  [[ "$file" == *apps/api/contexts/*.py ]] || return 0
  if [[ "$file" == */domain/* ]]; then
    if printf '%s\n' "$content" | grep -nE '^\s*(from|import)\s+(django|strawberry|celery|requests|httpx|redis)\b' >&2; then
      echo "DDD 위반: domain 레이어에서 프레임워크 import — $file" >&2; bad=1; fi
    if printf '%s\n' "$content" | grep -nE '^\s*from\s+\S*\.(application|infrastructure|interfaces)\b' >&2; then
      echo "DDD 위반: domain → 상위 레이어 import — $file" >&2; bad=1; fi
  fi
  if [[ "$file" == */application/* ]]; then
    if printf '%s\n' "$content" | grep -nE '^\s*from\s+\S*\.(interfaces|infrastructure\.models)\b|^\s*from\s+django\.db\.models\b' >&2; then
      echo "DDD 위반: application 에서 interfaces/ORM 직접 import — $file" >&2; bad=1; fi
  fi
  return $bad
}
if [ "${1:-}" = "--scan" ]; then
  dir="${2:-apps/api/contexts}"; fail=0
  while IFS= read -r f; do check_content "$f" "$(cat "$f")" || fail=1; done < <(find "$dir" -type f -name '*.py' 2>/dev/null)
  [ $fail -eq 0 ] && echo "DDD: 위반 없음"; exit $([ $fail -eq 0 ] && echo 0 || echo 2)
fi
INPUT=$(cat)
FILE=$(printf '%s' "$INPUT" | python3 -I -c 'import json,sys; d=json.load(sys.stdin).get("tool_input",{}); print(d.get("file_path",""))' 2>/dev/null || true)
CONTENT=$(printf '%s' "$INPUT" | python3 -I -c 'import json,sys; d=json.load(sys.stdin).get("tool_input",{}); print(d.get("new_string") or d.get("content") or "")' 2>/dev/null || true)
[ -z "$FILE" ] && exit 0
check_content "$FILE" "$CONTENT" || { echo "server-ddd.md 의 레이어 방향을 지켜 주세요." >&2; exit 2; }
exit 0
