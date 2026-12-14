#!/usr/bin/env node
// Regression checks for the homepage fall's exposure sheet (src/components/fall/direction.ts).
// Loads the pure TS modules in memory with typescript.transpileModule (type imports are erased),
// so no build and no new dependencies. Run: node scripts/tests/fall-direction.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const src = (f) => join(root, 'src/components/fall', f);
const dir = mkdtempSync(join(tmpdir(), 'fall-direction-'));
for (const f of ['direction.ts', 'story.ts', 'storyFormat.ts']) {
  const out = ts.transpileModule(readFileSync(src(f), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020, verbatimModuleSyntax: false },
  }).outputText.replace(/from '\.\/(\w+)'/g, "from './$1.mjs'");
  writeFileSync(join(dir, f.replace(/\.ts$/, '.mjs')), out);
}
const { directFall, exposureTime, FALL_KEYS, worldRoll, cameraRoll, usesReachHand, gazeAt } = await import(pathToFileURL(join(dir, 'direction.mjs')).href);
const { SCENES, STORY } = await import(pathToFileURL(join(dir, 'story.mjs')).href);
rmSync(dir, { recursive: true, force: true });

const N = 20000;
const samples = (portrait = false) => Array.from({ length: N + 1 }, (_, i) => directFall(i / N, portrait));
const NUM = ['x', 'y', 'bank', 'yaw', 'pitch', 'distance', 'fov', 'face', 'mix', 'breakdown'];

// what goliathFigure.pose actually shows for (clip, [next, mix]): it clamps the mix to 0.95
// and ignores it when next === clip
const shown = (s) => {
  const m = s.next !== s.clip ? Math.min(0.95, Math.max(0, s.mix)) : 0;
  const wts = { fall_a: 0, fall_b: 0, fall_c: 0, fall_reach: 0, fall_face: 0 };
  wts[s.clip] += 1 - m; if (s.next !== s.clip) wts[s.next] += m;
  return wts;
};

test('keys: ordered, span 0..1', () => {
  assert.equal(FALL_KEYS[0].at, 0);
  assert.equal(FALL_KEYS.at(-1).at, 1);
  for (let i = 1; i < FALL_KEYS.length; i++) assert.ok(FALL_KEYS[i].at > FALL_KEYS[i - 1].at, `key ${i} not after key ${i - 1}`);
});

test('endpoints land exactly on the first and last keys; bad input clamps', () => {
  for (const [p, k] of [[0, FALL_KEYS[0]], [1, FALL_KEYS.at(-1)]]) {
    const s = directFall(p);
    for (const f of ['x', 'y', 'bank', 'yaw', 'pitch', 'distance']) assert.ok(Math.abs(s[f] - k[f]) < 1e-9, `${f} at ${p}`);
  }
  assert.deepEqual(directFall(NaN), directFall(0));
  assert.deepEqual(directFall(-3), directFall(0));
  assert.deepEqual(directFall(7), directFall(1));
  assert.deepEqual(directFall(Infinity), directFall(0));
});

test('every sample finite and in range', () => {
  for (const portrait of [false, true]) for (const s of samples(portrait)) {
    for (const f of NUM) assert.ok(Number.isFinite(s[f]), `${f} not finite`);
    assert.ok(s.mix >= 0 && s.mix <= 1);
    assert.ok(s.rate === 12 || s.rate === 24);
    assert.ok(s.distance >= 6 && s.distance <= 33);
    assert.ok(s.fov >= 40 && s.fov <= 76);
  }
});

