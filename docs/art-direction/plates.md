# Fall plates — print / atmosphere pass (2026-12-11)

Scope: `src/components/fall/fallScenes.ts` only. City landmark modules, `story.ts`, `waveDavid.ts` untouched; the ground transforms handed to little David (`addGround`) are captured exactly as before.

## What changed

- **Print plate replaces the all-screen dots + grain.** One canvas baked per resize (`makePlate`): a fixed fine paper tooth (multiply-only, ≤ ~6% darkening, a few drawn fibres), a quiet plum ink vignette, and a 45° halftone whose dots grow only toward the corners and the foot of the frame (the shadow plane). The centre ellipse (face, caption band) gets no dots; the bottom-middle, where little David walks, gets only a light screen. Per frame it is a single `drawImage` with `multiply`: no pattern fills, no readback, no allocations.
- **Sky grade, less grey lavender.** City scenes get a hue-only (`color` blend) grade over the top 640 units: cool ink-blue overhead, paper cream toward the horizon, plus a faint cream `screen` lift at the horizon; night cities get a cool blue grade only. Luminance is kept, so building detail is unchanged; the grade fades out above the roofs. Gradients are cached per resize. The clouds backdrop now runs cream/copper → cool slate; transition mist is cool paper haze (or dusk ink) instead of lavender; the night-city multiply is a touch cooler.
- **Motion lines follow real scroll velocity.** Velocity is measured in fall units per second (quick attack, ~0.3 s release; jumps > 0.04 ignored). Lines are 14 tapered crescent slivers in the left/right edge bands only, leaning outward like air parting around him, cream with one in five cyan. Their position is driven by scroll position (not time), their length/width/opacity by speed, and they're absent when the page is stopped. Direction flips when scrolling back up.

## Callsite integration (GoliathFall.tsx)

`render(fp, t, reduce = false)` takes an optional third argument. Pass the reduced-motion flag so the slipstream is never drawn under prefers-reduced-motion:

```ts
fall.render(fp, reduce ? 0 : t, reduce);
```

Without it, reduced motion still works (lines only appear during scrolling), but they will show while scrolling.

## Not yet verified

Type-checked (`tsc --noEmit`, clean). Not viewed in a browser in this pass; needs desktop + phone dailies, especially halftone density on 390×844 and the sky grade on College Park / Copenhagen.
