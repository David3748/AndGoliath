import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

async function load(name) {
  const source = readFileSync(new URL('../../src/components/' + name + '.ts', import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext },
  });
  return import('data:text/javascript;base64,' + Buffer.from(outputText).toString('base64'));
}

const { STRIDES, STEP_LENGTH } = await load('fall/walkCycle');
const { LINEN_ROWS, LINEN_OX, LINEN_KEY, LINEN_W } = await load('sling/game/david-linen');
const { paintStride } = await load('fall/walkPaint');

test('each shoe holds its ground until the other takes the weight', () => {
  assert.equal(STRIDES.length, 2 * STEP_LENGTH);
  for (let i = 0; i < STRIDES.length; i++) {
    const { contact, pose } = STRIDES[i];
    const [plant, swing] = i < STEP_LENGTH ? [pose.nearShoe, pose.farShoe] : [pose.farShoe, pose.nearShoe];
    assert.equal(plant[1], 24);
    assert.equal(plant[0] - LINEN_OX, contact);
    assert.equal(contact + i % STEP_LENGTH, STEP_LENGTH / 2, 'support foot slid');
    if (i % STEP_LENGTH) assert.ok(swing[1] < plant[1], 'trailing shoe dragged');
    else assert.equal(swing[1], plant[1], 'missing double support at heel strike');
  }
});

test('the walk has distinct painted poses with grounded soles and arm swing', () => {
  const frames = STRIDES.map(({ pose }) => paintStride(LINEN_ROWS.stand, pose));
  for (const frame of frames) {
    assert.ok(frame.every(row => row.length === LINEN_W));
    assert.ok([...frame.join('')].every(pixel => pixel === '.' || pixel in LINEN_KEY));
    assert.ok(frame.at(-1).includes('o'), 'no outline touches the ground');
  }
  assert.equal(new Set(frames.map(frame => frame.join(''))).size, STRIDES.length);
  assert.ok(STRIDES[0].pose.nearHand[0] < STRIDES[STEP_LENGTH].pose.nearHand[0]);
  assert.ok(STRIDES.some(s => s.pose.bob < 0) && STRIDES.some(s => s.pose.bob > 0));
});