test('camera and attitude tracks are continuous (no pops across keys)', () => {
  const F = ['x', 'y', 'bank', 'yaw', 'pitch', 'distance', 'fov', 'face'];
  for (const portrait of [false, true]) {
    // across every key: the value just before equals the value just after
    for (const k of FALL_KEYS.slice(1, -1)) {
      const lo = directFall(k.at - 1e-9, portrait), hi = directFall(k.at + 1e-9, portrait);
      for (const f of F) assert.ok(Math.abs(lo[f] - hi[f]) < 1e-5, `${f} pops ${(hi[f] - lo[f]).toFixed(4)} at key ${k.at} (portrait=${portrait})`);
    }
    // and nowhere steeper than a smoothstep over the tightest key gap allows (no hidden jump mid-segment)
    const ss = samples(portrait);
    for (let i = 1; i < ss.length; i++) for (const f of F) {
      const slope = Math.abs(ss[i][f] - ss[i - 1][f]) * N;
      assert.ok(slope < (f === 'distance' || f === 'fov' ? 800 : 80), `${f} slope ${slope.toFixed(1)}/fp at fp=${(i / N).toFixed(4)} (portrait=${portrait})`);
    }
  }
});

test('shown pose blend is continuous, including goliathFigure\'s 0.95 mix clamp', () => {
  const ss = samples();
  let worst = 0, at = 0;
  for (let i = 1; i < ss.length; i++) {
    const a = shown(ss[i - 1]), b = shown(ss[i]);
    for (const c of Object.keys(a)) { const d = Math.abs(a[c] - b[c]); if (d > worst) { worst = d; at = i / N; } }
  }
  assert.ok(worst < 0.01, `clip weights pop by ${worst.toFixed(3)} at fp=${at.toFixed(4)}`);
});

test('exposure: 12/24 Hz quantization, held at 0 when reduced', () => {
  for (const rate of [12, 24]) {
    let prev = -1;
    for (let t = 0; t < 10; t += 0.0037) {
      const e = exposureTime(t, rate);
      assert.ok(e <= t + 1e-12 && t - e < 1 / rate + 1e-9, `t=${t} rate=${rate} -> ${e}`);
      assert.ok(Math.abs(e * rate - Math.round(e * rate)) < 1e-9, 'on the grid');
      assert.ok(e >= prev, 'nondecreasing at a fixed rate'); prev = e;
    }
  }
  assert.equal(exposureTime(-2, 12), 0);
  for (const t of [0, 0.5, 13.37, 1e6]) for (const rate of [12, 24]) assert.equal(exposureTime(t, rate, true), 0);
  // 12 Hz is the default
  assert.equal(exposureTime(1.09), 13 / 12);
  assert.equal(exposureTime(1.09, 24), 26 / 24);
});

test('switching ones to twos never plays the stone or breathing backwards', () => {
  const oddExposure = exposureTime(1.05, 24);
  assert.equal(oddExposure, 25 / 24);
  assert.equal(exposureTime(1.05, 12, false, oddExposure), oddExposure);
  assert.equal(exposureTime(1.05, 12, false, oddExposure, true), 1, 'QA may scrub back');
  assert.equal(exposureTime(1.05, 12, true, oddExposure), 0, 'reduce always freezes');
  let previous = -1;
  for (let t = 0; t < 10; t += .007) {
    const rate = Math.floor(t * 3) % 2 ? 12 : 24;
    const current = exposureTime(t, rate, false, previous);
    assert.ok(current >= previous, `clock ran backwards at ${t}`);
    previous = current;
  }
});

test('ones only in short, energetic breakdowns', () => {
  const ss = samples();
  const ones = ss.filter((s) => s.rate === 24).length / ss.length;
  assert.ok(ones > 0 && ones < 0.15, `on ones ${(ones * 100).toFixed(1)}% of the fall`);
});

test('portrait: authored lens stays contained and below the caption band', () => {
  for (const s of samples(true)) {
    assert.ok(Math.abs(s.x) <= 0.03, `portrait x ${s.x}`);
    assert.ok(s.y >= 0.02 && s.y <= 0.14, `portrait y ${s.y}`);
    assert.ok(s.distance >= 12 && s.distance <= 27, `portrait distance ${s.distance}`);
    const height = 4 / (2 * s.distance * Math.tan(s.fov * Math.PI / 360));
    assert.ok(height <= .36, `portrait silhouette too large: ${height}`);
  }
  for (const s of samples(false)) assert.ok(s.y >= -0.01, `landscape hero rises into the caption band: y ${s.y}`);
});

