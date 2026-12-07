import { test } from 'node:test';
import assert from 'node:assert/strict';
import { smallestEnclosingDisk, Disk, Point } from '../src/index.js';

const EPS = 1e-9;

/** Deterministic pseudo-random generator for reproducible shuffles. */
function lcg(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

function approx(actual, expected, eps = EPS) {
  assert.ok(
    Math.abs(actual - expected) < eps,
    `expected ${actual} to be within ${eps} of ${expected}`,
  );
}

function checkDisk(disk, points) {
  assert.ok(disk instanceof Disk);
  assert.ok(disk.radius >= 0);
  for (const p of points) {
    assert.ok(disk.contains(p), `disk does not contain (${p.x}, ${p.y})`);
  }
}

test('empty set returns the zero disk', () => {
  const d = smallestEnclosingDisk([], lcg(1));
  assert.equal(d.cx, 0);
  assert.equal(d.cy, 0);
  assert.equal(d.radius, 0);
});

test('single point returns a degenerate disk at that point', () => {
  const p = new Point(3, -4);
  const d = smallestEnclosingDisk([p], lcg(2));
  approx(d.cx, 3);
  approx(d.cy, -4);
  approx(d.radius, 0);
  assert.ok(d.contains(p));
});

test('two distinct points get the midpoint and half the distance', () => {
  const a = new Point(0, 0);
  const b = new Point(4, 0);
  const d = smallestEnclosingDisk([a, b], lcg(3));
  approx(d.cx, 2);
  approx(d.cy, 0);
  approx(d.radius, 2);
  checkDisk(d, [a, b]);
});

test('duplicate points do not change the result', () => {
  const a = new Point(1, 1);
  const b = new Point(1, 1);
  const c = new Point(5, 1);
  const d = smallestEnclosingDisk([a, b, c], lcg(4));
  approx(d.cx, 3);
  approx(d.cy, 1);
  approx(d.radius, 2);
  checkDisk(d, [a, b, c]);
});

test('three collinear points reduce to the two extremes', () => {
  const a = new Point(-1, 0);
  const b = new Point(0, 0);
  const c = new Point(1, 0);
  const d = smallestEnclosingDisk([a, b, c], lcg(5));
  approx(d.cx, 0);
  approx(d.cy, 0);
  approx(d.radius, 1);
  checkDisk(d, [a, b, c]);
});

test('three points forming a right triangle use the circumcircle', () => {
  const a = new Point(0, 0);
  const b = new Point(4, 0);
  const c = new Point(0, 3);
  const d = smallestEnclosingDisk([a, b, c], lcg(6));
  // Right triangle: circumcentre is the midpoint of the hypotenuse.
  approx(d.cx, 2);
  approx(d.cy, 1.5);
  approx(d.radius, 2.5);
  checkDisk(d, [a, b, c]);
});

test('square of side 2 has the square centre and radius sqrt(2)', () => {
  const pts = [
    new Point(-1, -1),
    new Point(1, -1),
    new Point(1, 1),
    new Point(-1, 1),
  ];
  const d = smallestEnclosingDisk(pts, lcg(7));
  approx(d.cx, 0);
  approx(d.cy, 0);
  approx(d.radius, Math.SQRT2);
  checkDisk(d, pts);
});

test('interior points do not enlarge the disk', () => {
  const pts = [
    new Point(-5, 0),
    new Point(5, 0),
    new Point(0, 3),
    new Point(0, 0),
    new Point(2, 2),
  ];
  const d = smallestEnclosingDisk(pts, lcg(8));
  // The two extreme points on the x-axis determine the disk.
  approx(d.cx, 0);
  approx(d.cy, 0);
  approx(d.radius, 5);
  checkDisk(d, pts);
});

test('many points on a circle return that circle', () => {
  const pts = [];
  const r = 10;
  for (let i = 0; i < 16; i++) {
    const t = (2 * Math.PI * i) / 16;
    pts.push(new Point(r * Math.cos(t), r * Math.sin(t)));
  }
  const d = smallestEnclosingDisk(pts, lcg(9));
  approx(d.cx, 0, 1e-6);
  approx(d.cy, 0, 1e-6);
  approx(d.radius, r, 1e-6);
  checkDisk(d, pts);
});

test('result is reproducible for a fixed seed', () => {
  const pts = [];
  for (let i = 0; i < 30; i++) {
    pts.push(new Point((i * 37) % 101, (i * 53) % 89));
  }
  const a = smallestEnclosingDisk(pts, lcg(42));
  const b = smallestEnclosingDisk(pts, lcg(42));
  assert.equal(a.cx, b.cx);
  assert.equal(a.cy, b.cy);
  assert.equal(a.radius, b.radius);
  checkDisk(a, pts);
});

test('result is independent of input order', () => {
  const base = [
    new Point(-3, -2),
    new Point(4, 1),
    new Point(2, 5),
    new Point(-1, 4),
    new Point(0, -4),
  ];
  const reversed = base.slice().reverse();
  const a = smallestEnclosingDisk(base, lcg(11));
  const b = smallestEnclosingDisk(reversed, lcg(11));
  approx(a.cx, b.cx, 1e-6);
  approx(a.cy, b.cy, 1e-6);
  approx(a.radius, b.radius, 1e-6);
});

test('accepts any iterable of points', () => {
  const set = new Set([new Point(0, 0), new Point(2, 0), new Point(0, 2)]);
  const d = smallestEnclosingDisk(set, lcg(12));
  approx(d.cx, 1);
  approx(d.cy, 1);
  approx(d.radius, Math.SQRT2);
  for (const p of set) assert.ok(d.contains(p));
});

test('contains uses a tolerance so boundary points are accepted', () => {
  const d = new Disk(0, 0, 1);
  assert.ok(d.contains(new Point(1, 0)));
  assert.ok(d.contains(new Point(0, 1)));
  assert.ok(!d.contains(new Point(1.1, 0)));
});
