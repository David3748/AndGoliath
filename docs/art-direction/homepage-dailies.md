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
2. Blocking / splining: `direction.ts` is the exposure sheet. Eleven explicit pose/framing keys replace the modulo clip cycle. Camera interpolates at film-rate 24 Hz; the actor holds at 12 Hz except brief energetic 24 Hz breakdowns. Arrival holds, shoulder/limb asymmetry, a subtle exposed shape smear and a separate breathing/cloth drawing track supply anticipation, arcs, overlap and follow-through. Original stone recoil and landing squash/bounce remain. Read-only review found and fixed a 5% blend discontinuity, mismatched hand-off clips, and a clock reversal at 24→12 Hz. Ten focused tests pass, including camera/pose continuity and caption-safe framing.
3. Character: Blender 4.5.17 LTS installed and run headlessly, one thread. Added 20 authored skinned ribbon strokes (face, cape and a few fold marks) and C/S-shaped asymmetric fall poses. Original stand/hit/landed deformations and all root turns are unchanged. Three-view Workbench dailies reviewed before integration. Quantized export is 3.26 MB versus 3.09 MB before; worst added vertex error 0.16 mm. See `blender-goliath-pipeline.md` for the reproducible build and numerical checks.
4. Lighting / comp: reviewed full-frame desktop and phone stills. Unified copper/plum palette, selective cream rim, reduced per-scale glints and hull width. Bounded pixel-space registration replaces UV-wide RGB splitting. Shadow halftone, midtone screen, highlight Ben-Day, fixed paper and impact treatments remain separate comp operations. Camera-motion blur removed in favor of graphic exposures. City plate has quiet central negative space and velocity-driven tapered edge streaks. First dot pass was too heavy; reduced density after the daily. Kept all city detail and ground transforms.
5. Captions: existing copy and anchor placement retained. Cream panels give predictable contrast; inline links changed from pale lavender to dark plum. Shorter in/out fades give each caption a longer fully readable plateau; automatic reading timing uses the same boundaries. No new marketing copy.
6. Visual QA: reviewed ten desktop beats at 1440×960 and ten phone beats at 390×844. No horizontal overflow. Every browser pass forced sound off. The software Chrome's phone surface sometimes went blank after large scroll jumps even with valid DOM hit-testing; resize invalidation / direct navigation recovered the image. The capture script documents this, checks model-*drawn* readiness (not just model-loaded), and preserves the exact target dimensions. A fixed-time capture also exposed a real stale-exposure bug on async model load; invalidating the held drawing on model readiness fixed it.
7. First production export passed: Next 16.2.10, webpack, 2 GB Node heap, one worker, all 22 static pages. The only warnings were the repository's old Browserslist data. Production reduced-motion check passed: the city canvas was byte-identical across 1.6 seconds, no automatic playback, impact mode 0, landing CSS animation `none`, sound off and no horizontal overflow. Last layout daily caught the d20 grazing the first caption; moved its follow track down and outward, preserving the landing hand-off. The final export also passed. Recorded and reviewed a 42-second, muted production scroll covering the ledge, every city/sky chapter and the landing; both the raw and captioned contact sheets were inspected. The lightweight desktop capture was used after the browser recorder's encoder fell behind. No page errors were reported. One last phone edge frame exposed an existing 15px gutter strip: the renderer measured before the scrollbar was hidden. Moving the home class before its first measurement gives canvas = container = viewport = 390px on a fresh load; a regression assertion now checks that in visual QA. Its production export is being rebuilt. These are Chrome viewport checks, not a claim of testing physical iPhone Safari.

### Honest remaining limits

This is a substantial homepage art/animation pass, not a claim to match a Sony feature film's production quality. The cape is still a coarse rigged sheet and distant facial acting is limited by the existing sculpt and phone footprint. The skyline is a layered procedural plate, not a full 3D city. The next meaningful quality step would be a redesigned face/cape sculpt and richer shot-specific blocking, not more full-screen filters.
