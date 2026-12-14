#!/usr/bin/env node
// Regression checks for how the homepage fall paces and draws: the scroll follow, the pixel ratio and
// multisampling, the camera's lens, and the render loop's wiring (src/components/fall/GoliathFall.tsx).
// Pure modules are transpiled in memory (no build, no new dependencies); the component, which needs a
// browser, is checked as source for the specific mistakes this suite exists to keep out.
// Run: node scripts/tests/fall-pacing.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const fall = (f) => join(root, 'src/components/fall', f);
// inside node_modules so camera.ts's `import 'three'` resolves
const cache = join(root, 'node_modules/.cache');
mkdirSync(cache, { recursive: true });
const dir = mkdtempSync(join(cache, 'fall-pacing-'));
for (const f of ['direction.ts', 'story.ts', 'storyFormat.ts', 'spatial/camera.ts']) {
  const out = ts.transpileModule(readFileSync(fall(f), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020, verbatimModuleSyntax: false },
  }).outputText.replace(/from '\.\/(\w+)'/g, "from './$1.mjs'");
  const name = f.replace(/^spatial\//, '').replace(/\.ts$/, '.mjs');
  writeFileSync(join(dir, name), out);
}
const D = await import(pathToFileURL(join(dir, 'direction.mjs')).href);
const { SCENES } = await import(pathToFileURL(join(dir, 'story.mjs')).href);
const { spatialLens } = await import(pathToFileURL(join(dir, 'camera.mjs')).href);
rmSync(dir, { recursive: true, force: true });
const { followScroll, FACE_FOLLOW_TAU, PIXEL_BUDGET, fallPixelRatio, fallSamples, progressBucket, bucketProgress, PROGRESS_STEPS, shakeNoise, makeFrameGovernor, SCROLL_FOLLOW_TAU } = D;

const component = readFileSync(fall('GoliathFall.tsx'), 'utf8');
const scenes = readFileSync(fall('fallScenes.ts'), 'utf8');

/** Run the scroll follow at a given display rate against a target(t) and return the drawn value at `until` seconds. */
function simulate(hz, target, until) {
  let p = 0, t = 0;
  const dt = 1 / hz, trace = [];
  for (let i = 1; i <= Math.round(until * hz); i++) { t = i * dt; p = followScroll(p, target(t), dt); trace.push(p); }
  return { p, trace };
}

test('scroll follow: a held scroll lands on the same value at 24, 60, 120 and 144 Hz', () => {
  const target = () => 0.6;
  const ref = 0.6 * (1 - Math.exp(-0.5 / SCROLL_FOLLOW_TAU));
  for (const hz of [24, 60, 120, 144, 240]) {
    const { p } = simulate(hz, target, 0.5);
    assert.ok(Math.abs(p - ref) < 1e-9, `${hz} Hz ${p} vs ${ref}`);
  }
});

test('scroll follow: a steady scroll differs by display rate only through sampling, and 120/144 Hz track a 960 Hz reference closely', () => {
  const ramp = (t) => 0.5 * t;               // half the page per second
  const ref = simulate(960, ramp, 1).p, err = {};
  for (const hz of [24, 60, 120, 144]) err[hz] = Math.abs(simulate(hz, ramp, 1).p - ref);
  console.log('ramp error vs 960 Hz (progress units; page ~20000 px):', Object.fromEntries(Object.entries(err).map(([k, v]) => [k, +v.toExponential(2)])));
  // a constant lead of about slope x frame time / 2 (the target is read at the frame's end): it shrinks with the frame time and is not jitter
  for (const hz of [24, 60, 120, 144]) assert.ok(err[hz] < 0.5 * 1.1 / hz, `${hz} Hz error ${err[hz]}`);
  assert.ok(err[120] < err[24] / 4, 'faster display, closer to the continuous follow');
});

