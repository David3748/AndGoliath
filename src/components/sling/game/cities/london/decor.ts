// London's props and landmarks, drawn behind the tiles: Westminster Bridge's lamp standards, the parked
// double-decker, Underground roundels and platform signs, St Paul's west tower and dome, Tower Bridge's
// two towers, the Tower Subway's round kiosk, and the goal: a Union flag on the high walkway.
import type { Ctx } from '../../api';
import { R, P, L, E, poly } from '../../pix';

function roundel(g: Ctx, x: number, y: number, rad: number) {
  E(g, x, y, rad, rad, 38); E(g, x, y, rad - 2, rad - 2, 41); R(g, x - rad - 2, y - 2, rad * 2 + 5, 5, 14); R(g, x - rad - 1, y - 1, rad * 2 + 3, 3, 35);
}

export function paintDecor(g: Ctx, name: string, x: number, y: number, t: number) {
  const r = (a: number, b: number, w: number, h: number, i: number) => R(g, x + a, y + b, w, h, i);
  switch (name) {
    case 'blamp': {
      // a Westminster Bridge lamp standard: green-black iron, three lanterns, a warm halo
      r(6, -40, 3, 40, 1); r(7, -40, 1, 40, 20); r(4, -4, 7, 4, 1); r(5, -3, 5, 2, 20);
      r(1, -42, 13, 2, 1); for (const a of [0, 6, 12]) { r(a, -50, 4, 8, 1); r(a + 1, -49, 2, 6, 11); }
      r(6, -54, 3, 4, 1); P(g, x + 7, y - 55, 33);
      if (Math.floor(t * 3 + x) % 9) for (let k = 0; k < 10; k++) P(g, x + 7 + Math.round(Math.cos(k) * 10), y - 46 + Math.round(Math.sin(k) * 7), 9);
      return;
    }
    case 'bus': {
      // a parked Routemaster-style double-decker at the stop; its roof is the ledge above (busRoof tiles)
      const w = 80, top = -45;
      r(0, top, w, 42, 1); r(1, top + 1, w - 2, 40, 26); r(1, top + 1, w - 2, 2, 27);
      for (let i = 0; i < 6; i++) { r(5 + i * 12, top + 6, 10, 9, 0); r(6 + i * 12, top + 7, 8, 7, i === 2 ? 11 : 10); r(5 + i * 12, top + 22, 10, 9, 0); r(6 + i * 12, top + 23, 8, 7, 10); }
      r(1, top + 18, w - 2, 2, 41); r(1, top + 33, w - 2, 4, 25);
      r(54, top + 22, 8, 14, 2); r(64, top + 3, 13, 4, 1); r(65, top + 4, 11, 2, 11);   // platform door, blind: "11 Liverpool St"
      E(g, x + 14, y - 3, 4, 4, 1); E(g, x + 14, y - 3, 2, 2, 42); E(g, x + 64, y - 3, 4, 4, 1); E(g, x + 64, y - 3, 2, 2, 42);
      r(w - 1, top + 26, 1, 3, 11);
      return;
    }
    case 'roundel': { r(0, -36, 2, 36, 1); roundel(g, x + 1, y - 42, 8); return; }
    case 'tubeSign': {
      // the platform's name board under a roundel, and a poster frame
      roundel(g, x + 8, y - 44, 9);
      r(-14, -30, 20, 14, 1); r(-13, -29, 18, 12, 35); r(-11, -27, 14, 8, 36); r(-11, -27, 6, 3, 33);
      r(22, -30, 20, 14, 1); r(23, -29, 18, 12, 22); r(25, -27, 7, 8, 29); r(33, -23, 6, 4, 11);
      return;
    }
    case 'spTower': {
      // St Paul's west tower (anchor: the nave roof line at its west end)
      r(0, -64, 30, 64, 43); r(0, -64, 2, 64, 18); r(28, -64, 2, 64, 42);
      for (const a of [4, 12, 20]) { r(a, -56, 5, 16, 1); r(a + 1, -55, 3, 14, 12); r(a - 1, -58, 7, 2, 18); }
      r(-2, -66, 34, 3, 18); r(-2, -64, 34, 1, 42);
      // the drum, the cupola, the gilded pineapple
      r(4, -88, 22, 22, 43); for (let a = 6; a < 26; a += 4) r(a, -86, 2, 18, 42);
      E(g, x + 15, y - 92, 10, 6, 18); E(g, x + 15, y - 93, 9, 5, 43); r(13, -104, 5, 8, 43); r(14, -108, 3, 4, 33); P(g, x + 15, y - 110, 11);
      // the clock face (Great Tom keeps the hours here)
      E(g, x + 15, y - 30, 6, 6, 1); E(g, x + 15, y - 30, 5, 5, 11); L(g, x + 15, y - 30, x + 15, y - 34, 1); L(g, x + 15, y - 30, x + 18, y - 30, 1);
      return;
    }
    case 'spDome': {
      // the dome on its drum: anchor at the Stone Gallery's level, centred
      // drum (between the nave roof and the Stone Gallery): a ring of columns
      r(-64, 0, 128, 64, 42); r(-62, 0, 124, 64, 43);
      for (let a = -58; a < 60; a += 9) { r(a, 4, 4, 54, 18); r(a + 3, 4, 1, 54, 42); }
      r(-66, 58, 132, 6, 18); r(-66, 0, 132, 4, 18);
      // the attic and the dome itself, lead-grey with its ribs
      r(-48, -16, 96, 16, 43); for (let a = -44; a < 46; a += 8) r(a, -12, 3, 9, 42);
      E(g, x, y - 16, 44, 48, 13); E(g, x - 3, y - 18, 39, 44, 14);
      for (let a = -36; a <= 36; a += 12) L(g, x + a, y - 18, x + Math.round(a * 0.2), y - 62, 15);
      R(g, x - 44, y - 16, 89, 18, 43); r(-46, -16, 92, 2, 18);
      // the lantern, the golden ball and cross
      r(-10, -84, 20, 22, 43); for (const a of [-8, -2, 4]) r(a, -82, 3, 16, 12); r(-12, -86, 24, 3, 18);
      E(g, x, y - 90, 7, 5, 18); r(-2, -98, 4, 6, 43);
      E(g, x, y - 102, 4, 4, 32); E(g, x - 1, y - 103, 2, 2, 11); r(-1, -114, 2, 10, 32); r(-4, -110, 8, 2, 32);
      if (Math.floor(t * 2) % 4 === 0) P(g, x - 2, y - 104, 41);
      return;
    }
    case 'tower': {
      // a Tower Bridge tower, centred on (x): granite base, Portland stone and gothic windows, the walkway's
      // portals, the four corner turrets and the roofs, from the deck (y) up
      const H = 236;
      r(-44, -96, 88, 96, 15); r(-44, -96, 3, 96, 17); r(41, -96, 3, 96, 13);
      // the road arch through the base
      poly(g, 0, [x - 22, y, x - 22, y - 34, x - 14, y - 46, x, y - 50, x + 14, y - 46, x + 22, y - 34, x + 22, y]);
      poly(g, 12, [x - 18, y, x - 18, y - 32, x - 12, y - 42, x, y - 45, x + 12, y - 42, x + 18, y - 32, x + 18, y]);
      r(-22, -36, 44, 2, 18);
      // body
      r(-38, -H + 56, 76, H - 152, 43); r(-38, -H + 56, 2, H - 152, 11); r(36, -H + 56, 2, H - 152, 42);
      for (const a of [-26, -6, 14]) { r(a, -180, 12, 26, 1); r(a + 1, -179, 10, 24, 12); r(a + 5, -179, 2, 24, 1); poly(g, 1, [x + a, y - 180, x + a + 6, y - 188, x + a + 12, y - 180]); if (Math.floor(t * 0.7 + a) % 5 !== 0) r(a + 2, -170, 3, 4, 33); }
      for (const a of [-26, -6, 14]) { r(a, -130, 12, 22, 1); r(a + 1, -129, 10, 20, 12); }
      // turrets and roofs
      for (const a of [-44, 30]) { r(a, -H + 40, 14, H - 136, 43); r(a, -H + 40, 2, H - 136, 11); poly(g, 13, [x + a - 2, y - H + 40, x + a + 7, y - H + 4, x + a + 16, y - H + 40]); P(g, x + a + 7, y - H + 2, 33); r(a + 3, -150, 8, 10, 1); }
      poly(g, 14, [x - 30, y - H + 56, x, y - H + 8, x + 30, y - H + 56]); poly(g, 13, [x - 24, y - H + 56, x, y - H + 14, x, y - H + 56]);
      r(-2, -H, 4, 10, 32); P(g, x, y - H - 2, 11);
      r(-40, -98, 80, 4, 18); r(-40, -60, 80, 3, 42);
      return;
    }
    case 'kiosk': {
      // the Tower Subway's round entrance on Tower Hill (1926): a squat drum with a ring of lettering
      E(g, x + 8, y - 14, 14, 14, 1); r(-6, -14, 29, 14, 1);
      E(g, x + 8, y - 14, 13, 13, 42); r(-5, -14, 27, 14, 42);
      r(-5, -10, 27, 3, 31); r(-3, -9, 23, 1, 33);
      r(-6, -28, 29, 3, 1); r(-5, -27, 27, 1, 43);
      return;
    }
    case 'chamber': {
      // the bascule chamber inside the south pier: dark granite courses, the leaf's counterweight tail
      // hanging in the gloom, a caged work lamp and a drip of river water (anchor: the chamber's top left)
      r(0, 0, 96, 64, 2);
      for (let j = 0; j < 64; j += 8) { r(0, j, 96, 1, 1); for (let i = ((j >> 3) & 1) * 12; i < 96; i += 24) r(i, j, 1, 8, 1); }
      for (let j = 1; j < 64; j += 8) r(0, j, 96, 1, 3);
      r(0, 0, 96, 6, 1); r(0, 0, 3, 64, 3);
      // the counterweight: a riveted iron box on its pivot arm
      poly(g, 1, [x + 8, y + 6, x + 40, y + 6, x + 48, y + 30, x + 16, y + 30]); poly(g, 13, [x + 10, y + 8, x + 38, y + 8, x + 45, y + 28, x + 17, y + 28]);
      for (let k = 0; k < 4; k++) P(g, x + 14 + k * 8, y + 12, 16);
      L(g, x + 11, y + 8, x + 18, y + 28, 15);
      // the work lamp in its cage, and its pool of light on the floor
      r(60, 6, 1, 8, 1); r(57, 14, 7, 7, 1); r(58, 15, 5, 5, Math.floor(t * 5) % 13 ? 11 : 9); r(59, 15, 1, 5, 1); r(61, 15, 1, 5, 1);
      for (let k = 0; k < 20; k++) P(g, x + 50 + k, y + 62 - (k & 1), 30);
      // a drip
      const d = (t * 40) % 50; P(g, x + 80, y + 8 + Math.floor(d), 22); if (d > 46) { P(g, x + 79, y + 62, 22); P(g, x + 81, y + 62, 22); }
      r(0, 62, 96, 2, 3);
      return;
    }
    case 'goal': {
      // a flagpole on the walkway; the Union flag stirs over the river
      r(-1, -50, 2, 50, 1); r(0, -50, 1, 50, 43); E(g, x, y - 52, 2, 2, 33);
      const w = Math.round(Math.sin(t * 3) * 1.5);
      const fx = x + 1, fy = y - 48;
      R(g, fx, fy, 24, 14 + w, 14);
      L(g, fx, fy, fx + 23, fy + 13 + w, 41, 2); L(g, fx, fy + 13 + w, fx + 23, fy, 41, 2);
      L(g, fx, fy, fx + 23, fy + 13 + w, 38); L(g, fx, fy + 13 + w, fx + 23, fy, 38);
      R(g, fx + 9, fy, 6, 14 + w, 41); R(g, fx, fy + 5, 24, 5, 41); R(g, fx + 10, fy, 4, 14 + w, 38); R(g, fx, fy + 6, 24, 3, 38);
      return;
    }
  }
}
