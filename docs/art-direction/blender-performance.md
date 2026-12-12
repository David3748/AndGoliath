# Goliath: second Blender pass, "performance"

`public/models/goliath-performance.glb` is built from the untouched `public/models/goliath.glb`, layered on the first pass
(`goliath_ink.py`, whose functions it imports). The first-pass `goliath-ink.glb` is left as it was. Everything is
authored numbers in `scripts/blender/goliath_performance.py`. Nothing is simulated, traced or generated.

## Reference, and what it asks of the model

The Imageworks page, the SIGGRAPH 2019 production session, fxguide's ink-lines piece and AWN's interview with
animation head Josh Beveridge all describe the same thing. Design was put ahead of accuracy: the hand of the
artist shows in every frame, and line work was authored and rigged because rule-based toon lines looked wrong. The Leap of Faith
works through silhouette and scale: a small figure against a vast inverted city, then a figure falling *into* the lens.

For this model that means:
- the cape has to be a designed shape, folds placed like brush strokes, rather than a uniform sheet;
- the falls need distinct, readable silhouettes with lines of action and trailing extremities;
- the review's NYC shot needs a clip where the hand comes at the camera through the shoulder and chest.

## What changed

1. **Cape sculpt** (rest geometry, so every clip shows it). The 27-column slab is subdivided once (1620 → 6466
   vertices; weights, lining flag and colours interpolate). It is then reshaped:
   - four big folds fan out from the shoulders and deepen toward the hem, ridges pushed out from the back only so they never go into the body;
   - the hem is irregular: a long pointed tail on his left, a short side on his right, a notch near the centre;
   - the right edge is narrowed by up to 24%;
   - the last quarter curls outward and up into a lip that shows the lining.

   The same displacement is applied to both faces of the slab, so its thickness and two-tone lining survive. The cape ink strokes are rebuilt
   along the new fold valleys, and the trouser strokes are dropped (they were hidden).
2. **Cape rig in the falls** (fall_a, fall_b, fall_c, fall_reach). The 12 existing cape bones are re-posed as a stream:
   - segment 1 lifts the cloth off the back;
   - segments 2-4 carry a sine wave whose phase runs down each chain and advances a third of a cycle per drawing, with the L/M/R columns phase-offset, so drawings 0→1→2 loop as a flutter that twists the cloth;
   - each clip gets its own sweep and spread: fall_a streams to his right, fall_c opens into a wide sail.

   No bones were added.
3. **fall_a, re-posed from the A-pose (the dive).** An arched back with a slight C, his left arm reaching long past the head,
   his right arm open with a bent elbow, the left leg long, and the right leg in a figure-4 turned into the picture plane so it
   reads from the front. Hands and feet trail, and lag or overshoot by ±25% on drawings 1 and 2. Fingers, hips and root keep the clip's keys.
4. **fall_c stays the brace** that direction.ts uses in four places: it keeps the first pass's body edits and gets the sail cape.
   fall_b and tip keep their first-pass body edits.
