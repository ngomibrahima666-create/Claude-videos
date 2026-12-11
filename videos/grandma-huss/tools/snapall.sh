#!/bin/bash
# snapshots every batch from tools/batches.py into snaps/b<N>/contact-sheet.jpg
cd "$(dirname "$0")/.."
python3 tools/build.py "In this town grandma is the best hooper" >/dev/null
i=0; for T in $(python3 tools/batches.py); do
  if [ -n "$1" ] && [[ ",$1," != *",$i,"* ]]; then i=$((i+1)); continue; fi
  rm -rf snaps/b$i; timeout 900 npx --yes hyperframes@0.8.181 snapshot . --at $T --no-end -o snaps/b$i --timeout 600000 >/dev/null 2>&1; echo "batch $i done $(ls snaps/b$i 2>/dev/null | wc -l)"; i=$((i+1)); done
