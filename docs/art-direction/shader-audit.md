# Material / rig audit — 2026-12-12

An independent read-only audit used the real GLB, its posed bones, projected triangles and screenshot pixel samples. It separated actual faults from plausible guesses. Analysis scratch files were made by the reviewer; the reproducible permanent checks are in `scripts/tests/`.

## Confirmed and corrected

### Two overlapping half-size hands

The newer asset has a fist (`hand_R`) and an open drawing (`hand_open_R`). Animation clips use scales 1 and .001 to select them. The generic animation mixer interpolated those scales, making two overlapping half-size hands through the reach transition. The smaller palm also exposed the shoulder guard behind it.

`goliathFigure.pose` now snaps the variant on the held exposure at the .5 pose crossover, after the mixer runs. Rotations and body performance still blend. The pure `usesReachHand` function is tested in both blend directions, identical-clip cases and non-reach poses.

### Lit skin was not lighter than mid skin

The old high band multiplied skin by the key colour. A warm key reduced green/blue so much that the high band had only 0.96× the mid band's luminance in NYC, 1.00× in Copenhagen and 0.67× in the night shot. That made supposed four-tone anatomy effectively two-tone, regardless of added detail.

The key tint now preserves luminance before colouring a genuinely lighter band. Skin saturation is reduced to 1.0; shot keys move farther to the side so the terminator crosses the forms. Bronze likewise gets a real separation between light, mid and shaded planes, with its shadow drawn from the shot palette rather than a fixed bright magenta.

### Round specular coins on dome armor

Screenshot dots measured RGB (252,239,214), matching the hard-coded cream specular after output conversion, not the cyan rim or yellow eyes. A thresholded Blinn glint on a dome necessarily makes a small round disc. The helmet was confirmed; the palm-adjacent dot was traced geometrically to the shoulder dome behind the smaller blended hand (medium confidence until the next browser daily).

Glints on helmet, pauldrons and brooches are now strongly reduced. Remaining glints are tinted by the shot's key instead of fixed white/cream and have reduced strength. The second rim glint shares that per-part limit. This is material authoring, not a blur over the artifact.

## Correct math, but not the culprit

World normals now use `inverseTransformDirection(transformedNormal, viewMatrix)` after Three's `normalMatrix` calculation, the proper inverse-transpose path under non-uniform transforms. The audited asset's node scales were uniform, so this correctness fix did not explain the visible dots. It is retained without a false causal claim.

## Colour storage

The shader rendered linear light into an 8-bit render target, then encoded once in the compositor. There was no double gamma. However, 8-bit linear darks risk visible bands. The target now uses half-floats where `EXT_color_buffer_float` is supported, with an 8-bit fallback, and the compositor uses the exact sRGB transfer curve rather than a 2.2 power approximation.

## Still to check visually

The character artist has the only active QA browser while completing the hand and camera-specific face performance. Review the corrected unforced NYC blend as well as a pure `?pose=fall_reach` before accepting the hand, and check night skin values and bronze shadow detail after the light changes. No assertion of film-quality parity follows from these fixes.
