# Second pass — art direction review (2026-12-12)

Independent review of the current homepage fall (contact sheet `review-contact-sheet.jpg`, `final-desktop.png`), against how Imageworks/SPA actually built *Into the Spider-Verse*. No source changed. David's `story.ts` copy and little David's walkable grounds are treated as fixed.

## Blunt diagnosis

The current result is a **comic filter over a postcard**, not a shot. Every chapter has the same layout:

- an orthographic side-elevation skyline along the bottom 35% of the frame
- a flat lavender gradient above it
- a ~15%-of-frame-height Goliath parked dead centre
- a cream box floating in the top third

The camera never changes lens, height, angle or distance in a way the eye registers. The `directFall` distance track runs 14.7–17.4 at a fixed 50° FOV, so every beat is the same medium-wide.

Craft vs cosmetics:

| What we did | Category | Film equivalent |
| --- | --- | --- |
| halftone plates, paper tooth, misregistration, ink hulls, 12/24 cadence | **cosmetic / finishing** (all done, all fine now) | the last 10% of the look; frames already composed before any of it |
| one camera move, one hero scale, one value key for 9 chapters | **missing shot craft** | every Leap of Faith shot has a different lens, angle and scale relationship between Miles and the city |
| hero, city and caption all mid-value lavender | **missing value design** | a "very clean hierarchy of information" (O'Keefe); warm danger below, cool safety above |
| skyline drawn as an elevation strip | **missing space** | the city is a volume the camera moves *through*, "an almost Alfonso Cuarón… style camera" |
| 3D hero and 2D city lit separately | **missing integration** | one light per shot; the world lights the character |

Filters can't fix composition. The next pass should spend almost nothing on surface treatment and almost everything on **where the camera is, how big he is, and what is dark**.

## What the reference actually does (sources at bottom)

- **The inversion is the image.** Miles's leap is shot so the city hangs from the top of the frame and he "flies up" rather than falls. The Polygon breakdown describes the moment as one that "flips the canvas completely". The towers converge toward a vanishing point; he is small against a vast vertical space.
- **Scale tells the emotion.** Before the jump the building "dominates the screen… leaves almost no room for him". The framing "nearly pushes Miles outside of it." Mid-fall he "falls toward the screen, into us." The sequence alternates *tiny-in-a-huge-world* with *filling-the-lens*, and never the comfortable medium.
- **Color carries the meaning.** Blue, calm sky and city lights versus a ground lit "orange and reds" read as danger. That's a two-temperature script, not a gradient.
- **Sound and silence pace it.** The jump lands on a quiet beat, "the silence drags on as Miles falls", and the music returns "at the last possible moment, hard and loud". The rising shot "resembles an underwater environment" as action nearly stops.
- **Focus is by color offset, not blur.** "We decided to go with a CMYK offsetting as our blur" (O'Keefe), applied *by depth*: "a color off-set process that is shifting the scenes out of focus" (Dimian). It is not a global wobble.
- **Speed is drawn, not blurred.** There's no motion blur. Fast pans streak backgrounds "in a really blocky kind of illustrated looking way", and motion lines are drawn shapes.
- **Selective detail.** "Really selective as to which bits of information to omit and which ones we should overemphasize." Detail clusters where the eye should go; everything else is flat graphic shape.

## Five changes, in priority order

### 1. Make the homage literal, then puncture it (Copenhagen → College Park)

The copy already sets this up:
1. "You may notice that this is vaguely reminiscent of the Leap of Faith…"
2. "Leaps of faith have many connotations… Kierkegaard"
3. "**This is not that.** This is a big dude falling after being hit by a rock."

So shoot beats 1–2 as the actual Leap of Faith composition, and let beat 3 deflate it with the camera:

- **Copenhagen 0–0.66 (beats 1–2):** a camera roll of 180°, so the skyline **hangs from the top 40% of the frame**: spires point down, the harbour is a dark band at the very top edge, with warm windows. Goliath is small (≈9–11% of frame height) in the lower-middle third, head toward the city, in deep cool sky. Captions sit bottom-left on the open sky. The roll eases in over the first 0.15 of the scene, so the turn itself is the event.
- **Copenhagen 0.66–0.70 (beat 3 lands):** a **hard snap** (one exposure, on ones) back to upright and a lens change to close-up. The camera pulls to distance ~7 with FOV ~70°, so Goliath fills ~55% of the frame height: an armpit-and-belly, slightly ridiculous "big dude" shot. The caption lands with the cut, as a smash cut, not a cross-fade. The joke is the cut.
- **College Park:** upright, human, grounded. This is where little David lives. Keeping College Park upright is also what keeps `waveDavid` safe: it assumes `gr.m[0] > 0` (pad/stop/pace divide by it), so a rotated ground breaks it. **Rule: camera roll is 0 whenever a chapter with an active miniDavid ground is ≥ 10% visible.**

Implementation: a roll track in `direction.ts` (new `roll` field), applied in `fallScenes.render` in place of the current ±0.07 `rot`. Apply it around the frame centre, *outside* `drawScene`, so `addGround`'s captured transform carries it and miniDavid sees it. Guard it with the rule above. `GoliathFall.tsx` rolls `leapCam.up` by the same angle, so hero and plate share one camera.

### 2. A lens and scale script: stop the medium shot

Replace the 14.7–17.4 distance band with authored shot sizes, and add an `fov` track. "Hero height" means on-screen height of the head-to-foot silhouette.

| Chapter (fp span) | Shot | Hero height | FOV | Position | Camera intent |
| --- | --- | --- | --- | --- | --- |
| Copenhagen 1–2 | extreme wide, inverted | 9–11% | 40° | lower-middle third, x −0.05 | vast space, homage |
| Copenhagen 3 | close-up, snap | 50–60%, breaks bottom edge | 70° | centre-right | comic deflation |
| College Park | medium-wide, upright | 22% | 50° | left third (caption is right) | human scale, David's ground visible |
| Deep night | wide, nearly still | 12% | 45° | upper-left, lots of black | the "underwater" hold: silence |
| Aurora | medium, slow push-in | 18→28% | 55° | centre, tilted 12° | reopening |
| NYC | **foreshortened close**, hand toward the lens | 45%, hand larger than head | 75° | right half, near tower occludes left | speed, the climax of the fall |
| London | profile wide, counter-bank | 16% | 45° | right third, clock tower left edge | breath |
| Florence | high three-quarter, looking down at the city | 20% | 50° | upper third, the Duomo under him | destination appears |
| Clouds → landing | close, accelerating to impact | 30→60% | 60→80° | centre | approach |

Implementation: `FALL_KEYS` gets `fov`. `GoliathFall.tsx` sets `leapCam.fov` per frame (`updateProjectionMatrix`) and derives `halfH` from it, not the hard-coded 25°. Hand-toward-lens needs the Blender rig's `fall_c` breakdown, or a dedicated `reach` clip with a forward arm (`scripts/blender`). Portrait gets its own column, not a ×0.18 x-scale: on a phone, use the close shots more and the wide ones less.

### 3. A value and colour script instead of one lavender

Target notan per chapter: ~60% dark / 30% mid / 10% light, with **the 10% on his face/chest and the caption**. The cities stay detailed but drop one value step and go cooler. Warmth grows as he nears the ground (destination = danger, as in the reference).

| Chapter | Sky top → horizon | City value | Hero key / rim | Accent |
| --- | --- | --- | --- | --- |
| Copenhagen | #0f1a33 → #27365c (deep blue) | dark, windows #ffb86c | cool key #cfe3ff, rim #82c8d4 | warm harbour band at top edge |
| College Park | #1b2440 → #c86f4d (dusk, warm low) | mid-dark | warm key #ffd2a0 from below-left | UMD red #e21833 sparingly |
| Deep night | #07080f flat | — | single rim #82c8d4, face 15% lit | moon only |
| Aurora | #0b0e1c → aurora #3fd0a8/#ec6b79 | — | aurora-lit rim | the ribbons |
| NYC | #101426 → #3a2440 | very dark, lit windows | hot key #ff8a5c from street glow | magenta signage #ec6b79 |
| London | #1a2030 → #59647a (wet grey-blue) | mid | soft key #d6dde6 | clock face #fff0d5 |
| Florence | #2a2c4a → #e7a774 (golden) | warm mid | key #ffcf96 | terracotta |
| Clouds | #fff0d5 → #d98c59 | — | full light, the brightest frame | — |

The ground plane is always warmer than the sky: warm light **from below**, cool **from above**. That gives the inverted shots their danger and makes the hero pop as a dark-rimmed silhouette instead of an orange sticker on lavender.

Implementation:
- **`fallScenes.ts` / `drawScene`:** a per-chapter `grade` (the multiply and screen passes already exist; give each chapter its own stops). Drop the uniform `sc.mood === 'dusk'` pink wash.
- **`goliathToon.ts`:** per-chapter `keyColor`, `rimColor`, `key` direction, driven from `GoliathFall.tsx` the way `setKey(FALL_KEY)` already is. This is the single biggest integration win: the city lights the hero.
- The atlas and city modules only need their sky fill toned down, or skipped, so the grade owns the sky.

### 4. Depth by layers and colour-offset focus, plus one foreground occluder

The plates read flat because every layer is in focus and nothing passes *in front of* him.

- **Selective focus by depth:** misregistration only on the far skyline layer (2–3 CSS px cyan/coral split) and the nearest passing element. The hero's focal plane and the caption stay registered. This is the film's "CMYK offsetting as our blur": a depth cue, not texture.
- **Parallax:** give the 2–3 atlas layers different rise rates (near 1.0, mid 0.6, far 0.3) instead of one `approach` scale. That's cheap and in `fallScenes.ts` alone.
- **Foreground occluder:** in NYC and London, one dark, near, crisp element crosses between camera and hero for ~0.05 fp: a tower edge, a gargoyle, the clock tower's spire. It's silhouette-dark, slightly offset-printed, and moves 2–3× faster than the plate. This sandwich is what makes a 2D world feel like the camera is inside it. It needs a second 2D canvas *above* the WebGL canvas, or a pass in `post.ts` that composites a foreground texture after the figure. Recommend a tiny `fallForeground.ts` with its own canvas, so `fallScenes` stays the background.

### 5. Captions as panels in the composition, cut on beats

The cream boxes are the right object, as comic narration boxes, but they float centre-top with identical size and timing.

- Anchor each to a frame corner or gutter that the shot leaves empty (the table in §2 reserves one quadrant per beat). Never centre-top over the hero's head.
- Let them **cut on** (one exposure in, no 16px slide) on the beat where the camera changes. The smash in Copenhagen 3 is the model. A short (~120 ms) cut off is fine.
- Keep one size family. Reserve the large box for "This is not that" and the final line.
- In inverted shots, captions stay upright (as narration does in the film); only the world turns.

## What to stop doing

- More particles, speed lines, Kirby dots or impact bursts. The `THOOM` and burst-ring landing frame is the busiest in the sheet and the least film-like. Keep one impact drawing, a hard white-and-ink frame for 2 exposures, then let silence and the settle do the work.
- Pastel gradients as a default sky. Pastel is fine for one chapter (the clouds), not nine.
- Centring the hero. In the reference he is almost never at frame centre at rest.
- Cross-dissolving cities through lavender mist. Transitions should be either a camera move through a dark element (a wipe by the foreground occluder) or a hard cut on a caption beat.

## Implementation map

| Change | Module(s) | Risk |
| --- | --- | --- |
| roll track, inverted Copenhagen, snap | `direction.ts` (roll, fov, cut flags), `fallScenes.ts` (`render` transform), `GoliathFall.tsx` (`leapCam.up`, fov) | miniDavid: keep roll 0 near College Park, or teach `waveDavid` rotation (it divides by `m[0]`) |
| lens / scale script | `direction.ts` keys, `GoliathFall.tsx` camera, optionally a `reach` clip via `scripts/blender` | portrait needs its own key column |
| colour script | `fallScenes.ts` grades, `goliathToon.ts` look per chapter, `story.ts` scene metadata *read only* (mood already exists) | none; most contained |
| depth layers, occluder | `fallScenes.ts` (layer rates), new `fallForeground.ts`, `post.ts` registration by depth | needs the atlas to expose its layers separately; check `atlas.ts` `render` signature |
| captions on beats | `Plate.module.css` (anchors), `GoliathFall.tsx` caption timing (fw ≈ 0 with a one-exposure cut) | auto-play reading time (`autoT`) unchanged since spans don't move |

Order: **3 (colour) → 2 (lens) → 1 (inversion) → 5 (captions) → 4 (occluder)**. Colour and lens are mostly key data and uniforms and would change the contact sheet most per hour. The inversion is the signature shot but touches miniDavid's ground. The occluder is the most new code.

## Sources

- Sony Pictures Imageworks, *Spider-Man: Into the Spider-Verse — A New Visual Language*: https://www.imageworks.com/our-craft/feature-animation/movies/spider-man-spider-verse
- Cartoon Brew, Ian Failes, "If It's Not Broke, Break It" (Danny Dimian: offset as defocus, no motion blur, drawn motion lines, blocky streaked backgrounds, 2s/1s/3s): https://www.cartoonbrew.com/feature-film/if-its-not-broke-break-it-sony-imageworks-renegade-approach-to-spider-man-into-the-spider-verse-167321.html
- Polygon, Patrick O'Keefe interview (selective omission, CMYK offset as blur, lighting rendered in halftone, Cuarón-style camera, clean hierarchy): https://www.polygon.com/2018/12/11/18136056/spider-man-into-the-spider-verse-movie-art-animation-style-visual-effects/
- Polygon, Jennifer Scheurle, Leap of Faith breakdown (building dominates, framing pushes him off-screen, blue sky vs orange/red ground, silence then music "hard and loud", underwater rise): https://www.polygon.com/2019/2/25/18234722/spider-man-into-the-spider-verses-leap-of-faith-scene/
- WIRED Design FX, Danny Dimian and Josh Beveridge breakdown: https://www.wired.com/video/watch/how-animators-created-the-spider-verse
- Business Insider, directors on the Leap of Faith (built first, glass cracking under his hands): https://www.businessinsider.com/spider-verse-miles-breaking-glass-theory-2019-2
- SIGGRAPH 2019 production session (in `homepage-dailies.md`): https://history.siggraph.org/learning/swing-into-another-dimension-the-making-of-spider-man-into-the-spider-verse-by-dimian-beveridge-clair-grochola-and-hendricks/

Not verified from a primary source: the exact lens and camera-roll values of the film's inverted shot. The values above are a design proposal, not a measurement.

---

## Addendum — inversion study review (00:46)

Study: `/tmp/187e…/inversion-study.png` (browser-only). **Verdict: right direction, wrong geometry.** The inversion, the darker value key, the larger upright-reading hero and the caption moved to the bottom are all improvements. But the city is still a flat elevation strip, just flipped. It reads as a *reflection in water*, not as a city you're falling away from.

### What to fix in the study itself

1. **Converging verticals, not a flipped strip.** In the Leap shot the building faces converge on the ground (screen-top when inverted). Cheap 2D keystone, in `fallScenes.ts` only:
   - Draw the near atlas layer twice, clipped to the left and right halves, with opposite horizontal skew: `setTransform(a, 0, ±k, d, …)` with k ≈ 0.18–0.28.
   - Both halves lean toward a vanishing point just past the top-centre edge. The far layer gets k/3, scaled down toward the VP.
   - The cost is two `drawImage` calls per layer.
   - Let the near layer's tallest towers **run off the left and right frame edges down to ~70% of frame height**, so the city wraps him as a canyon instead of sitting in a band.
2. **Depth palette (aerial perspective toward the ground).** Far layers: paler, cooler, low contrast, windows off. Near layer: darkest and most saturated, with warm windows. At the moment every layer has the same saturation, so the top band is one busy mid-value stripe competing with the hero.
3. **Light from the city.** In the study he is lit flat. The city is the ground and the danger, so the edges facing it (screen-top in the inverted frames) get a warm rim (#ffb86c → #d98c59) and the sky side a cool fill. That's `goliathToon` `rimColor` and `key` direction per shot, not a filter.
4. **Unstack the centre axis.** Hero, die and caption sit on one vertical line, and the die kisses the caption's corner.
   - Put the hero at x ≈ 0.42, y ≈ 0.50.
   - Put the die *above* him, between him and the city: the rock chasing him is the story, and it leads the eye up into the city.
   - Caption bottom-centre or bottom-right.
5. **The header sits on busy windows.** Push the inverted harbour, a dark water band, up so it sits *behind* the 62px nav, which also gives the nav a natural background. Keep window detail below ~90px.

### Unwind into College Park, and miniDavid safety

The camera rolls; the hero's world attitude stays constant: roll `leapCam.up` and the plate by the same angle. Inverted he reads as rising; after the unwind he reads head-down again, as in the rest of the fall.

Unwind during beat 3 ("This is not that."), Copenhagen local ~0.66 → 0.88. Ease in and out, with the actor on twos and edge streaks keyed to scroll velocity. The 90° midpoint, with the city as a wall, is a strong frame in its own right.

`waveDavid` only uses grounds once College Park's caption has shown (`side` −1 hides him before that). Copenhagen's inverted ground is harmless *as long as roll is exactly 0 before the College Park blend starts* (local > ~0.9, given `BLEND = 0.06`). After hello he stands on **every later city** (`side > 0`, `seenOn(best)`). So every later chapter's ground must stay:
- unrotated, since it divides by `m[0]`
- positive scale
- between 30% of the screen height (`H*0.3`) and the foot bar (`inView`)

That rules out a plan view or rolled camera in any later chapter at the moment the ground is chosen. The dutch angles below are small, and must be applied to the hero camera only, not the plate.

### Rest-scene decisions (with grounding scale)

1. **College Park: David and Goliath in one shot.** The scale gap is the site's subject, so make it the composition.
   - Upright camera, lower and nearer to the ground plane. The mall lawn and McKeldin take the bottom ~25%; the horizon is at ~72%.
   - Goliath is large (~25–28%) in the upper-left third, falling toward the lawn.
   - Little David, ~2–3% of the height, waves on the lawn under the right-hand caption.
   - This is the one chapter where the hero's own drop is measured against a person. Everything else is architecture.
2. **Deep night and Aurora: negative space and silence.** No city.
   - Night: the hero is small (10–12%), upper-left, about 90% of the frame dark, lit only by a cold moon rim, with the die as one warm point. This is the film's "underwater" hold: almost no motion, and no streaks even while scrolling, by capping their strength.
   - Aurora: a slow push-in from 12% to 28%, with the ribbons as the only colour.
   - These are the chapters that make NYC feel fast.
3. **NYC: the canyon.** The one place for real converging perspective, upright. Two procedural tower walls, drawn as trapezoids with window grids in `fallScenes.ts` (not `nyc.ts`), converge to a VP at the bottom-centre: looking straight down an avenue.
   - The existing NY elevation and street stay as the small, bright end-of-avenue at the VP.
   - Its ground stays unrotated and lands at ~75–85% height, so miniDavid can still stand there, tiny, which sells the depth.
   - Hero: foreshortened close-up (45%), hand toward the lens, between the walls.
   - Contrast is highest here: walls near-black, street glow hot orange, magenta signage as the accent.
4. **London: profile wide and counter-bank.** Big Ben as a dark vertical on the left third. Hero small (16%) on the right third, banked ~10° against the plate. Grey-blue fog in three depth layers (far 60% sky mix, mid 30%, near 0%), with the Thames as a pale reflective band holding the ground. The one cool, quiet breath before the warm finale.
5. **Florence → clouds → landing: the bookend.** The opening hung the city overhead; the ending puts it under him and growing.
   - The camera pitches down toward a three-quarter top view of terracotta roofs and the Duomo, but the lungarno parapet ground stays an unrotated band in the lower third.
   - Hero grows from 20% to 60%, golden key from below, the warmest frame of the fall.
   - Clouds are the single high-key frame, then landing.

### Implementation notes

- **Depth palettes:** `atlas.ts` draws all layers into one canvas, so per-layer tint needs a small hook there, for example an optional `layerTint(i)` or drawing each layer to its own canvas. It's a shared renderer, not a landmark module; flag before editing it.
- **The canyon walls and keystone** live in `fallScenes.ts`. Grounds stay captured from the unrotated transform inside `drawScene`, and the keystone applies only to the layers drawn after `addGround` or in their own `save`/`restore`.
- **Roll** belongs in `direction.ts` as a track. Write a test asserting `roll === 0` for every fp from College Park's blend start onward.
