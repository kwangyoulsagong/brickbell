#!/usr/bin/env bash
# 편집 훅과 같은 레이어 검사를 전체 파일에 돌린다. `pnpm lint` 가 부른다.
set -euo pipefail
cd "$(dirname "$0")/.."
bash .claude/hooks/fsd-layer-check.sh --scan apps/web/src
bash .claude/hooks/ddd-layer-check.sh --scan apps/api/contexts
