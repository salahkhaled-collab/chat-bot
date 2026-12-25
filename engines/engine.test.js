// Run: node --test engines/
import test from 'node:test';
import assert from 'node:assert/strict';
import { ENGINES, R, L, LIFT, CAM_BASE, EX_PEAK, IN_PEAK, fireAt, pinAngle, cycle, stroke, slider, lift, camOutline, mod } from './engine.js';

const near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-9, `${m}: ${a} != ${b}`);
const pins = (k) => ENGINES[k].bank.map((_, i) => Math.round(pinAngle(ENGINES[k], i)));

test('every cylinder fires once per cycle, at the top of its bore', () => {
  for (const e of Object.values(ENGINES)) {
    assert.deepEqual([...e.order].sort((a, b) => a - b), e.bank.map((_, i) => i + 1));
    e.bank.forEach((b, i) => {
      near(mod(pinAngle(e, i) + fireAt(e, i) - b, 360), 0, e.name);
      assert.equal(stroke(cycle(e, i, fireAt(e, i))), 0);
    });
  }
  near(slider(0).y, L + R, 'top');
  near(slider(180).y, L - R, 'bottom');
});

test('crank layouts match the real engines', () => {
  assert.deepEqual(pins('i4'), [0, 180, 180, 0]); // flat plane
  assert.deepEqual(pins('v8'), [45, 45, 135, 135, 315, 315, 225, 225]); // cross-plane, shared pins
  assert.deepEqual(pins('v6'), [330, 270, 90, 30, 210, 150]); // 60 degree split pins
  assert.deepEqual(pins('boxer'), [90, 270, 270, 90]); // facing pistons move together
});

test('rod length never changes', () => {
  for (let c = 0; c < 720; c += 7) {
    const s = slider(c);
    near(Math.hypot(s.y - s.pinY, s.pinZ), L, 'rod');
  }
});

test('valves are shut for power and compression, open for their own stroke', () => {
  for (const c of [0, 45, 90, 620, 719]) { near(lift(c, EX_PEAK), 0, 'ex'); near(lift(c, IN_PEAK), 0, 'in'); }
  near(lift(EX_PEAK, EX_PEAK), LIFT, 'ex peak');
  near(lift(IN_PEAK, IN_PEAK), LIFT, 'in peak');
});

test('cam outline drives a flat follower by exactly the valve lift', () => {
  const pts = camOutline(1440);
  for (let c = 300; c < 640; c += 20) {
    const a = ((c - IN_PEAK) / 2) * (Math.PI / 180);
    const reach = Math.max(...pts.map(([x, y]) => y * Math.cos(a) + x * Math.sin(a)));
    assert.ok(Math.abs(reach - CAM_BASE - lift(c, IN_PEAK)) < 1e-4, `cycle ${c}`);
  }
});