test('scroll follow: never overshoots, never reverses, and settles exactly so an idle page stops redrawing', () => {
  for (const hz of [24, 60, 120, 144]) {
    for (const [from, to] of [[0, 1], [0.8, 0.2], [0.3, 0.3000004]]) {
      let p = from, prev = from, settled = -1;
      for (let i = 0; i < hz * 4; i++) {
        p = followScroll(p, to, 1 / hz);
        const lo = Math.min(from, to) - 1e-12, hi = Math.max(from, to) + 1e-12;
        assert.ok(p >= lo && p <= hi, `${hz} Hz overshoot ${p}`);
        assert.ok(to >= from ? p >= prev - 1e-15 : p <= prev + 1e-15, `${hz} Hz reversed`);
        if (p === to && settled < 0) settled = i / hz;
        prev = p;
      }
      assert.equal(p, to, `${hz} Hz did not settle`);
      assert.ok(settled >= 0 && settled < 2, `${hz} Hz settled at ${settled}s`);
    }
  }
});

test('scroll follow: a stalled frame cannot throw the camera past the target, and bad input is harmless', () => {
  assert.ok(followScroll(0, 1, 5) <= 1 && followScroll(0, 1, 5) > 0);
  assert.equal(followScroll(0, 1, -1), 0);
  assert.equal(followScroll(0.25, 0.25, 0.016), 0.25);
  assert.ok(Number.isNaN(followScroll(0, NaN, 0.016)) || followScroll(0, NaN, 0.016) === 0, 'a NaN target must not poison later frames through the follow');
});

test('pixel ratio: a Retina desktop draws 1:1, a phone stays light, and the tiers step down', () => {
  assert.equal(fallPixelRatio(2, false), 2);          // was min(2, 1.5): every edge stretched by a third
  assert.equal(fallPixelRatio(3, false), 2);
  assert.equal(fallPixelRatio(1, false), 1);
  assert.equal(fallPixelRatio(1.75, false), 1.75);    // a scaled display keeps its own ratio, no resample
  assert.equal(fallPixelRatio(3, true), 1.25);
  assert.equal(fallPixelRatio(2, true, 2), 1.25);
  assert.equal(fallPixelRatio(2, false, 1), 1.5);
  assert.equal(fallPixelRatio(2, false, 2), 1.25);
  assert.equal(fallPixelRatio(2, false, 9), 1.25);
  assert.equal(fallPixelRatio(NaN, false), 1);
  assert.equal(fallPixelRatio(0, true), 1);
  // measured: a 1512x982 viewport (14" MacBook Pro default)
  const px = (r) => Math.floor(1512 * r) * Math.floor(982 * r);
  console.log('backing store at 1512x982:', { old: px(1.5), now: px(2), stretch: (2 / 1.5).toFixed(3), cost: (px(2) / px(1.5)).toFixed(2) + 'x pixels' });
  assert.ok(px(2) / px(1.5) < 1.8);
});

test('pixel budget: a big Retina window is held to the budget, a laptop-sized one is not', () => {
  const px = (r, w, h) => Math.floor(w * r) * Math.floor(h * r);
  const cases = [['14" MacBook Pro', 1512, 850], ['16" MacBook Pro', 1728, 1000], ['27" 5K window', 2560, 1300], ['32" 6K window', 3008, 1600]];
  const out = {};
  for (const [name, w, h] of cases) {
    const r = fallPixelRatio(2, false, 0, w, h);
    out[name] = { ratio: +r.toFixed(3), mpx: +(px(r, w, h) / 1e6).toFixed(2), uncapped: +(px(2, w, h) / 1e6).toFixed(2) };
    assert.ok(px(r, w, h) <= PIXEL_BUDGET * 1.001, `${name} over budget`);
    assert.ok(r >= 1, `${name} below 1:1`);
  }
  console.log('backing store by display (DPR 2):', out);
  assert.equal(fallPixelRatio(2, false, 0, 1512, 850), 2);
  assert.equal(fallPixelRatio(2, false, 0, 1728, 1000), 2);
  assert.ok(fallPixelRatio(2, false, 0, 2560, 1300) < 1.6);
  assert.equal(fallPixelRatio(2, false, 0), 2, 'no size, no budget');
  assert.equal(fallPixelRatio(1, false, 0, 7680, 4320), 1, 'a 1x display is never drawn under 1:1');
  assert.ok(fallPixelRatio(2, false, 1, 2560, 1300) <= 1.5);
});