5. **fall_reach (new eighth clip)**, for the NYC 75° close-up.
   - **Attitude:** it copies fall_a's root and hips keys, so it has the same head-down attitude (verified below).
   - **Reaching arm:** the right arm is aimed in world space at the camera axis, Blender −Y = glTF +Z, drawing by drawing, with a soft elbow.
   - **Shoulder and chest:** the right clavicle protracts 22°, further on drawing 1, the chest twists 24° to bring the shoulder forward, and the spine and neck flex toward the lens.
   - **Hand:** it opens. The rest pose is a fist round the spear, so each finger joint is straightened onto its parent's line, fanned
     about the palm normal (measured from the stand clip's grip), with the thumb out 55°. The palm normal is turned to face the lens.
   - **Push:** the upper arm scales uniformly ×1.10 / 1.14 / 1.08 across the drawings, carrying the hand nearer the lens. This is the one deliberate
     cheat; the hand isn't enlarged on its own.
   - **The rest of the body:** the left arm trails up and back, and the legs open in depth (one toward the lens, one away).
   - **Cape and keys:** the cape streams like fall_a's. Keys are STEP at 0, .125, .25, .375, the same as every clip.

stand, hit and landed are unchanged, and no clip's root bone is touched.

## Commands

```bash
B=blender   # Blender 4.5 LTS (4.5.17 at /workspace/tools/blender-4.5.17-linux-x64/blender on the build VM)
$B --background --threads 1 --factory-startup --python scripts/blender/goliath_performance.py -- \
   public/models/goliath.glb $SCRATCH/goliath-performance.float.glb
GLTF_TRANSFORM_DIR=$GT node scripts/blender/quantize_goliath.mjs \
   $SCRATCH/goliath-performance.float.glb public/models/goliath-performance.glb
# contracts vs the original (+ fall_reach's root against the original fall_a)
$B --background --threads 1 --factory-startup --python scripts/blender/verify_goliath.py -- \
   public/models/goliath.glb public/models/goliath-performance.glb fall_reach=fall_a
# quantization error
$B --background --threads 1 --factory-startup --python scripts/blender/verify_goliath.py -- \
   $SCRATCH/goliath-performance.float.glb public/models/goliath-performance.glb --verts
# review tiles: --persp adds a 75-degree lens view (and a close one for drawing 0), --sil flat silhouettes
$B --background --threads 1 --factory-startup --python scripts/blender/goliath_contact.py -- \
   public/models/goliath-performance.glb $SCRATCH/tiles perf --persp
```

`$GT` is gltf-transform 4.5.1, installed outside the project (see blender-goliath-pipeline.md). The build peaks at 0.38 GB
of RAM and takes about 8 s on one thread.

## Verification

Original goliath.glb vs goliath-performance.glb (`verify_goliath.py ... fall_reach=fall_a`):
- **Clips:** the 7 original clips are all present, plus `fall_reach`. Each has 186 channels, STEP keys at 0, .125, .25, .375, and a duration of 0.375 s.
- **Joints:** 62 of 62 with the same names. `root`'s parent is still `Goliath` (identity).
- **Root turn:** 0.0000° difference in every clip and drawing. fall_reach's root turn and hips position against the original
  fall_a are also 0.0000° and 0.0000 m in all three drawings.
- **Unchanged clips:** stand, hit and landed have 0.0000 joint deformation difference in every drawing. Their cape *mesh* is the new sculpt.

Float vs quantized (`--verts`):
- Joints are exact (0.0000).
- Skinned vertices are within 0.12 mm at rest. Posed, the body stays within 0.003 mm, and the cape and ink lines move by up to 3.8 mm. That comes from 8-bit
  weights on the subdivided cape's interpolated weights: about 0.1% of his height, and under the ink's 4-7 mm offset.

Size: 3,465,840 bytes (3.47 MB). The float build is 6.05 MB.

## For the frontend

- **New clip:** add `fall_reach` to `GoliathClip`, `GOLIATH_CLIPS` and goliathFigure's residual list, treated like the other
  falls (canonical zFlip): its root keys are fall_a's.
- **Reach direction:** the reach points along glTF +Z in the clip's own frame, which is toward the viewer when the page's attitude for it is the identity
  turn. Any bank or yaw the page adds turns the reach away from the lens.
- **Spear:** in fall_reach the right hand no longer holds the spear (the spear bone keeps fall_a's keys). The page already hides the spear
  after the ledge (`p < 0.072` in GoliathFall.tsx), so nothing more is needed.
- **Size:** 3.47 MB quantized, against 3.26 MB for the first pass. The extra comes from the subdivided cape and the eighth clip.

## Largest remaining gaps

1. **fall_reach doesn't yet punch from the dead-front lens.** A hand driven straight down the camera axis sits over
   the chest, and in flat Workbench grey it camouflages: the arm vanishes and the palm reads as a small shape by the head. It
   needs the shot's help:
   - a camera a few degrees off-axis, so the forearm shows as a tapering cylinder;
   - the camera close enough that the hand is about 1.5× nearer than the chest;
   - the hand separated by value (a lit palm against a shadowed chest, or an ink rim).

   Adding more arm scale would be the next model-side cheat, but it starts to read as a giant palm.
2. **The body still reads squat in the upright clips.** Proportions weren't touched: changing bone lengths moves every
   joint and all clothing, and would break the "stand/hit/landed unchanged" contract. Longer thighs and shins and a narrower waist
   need a re-rig of Body, trousers, greaves and sandals together. That's the biggest model-side job left.
3. **The cape sculpt shows in every clip.** In tip and hit, the curled, narrowed hem gives a smaller sail than the original's
   broad flare, so the tip's cape no longer dominates its silhouette. Re-tuning the tip and hit cape chains (unchanged here, per
   the contract) or easing the right-edge taper would restore it. `--no-cape` builds without the sculpt.
4. **The cape is still one slab** with designed folds. It has no secondary hem flutter between the three columns: there are 12 bones,
   and the curl is sculpted, not rigged.

## Pass 3: hand, face, cape follow-through, paint (2026-12-12)

Reviewed in the real page (`?p=.612&wd=2&pose=fall_reach`, `?p=.268&wd=2&pose=fall_face`) until the shared VM ran out of
memory. The rest was reviewed in Blender from the page's exact camera directions, derived below.

**Open hands (`scripts/blender/goliath_hand.py`).**
- **Why a new mesh:** the original Hand_R is a fist sculpted round the spear, and straightening its finger bones gives a mitten.
- **How it's built:** HandOpen_R is built from authored metaball forms in hand_R's rest frame:
  - a palm slab with thenar and hypothenar pads (the palm heel);
  - four three-segment fingers with varied lengths (middle longest, pinky short and set back), tapering, fanned 15/3/−11/−25°, with a relaxed curl that grows toward the pinky;
  - negative metaball wedges carving the gaps above the webbing;
  - knuckles on the back;
  - a separate opposing two-segment thumb.

  The palm creases (heart, head and life lines) and the palm-side joint creases are written into COLOR_0.r, so the toon shader's cavity ink draws them.
- **The left hand:** HandOpen_L is the same hand mirrored. Each is about 2,960 vertices.
- **The swap is in the asset, with no mesh toggling.**
  - Two new bones, hand_open_R and hand_open_L, are twins of hand_R and hand_L (same parent and rest). Each open hand is skinned 100% to its twin.
  - Every clip keys the twins at scale 0.001. fall_reach copies hand_X's keys onto them at scale 1, and keys hand_X (the fist and its fingers) at 0.001.
  - Blending fall_reach with another clip mixes those scales, so snap the hand bones at the clip crossover.

**Reach aimed at the real camera.** The page turns the figure by Ry(yaw)·Rx(pitch)·Rz(bank) once the clip's head-down flip is
taken off (GoliathFall.tsx `leapQuat`). For the NYC key (yaw −.24, pitch .14, bank −.34), the camera in the clip frame is Blender
(0.179, −0.962, 0.207) (`REACH_CAM`). The arm aims there, with the hand pushed out past the torso's edge on the reaching side, and the palm (HandOpen's −X) faces it.

