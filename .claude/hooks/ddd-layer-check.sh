#!/usr/bin/env bash
# DDD 레이어 검사 (apps/api/contexts). domain 은 프레임워크 금지, application 은 ORM·interfaces 금지.
# 다른 context 는 application 만 import 할 수 있다(예외: infrastructure 에서 accounts 의 User 모델).
# PreToolUse(Edit|Write) 훅 또는 --scan <dir>. exit 2 = 위반
set -uo pipefail
# import 한 줄을 "모듈 이름들" 로 바꾼다. 상대 import 는 contexts 기준 절대 경로로 편다.
normalize_import() { # $1=file (contexts/ 부터)  $2=import 줄
  local module names dots pkg
  if [[ "$2" =~ ^[[:space:]]*from[[:space:]]+(\.*)([^[:space:]]*)[[:space:]]+import[[:space:]]+(.*)$ ]]; then
    dots="${BASH_REMATCH[1]}"; module="${BASH_REMATCH[2]}"; names="${BASH_REMATCH[3]%%#*}"
    if [ -n "$dots" ]; then
      pkg="$(dirname "$1")"
      while [ "${#dots}" -gt 1 ]; do pkg="$(dirname "$pkg")"; dots="${dots#.}"; done
      pkg="${pkg//\//.}"; module="$pkg${module:+.$module}"
    fi
    echo "$module ${names//[(),]/ }"
  elif [[ "$2" =~ ^[[:space:]]*import[[:space:]]+(.*)$ ]]; then
    echo "${BASH_REMATCH[1]%%#*}"
  fi
}

check_cross_context() { # $1=file  $2=content
  local file="$1" rel="contexts/${1#*apps/api/contexts/}" bad=0 mine line module names other layer
  mine="$(echo "$rel" | cut -d/ -f2)"
  while IFS= read -r line; do
    read -r module names <<< "$(normalize_import "$rel" "$line")"
    [ -z "$module" ] && continue
    if [[ "$module" =~ (^|\.)contexts\.([a-z_]+)\.(domain|infrastructure|interfaces)(\.|,|$) ]]; then
      other="${BASH_REMATCH[2]}"; layer="${BASH_REMATCH[3]}"
    elif [[ "$module" =~ (^|\.)contexts\.([a-z_]+)$ ]]; then
      other="${BASH_REMATCH[2]}"
      [[ " $names " =~ [[:space:]](domain|infrastructure|interfaces)[[:space:]] ]] || continue
      layer="${BASH_REMATCH[1]}"
    else continue; fi
    [ "$other" = "$mine" ] && continue
    if [[ "$file" == */infrastructure/* && "$module" == *contexts.accounts.infrastructure.models && "${names// /}" == "User" ]]; then continue; fi
    echo "DDD 위반: $mine → $other.$layer (다른 context 는 application 만 부른다) — $file" >&2; bad=1
  done <<< "$(printf '%s\n' "$2" | grep -E '^[[:space:]]*(from|import)[[:space:]]' || true)"
  return $bad
}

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
  check_cross_context "$file" "$content" || bad=1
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
