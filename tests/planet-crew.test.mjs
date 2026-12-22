import test from 'node:test';
import assert from 'node:assert/strict';
import { stride, bend, wristAngle } from '../planet-crew.mjs';
import { createScenes } from '../planet-scenes.mjs';
import { campLayout } from '../planet-layout.mjs';
import { tourTime, worldAt } from '../planet-time.mjs';

const screens = [
  [172, 960, 0.625], // 1440 px, expanded
  [287.5, 712.5, 1], // 320 px, cropped SVG
  [40, 960, 0.45], // Wide display
  [335, 960, 1], // Small tablet
];
const setup = ([left, right, scale]) => createScenes(campLayout(left, right, scale), scale);

test('feet stay planted through stance and rise continuously through swing, in either direction', () => {
  for (const [length, support] of [
    [27, 0.58],
    [19, 0.63],
    [23, 0.47],
  ]) {
    for (const offset of [0, 0.5, 0.24, 0.74]) {
      const sample = (p) => stride((p - offset - 3) * length, length, offset, support, 5);
      for (const p of [0.02, 0.17, 0.4]) {
        const foot = sample(p);
        assert.equal(Math.abs(foot.y), 0);
        assert(Math.abs(foot.x + p * length - (length * support) / 2) < 1e-8);
      }
      assert(sample((support + 1) / 2).y < -4.99);
      assert(Math.abs(sample(0.999999).x - sample(0.000001).x) < 0.001);
    }
  }
});

test('elbows and knees bend on opposite sides and still reach the same target', () => {
  for (const sign of [1, -1]) {
    const [x, y] = bend(0, 15, 10, 11, sign);
    assert(x * sign > 0);
    assert(Math.abs(Math.hypot(x, y) - 10) < 1e-8);
    assert(Math.abs(Math.hypot(x, 15 - y) - 11) < 1e-8);
    assert(bend(0, 0, 10, 10, sign).every(Number.isFinite));
  }
});

test('gloves follow the forearm through a swing and stay aligned when gripping a tool', () => {
  for (const angle of [-110, -55, -30, 0, 20]) {
    const relaxed = wristAngle({ action: 'walk' }, angle);
    assert.equal(relaxed, angle + 9);
    assert.equal(wristAngle({ action: 'grip', weight: 0 }, angle), relaxed);
    assert.equal(wristAngle({ action: 'grip', weight: 1 }, angle), angle + 6);
  }
});

test('waving and petting ease from a relaxed wrist without bending it past the cuff', () => {
  for (const action of ['wave', 'pet']) {
    const pose = (weight, angle) => wristAngle({ action, weight, dwell: 0 }, angle);
    assert.equal(pose(0, -55), -46);
    for (let i = 0; i <= 100; i++) {
      const angle = -55 - i * 0.9;
      assert(Math.abs(pose(i / 100, angle) - angle) <= 26.001);
    }
  }
  assert.equal(wristAngle({ action: 'pet', weight: 1 }, -110), -96);
  assert.equal(wristAngle({ action: 'wave', weight: 1, dwell: 0 }, -140), -163);
});

test('a fresh page restores the pose, including turns, progress within a step and work phase', () => {
  const a = setup(screens[0]),
    b = setup(screens[0]);
  for (const t of [0, 124.5, 28775, 43199.5, 43214.4, 43217.5, 43220, 57643, 64815.1, 86000]) {
    assert.deepEqual(a.at(t), b.at(t));
  }
  assert(a.at(43220).human.turn > 0.95);
  assert.equal(a.at(43219).human.turn, 0);
  assert.equal(a.at(43221).human.turn, 0);
});

test('rocket arrival, greeting and shared rest remain synchronized on different screens', () => {
  for (const screen of screens) {
    const { at } = setup(screen);
    assert.equal(at(43213.99).dog, null);
    assert.equal(at(43212).human.action, 'wave');
    assert(at(43214.5).dog.jump > 7);
    const greeting = at(43218);
    assert.equal(greeting.human.action, 'pet');
    assert.equal(greeting.dog.action, 'sit');
    assert.equal(greeting.human.direction, 1);
    assert.equal(greeting.dog.direction, -1);
    assert.equal(at(86399).human.action, 'sit');
    assert.equal(at(86399).dog.action, 'sleep');
    assert(Math.abs(at(86399).human.x - at(0).human.x) < 1e-6);
  }
});

test('the shared route leaves room for both helmets, tools and the rocket throughout the afternoon', () => {
  for (const [l, r, scale] of screens) {
    const layout = campLayout(l, r, scale);
    const { at } = createScenes(layout, scale);
    const pairs = new Set();
    for (let t = 43214; t < 86400; t += 0.5) {
      const { human, dog } = at(t);
      pairs.add(human.action + '/' + dog.action);
      assert(dog.x - human.x >= 56.99 * scale);
      if (t > 43220) assert(layout.rocket - dog.x > 50 * scale);
      assert(Math.abs(human.velocity) <= 22 * scale + 1e-6);
      assert(Math.abs(dog.velocity) <= 43 * scale + 1e-6);
      assert(Number.isFinite(human.weight + dog.weight + human.travel + dog.travel));
    }
    for (const pair of ['look/dig', 'water/sit', 'inspect/hop', 'sit/sleep', 'carry-walk/carry'])
      assert(pairs.has(pair), pair);
  }
});

test('accelerated preview keeps walking speeds independent of the world clock', () => {
  for (const screen of screens) {
    const { overview } = setup(screen);
    let previous;
    for (let i = 0; i < 1800; i++) {
      const t = tourTime(i / 30);
      const frame = overview(worldAt(t).phase, t, 1 / 30, i === 0);
      if (i === 27 * 30) assert.equal(frame.human.action, 'wave');
      if (i === 33.5 * 30) {
        assert.equal(frame.human.action, 'pet');
        assert.equal(frame.dog.action, 'sit');
      }
      if (i === 48 * 30) assert.equal(frame.human.action, 'water');
      if (i === 57 * 30) assert.equal(frame.dog.action, 'sleep');
      if (previous) assert(Math.abs(frame.human.x - previous.human.x) <= (22 * screen[2]) / 30 + 0.001);
      if (frame.dog) assert(frame.dog.x - frame.human.x >= 55 * screen[2]);
      previous = frame;
    }
  }
});