test('multisampling: Retina and phones take two samples (density and memory), a 1x or scaled desktop takes four', () => {
  assert.equal(fallSamples(8, false, 0, 2), 2);
  assert.equal(fallSamples(8, false, 0, 1.75), 2);
  assert.equal(fallSamples(8, false, 0, 1.5), 4);
  assert.equal(fallSamples(8, false, 0, 1), 4);
  assert.equal(fallSamples(8, false, 2, 1), 2);
  assert.equal(fallSamples(8, true, 0, 1), 2);
  // half-float RGBA target (8 B/px) multisampled, plus a 4 B depth, plus the resolved texture: the arithmetic behind the choice
  const mb = (n, px) => Math.round((px * 8 * n + px * 4 * n + px * 8) / 1e6);
  console.log('3D target memory at 14" MBP (5.94 Mpx):', { samples2: mb(2, 5939136) + ' MB', samples4: mb(4, 5939136) + ' MB' });
  assert.ok(mb(4, 5939136) > 1.6 * mb(2, 5939136) - 10);
});

test('the face close-up: the head is held on twos, the camera focus on it is continuous', () => {
  // the head drifts 1 unit/s but only moves on 12 Hz exposures; the focus follows it through the same filter at any display rate
  const head = (t) => Math.floor(t * 12) / 12;
  const run = (hz) => {
    let f = 0, prev = 0, ripple = 0; const out = [];
    for (let i = 1; i <= hz * 4; i++) {
      const t = i / hz; f = followScroll(f, head(t), 1 / hz, FACE_FOLLOW_TAU, 1e-5);
      if (t > 2) out.push([t, f]);
    }
    // deviation from the best straight line through the steady-state output
    const n = out.length, mt = out.reduce((a, [t]) => a + t, 0) / n, mf = out.reduce((a, [, v]) => a + v, 0) / n;
    const k = out.reduce((a, [t, v]) => a + (t - mt) * (v - mf), 0) / out.reduce((a, [t]) => a + (t - mt) ** 2, 0);
    let lo = Infinity, hi = -Infinity, step = 0;
    out.forEach(([t, v], i) => { const d = v - (mf + k * (t - mt)); lo = Math.min(lo, d); hi = Math.max(hi, d); if (i) step = Math.max(step, Math.abs(v - out[i - 1][1])); });
    return { ripple: hi - lo, step, out };
  };
  const raw = (() => { let lo = Infinity, hi = -Infinity; for (let i = 2 * 120; i <= 4 * 120; i++) { const t = i / 120, d = head(t) - t; lo = Math.min(lo, d); hi = Math.max(hi, d); } return hi - lo; })();
  const r120 = run(120), r60 = run(60), r24 = run(24);
  console.log('face focus ripple (units; a 12 Hz step is 0.083):', { staircase: +raw.toFixed(4), at120: +r120.ripple.toFixed(4), at60: +r60.ripple.toFixed(4), at24: +r24.ripple.toFixed(4), biggestFrameStepAt120: +r120.step.toFixed(4) });
  assert.ok(r120.ripple < 0.5 * raw, 'the filter should iron out at least half the staircase');
  assert.ok(r120.step < 0.083 / 5, 'no single 120 Hz frame moves the focus by more than a fifth of a drawing step');
  assert.ok(Math.abs(r120.ripple - r60.ripple) < 0.01, 'same result at 60 and 120 Hz');
  // settled exactly (the page stops repainting for it), and a seek snaps (no slow slide across the shot)
  let f = 0; for (let i = 0; i < 120 * 6; i++) f = followScroll(f, 0.5, 1 / 120, FACE_FOLLOW_TAU, 1e-5);
  assert.equal(f, 0.5);
});

