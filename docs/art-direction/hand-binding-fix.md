# Hand binding fix: HandOpen_L bound only to the left hand

## The bug

`mirror_hand()` in `scripts/blender/goliath_performance.py` builds `HandOpen_L` by copying `HandOpen_R`'s mesh,
flipping X and reversing the faces. A copied Blender mesh keeps its deform groups, so the new object still had every
`*_R` group, and the mirrored `*_L` groups were added beside them. On export the glTF writer normalised each vertex
across both sets: in the browser, every one of HandOpen_L's 3755 vertices was 50% `hand_open_L` + 50% `hand_open_R`
(weight sums 1877.53 / 1877.47). The left open hand drew as a small, detached hand floating between the two wrists.

`apply_proportions()` (goliath_design.py) runs last and reshapes each mesh from its weights, so it had baked the
wrong 50/50 binding into HandOpen_L's rest geometry, normals, AO and paint masks too. Patching the weights in the
binary would have left that geometry wrong, so the asset was rebuilt from source.

## The fix

`ob.vertex_groups.clear()` right after `HandOpen_L` is created, before the mirrored `_L` groups are made and filled.

## Rebuild

```
blender --background --threads 1 --factory-startup \
  --python scripts/blender/goliath_performance.py -- public/models/goliath.glb $SCRATCH/perf.float.glb
GLTF_TRANSFORM_DIR=<gltf-transform> node scripts/blender/quantize_goliath.mjs $SCRATCH/perf.float.glb \
  public/models/goliath-performance.glb --weights16
```

Blender 4.5.17, one thread, 19 s, 0.42 GB peak. 8.23 MB float -> 4.24 MB quantized (4,237,920 B, same as before).

## What changed, measured against the previous asset

- HandOpen_L: 3755 vertices, all weight on `hand_open_L` (3755.00). HandOpen_R: all weight on `hand_open_R` (3755.00).
- At rest, skinned HandOpen_L is the X-mirror of HandOpen_R to within 0.1 mm, and its centroid sits 0.408 m from
  `hand_open_L` (the right hand's distance to `hand_open_R` is also 0.408 m). Before the fix: 0.985 m at rest, 1.88 m in
  `fall_reach`, and the hand shrank to 0.35 m across.
- Changed in the binary: HandOpen_L's POSITION, NORMAL, COLOR_0, COLOR_1, JOINTS_0, WEIGHTS_0, and its own skin's inverse
  bind matrices (skin 7, used only by HandOpen_L). Nothing else.
- Unchanged: the glTF JSON (nodes, hierarchy, rest TRS, skins' joint lists, materials, meshes, accessor layout), all
  23 clips and every animation channel's keys and times (max difference 0), the root bone's channels in every clip, and
  every other skin's inverse bind matrices.

## Regression

`scripts/tests/goliath-asset.test.mjs`, "open hands bind only to their own side": no vertex of HandOpen_L carries
weight on a `*_R` joint (or HandOpen_R on a `*_L` joint), and each hand's own-side weight sums to its vertex count.
It fails on the old asset (`HandOpen_L: vertex 0 weighs 0.500 on hand_open_R`) and passes on the rebuild.
