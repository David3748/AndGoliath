# Homepage fall — Astra / Blender pass

Scope: only the index-page scroll, Goliath, its caption beats and its rendering. No generated images or video. Nothing published.

## References / visual brief (2026-12-12)

- [Sony Pictures Imageworks: A New Visual Language](https://www.imageworks.com/our-craft/feature-animation/movies/spider-man-spider-verse): composition and simplified graphic shapes first; rigged, authored ink lines; 12 distinct drawings/sec on twos; smooth camera independently of character cadence; geometry smears and speed lines instead of ordinary motion blur; offset printing as a selective focus treatment.
- [SIGGRAPH 2019 production session](https://history.siggraph.org/learning/swing-into-another-dimension-the-making-of-spider-man-into-the-spider-verse-by-dimian-beveridge-clair-grochola-and-hendricks/): intentional design matters more than simulation accuracy. The goal here is to borrow this craft, not claim equivalence with a feature-film crew.
- [Variable-rate animation, SIGGRAPH 2023](https://acm-prod.literatumonline.com/doi/10.1145/3587421.3595413): a distinct timing layer, not slowing the entire renderer.

### Baseline dailies

The port-3504 preview was an old prototype, not this branch. Real baseline: Next dev at port 3495. Captured muted at 1440×960 and 390×844. Existing architecture already has a rig, cel shader, 2D city plates and impact FX. Problems: indiscriminate RGB offset makes each scale sparkle; overlapping material/post halftone screens destroy the face; paper grain reads as video noise; the falling character and camera both stop at 8 Hz; pose changes come from modulo arithmetic; caption words become nearly invisible over lavender skies. Scenes are attractive but hero, text and city have equal visual weight.

## Style-frame decisions, before implementation

- Ink / dusk: #111525 and #27243c. Paper: #fff0d5. Copper: #d98c59. Accent inks: restrained coral #ec6b79 and cyan #82c8d4. No full-frame rainbow fringe.
- One dominant silhouette. Copper lit plane, plum shadow plane, selective pale glint. Face and chest are quiet enough to read.
- The city stays detailed; distant layers recede. Clear top caption safe area and a deliberate hero arc through the middle third. Mobile prioritizes full hands and head, not matching the desktop crop.
- Captions are actual small printed cream panels with dark lettering, a narrow ink rule and offset shadow. Existing David-authored copy is retained.
- Screen-space print is one comp layer; in-material hatching follows shaded planes. Grain is fixed to paper, not boiling television static. Misregistration appears at silhouette edges, not across facial features.

## Storyboard / scroll animatic

| Beat | Staging and pose | Cadence / transition |
| --- | --- | --- |
| Summit, 0–5% | Tall confident pose; stone enters; hold reaction before tipping | idle drawing hold; hit 24 Hz; readable anticipation |
| Edge, 5–12% | Arc over heels, tuck on the roll; silhouette separates from cliff | smooth camera, body on twos, brief graphic smear |
| Copenhagen, 12–29% | Wide open arms, gentle diagonal; establish the scale of fall | long held pose with eased breakdowns |
| College Park, 29–40% | Drift opposite the right-hand caption; asymmetrical reach | leading shoulder then cape/legs follow |
| Night / aurora, 40–54% | Contract, then reopen in the dark; palette turns cool | deliberate hold, no busy noise |
| NYC, 54–66% | Hero moves right of left caption; stronger bank, city passes at a different rate | twos with brief ones on large pose change |
| London, 66–77% | Counter-bank, one arm trails; keep face toward camera | limbs lag root rotation |
| Florence / cloud, 77–90% | Open silhouette; then gather limbs in anticipation | longer breath before acceleration |
| Landing, 90–100% | Align back, stretch into impact, squash, one bounce, settle | impact drawings; reduced motion bypasses flashes/shake |

## Dailies / verification log

1. Reference + baseline: complete. Screenshots retained outside repository in the session's scratch folder.
2. Blocking: new director module will make explicit pose/camera keys and its cadence separately testable. No camera-frame dropping to fake twos.
3. Character: Blender 4.5.17 LTS installed and verified headless. Procedural authored ink and silhouette pass delegated; re-export must preserve the rig/clip contract.
4. Lighting / comp: pending visual review.
5. Final desktop, phone, scroll, reduced-motion, and build pass: pending.
