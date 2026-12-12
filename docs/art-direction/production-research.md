# Production research — how Spider-Verse and Arcane were actually made (2026-12-12)

The question: what made Imageworks' and Fortiche's artistry *possible*, as pipelines and decisions rather than style descriptors, and what translates honestly to our web + Blender build of the homepage fall.

Legend: **[S]** sourced fact (with a source number), **[P]** our proposal, **[U]** commonly repeated but not verified from a primary source.

## Sources

1. **Foundry, "Rule Book Rewrite for Spider-Man: Into the Spider-Verse"**, with the Imageworks lead compositors: https://www.foundry.com/insights/film-tv/graphic-look-in-comp-spiderman
2. **fxguide, Pav Grochola (Imageworks FX supervisor), "Ink Lines and Machine Learning"**: https://www.fxguide.com/fxfeatured/ink-lines-and-machine-learning/
3. **Cartoon Brew, Danny Dimian (Imageworks VFX supervisor), "If It's Not Broke, Break It"**: https://www.cartoonbrew.com/feature-film/if-its-not-broke-break-it-sony-imageworks-renegade-approach-to-spider-man-into-the-spider-verse-167321.html
4. **SIGGRAPH production session and talks (primary abstracts)**:
   - Dimian et al. 2019, "Swing into Another Dimension": https://history.siggraph.org/learning/swing-into-another-dimension-the-making-of-spider-man-into-the-spider-verse-by-dimian-beveridge-clair-grochola-and-hendricks/
   - Davignon & St. Clair 2023, "Non-photorealistic compositing of the Spider-Verse": https://history.siggraph.org/learning/non-photorealistic-compositing-of-the-spider-verse-by-davignon-and-st-clair/
   - Maccari, Grochola et al. 2023, "Repainting the Spider-Verse" (Rebelle + Houdini): https://doi.org/10.1145/3587421.3595451
   - Fortiche/Riot 2023, "Fortiche: Crafting the Bridge": https://dlnext.acm.org/doi/10.1145/3577023.3585274
5. **VFX Voice, "Riot Games and Fortiche Get Revolutionary with Arcane Season 2"**, quoting Julien Georgel (Fortiche art director), Arnaud-Loris Baudry (Riot production designer) and Jason Chan (Riot): https://vfxvoice.com/riot-games-and-fortiche-get-revolutionary-with-arcane-season-2/
6. **Fortiche and Riot primary video**:
   - Foundry/FMX 2025, "Arcane S2 texturing: Animating the hand-painted look" (Philippe Llerena, Fortiche CTO; Martin Bailly, matte painting supervisor): https://www.youtube.com/watch?v=gCJIJG6Lz84 , event note: https://forticheprod.com/blog/projects-events/fortiche-rocks-fmx-2025-with-arcane-season-2-deep-dive/
   - Riot/Netflix, *Arcane: Bridging the Rift* Part 3, "Killstreaks Meet Keyframes": https://www.youtube.com/watch?v=Qd1rOtu4SMI , summary review: https://butwhytho.net/2022/08/review-arcane-bridging-the-rift-part-3-killstreaks-to-keyframes/
   - Fortiche, "Making Of Arcane Season 2 – 2D FX/3D FX": https://www.youtube.com/watch?v=qgivg5H-7hE
7. **Comparable hybrid: *Klaus* (SPA Studios)**, Computer Graphics World Winter 2019, on projection painting: http://digital.copcomm.com/i/1192296-winter-2019/29

I could not open the YouTube transcripts directly (only the search-indexed excerpts) or the paywalled ACM PDFs. Everything marked [S] below comes from text I actually read. I couldn't watch the long talks (6), so what they show of the method is not claimed here.

---

## What actually made it possible

### Spider-Verse (Imageworks)