**fall_face (new clip, the punchline).**
- **Base:** a copy of fall_c (same root and hips keys, so the brace attitude), with fall_c itself left as the brace.
- **Body:** a crunch through spine and chest pulls the belly back and lifts the head in front of it, leaning clear, and the brace arms open out of the way.
- **Face aim:** neck and head are solved per drawing so the eye line points at the punchline camera (`FACE_CAM`, Blender (0.274, −0.952, 0.134) from the .18 key: yaw −.30, pitch .08, bank −.20). It lands 0.0° off.
- **Result:** in fall_c the face pointed along the body axis, away from the lens, and was hidden behind the scale armour.

**Face controls.**
- **Brow bones:** two new bones, brow_L and brow_R (children of head), carry the brow and frown ink.
- **Alarm:** in fall_a, b, c, reach and face, the brows lift with their inner ends up, the glowing eyes open taller (eyes bone scale), the mouth opens (mouth bone scale), and the helmet is knocked back and askew off the brow.
- **Drawings:** drawing 1 is the widest take.

**Cape in tip and hit.** Added on top of each clip's own cape keys: a wider spread at the shoulders, a billow, segments 2-4 turned to open the
sculpted curl back into a sail, and the travelling wave. Body and root are unchanged. The sculpt's right-edge taper is eased (24% → 14%).

**Paint.** `goliath_paint.apply_paint()` runs once in rest before export, with `export_all_vertex_colors`.
- **COLOR_0** is unchanged (Body AO mean 0.637 and min 0.004, the same as the original; the cape lining flag is intact).
- **COLOR_1** is present on every painted part after quantization (uint8).

**Contact tools.**
- `goliath_contact.py`: `--shot yaw,pitch,bank,fov[,frac]` (a page-like orbit), `--phone` (a 90 px flat silhouette), `--focus bone,size`, `--head`, and the 180° roll fixed (the camera's up is its local Y).
- `verify_goliath.py --verts` checks vertex-level quantization error.

**Verification.**
- **Clips:** 9 (`fall_face` and `fall_reach` are new), all STEP at 0/.125/.25/.375.
- **Joints:** 66 = the original 62 (same names) + brow_L, brow_R, hand_open_R, hand_open_L.
- **Root turn:** 0.0000° in every original clip and drawing.
- **Unchanged clips:** stand and landed have 0.0000 joint deformation. hit and tip differ in cape bones only.
- **New clips:** fall_reach's root and hips match the original fall_a, and fall_face's match fall_c (0.0000°, 0.0000 m).
- **Quantization:** within 0.12 mm at rest and 0.003 mm on the body when posed. Cape and ink move up to 4 mm, and HandOpen_L up to 12 mm when shown (cause not found).
- **Size:** 4.11 MB quantized (7.23 MB float).
- **Build:** peak RAM 0.41 GB on one thread, about 12 s.

## Pass 3b: the tip sail restored (2026-12-12)

**What was wrong.** Pass 3's tip/hit cape edit swung the cape bones about their *rest* axes. In tip (and hit) the
cape is already flung up off his back, so the "spread" on segment 1 became a twist about each chain: the three
columns rolled into a narrow vertical tube behind the head instead of the original's broad horizontal sail.

**What changed (`goliath_performance.py`).**
- **`cape_sail()` replaces `cape_add()`** (section 7). The cape is aimed in world space, drawing by drawing, on top of each clip's own keys
  (`CAPE_SAIL`):
  - segment 1 of every column lifts toward world up and the L/R columns fan out sideways in the sheet's own plane;
  - segments 2-4 carry a small phase-offset wave (and an optional bend toward or away from the lining, `unroll`).
  - tip: lift 20°, fan 34°, hem bent 10° toward its outer face, wave 6/8/10°. hit: no lift, fan 22°, wave 5/6/8°.
- **Hem curl halved** (`CURL = 0.5`, was 1.0, in `sculpt_cape`). The curl lives inside segment 4's geometry, so no bone turn can
  flatten it; at full strength it rolled the sail's leading edge into a tube. At half strength the falls keep a lip (fall_c's sail reads a little
  broader), and tip shows the lining underneath like the original. This is rest geometry, so every clip's cape mesh changes slightly.
- `goliath_contact.py --allq` renders the 3/4 view for all three drawings.

**Quantize with `--weights16`** (`quantize_goliath.mjs`), as in pass 3. Without it the file is 4.11 MB, and the 8-bit weights move the open palm.

**Verification.**
- **Against the original:** 9 clips, all STEP at 0/.125/.25/.375; 66 joints; root turn 0.0000° in every clip and drawing; stand and
  landed 0.0000; hit and tip differ in cape bones only (head position diff 0.0000 m); fall_reach and fall_face match fall_a and fall_c in root and hips (0.0000).
- **Against the pass-3 asset:** every joint in every clip and drawing is 0.0000, except the 12 cape bones in tip and hit.
- **Quantization (`--verts`):** at most 0.16 mm (InkLines), body ≤ 0.003 mm.
- **Size:** 4,399,376 bytes (unchanged). `scripts/tests/goliath-asset.test.mjs` passes.

## Pass 3c: toon normals and softened skin AO (2026-12-12)

