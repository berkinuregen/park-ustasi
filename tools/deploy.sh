#!/bin/sh
# Oyunu derleyip cokobik.work/park/ altına yayınlar (cokobik-site deposu, GitHub Pages).
set -e
cd "$(dirname "$0")/.."
SITE=../../site
npx vitest run tests/geom.test.js tests/car.test.js
npx vite build
rm -rf "$SITE/park" && cp -R dist "$SITE/park"
cd "$SITE"
git add park
git commit -m "Park Ustası: $(cd ../oyunlar/park && git rev-parse --short HEAD) yayını" || echo "değişiklik yok"
git push
echo "Yayında: https://cokobik.work/park/"
