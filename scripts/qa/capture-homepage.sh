#!/usr/bin/env bash
# Uses the caller's ONE agent-browser session. No new Chrome process, always muted.
# Reuse the same WebGL context while scrubbing: many hard reloads stress software GPUs.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
BASE="${1:-http://localhost:3495}"
OUT="${2:?Pass an absolute directory for screenshots}"
mkdir -p "$OUT"
check_image() {
  python3 - "$1" <<'PY'
from PIL import Image, ImageStat
import sys
im = Image.open(sys.argv[1]).convert('RGB')
assert sum(ImageStat.Stat(im).stddev) > 12, 'Blank compositor surface: ' + sys.argv[1]
PY
}
agent-browser --init-script "$ROOT/scripts/qa/mute-homepage.js" open "$BASE/?k=-1&wd=2"
agent-browser snapshot -i
for size in ${3:-desktop phone}; do
  if [[ "$size" = desktop ]]; then W=1440; H=960; else W=390; H=844; fi
  agent-browser set viewport "$W" "$H" 1
  agent-browser open "$BASE/?k=-1&wd=2"
  agent-browser snapshot -i
  agent-browser reload
  agent-browser wait '.gf-canvas[data-rendered="ready"][data-frame="0.000"]' --state attached --timeout 15000
  agent-browser screenshot "$OUT/$size-cover.png"
  agent-browser open "$BASE/?p=.075&l=.9&wd=2"
  agent-browser snapshot -i
  agent-browser wait '.gf-canvas[data-rendered="ready"]' --state attached --timeout 15000
  for shot in 'edge:.075' 'copenhagen:.24' 'college:.32' 'night:.445' 'aurora:.51' 'nyc:.595' 'london:.7' 'florence:.82' 'landing:.99'; do
    IFS=: read -r name expected <<< "$shot"
    agent-browser eval "window.scrollTo(0, $expected * (document.documentElement.scrollHeight-innerHeight))"
    frame=$(printf '%.3f' "$expected")
    agent-browser wait ".gf-canvas[data-rendered=\"ready\"][data-frame=\"$frame\"]" --state attached --timeout 15000
    # This software Chrome can leave its emulated-phone surface blank after a large
    # scroll jump while DOM hit-testing and WebGL both remain valid. Resize invalidates
    # that surface; finish at the exact requested size before capturing.
    if [[ "$size" = phone ]]; then
      agent-browser set viewport "$((W+1))" "$H" 1
      agent-browser set viewport "$W" "$H" 1
      agent-browser wait ".gf-canvas[data-rendered=\"ready\"][data-frame=\"$frame\"]" --state attached --timeout 15000
    fi
    agent-browser screenshot "$OUT/$size-$name.png"
    if ! check_image "$OUT/$size-$name.png"; then
      # One fresh navigation as a last resort for the software compositor, never accept a blank daily.
      agent-browser open "$BASE/?p=$expected&l=.9&wd=2"
      agent-browser snapshot -i
      agent-browser wait ".gf-canvas[data-rendered=\"ready\"][data-frame=\"$frame\"]" --state attached --timeout 15000
      agent-browser screenshot "$OUT/$size-$name.png"
      check_image "$OUT/$size-$name.png"
    fi
    agent-browser eval '({progress:window.__gf.p,muted:localStorage.getItem("andgoliath:music"),viewport:[innerWidth,innerHeight,devicePixelRatio],overflow:document.documentElement.scrollWidth>innerWidth})'
  done
  agent-browser errors
 done
