# public/sounds/dies-irae.mp3

How the landing's music was made (see src/components/fall/music.ts for credits and licence).

1. Source: Verdi, Messa da Requiem, Dies irae, La voce del padrone recording digitised by ICBSA,
   https://commons.wikimedia.org/wiki/File:ICBSA_Verdi_-_Messa_da_requiem_parte_03,_Dies_irae.ogg (CC BY-SA 4.0), saved as verdi.ogg.
2. `python3 synth_hit.py OUTDIR` synthesises the crash cymbal (OUTDIR/cymbal.wav) and the low drum boom (OUTDIR/boom.wav). No samples.
3. Trim to the first chord (3.44 s), reduce hiss, mix the hit under it, limit, encode:

```
ffmpeg -ss 3.44 -i verdi.ogg -i OUTDIR/cymbal.wav -i OUTDIR/boom.wav -filter_complex "[0:a]aresample=44100,highpass=f=32,afftdn=nr=12:nf=-30,afade=t=in:d=0.004,afade=t=out:st=113:d=5.5[v];[1:a]afade=t=out:st=2.2:d=2.7,adelay=28|28,volume=0.42,apad[c];[2:a]afade=t=out:st=2.5:d=2.4,adelay=26,volume=0.75,pan=stereo|c0=c0|c1=c0,apad[b];[v][c][b]amix=inputs=3:duration=first:normalize=0,alimiter=limit=0.95:attack=2:release=60[o]" -map "[o]" -ac 2 -c:a libmp3lame -b:a 112k dies-irae.mp3
```

The result is shared under CC BY-SA 4.0. Its hammer blows fall at 0.025, 0.79, 1.51, 2.19 s; music.ts's DIES_HITS (relative to the first) drive Goliath's bounce and the aftershocks.
