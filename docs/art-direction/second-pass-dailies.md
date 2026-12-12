# Second-pass dailies — filmmaking, not finish filters

David clarified on Dec 12 that the target is the **sheer artistry and technical accomplishment** of Spider-Verse, and asked for actual production research including Arcane. The first pass is a safe foundation, not an accepted finish. Deadline: review-ready by 10am ET Dec 12. Nothing has been published.

## What the research changed

The main agent read Sony Imageworks' production page, its Blender Conference ink-line session, Foundry's interview with SPI lead compositors, fxguide's guest account by Pav Grochola, Fortiche's FMX notes and VFX Voice's interviews with the Arcane art directors. Full sourced/verified/proposed distinctions live in `production-research.md`.

The transferable lesson is **per-shot decisions carried by tools**: data-driven light/depth screens, authored lines, colours and material marks, distinct lenses/values, pose references and iteration. A global comic filter is the opposite of that process. No AI-generated media is used here; SPI's own ink predictor is a research fact, not part of this implementation.

## Composition pass

- An actual 180° camera/plate inversion for the Copenhagen homage. Goliath reads as rising into an overhead city, rather than hovering upside-down above an upright postcard.
- Converging verticals and depth-separated architecture. Far city layers are simplified masses; close layers retain masonry and warm windows. The first test (a browser-only rotated/filter study) demonstrated the composition, then the implementation moved colour into the actual sky/depth layers, not CSS filters.
- The joke unwinds the camera and pushes into a close shot. The following College Park frame goes upright, so the small David's walkable ground never rotates. A unit test checks that inversion is zero before that blend.
- Real lens/scale variation: extreme wide homage; close punchline; negative-space night; aurora push; 75° NYC reach; London profile-wide; warm Florence approach. Separate portrait distance/FOV keys, not desktop cropping.
- First two captions occupy the lower open sky, the punchline the left caption space; all David-authored words are unchanged.

## Environment daily

