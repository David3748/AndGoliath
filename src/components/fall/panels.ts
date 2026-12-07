import * as THREE from 'three';
import type { FallPanel, Emblem } from './content';

export const PANEL_W = 768;
export const PANEL_H = 1024;

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function halftone(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string, pitch: number, angle: number, grad: (u: number, v: number) => number) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = color;
  const ca = Math.cos(angle), sa = Math.sin(angle);
  const R = Math.hypot(w, h);
  const cx = x + w / 2, cy = y + h / 2;
  for (let i = -R / pitch; i < R / pitch; i++) {
    for (let j = -R / pitch; j < R / pitch; j++) {
      const gx = i * pitch, gy = j * pitch;
      const px = cx + gx * ca - gy * sa;
      const py = cy + gx * sa + gy * ca;
      if (px < x - pitch || px > x + w + pitch || py < y - pitch || py > y + h + pitch) continue;
      const r = grad((px - x) / w, (py - y) / h) * pitch * 0.62;
      if (r < 0.4) continue;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}

// Wobbly ink stroke: line boil comes from re-seeding per "twos" frame.
function inkPoly(ctx: CanvasRenderingContext2D, pts: [number, number][], r: () => number, wob: number, close = true) {
  ctx.beginPath();
  pts.forEach(([px, py], i) => {
    const ox = (r() - 0.5) * wob, oy = (r() - 0.5) * wob;
    if (i === 0) ctx.moveTo(px + ox, py + oy);
    else ctx.lineTo(px + ox, py + oy);
  });
  if (close) ctx.closePath();
}

function drawEmblem(ctx: CanvasRenderingContext2D, e: Emblem, cx: number, cy: number, s: number, ink: string, r: () => number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#05060c';
  ctx.lineWidth = s * 0.06;
  ctx.fillStyle = ink;
  const fs = () => { ctx.fill(); ctx.stroke(); };
  switch (e) {
    case 'sling': {
      // the &Goliath Y with stone
      ctx.lineWidth = s * 0.14; ctx.strokeStyle = '#05060c';
      ctx.beginPath(); ctx.moveTo(0, s * 0.6); ctx.lineTo(-s * 0.2, -s * 0.05); ctx.lineTo(-s * 0.4, -s * 0.5);
      ctx.moveTo(0, s * 0.6); ctx.lineTo(s * 0.2, -s * 0.05); ctx.lineTo(s * 0.4, -s * 0.5); ctx.stroke();
      ctx.lineWidth = s * 0.08; ctx.strokeStyle = '#B39DFF'; ctx.stroke();
      ctx.lineWidth = s * 0.04; ctx.strokeStyle = '#FF79C6';
      ctx.beginPath(); ctx.moveTo(-s * 0.4, -s * 0.5); ctx.lineTo(0, -s * 0.2); ctx.lineTo(s * 0.4, -s * 0.5); ctx.stroke();
      ctx.lineWidth = s * 0.05; ctx.strokeStyle = '#05060c'; ctx.fillStyle = '#F8F8F2';
      ctx.beginPath(); ctx.arc(0, -s * 0.2, s * 0.13, 0, Math.PI * 2); fs();
      break;
    }
    case 'pen': {
      inkPoly(ctx, [[0, -s * 0.6], [s * 0.28, -s * 0.05], [s * 0.12, s * 0.45], [0, s * 0.62], [-s * 0.12, s * 0.45], [-s * 0.28, -s * 0.05]], r, s * 0.02); fs();
      ctx.beginPath(); ctx.moveTo(0, -s * 0.1); ctx.lineTo(0, s * 0.6); ctx.stroke();
      ctx.fillStyle = '#05060c'; ctx.beginPath(); ctx.arc(0, -s * 0.1, s * 0.07, 0, 7); ctx.fill();
      break;
    }
    case 'scroll': {
      inkPoly(ctx, [[-s * 0.45, -s * 0.45], [s * 0.45, -s * 0.45], [s * 0.45, s * 0.45], [-s * 0.45, s * 0.45]], r, s * 0.03); fs();
      ctx.lineWidth = s * 0.04;
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-s * 0.3, -s * 0.25 + i * s * 0.13); ctx.lineTo(s * (0.3 - r() * 0.2), -s * 0.25 + i * s * 0.13); ctx.stroke(); }
      // clock hands (palace in time)
      ctx.fillStyle = '#F8F8F2'; ctx.lineWidth = s * 0.05;
      ctx.beginPath(); ctx.arc(s * 0.38, -s * 0.38, s * 0.22, 0, 7); fs();
      ctx.beginPath(); ctx.moveTo(s * 0.38, -s * 0.38); ctx.lineTo(s * 0.38, -s * 0.52); ctx.moveTo(s * 0.38, -s * 0.38); ctx.lineTo(s * 0.48, -s * 0.34); ctx.stroke();
      break;
    }
    case 'skyline': {
      const xs = [-0.6, -0.42, -0.25, -0.08, 0.1, 0.28, 0.46];
      xs.forEach((x, i) => {
        const h = 0.3 + ((i * 37) % 7) / 9 + (i === 3 ? 0.35 : 0);
        inkPoly(ctx, [[x * s, s * 0.5], [x * s, s * (0.5 - h)], [(x + 0.16) * s, s * (0.5 - h)], [(x + 0.16) * s, s * 0.5]], r, s * 0.015);
        ctx.fillStyle = i % 2 ? ink : '#F8F8F2'; fs();
      });
      ctx.fillStyle = '#05060c';
      for (let i = 0; i < 14; i++) ctx.fillRect((-0.55 + r() * 1.1) * s, (0.4 - r() * 0.6) * s, s * 0.035, s * 0.05);
      break;
    }
    case 'plane': {
      ctx.rotate(-0.35);
      inkPoly(ctx, [[-s * 0.6, -s * 0.05], [s * 0.55, -s * 0.07], [s * 0.66, 0], [s * 0.55, s * 0.07], [-s * 0.6, s * 0.05]], r, s * 0.01); fs();
      inkPoly(ctx, [[-s * 0.05, 0], [s * 0.15, -s * 0.55], [s * 0.28, -s * 0.55], [s * 0.2, 0], [s * 0.28, s * 0.55], [s * 0.15, s * 0.55]], r, s * 0.01); ctx.fillStyle = '#F8F8F2'; fs();
      inkPoly(ctx, [[-s * 0.55, 0], [-s * 0.45, -s * 0.22], [-s * 0.38, -s * 0.22], [-s * 0.4, 0]], r, s * 0.01); fs();
      break;
    }
    case 'star': {
      const pts: [number, number][] = [];
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5; const rr = i % 2 ? s * 0.26 : s * 0.62; pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
      inkPoly(ctx, pts, r, s * 0.03); fs();
      ctx.fillStyle = '#F8F8F2'; ctx.beginPath(); ctx.ellipse(-s * 0.12, -s * 0.14, s * 0.07, s * 0.12, -0.5, 0, 7); ctx.fill();
      break;
    }
    case 'camera': {
      inkPoly(ctx, [[-s * 0.58, -s * 0.3], [-s * 0.2, -s * 0.3], [-s * 0.12, -s * 0.45], [s * 0.2, -s * 0.45], [s * 0.28, -s * 0.3], [s * 0.58, -s * 0.3], [s * 0.58, s * 0.4], [-s * 0.58, s * 0.4]], r, s * 0.02); fs();
      ctx.fillStyle = '#F8F8F2'; ctx.beginPath(); ctx.arc(0, s * 0.05, s * 0.26, 0, 7); fs();
      ctx.fillStyle = '#05060c'; ctx.beginPath(); ctx.arc(0, s * 0.05, s * 0.14, 0, 7); ctx.fill();
      ctx.fillStyle = '#F8F8F2'; ctx.beginPath(); ctx.arc(-s * 0.05, 0, s * 0.04, 0, 7); ctx.fill();
      break;
    }
    case 'gear': {
      const pts: [number, number][] = [];
      for (let i = 0; i < 32; i++) { const a = i * Math.PI / 16; const rr = (Math.floor(i / 2) % 2) ? s * 0.45 : s * 0.6; pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
      inkPoly(ctx, pts, r, s * 0.015); fs();
      ctx.fillStyle = '#05060c'; ctx.beginPath(); ctx.arc(0, 0, s * 0.18, 0, 7); ctx.fill();
      break;
    }
    case 'stones': {
      ctx.lineWidth = s * 0.025;
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * s * 0.25, -s * 0.6); ctx.lineTo(i * s * 0.25, s * 0.6); ctx.moveTo(-s * 0.6, i * s * 0.25); ctx.lineTo(s * 0.6, i * s * 0.25); ctx.stroke(); }
      ctx.lineWidth = s * 0.05;
      const st: [number, number, string][] = [[-0.25, -0.25, '#05060c'], [0, -0.25, '#F8F8F2'], [0.25, 0, '#05060c'], [0, 0.25, '#F8F8F2'], [-0.25, 0, '#F8F8F2'], [0.25, 0.25, '#05060c']];
      st.forEach(([x, y, c]) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x * s, y * s, s * 0.11, 0, 7); fs(); });
      break;
    }
    case 'book': {
      inkPoly(ctx, [[-s * 0.6, -s * 0.35], [0, -s * 0.25], [s * 0.6, -s * 0.35], [s * 0.6, s * 0.4], [0, s * 0.5], [-s * 0.6, s * 0.4]], r, s * 0.02); ctx.fillStyle = '#F8F8F2'; fs();
      ctx.beginPath(); ctx.moveTo(0, -s * 0.25); ctx.lineTo(0, s * 0.5); ctx.stroke();
      ctx.lineWidth = s * 0.03;
      for (let i = 0; i < 4; i++) { const y = -s * 0.15 + i * s * 0.14; ctx.beginPath(); ctx.moveTo(-s * 0.48, y); ctx.lineTo(-s * 0.1, y + s * 0.04); ctx.moveTo(s * 0.1, y + s * 0.04); ctx.lineTo(s * 0.48, y); ctx.stroke(); }
      break;
    }
  }
  ctx.restore();
}

