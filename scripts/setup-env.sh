#!/usr/bin/env bash
# 서버 .env 가 없으면 예시를 복사하고 비밀 키를 새로 만든다. 이미 있으면 건드리지 않는다. `pnpm install` 이 부른다.
set -euo pipefail
cd "$(dirname "$0")/../apps/api"
[ -f .env ] && exit 0
secret_key="$(openssl rand -hex 32)"
sed "s/^DJANGO_SECRET_KEY=$/DJANGO_SECRET_KEY=$secret_key/" .env.example >.env
chmod 600 .env
echo "apps/api/.env 를 만들었어요."