**1. The look was made per shot, by artists, in compositing.**
- [S1] The look was "created almost entirely in comp", with extensive Nuke work on every shot. The compositors built "over 25 individual tools… and probably just as many templates".
- [S1] **Halftone and hatch thickness and spacing followed the lighting's shading**, and nearly every shot was individually dialled.
- [S1] Rim-light halftones were **tracked to the character** during action and loosened elsewhere, so they read as light, not texture. Flare halftones scaled with light intensity.
- [S1] The colour-offset tool used for depth of field (ChromaShifter) became the motion-trail look when fed motion vectors instead of depth.
- **Implication:** the dots and offsets were never a global filter. They were *driven by light, depth and motion data* and tuned shot by shot.

**2. Ink lines were drawn by artists, then carried by tools.**
- [S2] Rule-based toon-shader lines "were ineffective" because "artists simply do not draw based on limited 'rule sets'".
- [S2] Artists drew curves on key poses, projected them onto the geometry and nudged them in 2D screen space; the tool keyed and interpolated the nudges back into 3D.
- [S2] For new angles, a gradient-boosted model trained on ~600 artist-drawn turntable frames per character predicted line positions from camera angle and expression. Artists still corrected the predictions.
- [S3] Lines had to be 3D geometry, because of stereo. There were three kinds: built-in form lines, drawn form lines, and rigged emotional lines.
- **Implication:** *authored drawings per angle, interpolated*, not an edge detector.

**3. Timing was a design decision per shot.**
- [S3] The film was "mostly animated on 2s, but was also animated on 1s and 3s". Cloth sims used "a ghost in-between frame that the audience never sees" to stay continuous.
- [S3] There was no motion blur: drawn motion lines, smears and stretched geometry instead. Fast pans streaked backgrounds "in a really blocky kind of illustrated looking way".

**4. Every department changed, and design outranked accuracy.**
- [S4] Per the 2019 production session abstract, "design and style was more important than accuracy or realism". New tech included rigged facial line work, 2D hand-drawn effects and stylised rendering.
- [S4] *Across the Spider-Verse* went further: painterly comp nodes built on the Patcher tool, and a painting-FX pipeline that simulated real watercolour in Rebelle from Houdini curves: "instead of emulating a photographic outcome, emulate an artist's process."

### Arcane (Fortiche with Riot)

**1. Design and "how it will be made" are decided together, early.**
- [S5] Georgel: "Because we use a mix of 2D and 3D techniques, our workflow is a little unusual… It's important for us to think about how things will be made at the concept stage."
- [S5] Baudry: "Fortiche did a year of visual development of Piltover, particularly the shape language, colors and materials." Piltover was drawn from New York Art Deco (symmetrical, geometric) and Zaun from European Art Deco (asymmetrical, ornate).
- **Implication:** each world has a shape language, not just a palette.

**2. Value and colour are scripted at season scale.**
- [S5] Georgel: "We deliberately alternate darker moments with high-contrast sequences to intensify the emotional impact of key scenes." Palettes and lighting schemes come from "a combination of intuition and visual references", worked out "with the directors right from the mood board phase".

**3. Performance is keyframed, from filmed reference.**
- [S6] *Bridging the Rift* Part 3, as summarised by its review: no motion capture was used. Animators used "self-shot reference videos of themselves doing many of the actions". The flow was storyboard → animatic → final.
- [S6] Season 2's crowd team used simulation and some retargeted capture, for background crowds only.

**4. Painted surfaces and painted environments are a department, not a shader.**
- [S6] Fortiche's CTO and its matte painting supervisor presented on how Mari was "central" to the hand-painted look of characters and key assets, such as Jinx's airship.
- [S6] Bailly's résumé lists the Arcane matte painting toolset as Photoshop, Maya, Guerilla, Mari and Shotgun (https://martinbailly.artstation.com/resume).
- [U] Claims that backgrounds are mostly 2D paintings, or that "they avoided 3D lighting" and painted the light, come from fan breakdowns and blogs. They're plausible, given a matte-painting department and camera-projection practice, but not verified here.

