// Rome's props at their anchors (top-left of their cell; the goal at its bottom-centre). The big ones
// (the temple's columns, the arches, the Colosseum's orders, the rotunda) are drawn by the world layer.
import type { Ctx } from '../../api';
import { R, P, L, E, poly, dither } from '../../pix';

function column(g: Ctx, x: number, y: number, h: number, broken = 0) {
  // a fluted column: base, shaft with flutes, capital (unless broken off)
  R(g, x - 6, y - 4, 12, 4, 43); R(g, x - 6, y - 4, 12, 1, 41); R(g, x - 5, y - h, 10, h - 4, 43);
  for (let a = -4; a < 5; a += 2) R(g, x + a, y - h + 4, 1, h - 8, a < 0 ? 41 : 42);
  R(g, x + 4, y - h, 1, h - 4, 15);
  if (!broken) { R(g, x - 7, y - h - 4, 14, 4, 43); R(g, x - 7, y - h - 4, 14, 1, 41); R(g, x - 8, y - h - 2, 2, 2, 42); R(g, x + 6, y - h - 2, 2, 2, 42); }
  else { poly(g, 42, [x - 5, y - h, x - 1, y - h - broken, x + 2, y - h - 2, x + 5, y - h - broken + 2, x + 5, y - h]); }
}

function columnIonic(g: Ctx, x: number, y: number, h: number, c: [number, number, number]) {
  // a monolithic granite shaft (unfluted), lit on the left, an Ionic capital with volutes, an Attic base
  const [m, lit, sh] = c;
  R(g, x - 7, y - 4, 14, 4, 43); R(g, x - 7, y - 4, 14, 1, 41); R(g, x - 6, y - 6, 12, 2, 42);
  R(g, x - 5, y - h, 10, h - 6, m); R(g, x - 5, y - h, 2, h - 6, lit); R(g, x + 3, y - h, 2, h - 6, sh);
  for (let j = y - h + 6; j < y - 8; j += 11) { P(g, x - 1, j, sh); P(g, x + 1, j + 5, lit); }
  R(g, x - 9, y - h - 5, 18, 5, 43); R(g, x - 9, y - h - 5, 18, 1, 41);
  for (const s2 of [-1, 1]) { const vx = x + s2 * 8; R(g, vx - 2, y - h - 4, 4, 4, 42); P(g, vx, y - h - 2, 15); P(g, vx - s2, y - h - 3, 41); }
  R(g, x - 10, y - h - 7, 20, 2, 41);
}