test('the frame governor steps down only on sustained slowness, and a 60/120 Hz page never trips it', () => {
  const run = (frames, ms, moving = true) => { const g = makeFrameGovernor(); let asks = 0; for (let i = 0; i < frames; i++) asks += g.observe(ms, moving); return asks; };
  assert.equal(run(2000, 1000 / 120), 0);
  assert.equal(run(2000, 1000 / 60), 0);
  assert.equal(run(2000, 1000 / 48), 0);               // ~48 fps is acceptable
  assert.equal(run(60, 1000 / 30), 1);                 // 30 fps for a window asks once
  assert.equal(run(600, 1000 / 30), 10);               // one ask per window, never a flood
  assert.equal(run(2000, 1000 / 30, false), 0);        // idle frames never count
  assert.equal(run(2000, 150), 0);                     // lone hitches (shader compile, tab switch) don't count
  const g = makeFrameGovernor(); let asks = 0;
  for (let i = 0; i < 600; i++) asks += g.observe(i % 10 === 0 ? 40 : 8, true);   // mostly 120 Hz with a 40 ms hitch each 10th frame (mean 11.2 ms)
  assert.equal(asks, 0);
});

test('the frame governor follows the display: a 120 Hz panel stuck near 60 fps steps down, a 60 Hz one at 60 fps does not', () => {
  const feed = (frames) => { const g = makeFrameGovernor(); let asks = 0; for (const ms of frames) asks += g.observe(ms, true); return { asks, limit: +g.limit().toFixed(1) }; };
  const warm = Array.from({ length: 60 }, () => 8.33);                          // the panel proved it can do 120 Hz
  const slow120 = [...warm, ...Array.from({ length: 120 }, () => 16.7)];       // now only 60 fps
  const r = feed(slow120);
  console.log('governor limits (ms):', { on120Hz: r.limit, on60Hz: feed(Array.from({ length: 300 }, () => 16.7)).limit, on144Hz: feed(Array.from({ length: 70 }, () => 6.94)).limit });
  assert.equal(r.asks, 2);
  assert.equal(feed(Array.from({ length: 600 }, () => 16.7)).asks, 0);
  assert.equal(feed(Array.from({ length: 600 }, () => 11)).asks, 0);            // ~90 fps on a 120 Hz panel is fine
  assert.ok(feed(Array.from({ length: 70 }, () => 6.94)).limit === 12);
});

test('page state: React hears about the four thresholds, not every step of the scroll', () => {
  assert.deepEqual([...PROGRESS_STEPS], [0.012, 0.02, 0.03, 0.965]);
  // an old page re-rendered every 0.0015 of progress
  let old = 0, last = -1, now = 0, prev = -1;
  const N = 100000;
  for (let i = 0; i <= N; i++) {
    const p = i / N;
    if (Math.abs(p - last) > 0.0015) { last = p; old++; }
    const b = progressBucket(p);
    if (b !== prev) { prev = b; now++; }
  }
  console.log('state updates over one full scroll:', { old, now });
  assert.equal(now, 5);
  assert.ok(old > 600);
  // every progress in a bucket must read the same against every threshold the page tests
  for (let i = 0; i <= 5000; i++) {
    const p = i / 5000, q = bucketProgress(progressBucket(p));
    for (const s of PROGRESS_STEPS) { assert.equal(q > s, p > s, `p=${p} gt ${s}`); assert.equal(q <= s, p <= s, `p=${p} le ${s}`); }
  }
});