**Why the skin read as camouflage.** FS_TOON bands `s = N·L − (1 − ao)·cavity` at −0.3 / 0.12 / 0.58. Both terms were mottled.
To measure it, Body is banded under six key directions and the connected same-band islands smaller than 1 dm² are counted
(`/tmp/d9c2-tipcape/blotch.py` during the pass):
- **Normals alone** (cavity 0): 52 islands.
- **With the skin's cavity term** (0.9): 107. The baked AO (COLOR_0.r, mean 0.64) roughly doubles the blotches.
- **Body:** normal smoothing alone barely moves it (52 → 47). Over-smoothing (600 Taubin steps) makes it worse.
- **Hands:** smoothing helps a lot (Hand_R 14 → 3).

**What the build does now** (`goliath_performance.py` section 8, after paint, in rest; no vertex moves):
- **`toon_normals()`**, the Guilty Gear Xrd style of normal editing.
  - **Proxy:** each listed mesh gets a welded proxy, Taubin-smoothed so it doesn't shrink. The proxy's area-weighted normals are mixed into the mesh's own as custom normals (`TOON_NORMALS`).
  - **Body:** 200 steps, mix 0.85, easing to 0.4 on the face so brows, nose and cheekbones keep their planes.
  - **Fists (Hand_L/R):** 200 steps at 0.85. **HandOpen_L/R:** 40 steps at 0.6.
  - **Not touched:** cloth and armour. The cape's folds are designed and its slab is double-sided, trousers are hidden, and the kilt is plum cloth with no blotch complaint.
- **`toon_ao()`** softens Body's COLOR_0.r over its neighbours (10 steps), where it isn't drawing ink:
  - deep cavities (ao < 0.25) keep their bake;
  - the face keeps its bake.

  Hands keep theirs, since they carry the palm creases. COLOR_0 g/b (tint, lining) are untouched.

**Result, page band math (cavity on):**

| Mesh | Before | After |
|---|---|---|
| Body | 107 | 71 |
| Hand_R | 20 | 10.5 |
| Hand_L | 17 | 6 |
| HandOpen_R | 35 | 31 |

**Outline.** The hull extrudes along the normal. These meshes have no coincident split vertices in the GLB, before or after: every
vertex gets one normal (`normals_split_custom_set_from_vertices`), so the export doesn't split any, and vertex counts are unchanged.

**Verification.**
- **Against the tip-done asset:** every joint in every clip is 0.0000, and skinned positions differ by 0.00 mm (float vs float) in rest and every clip.
- **Against the original:** contracts as in 3b.
- **Quantization:** at most 0.16 mm, with 16-bit weights.
- **Size:** 4,399,376 B. The asset test passes.

**Not done, for the shader side.** The remaining blotches are mostly the cavity term on mid-grey AO.
- Lowering skin's `cavity` (0.9 → ~0.45) cuts them about as much as the AO softening above.
- Fading the cavity term out above ao ≈ 0.4 (so only real creases darken) would do more.
- Neither is in the asset.

## Pass 3d: Body normals pushed harder, for the crease-only shader (2026-12-12)

The shader now darkens only real creases: `crease = (1-ao)·(1-smoothstep(.25,.5,ao))`, with skin bias +0.1.

**Metric.** Re-measured with that formula: `s = N·L − 0.9·crease + 0.1`, bands at −0.3 / .12 / .58, six key directions, counting Body islands under 1 dm².

**What changed.**
- **Body normals:** the normal field itself is diffused (300 steps, renormalized, mix 0.95, face 0.4). This replaces Taubin-smoothing a proxy, which *added* islands on the arms under this formula (55 → 61).
- **Per limb region:** edges are weighted by how much the two vertices' skin weights share a region (each arm, leg, foot, toe, neck/head, torso), so an arm doesn't average into the torso at the armpit. Vertices turned more than 90° dropped from 31 to 9.
- **Feet and toes** ease back to mix 0.4, so toes keep their shapes.
- **Body AO:** now softened 30 steps everywhere but the face (`TOON_AO = {'Body': (30, 0.0)}`). 40% of Body bakes below 0.5 in small spots; keeping the deepest spots raw left 80 islands.
- **Over-diffusion makes it worse:** 1000 steps gives 98 islands, with the arms' N·L spread falling to 0.51.

**Islands under 1 dm²:**

| Build | Body | Arms and shoulders |
|---|---|---|
| Before (tip-done) | 174 | 65 |
| Pass 3c | 154 | 61 |
| Now | 22 | 0.7 |

**Forms.** The spread of N·L over the arms under the key drops 0.589 → 0.570, so deltoid, biceps and forearm still turn from light to shadow
(see `normals_review.png`). The largest remaining turns (472 vertices over 60°) are at the shoulder and armpit, where the upper arm and clavicle meet.

**Checks.**
- **Positions:** 0.00 mm.
- **Joints:** 0.0000 against the tip-done asset.
- **Original contracts:** all hold.
- **Seams:** none split; vertex counts unchanged.
- **Size:** 4,399,376 B, `--weights16`. The asset test passes.

## Pass 4: acting, anticipation and overshoot (2026-12-12)

All in `scripts/blender/goliath_acting.py` (`build_acting()`, called after `apply_expressions()`). It reads the running
build's helpers from the caller's globals, adds no bones, and leaves no clip's root bone keyed differently from its source.
Every new clip has three held drawings, STEP keyed at 0/.125/.25/.375.

