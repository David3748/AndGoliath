import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import ts from 'typescript';
import { plates } from '../../src/components/favorites/plates.js';
import { framing } from '../../src/components/favorites/framing.js';

// Load the site's TypeScript data files without booting Next or writing into the checkout.
function dataModule(name, dependency) {
  const source = readFileSync(new URL('../../src/data/' + name + '.ts', import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
  });
  const code = dependency ? outputText.replace("'./favorites'", JSON.stringify(dependency)) : outputText;
  return 'data:text/javascript;base64,' + Buffer.from(code).toString('base64');
}

const source = dataModule('favorites');
const { favorites } = await import(source);
const { entries, captionFor } = await import(dataModule('illustrations', source));

test('each original favorite has an illustrated destination and every link survives', () => {
  const links = [];
  for (const category of favorites) {
    for (const item of category.items) {
      const caption = captionFor(category.id, item);
      assert.ok(caption, item.name);
      if (item.url) {
        links.push(item.url);
        assert.ok(entries.find((entry) => entry.id === caption.id).links.includes(item.url));
      }
    }
  }
  assert.deepEqual(entries.flatMap((entry) => entry.links).sort(), links.sort());
  assert.equal(entries.length, 94);
  assert.equal(entries.find((entry) => entry.id === 'alaska').kind, 'Television');
  assert.equal(entries.find((entry) => entry.id === 'forgether').links.length, 2);
});

test('the published index uses the curated illustrations and their framing', () => {
  assert.deepEqual(Object.keys(plates).sort(), entries.map((entry) => entry.id).sort());
  for (const [id, plate] of Object.entries(plates)) {
    assert.equal(plate.entry, id);
    assert.equal(typeof plate.draw, 'function');
    assert.ok(plate.label);
  }
  assert.equal(plates.eden.id, 'ice');
  assert.equal(plates.sisyphus.id, 'ascent');
  assert.equal(plates.hallelujahsong.id, 'chord');
  for (const key of Object.keys(framing)) {
    const [entry, illustration] = key.split('/');
    assert.equal(plates[entry]?.id, illustration);
  }
});

test('a shuffle keeps each favorite once and the reader moves within an entry', async () => {
  const { shuffle, follow } = await import('../../src/components/favorites/reader.js');
  const order = shuffle(entries.length);
  assert.deepEqual(
    [...order].sort((a, b) => a - b),
    entries.map((_, index) => index),
  );
  const frame = follow(2, 2.35, 1000 / 60);
  assert.ok(frame > 2 && frame < 2.35);
  assert.ok(Math.abs(follow(frame, 2.35, 1000 / 60) - follow(2, 2.35, 1000 / 30)) < 1e-9);
});

test('the drawing receives continuous scroll position and reveal weight', async () => {
  const { draw } = await import('../../src/components/favorites/draw.js');
  const positions = [];
  const ctx = { clearRect() {}, save() {}, setTransform() {}, beginPath() {}, restore() {} };
  const canvas = { getContext: () => ctx };
  const plate = { entry: 'worm', id: 'swarm', draw: (_, layout) => positions.push(layout) };
  for (const p of [2, 2.25]) draw(canvas, plate, {}, 2, 1200, 680, false, 1, p);
  assert.equal(positions[0].a, 1);
  assert.equal(positions[1].p, 2.25);
  assert.ok(positions[1].a > 0 && positions[1].a < 1);
  assert.ok(positions[1].cy < positions[0].cy);
});