**5. 2D FX are a craft team composited into 3D.**
- [S5] Georgel credits a "long-standing 2D and 3D FX team" for distinct effects per champion.
- [S6] Fortiche's own Season 2 FX clip (French, auto-transcript, approximate): the FX team grew from two to about 25 people. Many proposals were made "in 2D in comp", and they "tried a lot to mix 2D and 3D". Each FX artist's personal style was cast to suit sequences.

**6. Cost is managed by editing and style, not by cutting corners in every shot.**
- [S5] For music-driven sequences, Georgel says that with the usual art direction and animation style "they would be way too costly to produce". Instead, "Thanks to elliptical editing and an adapted visual style, we can focus on the essentials."

### Comparable: Klaus, on painting from the camera

- [S7] SPA built basic 3D models or flat cards and **projected hand-painted textures from the camera**: "We paint from certain angles, so we couldn't get too crazy with the camera; it only works for a specific angle." They also say: "Hybrids are the worst."
- **Implication for us:** a scroll-driven fall has a *known camera rail*. That is precisely the condition under which projection painting works.

---

## Common thread (our reading)

None of these productions got their look from a filter. Each look came from four things:
1. Decisions made per shot by an artist, with tools that make those decisions cheap to repeat.
2. Effects driven by real data (light, depth, motion, angle), never by screen luminance alone.
3. Authored drawings (lines, FX, paint) carried by the 3D, rather than generated from it.
4. A season-level script of value, colour and timing that every shot serves.

Our pipeline already has the cheap half: a rig, a toon shader, a post pass, 12/24 cadence and halftone. We lack the expensive half: per-shot authoring, data-driven effects and drawn assets.

## Film versus web constraints

| Constraint | Film | Our homepage | Consequence [P] |
| --- | --- | --- | --- |
| Frame budget | minutes to hours per frame, offline | ~16 ms on an 8 GB laptop or a phone GPU | bake what we can in Blender, keep runtime passes few and data-driven |
| Who drives the camera | editor and director; fixed cut | the reader's scroll, forwards *and backwards*, any speed | the camera rail is fixed even though timing isn't: per-shot authoring still works; every effect must be scrub-reversible and deterministic |
| Framing | one aspect ratio, 2.39:1 or 16:9 | 16:9 desktop to 9:19.5 phone | two authored framings per shot (desktop and portrait key columns), not one scaled |
| Asset weight | unlimited | every texture is download time | paint at the resolution a shot needs; prefer authored vector/procedural plates, plus a few painted cards |
| Crew | 170+ animators, 25-person FX team, matte painting department | David plus agents; no AI media | spend effort on *decisions* (shots, values, timing) and a small library of authored drawings, not on per-frame painting |
| Text | none, or diegetic | David's captions must stay legible and accessible | captions are part of the composition (a reserved quadrant per shot), never fighting the halftone |
| Accessibility | n/a | reduced motion, readable contrast | every shot needs a still version that still composes |

## Translations to our pipeline (all [P])

Ordered by leverage per hour.

### 1. A per-shot "comp sheet" in data (from the SPI per-shot dial)
Extend `direction.ts` so each key carries look parameters, not just camera and pose:
- halftone density and threshold
- misregistration by *depth layer*
- grade stops: sky, near, far
- hero key, rim and fill colours, and key direction
- motion-line cap

`GoliathFall.tsx` and `fallScenes.ts` read them, the way Imageworks' templates exposed a few dials per sequence. Today these values are global constants with mood switches, which is exactly the "one filter for the movie" the films avoided.

### 2. Drive the print from light data, not luma (from Hatcher and Thresher following shading)
Move the shadow halftone from the post pass's screen luminance into `goliathToon.ts`'s fragment shader:
- dots grow with **(1 − N·L) of the shot's key light**, inside the shadow band only
- rim halftone keyed to the rim term, so it tracks the character as light
- the post pass keeps only the depth-layered offset and the paper

This is the single change that most separates "printed light" from "dotted image".