| Clip | Root+hips | Page key | What it does |
|---|---|---|---|
| `reach_antic` | fall_a | ~.565 | Wind-up: right fist cocked out and up beside the head, shoulder retracted and raised, chest coiled away from the lens (+22° twist against fall_reach's −24°), head and eyes on the lens first, left arm counter-swung forward, legs drawn up, cape bunched and lagging. Drawings 0→1→2 coil 0 / 7 / 12 % further (slow-in). |
| `reach_over` | fall_a | ~.645 | Overshoot: open hand driven past fall_reach at the same lens (elbow locked a hair past straight, arm ×1.24, aimed 0.5 m further out), shoulder fully protracted, chest twisted 16° further, head after the hand, legs and left arm thrown back (the opposite reaction), cape whipping the other way. Drawing 0 is the extreme; 1 and 2 settle 30 % back toward fall_reach. |
| `face_antic` | fall_c | ~.155 | Squash: head tucked into shrugged shoulders, brows down and in, eyes squeezed (y ×0.5), mouth pinched, fists to the chest, knees up, cape wrapped. Drawings squash 5–8 % further. |
| `tip_antic` | tip d0, every drawing | between hit and tip | Balance catch: on top of tip's own body; arms windmilling a third of a turn per drawing (out of phase, splayed differently), right foot off the ledge, back arched, head thrown back, alarm face, cape from hit's flare lifted. The spear stays in the right hand. |

**fall_face.** Drawing 0 is now the take's stretched extreme: the face rig at its widest (was drawing 1) and the arms flung
26° wider. Drawings 1 and 2 ease 20 % back toward the brace. Spine, chest, neck, head, hips and root are bit-identical, so the face still aims at the punchline lens.

**Hands.** reach_antic is a right fist (hand_R 1, hand_open_R .001). Its left hand stays open, as in the current
fall_reach, which swaps both hands. reach_over keeps both open.

**Not possible without new bones.** "Fingers splayed wider" in reach_over: HandOpen_R rides a single bone, so only the arm and hand overshoot.

**Verification** (against the original, `reach_antic=fall_a reach_over=fall_a face_antic=fall_c tip_antic=tip`):
- **Clips:** 13, all STEP. **Joints:** 66.
- **Root turn:** 0.0000° in all 39 clip-drawings. Every new clip's root and hips match its reference (0.0000°, 0.0000 m).
- **Unchanged clips:** stand and landed have 0.0000 deformation.
- **Hand scale contract:** holds in every clip.
- **Quantization:** at most 0.18 mm. **Size:** 4.66 MB (budget 5 MB). The asset test passes against this build.

Review strips: `/tmp/d9c2-acting/acting_review.png` (renderer `/tmp/d9c2-acting/review.py`).

## Pass 4: character design (proportions, open hand, greaves and sandals) (2026-12-12)

All in `scripts/blender/goliath_design.py` and `goliath_hand.py`. goliath_performance.py gains one line: `gd.apply_proportions()` after paint, before toon normals.

**Proportions (`apply_proportions`, last).** A rest-pose change every clip inherits. It runs after every clip, ink stroke, open hand, brow bone and paint mask exists, so the numbers authored in the old rest (stroke control points, brow-bone positions, cape-sculpt bands, paint strokes, the reach and face solves) stay valid. They are carried by the same deformation as the skin.
- **Per bone** (`SPEC`: length, girth, uniform; uniform passes on to children):
  - thighs ×1.25 and shins ×1.27 long (and slightly slimmer);
  - spine ×1.16 with a 7% narrower waist, chest ×1.05, neck ×1.04;
  - head ×0.90 (helmet, eyes, mouth and brows follow);
  - upper arms ×1.08, forearms ×1.12 long and ×1.14 thick;
  - hands and open hands ×1.22 (the fingers follow; the spear keeps its size), feet ×1.06.
- **Skinned meshes:** every skinned vertex moves by the weight-blend of its bones' rest-to-rest affine transforms, and custom normals by their inverse transpose.
- **Bone-parented armour** rides its bone rigidly, with the bone's stretch baked into its mesh (greaves stretch with the shins).
- **The armature's rest:** new heads and lengths, same orientations and rolls. Every clip's rotation keys mean what they meant, and `root` is untouched.
- **Ground:** the hips rise by exactly what the legs grow (0.387 m), so the ankles stay put. Then the hips' (zero) location keys in stand, hit and landed take up the residue, so the lowest point of feet and sandals matches the *original* asset in drawing 0: stand 0.0385, hit −0.0869, landed 0.0153 m.
- **Result:** he's about 0.45 m taller (head bone 3.00 → 3.46 m). Legs are now about half his height to the hip, and the head is smaller against the body.

**Open hand (`goliath_hand.py`).** Same bones, skinning (100% on hand_open_R/L) and mirror. The forms are rebuilt:
- **Palm:** two flattened ellipsoids give a squarer palm.
- **Thumb:** a heavy thenar mass, and a thumb with a clear break at each joint.
- **Fingers:** each phalanx is a waisted ellipsoid, wider than deep, with bony knuckles on the back at each joint and fleshy pads on the palm side. The fingertips are squared, and each joint kinks a few degrees sideways (gnarl).
- **Carved detail:** before decimation, the dense mesh is displaced along the normal for raised nail plates, metacarpal heads and extensor tendons, crisp detail the metaball field would blur.
- **COLOR_0.r:** the nail outlines and back-of-joint wrinkles join the palm creases.
- **Size:** about 3,750 vertices a hand (was 2,960). At 64 px it still reads as five fingers.

**Greaves and sandals (`apply_design`, first).**
- **Fitting:** both are rebuilt on the same parts, parents and materials, fitted by ray casts against Body + Trousers in rest, per side. COLOR_0 keeps the originals' layout: r is AO or crease, g = b = 1.
- **Trousers:** drawn in toward the shin below the calf (never inside the skin), so the leg tapers to the ankle instead of bagging.
- **Greave:** a bronze shell from over the kneecap to above the ankle, open at the back:
  - a raised keel down the shin;
  - a domed knee boss;
  - a flared lip at the top and a smaller flare at the ankle;
  - a calf swell and beaded edges.

  The keel flanks, the bead and the lip carry crease values, so the toon ink draws them.
- **Sandal:** a 4.6 cm sole cut to the footprint (the toes stay bare on it), and raised square-section leather bands: two ankle wraps, an X over the instep, a strap behind the toes and a heel strap. Each band's foot is a crease.

**Verification** (`--no-acting` build, against the original):
- **Clips:** 9 clips, 198 channels, all STEP at 0/.125/.25/.375; 66 joints.
- **Root turn:** 0.0000° in every clip and drawing. fall_reach/fall_face root turn 0.0000° against the original fall_a/fall_c.
- **Expected differences from the rest change:**
  - per-joint deformation now differs in every clip, including stand, hit and landed (the bodies are different lengths);
  - the head is 0.45–0.55 m higher;
  - fall_reach/fall_face hips sit 0.387 m off the original's, which is the hips' new rest height.
- **Mouth/eyes:** the falls' large mouth and eyes deformation numbers (10–14) were already there before this pass (10.2 in the committed asset) and come from the expression scale keys.
- **Quantization (`--verts`, 16-bit weights):** at most 0.27 mm (Body).
- **Size:** 4,520,144 B without acting clips. The asset test passes against the committed GOLIATH_CLIPS.

**For the page:** he's about 12% taller, so shots framed on the old head height (≈3.3 m) may need their framing nudged.

## Pass 5: pose ink, interior lines drawn per key pose (2026-12-12)

`scripts/blender/goliath_pose_ink.py` is called from `build_acting()`, and `--no-pose-ink` skips it.
- **Sets:** each set is drawn on one key pose (drawing 0 of its clip), seen from that beat's page camera, and becomes its own skinned mesh, `InkSet_<name>`.
- **Strokes:** the same rigged ribbons as `goliath_ink.py`: material `ink`, tapered, 4 mm off the surface, with skin weights blended barycentrically from the triangle under them (top four, renormalized).
- **Visibility:** the page shows a set only in its clips.

**Placement.** Control points come from the posed rig: a point along a limb at a fraction of its on-screen width (measured
by ray casts), or a rest-space offset carried by a face bone. The spline is cast from the page camera, and a sample is kept only where the target mesh is the first
thing the camera sees and lies within 12 cm (face) or 40 cm (limbs) of the stroke. Hidden sides, armour, beard, and parts in front never get lines. Each hit goes back to rest through its triangle.

| Mesh | Show in clips | Camera | Lines |
|---|---|---|---|
| `InkSet_reach` | fall_reach, reach_over | NYC lens | tendon fan across the open palm (3) and the wrist crease. From the lens the arm points straight at the camera, so hand and bracer hide the forearm and biceps. |
| `InkSet_windup` | reach_antic | NYC lens | cocked-elbow crease, shoulder bunch, trouser folds at the drawn-up hip and knee |
| `InkSet_take` | fall_face | punchline lens | arcs over both brows and a forehead line (the beard hides the mouth corners) |
| `InkSet_squash` | face_antic | punchline lens | nose-bridge scrunch, both elbows folded tight. The tucked head hides the crow's feet. |
| `InkSet_windmill` | tip_antic, hit | ledge front | strain down the bare stretch of both upper arms. Weakest set: pauldrons and bracers leave only short skin. |

**For the page:** hide every `InkSet_*` mesh by default, and show each in its clips only. When blending across a clip boundary, switch at the crossover, as with the hands.

**Checks.** Joints are identical to the acting build (0.0000). Original contracts hold. Quantization is at most 0.20 mm.
Size is 4.71 MB with 23 skins. The asset test passes. Review: `/tmp/d9c2-ink/pose_ink_review.png`.

## Pass 6: College Park double take, `look_antic` and `look_take` (2026-12-12)

Both clips are in `goliath_acting.py`: fall_a's root and hips (bit-identical keys), STEP keyed, both fists. The `look_` prefix puts them in the page's head-down flip family.

**Aim.** The College Park attitude at fall progress .25 is interpolated between directFall's .205 and .32 keys: yaw .207, pitch −.027, bank .025.
A page vector maps into the clip by (Ry·Rx·Rz)⁻¹ (glTF), then Blender (x, −z, y). The method reproduces `REACH_CAM` (asserted in code).
- **Lens:** Blender (−0.206, −0.978, −0.021); page up maps to (0.025, −0.027, 0.999).
- **Little David:** 25° right of and 30° below the Goliath-to-lens axis: (0.184, −0.830, −0.527).
- **Face target** (`LOOK_FACE`): David's direction turned 40 % toward the lens: (0.028, −0.940, −0.341).

The face's own forward axis (head rest −Y, as `reaim_face`) is aimed there: 0.0° off in every drawing.

**look_antic (the glance).**
- fall_a's dive. The head snaps to David, with the neck taking 45 % of the turn.
- Small shoulder hunch; brows neutral; eyes alert but not wide; helmet settled.
- Drawings 1 and 2 hold, with a 1–1.5° boil of the aim about the lens axis.

**look_take (the take).**
- Head pushed further at him (neck and chest flex, neck takes 55 %).
- Brows up 4.5 cm with inner ends up 24°, eyes wide (y ×3.4), mouth open (y ×3.8), helmet knocked back 18°.
- Fists pulled in to the chest, clavicles hunched, legs bicycling (one knee up while the other goes down, swapping over the drawings).
- Drawing 0 is the extreme; 1 and 2 settle 20 % toward look_antic (face rig, arms and cape).

**After proportions.**
- `goliath_design.apply_proportions` re-aims fall_face and clears its arms once the rest changes.
- `goliath_acting._hook_design` wraps `gd.reaim_face` and `gd.clear_face` (no edit to goliath_design.py), so the look clips get the same treatment:
  - the face is re-aimed to `LOOK_FACE`;
  - arms are cleared from the College Park lens. The take's right fist swings 12–28° out of the face.

**Checks.**
- 15 clips; 66 joints; root turn 0.0000° in all 45 clip-drawings; look clips' root and hips equal fall_a's exactly.
- Both fists in both clips. Quantization at most 0.30 mm.
- 4.86 MB, with 16-bit weights. That is close to the 5 MB budget.
- Asset test passes with the two names added to GOLIATH_CLIPS.

Review: `/tmp/d9c2-look/look_review.png`.

## Pass 7: a performance per chapter (2026-12-12)

Four chapters reused fall_a or fall_c. Each now has its own clip in `goliath_acting.py`, with these shared properties:
- fall_a's root and hips (bit-identical keys), so the head-down attitude and the page's residual are fall_a's;
- STEP, three drawings that boil as a small cycle;
- named `fall_*`, so the page's head-down flip covers them.

Cameras come from each chapter's directFall key, mapped page → clip as for the look clips (`CHAPTER_CAM`: lens, page-up, page-down).
Faces use the face-forward aim. `AIMS` registers each clip, so `goliath_design.apply_proportions` re-aims its face and clears its arms after the rest changes.

| Clip | Chapter (key) | Performance | Hands |
|---|---|---|---|
| `fall_drift` | Deep night (.40) | the long breath: limbs loose and open as if floating, back eased, head lolled back (face 35 % toward page-down, still on the lens), eyes closed, brows relaxed, cape drifting; arms and legs breathe half a cycle apart | fists both |
| `fall_wonder` | Aurora (.49) | looking up at the lights: face toward page-up (his feet) 40 % toward the lens, mouth a little open, right arm reaching page-up, left loose; slow breathing | R open (hand_open_R 1), L fist |
| `fall_tumble` | London (.715) | comic loss of control: curled mid-somersault, cape thrown over his head and right arm, legs splayed unevenly, left arm flailing a three-drawing cycle, alarm face; no face aim (under the cape) | fists both |
| `fall_brace` | Florence (.84) | sees the ground: face craned toward page-down and half to the lens, eyes wide, brows up, mouth open, arms thrown at the ground and out, legs tucked; drawing 0 extreme, 1 and 2 settle 20 % | open both (hand_open_R/L 1) |

**Pose ink.** Only `InkSet_take` is built now (`POSE_INK_KEEP`). The reach, windup, squash and windmill sets are dropped for the budget.

**Checks.**
- 19 clips, 66 joints, root turn 0.0000° throughout. The new clips' root and hips keys equal fall_a's (0.00 difference).
- Quantization at most 0.30 mm.
- **Size:** 5,009,536 B (5.01 MB decimal). The asset test's limit is 5 MiB (5,242,880 B), so 233 KB remain. Each new clip costs about 37 KB.
- Constant channels can't be dropped: the test requires at least 186 channels per clip and a 0 → .375 timeline on every sampler. The next saving would be int16-normalized rotation outputs in `quantize_goliath.mjs`, which glTF allows for rotations.

Review: `/tmp/d9c2-chapters/chapters_review.png`.

## Pass 8: `fall_smear`, the drawn smear for the roll off the ledge (2026-12-12)

One drawing for the page to show on ones over the hard switch tip → fall_b → fall_a. It has fall_b's root and hips (bit-identical keys) and fists.

**Which side trails.** He goes over backwards, so the head and back lead the arc and the front of him trails. Both arms and both legs are
straightened along the trailing arc (arms swept down and forward, legs forward, feet pointed) and stretched along their bone axes. The right side trails hardest:
- **Stretch:** scale Y only, on upper_arm and thigh. Straight chains inherit it along the same axis, without shear.
- **Right side:** 1.6 / 1.35 / 1.15 over drawings 0/1/2.
- **Left side:** 70 % of the extra.

**Extremities, head and cape** (all strongest on drawing 0, relaxing on 1 and 2):
- Hands and feet taper long: Y up to ×1.35 on top of the limb, X/Z down to ×0.85.
- The head squashes into the lead (Y ×0.8, X/Z ×1.1); helmet and crest squash with it.
- The cape chain streams toward his feet, its first segments ×1.55 long.
- The crest has no chain of its own, so it isn't streaked.

**Hands.** The fist stays shown (hand_R/L scale ≈ 0.85–1.35, not 0.001), and the open twins stay at 0.001.

**Checks.**
- 20 clips; 66 joints; root turn 0.0000° throughout; root and hips keys equal fall_b's.
- Quantization at most 0.36 mm. **Size:** 5,057,444 B, under the 5 MiB (5,242,880 B) test limit by 185 KB. Nothing needed dropping.
- Asset test passes with `fall_smear` added.

Review: `/tmp/d9c2-smear/smear_review.png`.

## Pass 9: drawn breakdowns on the three key transitions (2026-12-12)

The in-between an animator draws to define the arc, rather than a computer blend. Each breakdown is its own STEP clip in `goliath_acting.py`,
with root and hips identical to both clips it sits between. Each face is aimed face-forward at its page camera and registered in `AIMS` (re-aimed after proportions), with arms cleared from that lens.

| Clip | Between | Page | Drawing |
|---|---|---|---|
| `reach_break` | reach_antic → fall_reach | ~.582 | The arm whips at the lens led by the elbow. Forearm and open hand drag back and out on a broken wrist (75 % / 60 % of the drag on drawing 0, 85 % and 80 % of that on 1 and 2). Shoulder already through (clavicle 18° forward), chest unwinding (twist −8° between +22 and −24). Head on the lens ahead of the arm. Legs, left arm and cape halfway. Hands open, both (as fall_reach). |
| `face_break` | face_antic → fall_face | ~.168 | The stretch. Spine, chest, neck and head each slide out along their own axis (+10/14/12/4 cm, so nothing above is scaled). Chest 8 % narrower. Upper arms 70 % of the way to the take, forearms and hands only 35 % (lagging). Head snapped to the lens, brows going up, mouth opening. Drawings 1 and 2 stretch 85 % and 80 %. Fists. |
| `tip_break` | tip_antic → tip | ledge | Balance lost. Both arms flung up overhead in a V (wobbling ±8° over the drawings). Back arched past vertical (on top of tip_antic). Right leg kicking up. The spear slips out of the right hand: slid 0.5–0.8 m down its shaft and turning out 20–32°. Head thrown back toward the sky, still on the lens. Root and hips = tip's drawing 0 in every drawing. Fists. |

`face_break` and `reach_break` are in the page's head-down flip family. `tip_break` isn't, like tip_antic.

**Checks.**
- 23 clips; 66 joints; root turn 0.0000° throughout. Root and hips keys equal both neighbours (0.00).
- Quantization at most 0.36 mm.

**Size.** 5,201,156 B, under the 5 MiB limit by only 42 KB.
- The three clips add 143,712 B: 31,680 B of animation data and 112,032 B of glTF JSON.
- The JSON comes from 198 channels per clip, each with its own sampler and two accessors.
- The JSON chunk is now 915 KB of the 5.2 MB. Sharing one time accessor across a clip's samplers, and dropping identity-at-rest channels where the renderer allows, would be the next large saving.

Review: `/tmp/d9c2-break/break_review.png`. Built from a frozen copy of `scripts/blender`, with the committed `goliath_design.py` and `quantize_goliath.mjs`.

## Pass 5: file size and readable expressions (2026-12-12)

**Size (`quantize_goliath.mjs`, with `--weights16`; `--no-slim-anim` skips the animation part).** For the 23-clip build: 5,201,272 B → 4,237,920 B. The glTF JSON goes from about 915 KB to 394 KB.
- **Weights:** 8-bit (renormalized to sum 255) everywhere except the open palms, the cape and InkLines, which keep 16 bits.
- **Rotation keys:** normalized int16. glTF allows SHORT normalized rotations, and three's GLTFLoader divides by 32767.
- **Rest-only tracks dropped:** translation and scale channels that hold the node's rest value in every key of every clip (2,254 channels). three.js leaves an unanimated property at its node value, which is what those keys held, so sampling and mixing don't change.
- **Shared accessors:** samplers with byte-identical time or output arrays share one accessor. All clips use one time accessor (0/.125/.25/.375), and repeated holds such as resting fingers are stored once. Key times are untouched.
- **Asset test:** it now checks that every clip keeps a rotation track for each of the 62 original joints, instead of `channels >= 186`. It also reads normalized integers back as their [-1, 1] values for the unit-quaternion check.
- **Checks:**
  - root turn 0.0000° in every clip and drawing;
  - per-joint deformation float vs quantized ≤ 0.0013;
  - posed vertices (`--verts`) at most 0.93 mm (the spear blade, far from the hand), body ≤ 0.5 mm.

**Expressions (`goliath_design.express`, `heavy_brows`, after proportions).**
- **Approach:** the close shots' faces are re-keyed as graphic shapes on the existing bones:
  - brow_L/R: lift and tilt;
  - eyes: scale of the glowing eyes;
  - mouth: scale, plus a drop and a push out of the beard.
- **The take (fall_face, look_take):** brows tilted inner-up about 30°, big round eyes (the eye glow is a flat oval at rest, so round is about 2.2× its width tall), mouth wide and dark.
- **fall_brace:** brows knit hard, inner ends down 28°, eyes narrowed to 0.55, and a wide grimace.
- **face_antic:** squeezed slits (eye height 0.2) under knit brows.
- **Brow lift:** kept small, because the helmet brim sits just above the brows; the angle carries the expression.
- **Drawings:** drawing 1 is 12% stronger.
- **Brow and frown ink:** each stroke is lengthened ×1.32 and thickened ×2.5 about its own centre line, then put back on the skin at its old offset.