test('the inversion is gone before College Park and remains gone for every walking ground', () => {
  assert.equal(worldRoll(0), Math.PI);
  assert.equal(cameraRoll(.02), 0);
  assert.equal(cameraRoll(.17, true), 0);
  for(let fp=.18;fp<=1;fp+=.0005) assert.equal(worldRoll(fp),0, `rotated walking ground at ${fp}`);
  for(let fp=0;fp<=1;fp+=.0005) assert.ok(Number.isFinite(worldRoll(fp)));
});

test('reach/fist drawings swap once without a two-half-hands blend', () => {
  for(let mix=0;mix<=1;mix+=.01){
    assert.equal(usesReachHand('fall_a','fall_reach',mix),mix>=.5);
    assert.equal(usesReachHand('fall_reach','fall_c',mix),mix<=.5);
    assert.equal(usesReachHand('fall_a','fall_c',mix),false);
    assert.equal(usesReachHand('fall_reach','fall_reach',mix),true);
  }
  assert.equal(usesReachHand('fall_reach'),true);
  assert.equal(usesReachHand('stand'),false);
  // the wind-up cocks a right fist while the left hand stays open, as in the reach it leads into
  assert.equal(usesReachHand('reach_antic','reach_antic',0,'R'),false);
  assert.equal(usesReachHand('reach_antic','reach_antic',0,'L'),true);
  assert.equal(usesReachHand('reach_antic','fall_reach',.4,'R'),false);
  assert.equal(usesReachHand('fall_reach','reach_antic',.4,'R'),true);
  assert.equal(usesReachHand('fall_reach','reach_over',.3,'R'),true);
});

test('shot sizes have real contrast rather than a single medium-wide', () => {
  const height = fp => {const s=directFall(fp);return 4/(2*s.distance*Math.tan(s.fov*Math.PI/360));};
  assert.ok(height(.10)<.12,'homage must be an extreme wide');
  assert.ok(height(.18)>.5,'punchline must actually punch in');
  assert.ok(height(.60)>.4,'NYC must be a wide-lens close-up');
  assert.ok(height(.40)<.13,'night must hold negative space');
});

test('landscape: hero stays clear of the side a left/right caption is on', () => {
  const TOTAL = SCENES.reduce((a, s) => a + s.length, 0);
  const start = []; { let acc = 0; for (const s of SCENES) { start.push(acc / TOTAL); acc += s.length; } start.push(1); }
  STORY.forEach((b) => {
    if (b.place !== 'left' && b.place !== 'right') return;
    const s0 = start[b.scene], s1 = start[b.scene + 1];
    const a = s0 + (s1 - s0) * b.from, c = s0 + (s1 - s0) * b.to;
    const side = b.place === 'left' ? -1 : 1;
    for (let fp = a; fp <= c; fp += 0.0005) {
      const s = directFall(fp, false);
      assert.ok(s.x * side <= 0.02, `${b.place} caption at fp=${fp.toFixed(3)} but hero x=${s.x.toFixed(3)}`);
    }
  });
});

// His eyes find David twice, never the lens: a soft glance, away, then the full second take.
test('Goliath glances at David, turns away and gives him a longer second look', () => {
  const looks = [];
  let previous = 0;
  for (let i = 0; i <= N; i++) {
    const weight = gazeAt(i / N);
    assert.ok(Number.isFinite(weight) && weight >= 0 && weight <= 1);
    assert.ok(Math.abs(weight - previous) < .01, 'the turn must ease');
    if (weight > .01) {
      if (previous <= .01) looks.push([]);
      looks.at(-1).push(weight);
    }
    previous = weight;
  }
  assert.equal(looks.length, 2);
  const [glance, take] = looks;
  assert.ok(glance.length < take.length);
  assert.ok(Math.max(...glance) < Math.max(...take));
  assert.equal(Math.max(...take), 1);
  assert.equal(gazeAt(0), 0);
  assert.equal(gazeAt(1), 0);
});