### 3. Authored ink per key angle (from the SPI line workflow, minus the ML)
Our camera rail and `FALL_KEYS` are a tiny, known set of angles: 11 keys, versus a feature film's infinite set.
- In Blender, author 2–3 **line sets per key pose**: cheek and brow form lines, the belly fold, a cape crease. Use Grease Pencil or the existing bone-attached `ink` meshes, written by `scripts/blender`.
- At runtime, show the set for the current key and cross-fade on the exposure step, using the pose blend's swap point.
- This is what Imageworks' manual mode is, without needing their predictor.

### 4. Projection-painted cards for the hero shots (from Klaus and Arcane matte painting)
Because the scroll camera rail is fixed, we can make a painting *from the camera*:
- For the 3–4 signature compositions (inverted Copenhagen, the NYC canyon, the Florence approach), render the 2D city plate from the exact desktop and portrait camera in Blender or our canvas.
- Do a **hand-authored overpaint layer** there: drawn light shapes, simplified shadow masses, a few accent strokes, in Blender Grease Pencil by hand or by an agent-written stroke script. No AI media.
- Project it back as a card at the right depth, with near/mid/far cards at real depths in three.js for parallax.
- Limit: like Klaus, it only holds near its painted angle. Keep each card's camera excursion small, and cross-fade cards between shots.

### 5. A small drawn FX library played on twos (from the SPI 2D FX libraries and the Fortiche FX team)
Replace procedural particles and bursts with ~6 authored vector FX drawings, each 4–8 frames, drawn once as paths:
- slipstream wisps
- the stone's spin trail
- the impact star
- a cape flutter accent
- the landing dust

Play them on the shot's exposure cadence with per-shot placement. Authored drawings beat particle counts, and they're tiny to ship.

### 6. Reference-driven keys for the actor (from Arcane's filmed reference)
Have David film 10–15 seconds of phone reference for the key poses: the topple, the open-armed fall, the reach, the gather and the landing brace. Pose `FALL_KEYS` and the new `reach` clip from it in Blender. Rigged ink and a better cape matter less than a pose that reads as a person.

## What not to imitate cosmetically

- A **global** halftone or Ben-Day layer driven by screen luminance. That's the opposite of S1's lighting-driven dots.
- A **global** RGB split or "misprint" wobble. In the film it's a depth-of-field and motion device, per layer and per shot.
- Brush-stroke noise, Kuwahara or "oil paint" post filters to fake Arcane's painted look. Their paint is a texturing and matte-painting department (S6). A filter only adds texture to an unpainted image.
- Dropping camera frames to fake "on twos". The cadence is the *performance's*; the camera stays smooth.
- Kirby dots, lens dirt, glows and impact bursts as decoration. In both productions these are story beats with authored timing.
- Copying Arcane's palette (teal and magenta Zaun). The transferable thing is their *alternation* of dark passages and high-contrast peaks (S5), not the hues.
- Per-frame painting or simulation in the browser. The film equivalents were offline. Ours must be baked or authored once.

## Next steps (practical)

Ordered by leverage per hour, and compatible with what main and the helper are building now:
1. **Comp sheet in `direction.ts`.** Add per-key look fields, and wire grade and rim colours first. They pair with main's per-shot colours and matte relighting, so it's one data model, not two.
2. **Light-driven halftone in `goliathToon.ts`** (the N·L shadow band plus the rim term), and drop luma halftone on the hero from `post.ts`. Check it on the face in the close-up shots.
3. **Ink line sets per key** in `scripts/blender`. Start with 3 keys (the Copenhagen inverted wide, the NYC close, the landing) to prove the swap reads.
4. **One projection-painted card** for the inverted Copenhagen frame, desktop and portrait, as the proof of method before doing NYC and Florence.
5. **Ask David for 15 seconds of pose reference.** It's the cheapest quality gain available for the actor.

Not verified, and needed before claiming it in docs or a write-up: how Arcane lights characters (CG lights versus painted light) and what proportion of backgrounds are 2D paintings versus projected 3D. The FMX 2025 talks (source 6) should answer both; I couldn't watch them here.