test('shake: continuous, bounded, and no frame of stillness between jumps (120 Hz)', () => {
  const hz = 120;
  let maxNew = 0, maxOld = 0, stillOld = 0;
  const old = (t, k) => Math.sin(Math.floor(t * 12) * k) * 0.5;   // the replaced stepped hash on twos
  for (let i = 1; i < hz * 5; i++) {
    const t0 = (i - 1) / hz, t1 = i / hz;
    const n = Math.abs(shakeNoise(t1, 1) - shakeNoise(t0, 1)) * 0.5, o = Math.abs(old(t1, 12.9898) - old(t0, 12.9898));
    maxNew = Math.max(maxNew, n); maxOld = Math.max(maxOld, o); if (o === 0) stillOld++;
    assert.ok(Math.abs(shakeNoise(t1, 1)) <= 1 + 1e-12);
  }
  console.log('shake step per 120 Hz frame (x amplitude):', { new: +maxNew.toFixed(3), oldWorstJump: +maxOld.toFixed(3), oldStillFrames: `${stillOld}/${hz * 5 - 1}` });
  assert.ok(maxNew < 0.36);
  assert.ok(stillOld > 0.8 * hz * 5, 'the old shake held still for most frames and then jumped');
  assert.notEqual(shakeNoise(1, 1), shakeNoise(1, 2));
});

// ---- the camera's lens: smooth within every chapter, at the finest scroll step a 120 Hz frame can ask for ----
const TOTAL = SCENES.reduce((a, s) => a + s.length, 0);
const STARTS = []; { let acc = 0; SCENES.forEach((s) => { STARTS.push(acc / TOTAL); acc += s.length; }); STARTS.push(1); }

test('spatial lens: no pops inside a chapter (desktop and phone)', () => {
  const seen = [];
  SCENES.forEach((sc, i) => {
    if (!sc.city) return;
    for (const portrait of [false, true]) {
      const n = 4000;
      let worst = 0, at = 0, prev = null;
      for (let k = 0; k <= n; k++) {
        const local = k / n, fp = STARTS[i] + local * (STARTS[i + 1] - STARTS[i]);
        const l = spatialLens(sc.city, fp, local, portrait);
        for (const f of ['elevation', 'azimuth', 'dutch']) assert.ok(Number.isFinite(l[f] ?? 0), `${sc.city} ${f}`);
        if (prev) for (const f of ['elevation', 'azimuth', 'dutch']) {
          const d = Math.abs((l[f] ?? 0) - (prev[f] ?? 0));
          if (d > worst) { worst = d; at = local; }
        }
        prev = l;
      }
      seen.push(`${sc.city}${portrait ? ' (phone)' : ''}: ${worst.toExponential(1)} rad per 1/${n} of the chapter, at ${at.toFixed(3)}`);
      // the steepest legitimate move is a smoothstep over ~.05 of the fall (.3 rad): ~6 rad per chapter, 1.5e-3 per step
      assert.ok(worst < 4e-3, `${sc.city} lens jumps ${worst} at local ${at} (phone=${portrait})`);
    }
  });
  console.log('worst lens step per chapter:\n  ' + seen.join('\n  '));
});

