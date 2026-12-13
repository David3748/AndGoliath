#!/usr/bin/env bash
# Render just the downtown passage. Use the same clock and muting as the full film.
set -euo pipefail
D=$1; mkdir -p "$D/frames"
BASE=${2:-http://localhost:3514}
ROOT=$(cd "$(dirname "$0")/../.." && pwd)
AB=(agent-browser --session avenue --cdp "$BLOB_BROWSER_PROFILES/avenue")
ab(){ "${AB[@]}" "$@"; }
cat "$ROOT/scripts/qa/film-clock.js" "$ROOT/scripts/qa/mute-homepage.js" > "$D/muted-clock.js"
ab --init-script "$D/muted-clock.js" open "$BASE/?p=.534"
ab snapshot -i
ab set viewport 960 600 1
ab reload
ab eval '(async()=>{for(let k=0;k<200;k++){__advance(83.333);await new Promise(r=>requestAnimationFrame(r));if(document.querySelector(".gf-canvas")?.dataset.rendered==="ready")return k;}throw Error("actor not ready")})()'
for ((i=0;i<84;i++)); do
  ab eval "(async()=>{const u=$i/83;scrollTo(0,(.534+.119*u)*(document.documentElement.scrollHeight-innerHeight));__advance(1000/12);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return [__gf.p,__gf.render.active]})()" >> "$D/frames.log"
  F="$D/frames/$(printf '%03d' "$i").png"
  ab screenshot "$F" >/dev/null
  if ! python3 -c 'from PIL import Image,ImageStat;import sys; assert sum(ImageStat.Stat(Image.open(sys.argv[1]).convert("RGB")).stddev)>12' "$F";then
    ab set viewport 961 600 1; ab set viewport 960 600 1; ab eval '__advance(1)'; ab screenshot "$F" >/dev/null
  fi
done
ab errors
ffmpeg -loglevel error -y -framerate 12 -i "$D/frames/%03d.png" -vf fps=24 -pix_fmt yuv420p -c:v libx264 -crf 16 -threads 2 -movflags +faststart "$D/fifth.mp4"
python3 - "$D" <<'PY'
import sys,glob
from PIL import Image,ImageStat
files=sorted(glob.glob(sys.argv[1]+'/frames/*.png'));assert len(files)==84
sheet=Image.new('RGB',(1200,1000))
for i,f in enumerate(files):
 im=Image.open(f).convert('RGB');assert sum(ImageStat.Stat(im).stddev)>12,f
 if i%5==2:sheet.paste(im.resize((300,188)),(300*((i//5)%4),188*((i//5)//4)))
sheet.save(sys.argv[1]+'/fifth-sheet.jpg',quality=91)
PY
