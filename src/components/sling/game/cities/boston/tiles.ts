// Boston's materials at 16x16, light from the upper left: brick sidewalks with the Freedom Trail's red
// line and a crust of snow, Quincy granite, snowbanks on the grade, sheets of blue-white ice with frost
// streaks that slide you along, iron railings, and harbor ice floes.
import type { Ctx, Neighbors } from '../../api';
import { R, P } from '../../pix';

export function paintTile(g: Ctx, name: string, x: number, y: number, t: number, n: Neighbors) {
  const r = (a: number, b: number, w: number, h: number, c: number) => R(g, x + a, y + b, w, h, c);
  const d = (a: number, b: number, c: number) => P(g, x + a, y + b, c);
  const v = n.variant % 4;
  switch (name) {
    case 'brick': {
      r(0, 0, 16, 16, 25);
      for (let b = 0; b < 16; b += 4) { r(0, b + 3, 16, 1, 24); const o = ((b / 4) % 2) * 4; for (let a = o; a < 16; a += 8) r(a, b, 1, 3, 24); }
      if (v === 1) { r(9, 4, 6, 3, 26); }
      if (!n.u) {
        // the snow crust, then the Freedom Trail's double red line peeking through
        r(0, 0, 16, 4, 41); r(0, 4, 16, 1, 18); for (let a = v; a < 16; a += 5) d(a, 4, 17);
        r(0, 6, 16, 2, 27); r(0, 6, 16, 1, 28); r(0, 8, 16, 1, 24);
        if (v === 3) { r(4, 0, 5, 1, 18); }
      }
      if (!n.l) r(0, 0, 1, 16, 26); if (!n.r) r(15, 0, 1, 16, 24);
      break;
    }
    case 'granite': {
      r(0, 0, 16, 16, 16); r(0, 0, 1, 16, 18); r(15, 0, 1, 16, 15);
      for (let b = 7; b < 16; b += 8) r(0, b, 16, 1, 15); r(v * 4, 0, 1, 7, 15); r((v * 4 + 8) % 16, 8, 1, 7, 15);
      for (let k = 0; k < 5; k++) d((k * 7 + v * 5) % 16, (k * 3 + v) % 16, 17);
      if (!n.u) { r(0, 0, 16, 4, 41); r(0, 4, 16, 1, 18); d(5 + v, 5, 17); d(11 - v, 5, 17); }
      break;
    }
    case 'snowR': case 'snowL': {
      const R2 = name === 'snowR';
      for (let j = 0; j < 16; j++) {
        const w = j + 1, x0 = R2 ? 16 - w : 0;
        r(x0, j, w, 1, j < 4 ? 41 : 16);
        if (j >= 4 && j < 6) r(x0, j, w, 1, 18);
        d(R2 ? x0 : x0 + w - 1, j, 41);
      }
      for (let k = 0; k < 3; k++) d(R2 ? 12 - k * 3 : 3 + k * 3, 8 + k * 2, 15);
      break;
    }
    case 'ice': {
      // a floe sitting in dark water: a snow-dusted top, the blue-white slab with a lit edge, its waterline at
      // y 9 and the paler submerged ice under it; cracks split the run into floes jammed together, a glint
      // and frost streaks drift the way the ice carries you
      const first = !n.l, last = !n.r, lap = Math.floor(t * 3 + x / 16) % 6;
      r(0, 8, 16, 8, 13);
      if (lap < 3) r(2 + lap * 4, 13 + (lap % 2), 3, 1, 15);
      const l0 = first ? 2 : 0, w0 = 16 - l0 - (last ? 2 : 0);
      r(l0 + 1, 9, w0 - 2, 2, 35); r(l0 + 2, 11, w0 - 4, 1, 14);          // under the waterline
      r(l0, 1, w0, 8, 37); r(l0, 7, w0, 1, 36); r(l0, 8, w0, 1, 35);       // the slab and its wet foot
      r(l0, 0, w0, 2, 41); for (let a = l0 + v; a < l0 + w0; a += 3) d(a, 2, 41);   // snow on top, a ragged edge
      if (first) { d(1, 2, 41); r(1, 3, 1, 5, 18); d(2, 0, 37); }
      if (last) { d(14, 2, 36); r(14, 3, 1, 5, 36); d(13, 0, 37); }
      if (!first && v % 2 === 0) { const cx = 3 + v * 2; d(cx, 1, 14); d(cx + 1, 2, 14); d(cx + 1, 3, 13); d(cx + 2, 4, 13); d(cx + 2, 5, 14); d(cx + 3, 6, 14); d(cx + 3, 7, 13); d(cx + 3, 8, 12); }
      if (v === 1) { r(5, 4, 3, 1, 18); r(10, 5, 2, 1, 18); }
      for (let k = 0; k < 2; k++) { const sx = Math.floor((t * 22 + k * 8 + x) % 16); if (sx >= l0 && sx < l0 + w0 - 2) { d(sx, 4 + k, 18); d(sx + 1, 4 + k, 41); } }
      const gl = Math.floor((t * 40 + x) % 48); if (gl < 14 && gl >= l0) { d(gl, 3, 41); d(gl + 1, 2, 41); d(gl + 1, 4, 41); d(gl + 2, 3, 41); }
      break;
    }
    case 'pond': {
      // the Frog Pond under the floes: dark, a lighter ripple sliding by, the ice's shadow on it
      r(0, 0, 16, 16, 12);
      const k = Math.floor(t * 2 + x / 16 + y / 16) % 5; if (k < 2) r(3 + k * 5, 6 + v * 2, 4, 1, 14);
      break;
    }
    case 'balcony': case 'balconyFake': {
      // the Old State House's balcony: painted wood framing, a lion-and-unicorn red, a snow-capped rail
      r(0, 0, 16, 16, 26); r(0, 0, 16, 1, 27); r(0, 0, 1, 16, 27); r(15, 0, 1, 16, 24); r(0, 15, 16, 1, 24);
      r(3, 3, 10, 10, 25); r(3, 3, 10, 1, 24); r(3, 3, 1, 10, 24);
      if (!n.u) { r(0, 0, 16, 3, 41); for (let a = 1; a < 16; a += 4) d(a, 3, 41); }
      if (!n.d) { r(0, 12, 16, 4, 43); r(0, 15, 16, 1, 1); for (let a = 2; a < 16; a += 4) r(a, 13, 1, 2, 42); }
      if (name === 'balconyFake') {
        for (const [a, b] of [[7, 0], [7, 1], [8, 2], [8, 3], [7, 4], [7, 5], [6, 6], [7, 7], [8, 8], [8, 9], [7, 10], [7, 11], [8, 12], [8, 13], [7, 14], [7, 15]]) d(a, b, 1);
        if (Math.floor(t * 1.3) % 5 === 0) d(8, 6, 41);
      }
      break;
    }
    case 'steeple': case 'steepleCrack': {
      // Old North's white steeple boards round the lantern window
      r(0, 0, 16, 16, 43); r(0, 0, 1, 16, 41); r(15, 0, 1, 16, 42);
      for (let b = 3; b < 16; b += 4) r(0, b, 16, 1, 42);
      if (!n.u) { r(0, 0, 16, 3, 41); r(0, 3, 16, 1, 42); }
      if (!n.d) { r(0, 13, 16, 3, 42); r(0, 15, 16, 1, 1); }
      if (name === 'steepleCrack') {
        r(0, 12, 16, 4, 30); r(0, 12, 16, 1, 31);
        for (const [a, b] of [[2, 12], [3, 13], [4, 13], [5, 14], [7, 13], [8, 14], [9, 14], [10, 13], [12, 14], [13, 15]]) d(a, b, 1);
        if (Math.floor(t * 0.8) % 4 === 0) d(9, 16 + Math.floor((t * 8) % 4), 31);
      }
      break;
    }
    // ── the B-side, the harbor in February 1918: everything in an old photograph's browns
    case 'oldGranite': {
      r(0, 0, 16, 16, 31); r(0, 7, 16, 1, 30); r(0, 15, 16, 1, 30); r(v * 4, 0, 1, 7, 30); r((v * 4 + 8) % 16, 8, 1, 7, 30);
      if (!n.u) { r(0, 0, 16, 3, 10); r(0, 3, 16, 1, 32); }
      if (!n.r) r(15, 0, 1, 16, 24);
      break;
    }
    case 'oldPack': {
      r(0, 0, 16, 16, 32); for (let k = 0; k < 4; k++) d((k * 5 + v * 3) % 16, (k * 7 + v) % 16, 31);
      if (!n.u) { r(0, 0, 16, 3, 11); r(0, 3, 16, 1, 33); d(3 + v * 2, 1, 10); }
      if (v === 2) { d(6, 5, 30); d(7, 6, 30); d(7, 7, 30); d(8, 8, 30); }
      if (!n.r) r(15, 0, 1, 16, 31); if (!n.l) r(0, 0, 1, 16, 31);
      break;
    }
    case 'oldIce': case 'oldFloe': {
      const first = !n.l, last = !n.r, l0 = first ? 2 : 0, w0 = 16 - l0 - (last ? 2 : 0);
      if (name === 'oldIce') { r(0, 8, 16, 8, 30); if (Math.floor(t * 3 + x / 16) % 4 === 0) r(4, 12, 4, 1, 30); }
      r(l0, 1, w0, 7, 33); r(l0, 0, w0, 2, 11); r(l0, 7, w0, 1, 31); r(l0 + 1, 8, w0 - 2, 2, 30);
      if (!first && v % 2 === 0) { const cx = 3 + v * 2; for (let b = 1; b < 8; b++) d(cx + (b >> 1), b, 31); }
      const gl = Math.floor((t * 40 + x) % 48); if (gl < 14 && gl >= l0) { d(gl, 3, 11); d(gl + 1, 2, 11); }
      if (name === 'oldIce') for (let k = 0; k < 2; k++) { const sx = Math.floor((t * 22 + k * 8 + x) % 16); if (sx >= l0 && sx < l0 + w0 - 2) d(sx, 4 + k, 10); }
      break;
    }
    case 'oldHull': {
      // the schooner's hull, black in the photograph, its deck planks and a rime of frost on the rail
      r(0, 0, 16, 16, 24); for (let b = 3; b < 16; b += 4) r(0, b, 16, 1, 1);
      if (!n.u) { r(0, 0, 16, 2, 10); r(0, 2, 16, 2, 30); r(0, 4, 16, 1, 1); for (let a = v; a < 16; a += 5) d(a, 1, 33); }
      if (!n.l) { r(0, 0, 2, 16, 30); d(1, 6, 1); }
      break;
    }
    case 'oldYard': { r(0, 0, 16, 3, 30); r(0, 0, 16, 1, 32); r(0, 3, 16, 1, 1); for (let a = 2; a < 16; a += 5) { d(a, 4, 31); d(a, 5, 31); } break; }
    case 'water_top': case 'water': {
      // cold harbor water; its surface is drawn half a tile above the cell (open water sits level with the
      // floes' waterline), dark bands below, a cold ripple sliding through
      const top = name === 'water_top';
      if (top) { r(0, -8, 16, 24, 13); r(0, 2, 16, 14, 12); for (let a = 0; a < 16; a++) { const w = Math.round(Math.sin((x + a) * 0.35 + t * 2.6)); d(a, -8 + w, (x + a) % 7 ? 15 : 37); } }
      else r(0, 0, 16, 16, 12);
      const k = Math.floor(t * 2 + x / 16 + y / 16) % 5; if (k < 2) r(3 + k * 5, (top ? 0 : 6) + v * 2, 4, 1, 14);
      break;
    }
    case 'oldWaterTop': case 'oldWater': {
      const top = name === 'oldWaterTop';
      if (top) { r(0, -8, 16, 24, 30); r(0, 2, 16, 14, 24); for (let a = 0; a < 16; a++) { const w = Math.round(Math.sin((x + a) * 0.35 + t * 2.6)); d(a, -8 + w, 32); } }
      else r(0, 0, 16, 16, 24);
      if (Math.floor(t * 2 + x / 16) % 3 === 0) r(3 + v * 2, top ? 4 : 10, 4, 1, 31);
      break;
    }
    case 'rail': {
      r(0, 0, 16, 2, 1); r(0, 0, 16, 1, 3); r(0, 2, 16, 1, 41);
      for (let a = 1; a < 16; a += 5) { r(a, 3, 1, 8, 1); d(a, 3, 3); }
      break;
    }
    case 'floe': {
      // a harbor floe riding the water: snow-dusted, its lit slab, cracks, a glint; the submerged foot
      // shows paler through the water below its waterline
      const first = !n.l, last = !n.r, l0 = first ? 2 : 0, w0 = 16 - l0 - (last ? 2 : 0);
      r(l0, 1, w0, 7, 37); r(l0, 6, w0, 1, 36); r(l0, 7, w0, 1, 35);
      r(l0, 0, w0, 2, 41); for (let a = l0 + v; a < l0 + w0; a += 3) d(a, 2, 41);
      r(l0 + 1, 8, w0 - 2, 3, 15); r(l0 + 2, 11, w0 - 4, 1, 14);
      if (first) { r(1, 2, 1, 4, 18); d(0, 6, 15); } if (last) { r(14, 2, 1, 4, 36); d(15, 6, 15); }
      if (!first && v % 2 === 1) { const cx = 4 + v; d(cx, 1, 14); d(cx + 1, 2, 14); d(cx + 1, 3, 13); d(cx + 2, 4, 14); d(cx + 2, 5, 13); }
      const gl = Math.floor((t * 30 + x) % 52); if (gl < 14 && gl >= l0) { d(gl, 3, 41); d(gl + 1, 2, 41); d(gl + 1, 4, 41); d(gl + 2, 3, 41); }
      break;
    }
    case 'ledge': {
      r(0, 0, 16, 2, 1); r(0, 0, 16, 1, 3); r(0, 2, 16, 1, 41); for (let a = 1; a < 16; a += 5) r(a, 3, 1, 8, 1);
      break;
    }
    default: return;
  }
}
