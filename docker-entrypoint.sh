#!/bin/sh
set -e
npx prisma migrate deploy
if [ "$SEED_ON_START" = "true" ]; then
  npx tsx prisma/seed.ts
fi
exec npx next start -p "${PORT:-3000}"