export function paintDecor(g: Ctx, name: string, x: number, y: number, t: number) {
  const r = (a: number, b: number, w: number, h: number, c: number) => R(g, x + a, y + b, w, h, c);
  const d = (a: number, b: number, c: number) => P(g, x + a, y + b, c);
  switch (name) {
    case 'stand': {
      // a souvenir stand: tiny Colosseums, magnets, a "SPQR" cap; a striped awning
      r(-4, -24, 40, 24, 30); r(-3, -23, 38, 22, 31);
      for (let a = -6; a < 38; a += 6) { r(a, -32, 6, 6, (a / 6) % 2 ? 41 : 26); }
      r(-6, -26, 44, 2, 25);
      for (let k = 0; k < 6; k++) { r(-1 + k * 6, -18, 4, 4, 43); r(k * 6, -17, 2, 1, 1); d(-1 + k * 6 + 1, -12, [26, 21, 33][k % 3]); }
      r(2, -8, 30, 2, 32);
      break;
    }
    case 'umbrellaPine': {
      const X = 8; r(X - 1, -40, 3, 40, 30); L(g, x + X, y - 30, x + X - 8, y - 40, 30); L(g, x + X, y - 34, x + X + 10, y - 42, 30);
      E(g, x + X, y - 48, 22, 8, 19); E(g, x + X - 4, y - 51, 16, 5, 20); for (let a = -18; a < 20; a += 5) d(X + a, -53 + Math.abs(a) / 4, 21);
      break;
    }
    case 'pedestal': { r(-2, 0, 28, 16, 43); r(-2, 0, 28, 2, 41); r(24, 2, 2, 14, 15); r(2, 4, 20, 1, 42); r(2, 10, 20, 1, 42); break; }
    case 'brokenColumn': column(g, x + 8, y, 30 + (x % 3) * 6, 6); break;
    case 'saturnCols': {
      // the Temple of Saturn: six of its eight columns; its podium's concrete core, stripped of its marble, rising out of the dig,
      // eight grey and pink granite columns with Ionic capitals, and a fragment of entablature with its
      // inscription (SENATVS POPVLVSQVE ROMANVS INCENDIO CONSVMPTVM RESTITVIT)
      // the dig in front: a deep dark hole between the edges of the Forum's ground
      r(-80, 0, 176, 60, 1); dither(g, x - 80, y, 176, 10, 2, 1, 0.5); dither(g, x - 80, y + 14, 176, 8, 1, 0, 0.4);
      for (let k = 0; k < 8; k++) r(-78 + k * 22, 3 + (k % 3) * 4, 6, 1, 2);
      // the stylobate behind it, and six granite columns standing on it
      r(-112, -12, 224, 12, 24); r(-112, -12, 224, 1, 25); r(-112, -8, 224, 1, 1); for (let a2 = -110; a2 < 112; a2 += 14) r(a2, -11, 1, 3, 1);
      for (let k = 0; k < 6; k++) columnIonic(g, x - 93 + k * 40, y - 12, 116, k % 2 ? [25, 26, 24] : [15, 16, 14]);
      r(-110, -150, 220, 16, 43); r(-110, -150, 220, 2, 41); r(-110, -134, 220, 2, 15); r(-110, -138, 220, 1, 42);
      for (let k = 0; k < 30; k++) r(-104 + k * 7, -146 + (k % 7 === 6 ? 1 : 0), 4 + (k % 3 === 0 ? 1 : 0), 2, 15);
      for (let k = 0; k < 30; k++) r(-104 + k * 7, -142, 3, 2, 15);
      r(-114, -156, 228, 6, 43); r(-114, -156, 228, 1, 41); for (let a2 = -112; a2 < 112; a2 += 6) r(a2, -151, 3, 1, 15);
      poly(g, 43, [x + 70, y - 156, x + 114, y - 156, x + 114, y - 162, x + 96, y - 160]);
      // last light along the cornice, a weed in a joint
      for (let a2 = -110; a2 < 110; a2 += 16) d(a2 + (Math.floor(t * 2) % 16), -156, 11);
      d(-60, -157, 21); d(-59, -158, 20); d(-58, -157, 21);
      break;
    }
    case 'trench': { break; }
    case 'arch': {
      // the Arch of Titus: Pentelic marble, a single round-headed bay with a coffered vault, four engaged
      // composite columns, the attic with its inscription (SENATVS POPVLVSQVE ROMANVS DIVO TITO...),
      // lit from the upper left, the right face in shadow; the restorers' plain travertine on the piers
      const W = 128, H = 150, AX = 56;
      r(-8, -H, W, H, 43); dither(g, x - 8, y - H, W, H, 43, 42, 0.12); r(-8, -H, 1, H, 41); r(W - 10, -H, 2, H, 15); r(W - 12, -H, 2, H, 42);
      for (let j = -H + 40; j < 0; j += 9) { r(-8, j, W, 1, 42); }
      // the pier blocks on the outside thirds are travertine (Valadier's restoration): warmer, pitted
      for (const [px, pw] of [[-8, 22], [W - 30, 22]] as [number, number][]) { r(px, -112, pw, 112, 43); dither(g, x + px, y - 112, pw, 112, 43, 9, 0.22); for (let j = -108; j < 0; j += 9) r(px, j, pw, 1, 42); }
      // the bay: dark, a glimpse of the Forum's dusk through it, the coffered soffit
      const ow = 48, sp = -72;
      r(AX - ow / 2, sp, ow, -sp, 1);
      for (let j = 0; j <= ow / 2; j++) { const w = Math.round((ow / 2) * Math.sqrt(1 - (j / (ow / 2)) ** 2)); r(AX - w, sp - j, w * 2, 1, 1); }
      r(AX - ow / 2 + 4, sp + 6, ow - 8, -sp - 6, 8); dither(g, x + AX - ow / 2 + 4, y + sp + 6, ow - 8, 30, 6, 8, 0.5); dither(g, x + AX - ow / 2 + 4, y - 20, ow - 8, 20, 8, 9, 0.4);
      for (let k = 0; k < 4; k++) { r(AX - 18 + k * 10, -14, 2, 14, 24); } r(AX - ow / 2 + 4, -2, ow - 8, 2, 24);
      for (let k = 0; k < 5; k++) for (let j = 0; j < 2; j++) { const cx = AX - 20 + k * 8, cy = sp - 18 + j * 7; r(cx, cy, 6, 5, 2); d(cx + 1, cy + 1, 1); }
      for (let j = 0; j <= ow / 2 + 3; j++) { const w = Math.round((ow / 2 + 3) * Math.sqrt(1 - (j / (ow / 2 + 3)) ** 2)); d(AX - w, sp - j, 41); d(AX + w - 1, sp - j, 15); }
      r(AX - 4, sp - ow / 2 - 8, 8, 8, 41); r(AX - 3, sp - ow / 2 - 7, 6, 6, 43); d(AX - 3, sp - ow / 2 - 7, 11);
      r(AX - ow / 2 - 3, sp, 3, 2, 41); r(AX + ow / 2, sp, 3, 2, 15); r(AX - ow / 2 - 2, sp + 2, 2, -sp - 2, 42); r(AX + ow / 2, sp + 2, 2, -sp - 2, 15);
      // the engaged columns: fluted, composite capitals, Attic bases on tall plinths
      for (const a2 of [12, 26, 82, 96]) {
        r(a2 - 1, -24, 10, 24, 43); r(a2 - 1, -24, 10, 1, 41); r(a2 + 8, -24, 1, 24, 15);
        r(a2, -108, 8, 84, 43); for (let f = 1; f < 8; f += 2) r(a2 + f, -106, 1, 80, f < 4 ? 41 : 42); r(a2 + 7, -108, 1, 84, 15);
        r(a2 - 2, -114, 12, 6, 43); r(a2 - 2, -114, 12, 1, 41); d(a2 - 2, -110, 42); d(a2 + 9, -110, 15); for (let f = 0; f < 12; f += 3) d(a2 - 1 + f, -111, 21);
      }
      // entablature: architrave, a frieze with a small procession, cornice with dentils
      r(-8, -122, W, 8, 43); r(-8, -122, W, 1, 41); r(-8, -115, W, 1, 15);
      for (let k = 0; k < 18; k++) { const fx = -4 + k * 7; r(fx, -120, 2, 4, 42); d(fx, -121, 41); }
      r(-10, -126, W + 4, 4, 41); for (let a2 = -8; a2 < W - 8; a2 += 3) d(a2, -123, 15);
      // the attic: the inscription in five lines on a panel
      r(-8, -H, W, 24, 43); r(-8, -H, W, 1, 41); r(20, -146, 72, 18, 42); r(20, -146, 72, 1, 15); r(21, -129, 71, 1, 41);
      for (let l = 0; l < 5; l++) for (let k = 0; k < 15 - l; k++) r(24 + l * 2 + k * 4.6, -143 + l * 3, 3, 1, 15);
      // swifts going round the attic, and the last sun sliding up its face
      for (let k = 0; k < 3; k++) { const a3 = t * 1.4 + k * 2.1, bx = 56 + Math.cos(a3) * 70, by = -H - 10 + Math.sin(a3 * 1.3) * 8; d(Math.round(bx), Math.round(by), 1); d(Math.round(bx) - 1, Math.round(by) - 1, 1); d(Math.round(bx) + 1, Math.round(by) - 1, 1); }
      dither(g, x - 8, y - H, 40, 40, 43, 11, 0.12);
      break;
    }
    case 'bench': { r(-10, -6, 22, 2, 43); r(-10, -6, 22, 1, 41); r(-8, -4, 3, 4, 42); r(7, -4, 3, 4, 42); break; }
    case 'colosseumArt': {
      // the outer ring in travertine, honey-coloured in the last light: three storeys of round arches
      // framed by engaged half-columns (Doric, Ionic, Corinthian), cornices between, the attic with its
      // small windows and corbels on top. The ring is broken off in steps to the left, where the inner
      // ring's darker arcades show through.
      const W0 = -170, W1 = 170, H = 336;
      // the silhouette: full height on the right, stepping down to the left
      const topAt = (bx: number) => bx > -20 ? -H : bx > -60 ? -H + 40 : bx > -100 ? -H + 90 : bx > -136 ? -H + 150 : -H + 205;
      // the inner ring behind the break: darker arcades
      for (let bx = W0; bx < -20; bx += 24) { r(bx, -H + 30, 24, H - 30, 31); for (let j = -H + 40; j < -20; j += 56) { r(bx + 5, j + 14, 14, 30, 30); E(g, x + bx + 12, y + j + 14, 7, 6, 30); r(bx + 5, j + 14, 2, 30, 1); } r(bx, -H + 30, 1, H - 30, 32); }
      dither(g, x + W0, y - H + 30, -20 - W0, 20, 8, 31, 0.5);
      const storeys: [number, number, string][] = [[0, 84, 'doric'], [-84, 84, 'ionic'], [-168, 84, 'corinthian']];
      for (let bx = W0; bx < W1; bx += 40) {
        const tp = topAt(bx);
        for (const [sb, sh, order] of storeys) {
          const st = sb - sh; if (st < tp - 1) continue;
          // pier and the wall of the bay, stone courses, a little dither of weathering
          r(bx, st, 40, sh, 32); dither(g, x + bx, y + st, 40, sh, 32, 31, 0.12);
          for (let j = st + 7; j < sb; j += 8) { r(bx, j, 40, 1, 31); const o = ((j >> 3) % 2) * 10; for (let a2 = o; a2 < 40; a2 += 20) d(bx + a2, j - 3, 31); }
          // the arch: opening dark, intrados shadowed, the right jamb lit, a keystone, through it the far side
          const ox = bx + 9, ow = 22, spring = sb - 44, rad = 11;
          r(ox, spring, ow, sb - spring - 6, 1); for (let j = 0; j <= rad; j++) { const w = Math.round(rad * Math.sqrt(1 - (j / rad) ** 2)); r(ox + rad - w, spring - j, w * 2, 1, 1); }
          r(ox + 2, spring + 8, ow - 4, sb - spring - 20, 30); dither(g, x + ox + 2, y + spring + 6, ow - 4, 6, 1, 30, 0.5);
          for (let k = 0; k < 3; k++) { r(ox + 4 + k * 6, spring + 12, 3, sb - spring - 24, 31); } dither(g, x + ox + 2, y + spring + 12, ow - 4, 4, 30, 31, 0.4);
          r(ox + ow - 2, spring - 4, 2, sb - spring - 2, 33); r(ox, spring, 1, sb - spring - 6, 30);
          for (let j = 0; j <= rad + 2; j++) { const w = Math.round((rad + 2) * Math.sqrt(1 - (j / (rad + 2)) ** 2)); d(ox + rad - w - 1, spring - j, 30); d(ox + rad + w, spring - j, 33); }
          r(ox + rad - 2, spring - rad - 4, 4, 4, 33); d(ox + rad - 2, spring - rad - 4, 11);
          r(ox - 2, spring, ow + 4, 2, 33); r(ox - 2, spring + 2, ow + 4, 1, 30);
          // the engaged half-column on the pier, lit on its left
          const cx2 = bx + 2; r(cx2 - 3, st + 6, 6, sh - 6, 33); r(cx2 - 3, st + 6, 1, sh - 6, 11); r(cx2 + 2, st + 6, 1, sh - 6, 31);
          if (order === 'doric') { r(cx2 - 4, st + 6, 8, 3, 33); r(cx2 - 4, st + 9, 8, 1, 30); }
          else if (order === 'ionic') { r(cx2 - 5, st + 6, 10, 3, 33); d(cx2 - 5, st + 8, 30); d(cx2 + 4, st + 8, 30); d(cx2 - 4, st + 9, 31); d(cx2 + 3, st + 9, 31); }
          else { r(cx2 - 4, st + 6, 8, 5, 33); for (let k = 0; k < 4; k++) d(cx2 - 3 + k * 2, st + 8 + (k % 2), 21); r(cx2 - 5, st + 6, 10, 1, 11); }
          // the entablature over the storey
          r(bx, st, 40, 6, 33); r(bx, st, 40, 1, 11); r(bx, st + 5, 40, 1, 30); for (let a2 = 2; a2 < 40; a2 += 5) d(bx + a2, st + 3, 31);
        }
        // the attic: a solid wall, small square windows, corbels for the velarium's masts, a ragged top
        const at = -252; if (at - 84 >= tp - 1) {
          r(bx, at - 84, 40, 84, 32); dither(g, x + bx, y + at - 84, 40, 84, 32, 31, 0.15);
          for (let j = at - 80; j < at; j += 8) r(bx, j, 40, 1, 31);
          r(bx + 15, at - 52, 10, 12, 1); r(bx + 16, at - 51, 8, 10, 30); r(bx + 24, at - 52, 1, 12, 33);
          r(bx + 2 - 3, at - 84, 6, 84, 33); r(bx - 1, at - 84, 1, 84, 11);
          for (const cy2 of [at - 70, at - 28]) { r(bx + 10, cy2, 4, 3, 33); r(bx + 10, cy2 + 3, 4, 1, 30); r(bx + 28, cy2, 4, 3, 33); r(bx + 28, cy2 + 3, 4, 1, 30); }
          r(bx, at - 84, 40, 2, 11); for (let a2 = 0; a2 < 40; a2 += 6) r(bx + a2, at - 86 - ((a2 + bx) % 12 === 0 ? 2 : 0), 3, 2, 33);
        } else {
          // the broken edge: rubble stepping down, lit tops, weeds
          r(bx, tp, 40, 3, 33); r(bx, tp, 40, 1, 11); for (let a2 = 0; a2 < 40; a2 += 7) { r(bx + a2, tp - 3, 4, 3, 32); d(bx + a2 + 1, tp - 3, 33); d(bx + a2 + 4, tp - 2, 21); d(bx + a2 + 5, tp - 3, 20); }
          r(bx + 38, tp, 2, 40, 30);
        }
      }
      // the ring's own shadow falling on the foot of the wall, and the warm last light on its upper half
      r(W0, -5, W1 - W0, 5, 30); r(W0, -6, W1 - W0, 1, 33);
      for (let k = 0; k < 10; k++) { const yy = -330 + ((k * 37 + Math.floor(t * 8)) % 300); d(-150 + k * 31, yy, 10); }
      break;
    }
    case 'hypogeum': {
      // across the arena: the cavea stripped to its brick vaults, tier above tier of arched openings, the
      // high outer wall still standing on the right, broken off to the left; the last light on its rim.
      const F = -48;
      poly(g, 6, [x - 160, y + F, x - 160, y - 118, x - 120, y - 118, x - 100, y - 126, x - 40, y - 132, x + 30, y - 160, x + 160, y - 168, x + 160, y + F]);
      dither(g, x - 160, y - 116, 320, 8, 6, 26, 0.5);
      for (let a2 = 34; a2 < 160; a2 += 20) { r(a2 + 6, -156, 6, 10, 26); }
      r(30, -161, 130, 1, 8); L(g, x - 160, y - 118, x - 120, y - 118, 8); L(g, x - 100, y - 126, x - 40, y - 132, 8); L(g, x - 40, y - 132, x + 30, y - 160, 8);
      const tiers = [[-106, 12, 26, 25], [-84, 14, 25, 24], [-66, 10, 30, 1]];
      for (const [ty, ah, wc, dk] of tiers) {
        r(-160, ty - 4, 320, ah + 10, wc); r(-160, ty - 4, 320, 1, wc === 30 ? 31 : 27);
        for (let a2 = -160 + ((ty / 2) & 7); a2 < 160; a2 += ah + 6) { r(a2, ty, ah - 2, ah, dk); E(g, x + a2 + (ah - 2) / 2, y + ty, (ah - 2) / 2, 4, dk); r(a2 + ah - 3, ty, 1, ah, wc === 30 ? 32 : 27); }
      }
      // the podium wall round the arena, and the arena floor's edge
      r(-160, -56, 320, 8, 43); r(-160, -56, 320, 1, 41); r(-160, -49, 320, 1, 42); for (let a2 = -156; a2 < 160; a2 += 18) r(a2, -54, 1, 5, 42);
      // the hypogeum below the boards: brick corridors, arched doorways, a lift cage, in deep shadow
      r(-96, F, 192, 60, 1); dither(g, x - 96, y + F, 192, 60, 1, 2, 0.35);
      for (let k = 0; k < 6; k++) { const wx = -92 + k * 34; r(wx, F + 6, 10, 60, 30); r(wx, F + 6, 10, 1, 32); r(wx, F + 6, 1, 60, 31); for (let j = F + 10; j < 12; j += 4) r(wx, j, 10, 1, 24); r(wx + 3, F + 22, 4, 10, 1); E(g, x + wx + 5, y + F + 22, 2, 2, 1); }
      for (let k = 0; k < 3; k++) r(-96, F + 14 + k * 16, 192, 2, 24);
      const lift = Math.round(Math.sin(t * 0.6) * 4);
      r(36, F + 10 + lift, 14, 18, 31); r(37, F + 11 + lift, 12, 16, 1); for (let a2 = 38; a2 < 50; a2 += 3) r(a2, F + 11 + lift, 1, 16, 30); r(42, F - 4, 1, 14 + lift, 42);
      dither(g, x - 96, y + F, 192, 6, 1, 30, 0.5);
      break;
    }
    case 'porticoArt': {
      r(-160, -114, 320, 114, 2); dither(g, x - 160, y - 114, 320, 114, 2, 1, 0.45);
      // the Pantheon's portico: granite columns, the pediment and M·AGRIPPA·L·F·COS·TERTIVM·FECIT
      for (let k = 0; k < 8; k++) { const cx = x - 140 + k * 40; R(g, cx - 6, y - 110, 12, 110, 15); R(g, cx - 6, y - 110, 2, 110, 16); R(g, cx + 5, y - 110, 1, 110, 14); R(g, cx - 8, y - 114, 16, 4, 43); R(g, cx - 8, y - 4, 16, 4, 43); }
      r(-160, -134, 320, 20, 43); r(-160, -134, 320, 1, 41); r(-160, -116, 320, 2, 42);
      for (let k = 0; k < 24; k++) r(-130 + k * 11, -127, 7, 3, 15);
      poly(g, 43, [x - 160, y - 134, x, y - 170, x + 160, y - 134]); poly(g, 42, [x - 140, y - 136, x, y - 164, x + 140, y - 136]);
      poly(g, 30, [x - 20, y, x - 20, y - 64, x + 20, y - 64, x + 20, y]); r(-19, -63, 38, 62, 31); r(-1, -63, 2, 63, 30); for (let k = 0; k < 4; k++) { r(-17, -58 + k * 15, 14, 1, 32); r(3, -58 + k * 15, 14, 1, 32); }
      break;
    }
    case 'vaticanSign': { r(-14, -30, 30, 12, 26); r(-13, -29, 28, 10, 41); r(-11, -26, 18, 1, 26); r(-11, -23, 14, 1, 26); r(-1, -18, 2, 18, 1); L(g, x + 9, y - 27, x + 12, y - 24, 26); L(g, x + 12, y - 24, x + 9, y - 21, 26); break; }
    case 'rotunda': {
      // inside the Pantheon: niches and aediculae around the drum, the shaft of light from the oculus
      const W = 320, H = 384;
      r(0, 0, W, H, 14); dither(g, x, y, W, H, 14, 13, 0.3);
      // the dome's coffers, five rings of them shrinking toward the oculus, each sunk in three steps and lit
      // on its lower edge by the light from above (the way the real ones read from the floor)
      for (let j = 0; j < 5; j++) {
        const cy = 214 - j * 42 + j * j * 2, sz = 30 - j * 4, gap = 8 - j;
        r(0, cy + sz + 1, W, gap - 1, 13); r(0, cy + sz + gap - 1, W, 1, 15);
        for (let cx = ((j * 13) % (sz + gap)) - sz; cx < W; cx += sz + gap) {
          r(cx, cy, sz, sz, 13); r(cx + 3, cy + 3, sz - 6, sz - 6, 12); r(cx + 6, cy + 6, sz - 12, sz - 12, 45);
          r(cx, cy + sz - 1, sz, 1, 15); r(cx + 3, cy + sz - 4, sz - 6, 1, 14); r(cx + sz - 1, cy, 1, sz, 14);
          r(cx + 6, cy + sz - 7, sz - 12, 1, 13);
        }
      }
      dither(g, x, y + 236, W, 12, 14, 13, 0.5);
      for (let k = 0; k < 4; k++) { const nx = 30 + k * 76; r(nx, 270, 34, 60, 13); poly(g, 43, [x + nx - 4, y + 270, x + nx + 17, y + 254, x + nx + 38, y + 270]); r(nx - 2, 270, 4, 60, 43); r(nx + 32, 270, 4, 60, 43); r(nx + 4, 276, 26, 54, 12); }
      r(0, 250, W, 4, 43); r(0, 250, W, 1, 41); r(0, 336, W, 4, 43);
      // the light from the oculus, a slanting column of dust and sun
      const sx = 160 + Math.round(Math.sin(t * 0.05) * 6);
      for (let j = 0; j < H; j += 1) { const w = 34 + j * 0.12, cx = sx + j * 0.35; dither(g, Math.round(x + cx - w / 2), y + j, Math.round(w), 1, 14, 10, 0.22); }
      for (let k = 0; k < 14; k++) { const py = (k * 29 + t * 6) % H, px = sx + py * 0.35 + Math.sin(t + k) * 12; d(Math.round(px), Math.round(py), 11); }
      E(g, x + sx + 120, y + H - 40, 26, 6, 10); dither(g, x + sx + 94, y + H - 46, 52, 12, 10, 11, 0.4);
      break;
    }
    case 'chimneyPots': { r(0, -12, 10, 12, 30); r(-1, -14, 12, 2, 31); r(2, -18, 3, 4, 26); r(6, -17, 3, 3, 26); const s = Math.floor(t * 3) % 4; d(3, -21 - s, 43); break; }
    case 'trinita': {
      // Trinità dei Monti at the top of the steps: the façade between two bell towers with little cupolas,
      // a double stair up to its door, the Sallustiano obelisk in front; the last light on its left faces
      const X = 8;
      r(X - 42, -44, 84, 44, 43); r(X - 42, -44, 84, 1, 41); r(X - 42, -44, 1, 44, 41); r(X + 36, -44, 6, 44, 42);
      for (const a2 of [-36, -14, 12, 32]) { r(X + a2, -42, 3, 42, 41); r(X + a2 + 2, -42, 1, 42, 42); }
      r(X - 44, -47, 88, 3, 41); r(X - 44, -44, 88, 1, 42);
      poly(g, 43, [x + X - 22, y - 47, x + X, y - 58, x + X + 22, y - 47]); poly(g, 42, [x + X - 16, y - 48, x + X, y - 55, x + X + 16, y - 48]);
      r(X - 7, -30, 14, 30, 30); E(g, x + X, y - 30, 7, 5, 30); r(X - 6, -29, 12, 29, 1); r(X - 1, -29, 1, 29, 30);
      for (const s2 of [-1, 1]) {
        const tx = X + s2 * 32;
        r(tx - 9, -74, 18, 74, 43); r(tx - 9, -74, 2, 74, 41); r(tx + 7, -74, 2, 74, 42);
        r(tx - 10, -50, 20, 2, 41); r(tx - 10, -74, 20, 2, 41);
        r(tx - 4, -68, 8, 14, 1); E(g, x + tx, y - 68, 4, 3, 1); P(g, x + tx, y - 60, 32);
        r(tx - 3, -44, 6, 9, 1); E(g, x + tx, y - 44, 3, 2, 1);
        E(g, x + tx, y - 78, 8, 5, 15); E(g, x + tx - 1, y - 79, 5, 3, 16); r(tx - 1, -88, 2, 6, 1); r(tx - 3, -86, 6, 1, 1);
        // the clock on the left tower, its hand creeping
        if (s2 < 0) { E(g, x + tx, y - 40, 3, 3, 41); const a3 = t * 0.2; L(g, x + tx, y - 40, Math.round(x + tx + Math.cos(a3) * 2), Math.round(y - 40 + Math.sin(a3) * 2), 1); }
      }
      // the stairs up to the door
      for (let k = 0; k < 3; k++) { r(X - 18 - k * 4, -6 + k * 2, 36 + k * 8, 2, k % 2 ? 42 : 41); }
      // the obelisk in front
      r(X - 66, -76, 6, 76, 31); r(X - 66, -76, 2, 76, 32); r(X - 61, -76, 1, 76, 30); poly(g, 31, [x + X - 66, y - 76, x + X - 63, y - 82, x + X - 60, y - 76]); P(g, x + X - 63, y - 84, 33);
      for (let j = -70; j < -6; j += 7) P(g, x + X - 64, y + j, 30);
      r(X - 70, -8, 14, 8, 43); r(X - 70, -8, 14, 1, 41);
      break;
    }
    case 'barcaccia': {
      // Bernini's sinking boat fountain at the foot of the steps
      const b = Math.round(Math.sin(t * 2) * 1);
      poly(g, 43, [x - 20, y - 10, x + 20, y - 10, x + 14, y, x - 14, y]); r(-18, -12, 36, 2, 41);
      r(-12, -9, 24, 4, 21); for (let k = 0; k < 4; k++) d(-10 + k * 7, -9 + ((Math.floor(t * 6) + k) % 2), 23);
      E(g, x, y - 16 + b, 3, 3, 42); d(0, -22 + b, 23); d(-1, -24, 23);
      break;
    }
    case 'arrowLeft': case 'arrowRight': {
      const s = name === 'arrowLeft' ? -1 : 1; r(-1, -26, 2, 26, 30); r(-12, -34, 24, 10, 33); r(-11, -33, 22, 8, 10);
      L(g, x - 7 * s, y - 29, x + 6 * s, y - 29, 30); L(g, x + 6 * s, y - 29, x + 3 * s, y - 32, 30); L(g, x + 6 * s, y - 29, x + 3 * s, y - 26, 30);
      break;
    }
    case 'checkpoint': case 'checkpoint_lit': {
      const lit = name === 'checkpoint_lit';
      r(-1, -28, 3, 28, 1); r(-3, -3, 7, 3, 1); r(-4, -38, 9, 10, 1); r(-3, -37, 7, 8, lit ? 10 : 3); r(-5, -40, 11, 2, 1); r(-2, -42, 5, 2, 1);
      if (lit) { r(-1, -34, 3, 3, 11); for (const [a, b] of [[-7, -34], [7, -34], [0, -47]]) if ((Math.floor(t * 4) + a) % 3) d(a, b, 10); }
      break;
    }
    case 'goal': {
      // the cross on the church's pediment, catching the last of the light; a bell swinging
      const sw = Math.round(Math.sin(t * 3) * 3);
      r(-1, -44, 3, 16, 33); r(-5, -40, 11, 2, 33); d(0, -44, 11);
      E(g, x + sw, y - 20, 5, 6, 32); r(-5 + sw, -15, 11, 2, 31); d(sw, -12, 30); d(-2 + sw, -23, 33);
      if (Math.floor(t * 3) % 6 < 2) { d(-8, -40, 11); d(7, -34, 11); }
      break;
    }
    case 'sign': { r(-1, -10, 2, 10, 1); r(-6, -18, 12, 8, 43); r(-5, -17, 10, 6, 41); r(-4, -15, 7, 1, 15); r(-4, -13, 5, 1, 15); break; }
    case 'door': {
      r(-9, -26, 18, 26, 43); r(-8, -25, 16, 25, 41); r(-6, -22, 12, 22, 30); r(-5, -21, 10, 21, 31); r(0, -21, 1, 21, 30);
      r(-4, -1, 8, 1, 10); d(2, -10, 33);
      break;
    }
  }
}
