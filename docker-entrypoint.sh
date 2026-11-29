#!/bin/sh
set -e
node scripts/migrate.mjs
npx tsx prisma/seed.ts --if-empty
exec npx next start -p "${PORT:-3000}"