// ---- the render loop's wiring ----
test('loop: the camera draws on every display frame; only the actor is held on twos', () => {
  assert.ok(!/CINEMA_FRAME|lastCinemaFrame/.test(component), 'the 24 Hz frame cap is back');
  assert.ok(/exposureTime\(t, shot\.rate/.test(component), 'the actor lost its exposure clock');
  assert.ok(/Math\.floor\(t \* (\(activePose \? 24 : 12\)|12)\)/.test(component), 'the ledge actor lost its twos');
  assert.ok(/requestAnimationFrame\(loop\)/.test(component));
  assert.ok(/followScroll\(pSmooth, target, dtMs \/ 1000\)/.test(component), 'scroll follow must be the frame-rate-independent one');
  assert.ok(!/1 - Math\.exp\(-dtMs \/ 110\)/.test(component));
});

test('loop: the camera shake and punch are continuous and ease in', () => {
  assert.ok(!/Math\.floor\(t \* \(ld >= 0 && ld < 0\.6 \? 24 : 12\)\)/.test(component), 'the stepped camera shake is back');
  assert.ok(/shakeNoise\(t, 1\)/.test(component));
  assert.ok(/const punch = [^;]*smooth\(0, 0\.025, ld\)/.test(component), 'the punch-in jumps in one frame');
  assert.ok(/const rise = \(x: number\) => smooth\(0, 0\.02, x\)/.test(component), 'the hammer blows jump in one frame');
  assert.ok(/Math\.min\(4, velSm \* 30\)/.test(component), 'the fov pump must read the smoothed speed');
});

test('loop: the 3D layer and the scenery draw at the same pixel ratio, with real multisampling on a desktop', () => {
  assert.ok(/let dpr = fallPixelRatio\(/.test(component));
  assert.ok(/fall\.resize\(dpr\)/.test(component), 'the painted scenery must follow the page ratio');
  assert.ok(/samples: fallSamples\(/.test(component));
  assert.ok(!/Math\.min\(2, renderer\.capabilities\.maxSamples\)/.test(component), 'multisampling is stuck at 2');
  assert.ok(!/isMobile \? 1\.25 : 1\.5/.test(component), 'the 1.5 desktop cap is back');
  assert.ok(/fallPixelRatio\(/.test(scenes) && !/\? 1\.25 : 1\.5/.test(scenes), 'the scenery has its own 1.5 cap again');
  assert.ok(/post\.mat\.uniforms\.res\.value\.set\(Math\.floor\(W \* dpr\), Math\.floor\(H \* dpr\)\)/.test(component));
});

test('loop: the painted scenery repaints with the scroll, not in steps of 0.0002 of the fall', () => {
  assert.ok(!/Math\.abs\(p - lastPos\) > \.0002/.test(component), 'the scenery is quantised to 0.0002 of progress again');
  assert.ok(/Math\.abs\(p - lastPos\) > 2e-6/.test(component));
});

test('loop: React does not re-render the page on every step of the scroll', () => {
  assert.ok(!/Math\.abs\(p - progressShown\) > \.0015/.test(component));
  assert.ok(/setProgress\(bucketProgress\(b\)\)/.test(component));
});

test('loop: the self-playing fall feeds fractional progress, not the rounded scroll pixel', () => {
  assert.ok(/auto \? auto\.pp/.test(component));
  assert.ok(/if \(y !== auto\.y\)/.test(component), 'scrollTo every frame, even when the pixel has not changed');
});

test('loop: the face close-up focus is filtered at the real time step, keeps painting until settled, and snaps on seeks', () => {
  assert.ok(/followScroll\(faceFocus\.x, headW\.x, faceDt, FACE_FOLLOW_TAU/.test(component));
  assert.ok(!/tmpV\.lerp\(headW, shot\.face\)/.test(component), 'the raw stepped head position drives the orbit again');
  assert.ok(/!worldChanged && !faceMoving && tS === lastLeapStep/.test(component), 'the held-shot skip must wait for the face focus to settle');
  assert.ok(/Math\.abs\(fp - faceFp\) > 0\.03/.test(component) && /wdFix !== null \|\| Math\.abs\(fp - faceFp\)/.test(component), 'seeks and fixed-time QA must snap');
  assert.ok(/const busy = moving \|\| faceMoving/.test(component), 'a phone must not idle at 30 Hz while the focus is still moving');
});

test('loop: the ratio and samples follow the viewport, so a window dragged big stays inside the pixel budget', () => {
  assert.ok(/fallPixelRatio\(window\.devicePixelRatio \|\| 1, isMobile, pixelTier, W, H\)/.test(component));
  assert.ok(/fallSamples\(renderer\.capabilities\.maxSamples, isMobile, pixelTier, nextDpr\)/.test(component));
});
