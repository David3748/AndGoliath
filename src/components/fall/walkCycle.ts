import type { WalkPose } from './walkPaint';

// Right-facing drawing space. Column 12 is the body centre, row 24 the sole.
// Each exposure advances one pixel. During stance the shoe travels exactly
// the same distance backwards relative to the hip, so it stays on one stone.
export const STEP_LENGTH = 8;
export const WALK_SPEED = STEP_LENGTH * 2; // two steps per second
type Point = [number, number];

// Contact, compression, passing knee, high point, then reach into the next contact.
const BOB = [0, 1, 1, 0, 0, -1, -1, 0];
const SUPPORT_KNEE: Point[] = [[15,20], [15,21], [15,21], [14,20], [13,20], [12,20], [11,20], [11,20]];
const SWING_KNEE: Point[] = [[11,20], [11,20], [12,20], [14,20], [15,19], [15,19], [15,19], [15,20]];
const SWING_SHOE: Point[] = [[8,24], [7,23], [7,22], [9,21], [11,21], [13,21], [15,22], [16,23]];

// Elbow leads the reversing wrist. Hand and pouch trail the shoulders by
// different amounts, with the pouch still coming forward at heel strike.
const ELBOW = [-3,-3,-2,-1,0,1,2,3, 3,3,2,1,0,-1,-2,-3];
const HAND = [-4,-4,-3,-2,0,1,3,5, 6,6,5,4,2,0,-2,-3];
const SWAY = [0,-1,-2,-3,-3,-3,-2,-1, 0,1,2,3,3,3,2,1];

export const STRIDES = HAND.map((_, i) => {
  const j = i % STEP_LENGTH;
  const bob = BOB[j];
  const support: Point = [16 - j, 24];
  const arm = (shoulder: number, phase: number) => {
    const elbow: Point = [shoulder + ELBOW[phase], 14 + bob - Math.floor(Math.abs(ELBOW[phase]) / 3)];
    const hand: Point = [shoulder + HAND[phase], 17 + bob - Math.floor(Math.abs(HAND[phase]) / 2)];
    return { elbow, hand };
  };
  const near = arm(10, i), far = arm(15, (i + STEP_LENGTH) % HAND.length);
  const nearPlanted = i < STEP_LENGTH;
  const pose: WalkPose = {
    bob,
    nearKnee: nearPlanted ? SUPPORT_KNEE[j] : SWING_KNEE[j],
    farKnee: nearPlanted ? SWING_KNEE[j] : SUPPORT_KNEE[j],
    nearShoe: nearPlanted ? support : SWING_SHOE[j],
    farShoe: nearPlanted ? SWING_SHOE[j] : support,
    nearElbow: near.elbow, nearHand: near.hand,
    farElbow: far.elbow, farHand: far.hand,
  };
  const pouch: Point = [SWAY[i], Math.min(6, 22 - near.hand[1])];
  return { name: 'walk' + i, pose, contact: support[0] - 12, pouch };
});
