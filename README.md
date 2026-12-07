# welzl-smallest-enclosing-disk-lib

Computes the minimum-radius circle (disk) enclosing a set of 2D points using Welzl's randomized move-to-front algorithm.

## Usage

```js
import { smallestEnclosingDisk, Point } from 'welzl-smallest-enclosing-disk-lib';

const points = [
  new Point(-1, -1),
  new Point(1, -1),
  new Point(1, 1),
  new Point(-1, 1),
];

const disk = smallestEnclosingDisk(points);
console.log(disk.cx, disk.cy, disk.radius); // 0 0 1.4142135623730951
```

The package is ESM-only and has no dependencies.  It exports three names:

- `Point` — a class with `x` and `y` number fields.
- `Disk` — a class with `cx`, `cy`, `radius` number fields and a `contains(point)` method.
- `smallestEnclosingDisk(points, rand?)` — takes any iterable of `Point`s and returns a `Disk`.  The optional `rand` is a function returning a number in `[0, 1)` used to shuffle the input; it defaults to `Math.random`.

## Why this exists

The problem is small and well understood, but the straightforward O(n^3) or O(n^4) algorithms are easy to get subtly wrong at the boundary cases (collinear points, duplicate points, an empty input).  Welzl's algorithm is expected linear, and the only real price is that it needs a randomised order to hit that bound.  This library pays that price explicitly: it shuffles once up front and lets the caller inject the random source, so the same code is both fast in production and reproducible in tests.

## Edge cases

- An empty input returns the zero disk `(0, 0, 0)`.  There is no natural centre for the empty set, so this is a deliberate convention rather than a geometric answer.
- Duplicate points are accepted and do not change the result.
- Collinear points are handled: the disk through three collinear points is not defined, so the three-point case is only reached when the points are non-collinear.  The implementation checks for this implicitly through the incremental construction, and the tests cover the collinear case directly.
- The `contains` method compares with a small tolerance (`1e-9` scaled by the radius) so that points that should lie exactly on the boundary are not rejected by floating-point rounding.