export function drawPanel(canvas: HTMLCanvasElement, p: FallPanel, index: number, boil: number, hover: boolean) {
  const ctx = canvas.getContext('2d')!;
  const W = PANEL_W, H = PANEL_H;
  const r = rng(index * 997 + boil * 131);
  ctx.clearRect(0, 0, W, H);

  // Outer border (gutter shape is slightly skewed per panel for that hand-cut look)
  const sk = (k: number) => (rng(index * 31 + k)() - 0.5) * 26;
  const quad: [number, number][] = [[18 + sk(1), 18 + sk(2)], [W - 18 + sk(3), 18 + sk(4)], [W - 18 + sk(5), H - 18 + sk(6)], [18 + sk(7), H - 18 + sk(8)]];
  ctx.save();
  ctx.beginPath(); quad.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
  ctx.fillStyle = p.paper; ctx.fill();
  ctx.clip();

  // Radial burst behind the emblem
  const bx = W * 0.5, by = H * 0.33;
  ctx.save();
  ctx.translate(bx, by);
  for (let i = 0; i < 28; i++) {
    const a0 = (i / 28) * Math.PI * 2 + boil * 0.01;
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a0) * 900, Math.sin(a0) * 900);
    ctx.lineTo(Math.cos(a0 + 0.09) * 900, Math.sin(a0 + 0.09) * 900);
    ctx.closePath();
    ctx.fillStyle = i % 2 ? p.ink : 'rgba(0,0,0,0)';
    ctx.globalAlpha = 0.22; ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;

  // Ben-Day dots fading top to bottom
  halftone(ctx, 0, 0, W, H * 0.7, p.ink, 18, 0.38, (u, v) => Math.max(0, 0.75 - Math.hypot(u - 0.5, v - 0.5) * 1.3));
  halftone(ctx, 0, H * 0.55, W, H * 0.45, '#000', 14, -0.3, (_u, v) => Math.min(1, Math.max(0, (v - 0.1) * 0.9)));

  // Emblem, with a misregistered ghost (cyan / magenta offsets)
  const es = hover ? 205 : 185;
  ctx.globalAlpha = 0.7; ctx.globalCompositeOperation = 'screen';
  drawEmblem(ctx, p.emblem, bx - 9, by + 4, es, '#00E5FF', rng(index));
  drawEmblem(ctx, p.emblem, bx + 9, by - 4, es, '#FF2E88', rng(index));
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  drawEmblem(ctx, p.emblem, bx, by, es, p.ink, r);

  // SFX lettering, top-right
  ctx.save();
  ctx.translate(W * 0.73, H * 0.12);
  ctx.rotate(-0.16 + (index % 2 ? 0.08 : 0));
  ctx.font = '86px Bangers, Impact, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 22; ctx.strokeStyle = '#05060c'; ctx.strokeText(p.sfx, 6, 6);
  ctx.lineWidth = 14; ctx.strokeText(p.sfx, 0, 0);
  ctx.fillStyle = '#F1FA8C'; ctx.fillText(p.sfx, 0, 0);
  ctx.restore();

  // Kicker caption box, top-left
  ctx.font = '30px "Comic Neue", sans-serif';
  const kw = ctx.measureText(p.kicker).width + 34;
  ctx.save();
  ctx.translate(44, 44); ctx.rotate(-0.02);
  ctx.fillStyle = '#F1FA8C'; ctx.fillRect(0, 0, kw, 52);
  ctx.lineWidth = 6; ctx.strokeStyle = '#05060c'; ctx.strokeRect(0, 0, kw, 52);
  ctx.fillStyle = '#05060c'; ctx.textBaseline = 'middle'; ctx.fillText(p.kicker, 17, 28);
  ctx.restore();

  // Title lettering, big, two layers
  ctx.save();
  ctx.translate(W / 2, H * 0.585);
  ctx.rotate(-0.04);
  let fsz = 132;
  ctx.font = `${fsz}px Bangers, Impact, sans-serif`;
  while (ctx.measureText(p.title.toUpperCase()).width > W - 100 && fsz > 60) { fsz -= 6; ctx.font = `${fsz}px Bangers, Impact, sans-serif`; }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const T = p.title.toUpperCase();
  ctx.fillStyle = '#FF2E88'; ctx.fillText(T, 8, 8);
  ctx.fillStyle = '#00E5FF'; ctx.fillText(T, -5, -3);
  ctx.lineWidth = 14; ctx.strokeStyle = '#05060c'; ctx.strokeText(T, 0, 0);
  ctx.fillStyle = '#F8F8F2'; ctx.fillText(T, 0, 0);
  ctx.restore();

  // Summary caption box
  ctx.font = '32px "Comic Neue", sans-serif';
  const lines = wrap(ctx, p.summary, W - 160);
  const bh = lines.length * 40 + 36;
  const by0 = H * 0.665;
  ctx.save();
  ctx.translate(60, by0); ctx.rotate(0.012);
  ctx.fillStyle = '#F8F8F2'; ctx.fillRect(0, 0, W - 120, bh);
  ctx.lineWidth = 6; ctx.strokeStyle = '#05060c'; ctx.strokeRect(0, 0, W - 120, bh);
  ctx.fillStyle = '#05060c'; ctx.textBaseline = 'top';
  lines.forEach((l, i) => ctx.fillText(l, 22, 20 + i * 40));
  ctx.restore();

  // "Read" tab
  ctx.save();
  ctx.translate(W - 70, H - 64); ctx.rotate(-0.05);
  ctx.font = '44px Bangers, Impact, sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  const lab = hover ? 'JUMP IN! →' : 'TAP TO ENTER →';
  const lw = ctx.measureText(lab).width;
  ctx.fillStyle = hover ? '#FF79C6' : '#05060c'; ctx.fillRect(-lw - 24, -32, lw + 44, 62);
  ctx.fillStyle = hover ? '#05060c' : '#F1FA8C'; ctx.fillText(lab, 0, 2);
  ctx.restore();

  ctx.restore();
  // Heavy ink border, boiling
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#05060c'; ctx.lineWidth = 22;
  inkPoly(ctx, quad, r, 5); ctx.stroke();
  ctx.strokeStyle = hover ? '#FF79C6' : '#F8F8F2'; ctx.lineWidth = 5;
  inkPoly(ctx, quad.map(([x, y]) => [x + (x < W / 2 ? 14 : -14), y + (y < H / 2 ? 14 : -14)] as [number, number]), r, 3); ctx.stroke();
}

export function makePanelTexture(p: FallPanel, index: number) {
  const canvas = document.createElement('canvas');
  canvas.width = PANEL_W; canvas.height = PANEL_H;
  drawPanel(canvas, p, index, 0, false);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { canvas, tex };
}
