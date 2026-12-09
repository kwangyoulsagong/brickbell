#!/usr/bin/env bash
# FSD 레이어 검사 (apps/web/src). PreToolUse(Edit|Write) 훅 또는 --scan <dir> 로 실행.
# exit 0 = 통과, exit 2 = 위반(편집 차단, stderr 가 Claude 에게 전달됨)
set -uo pipefail
RANK() { case "$1" in shared) echo 1;; entities) echo 2;; features) echo 3;; widgets) echo 4;; views) echo 5;; *) echo 0;; esac; }

check_content() { # $1=file path  $2=content
  local file="$1" content="$2"
  [[ "$file" == *apps/web/src/* ]] || return 0
  local rel="${file#*apps/web/src/}" layer slice
  layer="${rel%%/*}"; slice="$(echo "$rel" | cut -d/ -f2)"
  local mine; mine=$(RANK "$layer"); [ "$mine" -eq 0 ] && return 0
  local bad=0
  while IFS= read -r line; do
    tgt=$(echo "$line" | sed -nE "s#.*from ['\"]@/(shared|entities|features|widgets|views)(/([^/'\"]+))?.*#\1 \3#p")
    [ -z "$tgt" ] && continue
    tl="${tgt%% *}"; ts="${tgt#* }"; tr=$(RANK "$tl")
    if [ "$tr" -gt "$mine" ]; then echo "FSD 위반: $layer → $tl (상향 import) — $file" >&2; bad=1; fi
    if [ "$tl" = "$layer" ] && [ "$layer" != "shared" ] && [ -n "$ts" ] && [ "$ts" != "$slice" ]; then
      echo "FSD 위반: $layer/$slice → $layer/$ts (cross-slice) — $file" >&2; bad=1; fi
  done <<< "$(printf '%s\n' "$content" | grep -E "from ['\"]@/" || true)"
  return $bad
}

if [ "${1:-}" = "--scan" ]; then
  dir="${2:-apps/web/src}"; fail=0
  while IFS= read -r f; do check_content "$f" "$(cat "$f")" || fail=1; done < <(find "$dir" -type f \( -name '*.ts' -o -name '*.tsx' \) -not -path '*/__generated__/*' 2>/dev/null)
  [ $fail -eq 0 ] && echo "FSD: 위반 없음"; exit $([ $fail -eq 0 ] && echo 0 || echo 2)
fi

INPUT=$(cat)
FILE=$(printf '%s' "$INPUT" | python3 -I -c 'import json,sys; d=json.load(sys.stdin).get("tool_input",{}); print(d.get("file_path",""))' 2>/dev/null || true)
CONTENT=$(printf '%s' "$INPUT" | python3 -I -c 'import json,sys; d=json.load(sys.stdin).get("tool_input",{}); print(d.get("new_string") or d.get("content") or "")' 2>/dev/null || true)
[ -z "$FILE" ] && exit 0
check_content "$FILE" "$CONTENT" || { echo "fe-fsd.md 의 레이어 방향을 지켜 주세요." >&2; exit 2; }
exit 0
