// A figure made in one piece (Session 98), the kind people paint: what an AI model maker or a scan gives, one closed skin
// where an arm grows out of a shoulder with no hard edge, with every part known. The painter's part finder and brush are
// measured on it (tools-parts-paint-test.js).   const F = require("./tools-paint-figure.js")(PRCore);
module.exports = C => {
  const cap = (a, b, r0, r1) => (x, y, z) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], t = Math.max(0, Math.min(1, ((x - a[0]) * ux + (y - a[1]) * uy + (z - a[2]) * uz) / (ux * ux + uy * uy + uz * uz)));
    return Math.hypot(x - a[0] - ux * t, y - a[1] - uy * t, z - a[2] - uz * t) - (r0 + ((r1 ?? r0) - r0) * t);
  };
  const egg = (c, r) => (x, y, z) => { const X = (x - c[0]) / r[0], Y = (y - c[1]) / r[1], Z = (z - c[2]) / r[2], k = Math.hypot(X, Y, Z), g = Math.hypot(X / r[0], Y / r[1], Z / r[2]); return g > 1e-9 ? k * (k - 1) / g : -Math.min(...r); };
  const disc = (r, y0, y1) => (x, y, z) => { const a = Math.hypot(x, z) - r, b = Math.abs(y - (y0 + y1) / 2) - (y1 - y0) / 2; return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)); };
  const ring = (c, R, r, sz) => (x, y, z) => Math.hypot(Math.hypot(x - c[0], (z - c[2]) / sz) - R, y - c[1]) - r;
  const smin = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k / 4; };
  // the figure itself. soft: how softly its parts grow into each other (1: a fold of a millimetre or so); seed: another
  // pose and build (0: the plain one). Stands on y = 0, faces +z, about 105 mm tall
  function person(o) {
    const soft = (o && o.soft) || 1, seed = (o && o.seed) || 0, rnd = seed ? C.seededRandom(seed) : () => 0.5, v = (a, b) => a + (b - a) * rnd();
    const fat = v(0.85, 1.15), hip = v(4.6, 6.4), step = v(-4, 4), armL = [v(-22, -14), v(43, 49), v(-3, 8)], armR = [v(14, 22), v(43, 49), v(-3, 8)], big = v(0.85, 1.15), leg = v(0.85, 1.15);
    const hand = p => [p[0] + Math.sign(p[0]) * 0.8, p[1] - 4.5, p[2] + 0.5];
    // [name, its shape, how softly it grows out of the rest (mm)]
    const PARTS = [
      ["base", disc(21, 0, 4), 0.6],
      ["left leg", cap([-hip - 0.5, 8, step], [-5.5, 40, 0], 3.4 * leg, 4.6 * leg), 1.2], ["right leg", cap([hip + 0.5, 8, -step], [5.5, 40, 0], 3.4 * leg, 4.6 * leg), 1.2],
      ["left boot", egg([-hip - 1, 6.5, step + 2], [4.6, 4.8, 7]), 0.8], ["right boot", egg([hip + 1, 6.5, 2 - step], [4.6, 4.8, 7]), 0.8],
      ["body", egg([0, 57, 0], [11.5 * fat, 19, 7.6 * fat]), 1.4],
      ["belt", ring([0, 46, 0], 10.4 * fat, 1.5, 0.68), 0.5],
      ["left arm", cap([-12.5 * fat, 68, 0], armL, 3.7, 2.9), 1.2], ["right arm", cap([12.5 * fat, 68, 0], armR, 3.7, 2.9), 1.2],
      ["left hand", egg(hand(armL), [3.6, 4.4, 3.8]), 0.7], ["right hand", egg(hand(armR), [3.6, 4.4, 3.8]), 0.7],
      ["neck", cap([0, 72, 0], [0, 82, 0], 3.8), 1.0],
      ["head", egg([0, 93, 0], [10 * big, 11, 10 * big]), 1.0],
      ["left ear", egg([-10.6 * big, 92, 0], [1.9, 3.2, 2.6]), 0.5], ["right ear", egg([10.6 * big, 92, 0], [1.9, 3.2, 2.6]), 0.5],
      ["nose", egg([0, 90, 10.2 * big], [1.7, 1.9, 2.2]), 0.5],
      ["left eye", egg([-3.9, 94.5, 8.9 * big], [1.7, 1.9, 1.1]), 0.3], ["right eye", egg([3.9, 94.5, 8.9 * big], [1.7, 1.9, 1.1]), 0.3],
      ["hair", (x, y, z) => Math.max(egg([0, 93.6, -0.6], [11.3 * big, 12.2, 11.3 * big])(x, y, z), Math.min(100.5 - y, z + 3.4)), 0.4],
    ];
    const field = (x, y, z) => { let d = 1e9; for (const [, f, k] of PARTS) d = smin(d, f(x, y, z), k * soft); return d; };
    // which part a point of the skin belongs to: the one whose own shape it is nearest
    const partAt = (x, y, z) => { let b = 0, bd = Infinity; for (let i = 0; i < PARTS.length; i++) { const d = PARTS[i][1](x, y, z); if (d < bd) { bd = d; b = i; } } return b; };
    return { field, partAt, names: PARTS.map(p => p[0]) };
  }
  // the skin of a field as a closed mesh (surface nets): one corner per crossed cell, at the middle of its crossings
  function skin(f, lo, hi, h) {
    const N = [0, 1, 2].map(k => Math.ceil((hi[k] - lo[k]) / h) + 1), [nx, ny, nz] = N, at = (i, j, k) => (k * ny + j) * nx + i;
    const V = new Float32Array(nx * ny * nz); for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[at(i, j, k)] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
    const id = new Int32Array(nx * ny * nz).fill(-1), P = [], T = [];
    for (let k = 0; k + 1 < nz; k++) for (let j = 0; j + 1 < ny; j++) for (let i = 0; i + 1 < nx; i++) {
      let x = 0, y = 0, z = 0, n = 0;
      const edge = (a, b, c, d, e, g) => { const u = V[at(i + a, j + b, k + c)], v = V[at(i + d, j + e, k + g)]; if ((u < 0) === (v < 0)) return; const t = u / (u - v); x += a + (d - a) * t; y += b + (e - b) * t; z += c + (g - c) * t; n++; };
      for (const [p, q] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { edge(0, p, q, 1, p, q); edge(p, 0, q, p, 1, q); edge(p, q, 0, p, q, 1); }
      if (n) { id[at(i, j, k)] = P.length / 3; P.push(lo[0] + (i + x / n) * h, lo[1] + (j + y / n) * h, lo[2] + (k + z / n) * h); }
    }
    const quad = (a, b, c, d, flip) => { if (flip) T.push(a, c, b, a, d, c); else T.push(a, b, c, a, c, d); };
    for (let k = 1; k + 1 < nz; k++) for (let j = 1; j + 1 < ny; j++) for (let i = 1; i + 1 < nx; i++) {
      const s = V[at(i, j, k)] < 0;
      if (s !== V[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !s);
      if (s !== V[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !s);
      if (s !== V[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !s);
    }
    return { pos: Float32Array.from(P), idx: Uint32Array.from(T) };
  }
  // the figure's skin, triangles about `step` mm across, with each triangle's true part
  function figure(step, o) {
    const p = person(o), solid = skin(p.field, [-28, -3, -26], [28, 110, 26], step || 1);
    return { solid, names: p.names, partAt: p.partAt, truth: topo => { const t = new Int8Array(topo.n); for (let i = 0; i < topo.n; i++) t[i] = p.partAt(topo.cen[3 * i], topo.cen[3 * i + 1], topo.cen[3 * i + 2]); return t; } };
  }
  return { figure, person, skin };
};
