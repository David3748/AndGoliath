# NYC canyon — architecture dailies (2026-12-12)

Scope: `src/components/fall/fallArchitecture.ts`, `drawNewYorkCanyon` only. The API is unchanged: `drawNewYorkCanyon(c, w, ground, local)`. `makeNearArchitecture` is untouched. No other module was edited.

## Problem (pass2-reach)

The two façades were slanted quads built by lerping screen points. They read as giant flat V / bow-tie triangles with one repeated window stamp, and the windows hardly moved with scroll because nothing in them had depth.

## What it is now

A tiny 3D world, projected each frame, borrowing what the research says film-grade space comes from (`production-research.md`): authored planes and per-shot values, not detail density.

- **Camera:** one-point perspective down the avenue, pitched 12.5° down (F = 930 frame units).
  - Floor lines converge on a horizon at `ground − 300`, clamped to 250–640.
  - Building corners stay near-vertical and lean gently toward a nadir far below: three-point, but restrained.
  - Through the chapter the camera **drops ~46 m and creeps 7 m forward**, purely as a function of `local`. Scrubbing back replays the same frames.
- **Parallax is real, not faked:** a floor at 20 m travels ~4× further on screen than one at 80 m, and the far street (the existing plate) moves least. Near floor rows rush up past him; far ones crawl.
- **Asymmetric architecture**, in painter's order from far to near:
  - **Left:**
    - a tall pre-war masonry slab, recessed window bands, piers and three belt courses
    - then a deco block stepping 6 m *out* toward the avenue
    - its return face catches the sky (the mid value)
    - its cornice gets a lit top edge
    - its roof is visible while he is still above it (~local < 0.3)
    - a water tower silhouette on that roof
  - **Right:**
    - a glass tower with thin mullions, faint spandrels and two authored diagonal sky-reflection strokes riding its plane
    - **a cross street gap** (53–63 m) that opens a slot of depth
    - then a lower brick loft with a heavy cornice and its own return face
- **Three-value design:**
  - Façades are the dark mass (#0c1726 to #1d1520).
  - Return faces and cornices are the mid value (#243247 to #352a36), with sky-coloured rims on the avenue corners and roof edges.
  - Light is restrained: ~3% warm lit windows, clustered by floor with an occasional half-lit office floor, plus a sodium-glow gradient on the bottom 300 units of each wall. No neon.
- **Buildings run off-frame** above and to the sides instead of pinching to tips. The near walls are clipped at the near plane (`yCap`), so nothing inverts.
- **Ground safety:** everything is clipped to `y < ground + 4`. The street plate, and little David's walkable ground, is never painted.
- **Entrance and exit:** with `strength` (unchanged ramps), the walls slide in from the sides (lateral scale × up to 2.4) and fade, instead of ghosting in place.
- **Narrow frames:** lateral scale is `clamp(w/1500, .42, 1.15)`, so phones keep the slot open around the actor.
- **Face zone:** in every checked frame (desktop local 0.1/0.3/0.5/0.7/0.9; portrait 0.3/0.7), the actor's centre ellipse sits in open sky between the walls.

## Cost

There are no caches or allocations beyond one gradient per frame. That's ~90–120 path fills plus a few strokes per frame, all bounded by on-screen checks. There's no pixel readback.

## Checks

- `tsc --noEmit`: clean.
- **Concept sheet:** Node mock canvas plus PIL, no browser. Stand-in sky, skyline and street; the actor is an ellipse. It's at `/tmp/187e…/canyon-concept-sheet.png`. The mock fills gradients with their last stop, so walls look warmer and browner there than they will in the real render.

## For main (integration suggestions; nothing else edited)

1. Consider calling `drawNewYorkCanyon` **before** `drawNYStreet` in `fallScenes.ts`. Then the street's own storefronts and brownstones sit naturally in front of the wall bases. With the current order the walls cover the street plate's buildings above `B` at the sides. Either order is safe for the ground because of the clip.
2. If the walls take too much of the far skyline on desktop, raise the lateral scale cap (1.15) or move `FACES` X outward. Every building is data in `FACES`.
3. To retune the speed of the near rush, change the camera drop in `Hc = 88 − 46·lc`: a smaller drop gives less rush.
4. Still to check in the real render:
   - glow strength on the walls' bottoms against the street plate
   - the glass reflection strokes' opacity (0.16 and 0.12)
   - whether the water tower reads at phone size
