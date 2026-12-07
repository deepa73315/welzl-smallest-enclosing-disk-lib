/**
 * Smallest enclosing disk (minimum enclosing circle) for a set of 2D points.
 *
 * The implementation follows Welzl's algorithm with the move-to-front
 * randomization described by Welzl (1991).  The points are shuffled once and
 * then processed incrementally; whenever a point lies outside the current disk
 * the disk is recomputed with that point forced onto the boundary.  The
 * randomization keeps the expected running time linear.
 *
 * All geometry is done with plain JavaScript numbers.  No third-party
 * dependency is used.
 */

/**
 * A 2D point.  Kept as a tiny class (rather than a plain object) so that the
 * exported type is unambiguous and callers can use `instanceof` if they wish.
 */
export class Point {
  /**
   * @param {number} x
   * @param {number} y
   */
  constructor(x, y) {
    this.x = x;
    this.y = y;
  }
}

/**
 * A disk described by its centre and radius.
 */
export class Disk {
  /**
   * @param {number} cx centre x coordinate
   * @param {number} cy centre y coordinate
   * @param {number} radius non-negative radius
   */
  constructor(cx, cy, radius) {
    this.cx = cx;
    this.cy = cy;
    this.radius = radius;
  }

  /**
   * Whether the given point lies inside (or on the boundary of) the disk.
   * The comparison uses a small relative tolerance so that points that should
   * be on the boundary are not rejected because of floating-point rounding.
   *
   * @param {Point} p
   * @returns {boolean}
   */
  contains(p) {
    const dx = p.x - this.cx;
    const dy = p.y - this.cy;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const tol = 1e-9 * Math.max(1, this.radius);
    return dist <= this.radius + tol;
  }
}

/**
 * Return the disk that has `a` and `b` on its boundary and no other point
 * forced onto it.  This is the smallest disk through two points.
 *
 * @param {Point} a
 * @param {Point} b
 * @returns {Disk}
 */
function diskFromTwo(a, b) {
  const cx = (a.x + b.x) / 2;
  const cy = (a.y + b.y) / 2;
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const radius = Math.sqrt(dx * dx + dy * dy) / 2;
  return new Disk(cx, cy, radius);
}

/**
 * Return the disk through three points.  The three points are assumed to be
 * non-collinear; the caller is responsible for that check.  This is the
 * circumscribed circle of the triangle formed by the points.
 *
 * @param {Point} a
 * @param {Point} b
 * @param {Point} c
 * @returns {Disk}
 */
function diskFromThree(a, b, c) {
  const ax = a.x;
  const ay = a.y;
  const bx = b.x;
  const by = b.y;
  const cx = c.x;
  const cy = c.y;

  const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
  // The caller guarantees non-collinearity, so `d` is non-zero.  Guarding
  // against a zero denominator here would hide a programming error.
  const ux =
    ((ax * ax + ay * ay) * (by - cy) +
      (bx * bx + by * by) * (cy - ay) +
      (cx * cx + cy * cy) * (ay - by)) /
    d;
  const uy =
    ((ax * ax + ay * ay) * (cx - bx) +
      (bx * bx + by * by) * (ax - cx) +
      (cx * cx + cy * cy) * (bx - ax)) /
    d;

  const dx = ux - ax;
  const dy = uy - ay;
  return new Disk(ux, uy, Math.sqrt(dx * dx + dy * dy));
}

/**
 * Whether three points are collinear within a tolerance.
 *
 * @param {Point} a
 * @param {Point} b
 * @param {Point} c
 * @returns {boolean}
 */
function collinear(a, b, c) {
  const cross = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  const scale =
    Math.max(
      1,
      Math.abs(b.x - a.x),
      Math.abs(b.y - a.y),
      Math.abs(c.x - a.x),
      Math.abs(c.y - a.y),
    ) ** 2;
  return Math.abs(cross) <= 1e-12 * scale;
}

/**
 * Compute the smallest enclosing disk of `points` with the constraint that
 * every point in `boundary` lies on the boundary of the result.
 *
 * `boundary` has size 0, 1, 2 or 3.  The function is recursive and follows
 * the standard Welzl formulation.  It expects `points` to already be shuffled
 * once by the caller; the move-to-front trick is applied inside the loops.
 *
 * @param {Point[]} points
 * @param {Point[]} boundary
 * @returns {Disk}
 */
function welzl(points, boundary) {
  if (points.length === 0 || boundary.length === 3) {
    return trivialDisk(boundary);
  }

  // Move-to-front: take the last point, process the rest, and if the last
  // point is outside the resulting disk, put it on the boundary and recurse.
  const p = points[points.length - 1];
  const rest = points.slice(0, -1);

  const d = welzl(rest, boundary);
  if (d.contains(p)) {
    return d;
  }
  return welzl(rest, boundary.concat(p));
}

/**
 * The disk determined by the boundary points alone.
 *
 * @param {Point[]} boundary
 * @returns {Disk}
 */
function trivialDisk(boundary) {
  switch (boundary.length) {
    case 0:
      return new Disk(0, 0, 0);
    case 1:
      return new Disk(boundary[0].x, boundary[0].y, 0);
    case 2:
      return diskFromTwo(boundary[0], boundary[1]);
    case 3:
      return diskFromThree(boundary[0], boundary[1], boundary[2]);
    default:
      // Unreachable: the algorithm never asks for more than three boundary
      // points.
      throw new Error('unreachable boundary size');
  }
}

/**
 * In-place Fisher-Yates shuffle driven by a caller-supplied random function.
 * The random function is injected so tests can be deterministic.
 *
 * @param {Point[]} arr
 * @param {() => number} rand returns a number in [0, 1)
 */
function shuffle(arr, rand) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
}

/**
 * Compute the minimum-radius circle enclosing all given points.
 *
 * The algorithm is Welzl's randomized incremental construction.  It expects
 * distinct points; duplicate points are harmless (they simply do not change
 * the disk) but are not treated specially.
 *
 * If `rand` is omitted, `Math.random` is used.  Supplying a deterministic
 * `rand` makes the result reproducible, which is what the test suite does.
 *
 * @param {Iterable<Point>} points
 * @param {() => number} [rand]
 * @returns {Disk}
 */
export function smallestEnclosingDisk(points, rand = Math.random) {
  const arr = Array.from(points);
  if (arr.length === 0) {
    // An empty set has no natural centre; returning the zero disk is the
    // simplest convention and keeps the return type uniform.
    return new Disk(0, 0, 0);
  }
  shuffle(arr, rand);
  return welzl(arr, []);
}
