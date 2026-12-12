#!/usr/bin/env bash
# Frame-by-frame film of the homepage scroll on a virtual clock. usage: render.sh URL OUTDIR W H [START END]
# Renders each frame on a virtual clock (film-clock.js) so a loaded VM still films true 12/24 fps timing;
# encode with: ffmpeg -framerate 12 -i OUT/f%05d.png -vf fps=24 -c:v libx264 -crf 20 -pix_fmt yuv420p film.mp4
URL=$1; OUT=$2; W=$3; H=$4; FPS=${FPS:-12}; HOLD0=$((FPS*3)); SCROLL=$((FPS*30)); HOLD1=$((FPS*3)); N=$((HOLD0+SCROLL+HOLD1))
S=${5:-0}; E=${6:-$N}
mkdir -p "$OUT"
if [[ $S = 0 ]]; then
  agent-browser --init-script "$(cd "$(dirname "$0")" && pwd)/film-clock.js" open "$URL" >/dev/null
  agent-browser set viewport $W $H 1 >/dev/null   # after open: a new init script relaunches the browser at its default size
  # the clock is frozen until the driver moves it: tick until the model is drawn, then rewind nothing (cover holds)
  agent-browser eval "(async()=>{for(let k=0;k<200;k++){if(document.querySelector('.gf-canvas')?.dataset.rendered==='ready')return k;__advance(42);await new Promise(r=>setTimeout(r,150));}return -1})()" 
fi
for ((i=S; i<E; i++)); do
  # ease in over the first second of scrolling so the hand-off from the cover isn't a jolt
  agent-browser eval "(async()=>{const i=$i,H0=$HOLD0,S=$SCROLL;let u=Math.min(1,Math.max(0,(i-H0)/S));u=u<.03?u*u/.06:u-.015;u=Math.min(1,u/.985);__advance(1000/$FPS);scrollTo(0,u*(document.documentElement.scrollHeight-innerHeight));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())));return 1})()" >/dev/null
  F="$OUT/f$(printf %05d $i).png"
  for try in 1 2 3; do
    agent-browser screenshot "$F" >/dev/null || echo "fail $i"
    python3 -c "from PIL import Image, ImageStat; import sys; sys.exit(0 if sum(ImageStat.Stat(Image.open('$F').convert('RGB')).stddev) > 12 else 1)" && break
    echo "blank $i, refreshing surface"
    agent-browser set viewport $((W+1)) $H 1 >/dev/null; agent-browser set viewport $W $H 1 >/dev/null
    agent-browser eval "new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1))))" >/dev/null
  done
done
echo "done $S-$E of $N"