1. A first NYC canyon built from interpolated trapezoids was rejected: it read as a bow tie and barely moved.
2. Rebuilt it as a projected small 3D architectural world: masonry slab, deco setbacks, glass return, loft, cornices, mullions and water tower. Real scroll-driven near/far parallax; façades continue off-frame instead of pinching into giant V tips. This is procedural geometry drawing, not an image asset.
3. Reviewed through the real browser (not just the helper's mock): much stronger space. Put the street drawing in front of the lower facade edges. Existing ground transforms are preserved. A near fire-escape bracket is a separate foreground pass that briefly establishes occlusion.

## Actor daily

- Second Blender asset has a sculpted, curled and asymmetric cape, streaming cape-chain poses, distinct dive/brace silhouettes, and a foreshortened `fall_reach` clip.
- Rejected the first reach hand in the real shot: too many merged prongs, reading as a mitten/lobster rather than an expressive open hand. Requested actual hand geometry repair rather than more arm scaling.
- The punchline close shot still obscures the face behind armor. Requested a camera-specific head/neck/spine performance, with `fall_face` if useful, rather than relying on a generic stand-head blend. The character helper now has the single muted browser and the actual shot cameras.
- Added artist QA controls `?pose=<asset clip>&nod=<0..0.95>`; model-loaded and model-drawn remain distinct readiness states.
- Body, cloth and metal get mesh-carried pigment masks (`goliath_paint.py` / COLOR_1), while COLOR_0's AO/tint/lining contract stays intact. Authored facial/muscle strokes, directional cloth glazes and subordinate metal marks are lit by the material, not pasted over the screen. Integration is pending the character export.

## Lighting and technical pass

- Chapter sky, distance planes and actor share a colour script. A true light rig changes the key direction, shaded plane, deep plane and rim, smoothly across each edit.
- Dots now respond to the material's light/shadow band and rim; the global post screen is reduced on the actor. Wide shots omit subpixel scales/studs and use a single armor mass, thinner ink and no face-screen noise.
- Corrected world-normal math to use the inverse transpose under non-uniform scales. This is mathematically correct, but did **not** remove the odd palm/helmet white spots; a second opinion is auditing their actual cause. No unsupported causal claim is made.
- Twelve direction/cadence/composition tests and five binary asset-contract tests currently pass. TypeScript is clean. Final tests and production export must be repeated after hand/face/pigment integration.

## Still open

1. Approve the actual hand and facial performance through the real shot cameras.
2. Resolve the unexplained interior white hotspots without hiding an underlying normal/material problem.
3. Review the whole second pass in motion, all desktop and portrait beats, including small David's greeting/walk, reduced motion and initial hit/landing.
4. Build the exact final revision, record a new muted proof, leave the preview at that revision, and make the morning handoff by 10am. The earlier first-pass video is not evidence of the second pass.

## Third pass (Opus takeover, 2–10am Dec 12)

The Astra session stopped at 2am when the day's Blob usage ran out; this pass picked up its uncommitted integration and finished it.

Dailies on the inherited tree (desktop 1440×960 and phone 390×844, all eleven beats, muted):
- **Works:** the inverted Copenhagen homage reads as a city overhead; the unwind and the punchline close-up land the joke; NYC's canyon and the five-finger reach read at both sizes; no white "coin" glints; captions clear.
- **Weak:** the inverted city was still a flat strip with parallel verticals; Goliath was nearly a silhouette in the night shot; skin shading broke into blotchy "camouflage" islands at close range (hard toon bands cutting small sculpt lumps); the tip-over cape had lost its broad sail.

Changes:
1. **Downward perspective in the homage** (`fallScenes.ts`). The Copenhagen plate is drawn in 220 thin rows, each widened about the centre by its height above the street, so towers converge on the street overhead and flare toward the lens. Strength follows the camera roll and is zero once level, so the perspective unwinds with the camera and College Park's walkable ground is untouched.
2. **Night key from the moon** (`shotLighting.ts`): the key comes from the moon's side (low frame right) instead of behind him, so the figure is modelled rather than a dark blob, still in the cool night palette.
3. **Tip/hit cape** (Blender helper): broad horizontal sail restored in `tip`, flowing flag in `hit`; only the 12 cape bones in those clips changed (see `blender-performance.md`).
4. **Toon shading normals** (Blender helper + shader). Disabling the tint channel and paint masks in the page changed nothing; only band changes moved the blotches, so they were N·L band crossings on lumpy normals plus AO. Body normals are smoothed per limb region (300 steps, mix 0.95, face 0.4), body AO softened, and the shader now lets AO darken only real creases on soft parts. Measured islands on Body: 174 to 22; arms and shoulders 65 to under 1. Big forms (deltoid, biceps, calf) still turn light to shadow.
5. QA: `capture-homepage.sh` now nudges the viewport on every size, not just phone; desktop also produced blank compositor surfaces after the inverted-city jump.
6. **Film renders on a virtual clock** (`scripts/qa/film-render.sh`, `film-clock.js`). A real-time screen recording on this loaded VM gave about 1.5 distinct frames a second, which says nothing about the animation. The film script overrides `performance.now` and the rAF timestamp in the page, advances the clock exactly one frame per step, scrolls, waits two rAFs and screenshots (refreshing the compositor surface on a blank frame). The result is the page's own 12/24 Hz timing as a fast device would show it.

## Fourth pass (4–9am Dec 12): acting, design, ink, finish

Worked as a small team: two Blender helpers (acting; character design) and the lead on the page's line, staging and integration, reviewing every delivery through the page's own cameras before committing.

1. **Ink (5b9beaa).** The inverted-hull outline had never drawn on skin or cloth: the hull is `BackSide`, so three defines `FLIP_SIDED` and `defaultnormal_vertex` flips `transformedNormal`, which pushed every hull *into* its mesh. Only thin armour shells, pushed through their own back faces, showed a line. The hull now uses the skinned object normal. Line weight follows the light (1.6x on the shadow side, 0.5x lit), pen pressure drifts along the form and is redrawn with each drawing, and close shots carry a brush-weight line.
2. **Staging (c5a836d).** The tip-over tumbled across the giant & emblem and was lost in it. The emblem now steps back and up as he goes over, so the fall reads as a clean silhouette against open sky.
3. **Acting (f30a42d).** New drawings authored in Blender: `reach_antic` (wind-up, eyes to the lens first), `reach_over` (past the reach, then settling), `face_antic` (squash before the take; `fall_face` drawing 0 became the stretched extreme), `tip_antic` (balance-catch windmill at the edge). They sit on their own acting track in `direction.ts`, which changes only the held drawing, never the camera spline. The ledge runs stand, hit, catch, tip with the incoming drawing leading past half-way.
4. **Design (a07ad01).** Rest-pose proportions (legs about 25% longer, spine 16%, head 0.9x, bigger forearms and hands) so he towers rather than squats; fitted greaves and strapped sandals; a knuckled, nailed open hand. The punchline face had been aimed by its head-to-eyes vector, 44 deg off the face's own forward axis; it's now aimed by the face (0.0 deg) with the right arm swung clear.
5. **Pose ink.** Stroke sets per key pose were authored for five poses; only the take lines over the brows read at the page's figure size, so only that set is shown (`POSE_INK` in goliathFigure.ts).
6. **More acting (302bf17, 5d88edb, 1d9cd2d, 4d8b35e).** A College Park double take (`look_antic`, `look_take`); each middle chapter has its own performance instead of one repeated dive (`fall_drift` night, `fall_wonder` aurora, `fall_tumble` London, `fall_brace` Florence); the camera pushes in, slightly dutched, while he teeters at the edge; and a drawn smear (`fall_smear`) covers the roll off the ledge, stepping out drawing by drawing with the scroll.
7. **Per-shot finish.** Line weight, halftone and colour offset are keyed per shot: fine pen and more offset in the wide homage, registered face in the punchline, a clean dark night, heavy ink and screen in NYC.

### Honest read against the bar

Better than the live site in every beat, and some frames (the inverted homage, the punchline close-up, NYC's canyon reach) now have real shot design. It is still not Spider-Verse:
- **Ink lines** are a light-weighted hull plus rigged strokes. Only one pose has its own drawn lines; Imageworks drew lines per key pose for every shot.
- **Acting** now has authored antic, action and overshoot on the tip, punchline and reach, a take in College Park and a performance per chapter, but each drawing still boils in place on twos and the in-betweens are blends, not drawn breakdowns; there's no spacing chart per beat and no reference footage of David.
- **Character design** is better (towering, armoured, a real hand), but it's a modified sculpt, not a designed character with a drawn turnaround and expression sheet.
- **Environments** are 2D plates with a few procedural 3D cheats (the Copenhagen keystone is a row warp, not a 3D city); only NYC has real parallax.
- **Comp**: halftone, offset and line are separate passes but are dialled per chapter, not per shot.
- **Platform**: one realtime WebGL page that has to run on a phone, against a film rendered offline per frame.
