#!/bin/bash
set -e
cd "$(dirname "$0")"
node gen-lucide.mjs > /dev/null
node gen-entry.mjs
mkdir -p dist
node build-css.mjs
/opt/npm-tools/node_modules/.bin/esbuild entry.tsx --bundle --format=esm --outdir=dist --entry-names=app --jsx=automatic --loader:.tsx=tsx \
  --alias:@=../src --alias:next/link=./shims/next-link.tsx --alias:next/navigation=./shims/next-navigation.ts \
  --alias:lucide-react=./shims/lucide-react.ts --alias:@supabase/supabase-js=./shims/supabase.ts \
  --define:process.env.NEXT_PUBLIC_SUPABASE_URL='""' --define:process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY='""' \
  --define:process.env.NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET='"documents"' --define:process.env.NODE_ENV='"development"' \
  --splitting --chunk-names=chunks/[name]-[hash] --log-level=warning --tsconfig=../tsconfig.json
cat > dist/index.html <<'H'
<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/app.css"><title>PCMS harness</title></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>
H
cp ../public/psu-logo.jpg dist/
echo built
