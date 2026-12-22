#!/bin/sh
# Oyunu derleyip cokobik.work/park/ altına yayınlar.
# Site deposunun (../../site) o an hangi dalda olduğuna bakmaz: geçici bir çalışma ağacında
# origin/main üzerine commit atar ve main'e iter (açık PR dallarına karışmaz).
set -e
cd "$(dirname "$0")/.."
GAME=$(pwd)
SITE=$(cd ../../site && pwd)
npx vitest run tests/geom.test.js tests/car.test.js
npx vite build
W=$(mktemp -d)/site-main
git -C "$SITE" fetch -q origin main
git -C "$SITE" worktree add -q --detach "$W" origin/main
trap 'git -C "$SITE" worktree remove --force "$W"' EXIT
rm -rf "$W/park" && cp -R dist "$W/park"
cd "$W"
git add park
git commit -qm "Park Ustası: $(git -C "$GAME" rev-parse --short HEAD) yayını" || { echo "değişiklik yok"; exit 0; }
git push -q origin HEAD:main
echo "Yayında (1-2 dk içinde): https://cokobik.work/park/"
