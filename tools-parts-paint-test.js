// The painter's parts (Session 98): a model's parts found from its shape (the part under the pointer, its smaller and bigger
// sizes, the parts like it, the whole model part by part), their smooth borders, the brush that stays inside a part, Fill's
// first triangle, a photo's hidden sides; then the Paint tab in the app: the same part on another detail and under other
// steps, old projects unchanged, hostile ones, the helper thread's stand-in, what a click would cost.
//   node tools-parts-paint-test.js index.html          (CORE=1 runs only the geometry part)
const fs = require("fs");
const file = process.argv[2] || "index.html";
let src = fs.readFileSync(file, "utf8");
if (/\.html?$/.test(file)) { const s = src.indexOf("(function (global) {"); src = src.slice(s, src.indexOf("</script>", s)); }
globalThis.earcut = require("earcut");
new Function(src)();
const C = globalThis.PRCore, F = require("./tools-paint-figure.js")(C);
let fails = 0;
const check = (ok, what, got) => { console.log(`${ok ? "  ok  " : "  FAIL"} ${what}${got !== undefined ? "  (" + got + ")" : ""}`); if (!ok) fails++; };
const pct = v => (100 * v).toFixed(1) + "%";
const kind = n => n.replace(/^(left|right) /, "");
function iouOf(T, cls, area, tris, p) { let I = 0, U = area; for (const t of tris) if (cls[t] === p) I += T.area[t]; else U += T.area[t]; return I / U; }
const figures = [[0.9, {}], [1.1, { seed: 2 }], [0.9, { seed: 3, soft: 2 }], [0.7, { seed: 4, soft: 0.5 }]].map(([step, o]) => {
  const f = F.figure(step, o), T = C.meshTopology(f.solid), cls = f.truth(T), R = C.meshParts(f.solid, T), area = new Float64Array(f.names.length), own = f.names.map(() => []);
  for (let t = 0; t < T.n; t++) { area[cls[t]] += T.area[t]; own[cls[t]].push(t); }
  return { f, T, cls, R, area, own };
});

console.log("the parts of a figure made in one piece");
{ let guess = 0, best = 0, right = 0, n = 0, sizes = 0; const rnd = C.seededRandom(5); let nested = true, grows = true;
  for (const { f, T, cls, R, area, own } of figures) for (let p = 0; p < f.names.length; p++) for (let i = 0; i < 5; i++) {
    const t = own[p][Math.floor(rnd() * own[p].length)], S = C.partStops(R, t), v = S.map(s => iouOf(T, cls, area[p], C.partTris(R, T, s.node), p));
    guess += v[C.partGuess(R, S)]; best += Math.max(...v); if (Math.max(...v) > 0.75) right++; n++; sizes += S.length;
    S.forEach((s, k) => { if (!C.partHas(R, s.node, t)) nested = false; if (k && !(s.area > S[k - 1].area)) grows = false; });
  }
  check(guess / n >= 0.72, "the part lit up first covers the one meant: arms, ears, hair, boots… on 4 figures", `${n} clicks, overlap ${(guess / n).toFixed(2)}`);
  check(best / n >= 0.83 && right / n >= 0.82, "and the right one is among the sizes − and + go through", `overlap ${(best / n).toFixed(2)}, offered for ${pct(right / n)} of the clicks, ${(sizes / n).toFixed(1)} sizes each`);
  check(nested && grows, "each size holds the triangle clicked, and each is bigger than the one before");
}
{ let hit = 0, wrong = 0, had = 0;
  for (const { f, T, cls, R, area, own } of figures) for (let p = 0; p < f.names.length; p++) {
    if (!/^left /.test(f.names[p])) continue; const other = f.names.indexOf(f.names[p].replace("left", "right"));
    const t = own[p].reduce((m, x) => T.area[x] > T.area[m] ? x : m, own[p][own[p].length >> 1]), S = C.partStops(R, t), v = S.map(s => iouOf(T, cls, area[p], C.partTris(R, T, s.node), p)), k = v.indexOf(Math.max(...v)); if (v[k] < 0.75) continue;
    had++; const tw = C.partTwins(R, T, S[k].node, 8); let ok = false; tw.forEach(q => { if (iouOf(T, cls, area[other], C.partTris(R, T, q.node), other) > 0.6) ok = true; else wrong++; }); if (ok) hit++;
  }
  check(hit / had >= 0.7 && wrong <= had * 0.15, "a left arm finds the right one, an ear the other ear, and hardly anything that isn't", `${hit} of ${had} found, ${wrong} wrong`);
}
{ let far = 0, tot = 0;
  for (const { T, R, own } of figures) for (const o of own) { let miss = 0; const S = C.partStops(R, o[o.length >> 1]), g = S[C.partGuess(R, S)], back = C.partNode(R, C.partSpot(R, T, g.node), g.area / R.total); tot++; if (back !== g.node) miss++; far += miss; }
  check(far === 0, "a part is found again from one spot on it and its share of the surface", `${tot - far} of ${tot}`);
}
{ for (const count of [2, 12, 40]) { const { T, R } = figures[0], sp = C.partSplit(R, T, count), seen = new Set(sp.id); let all = true; for (let t = 0; t < T.n; t++) if (!(sp.id[t] >= 0 && sp.id[t] < sp.parts.length)) all = false;
    check(all && sp.parts.length >= Math.min(count, 2) && sp.parts.length <= count + 12, `the whole model in about ${count} parts: every triangle in exactly one`, `${sp.parts.length} parts, ${seen.size} used`); }
  const { f, T, cls, R, area } = figures[0], sp = C.partSplit(R, T, 12), col = C.partColours(R, T, sp, [0, 1, 2, 3]);
  let same = 0, w = 0; const major = f.names.map((_, p) => { const c = new Float64Array(5); for (let t = 0; t < T.n; t++) if (cls[t] === p) c[col[sp.parts[sp.id[t]].group]] += T.area[t]; return c.indexOf(Math.max(...c)); });
  ["arm", "leg", "hand"].forEach(k => { w++; if (major[f.names.indexOf("left " + k)] === major[f.names.indexOf("right " + k)]) same++; });
  check(same === w, "matching parts get the same colour: arms, legs, hands", `${same} of ${w}`);
}

console.log("\na model that came with its own colours");
// the same figures in clothes, with a badge, a stripe and cheeks that are only colour, light from above and a picture's grain in it
const COLOURS = { base: [170, 120, 74], leg: [70, 62, 60], boot: [40, 34, 32], body: [52, 96, 170], belt: [40, 34, 32], arm: [52, 96, 170], hand: [232, 184, 150], neck: [232, 184, 150], head: [232, 184, 150], ear: [232, 184, 150], nose: [232, 184, 150], eye: [236, 236, 230], hair: [92, 52, 28] };
const coloured = ({ f, T, cls }, grain, plain) => {
  const names = f.names.slice(), mine = Int32Array.from(cls), id = n => { const i = names.indexOf(n); return i < 0 ? names.push(n) - 1 : i; }, rnd = C.seededRandom(5), rgb = new Uint8Array(3 * T.n);
  for (let t = 0; t < T.n; t++) {
    const x = T.cen[3 * t], y = T.cen[3 * t + 1], z = T.cen[3 * t + 2], nm = f.names[cls[t]]; let c = COLOURS[plain ? "hand" : kind(nm)];
    if (!plain && nm === "body" && z > 0 && Math.hypot(x - 4, y - 62) < 3) { c = [196, 40, 44]; mine[t] = id("badge"); }
    if (!plain && nm === "body" && y > 50 && y < 53) { c = [236, 236, 230]; mine[t] = id("stripe"); }
    if (!plain && nm === "head" && z > 0 && Math.hypot(Math.abs(x) - 6, y - 89) < 2) { c = [226, 120, 110]; mine[t] = id(x > 0 ? "right cheek" : "left cheek"); }
    const l = 0.78 + 0.22 * T.nrm[3 * t + 1], g = grain * (rnd() - 0.5); for (let k = 0; k < 3; k++) rgb[3 * t + k] = Math.max(0, Math.min(255, c[k] * l + g + 0.4 * grain * (rnd() - 0.5)));
  }
  const area = new Float64Array(names.length), own = names.map(() => []); for (let t = 0; t < T.n; t++) { area[mine[t]] += T.area[t]; own[mine[t]].push(t); }
  return { f, T, cls: mine, names, rgb, area, own };
};
{ const score = (q, R, from, to) => { let g = 0, b = 0, n = 0; const rnd = C.seededRandom(8); for (let p = from; p < to; p++) if (q.own[p].length >= 12) for (let i = 0; i < 3; i++) { const t = q.own[p][Math.floor(rnd() * q.own[p].length)], S = C.partStops(R, t), v = S.map(s => iouOf(q.T, q.cls, q.area[p], C.partTris(R, q.T, s.node), p)); g += v[C.partGuess(R, S)]; b += Math.max(...v); n++; } return [g, b, n]; };
  const sum = { shape: [0, 0, 0], both: [0, 0, 0], only0: [0, 0, 0], only1: [0, 0, 0], rough0: [0, 0, 0], rough1: [0, 0, 0] }, add = (k, v) => v.forEach((x, i) => { sum[k][i] += x; }), first = k => sum[k][0] / sum[k][2], any = k => sum[k][1] / sum[k][2], say = k => `${first(k).toFixed(2)}, at some size ${any(k).toFixed(2)}`;
  figures.forEach((q, i) => { const c = coloured(q, [0, 14, 22, 14][i]), R1 = C.meshParts(q.f.solid, q.T, c.rgb), m = q.f.names.length, bad = coloured(q, 74, true), R2 = C.meshParts(q.f.solid, q.T, bad.rgb);
    add("shape", score(c, q.R, 0, m)); add("both", score(c, R1, 0, m)); add("only0", score(c, q.R, m, c.names.length)); add("only1", score(c, R1, m, c.names.length)); add("rough0", score(bad, q.R, 0, m)); add("rough1", score(bad, R2, 0, m)); });
  check(first("only1") > 0.65 && any("only1") > 0.88 && any("only0") < 0.3, "a badge, a stripe and cheeks that are only painted on are found", `the first guess covers ${say("only1")}; by the shape alone ${say("only0")}`);
  check(first("both") > first("shape") && any("both") > any("shape"), "and arms, boots and hands are found better than by their shape alone", `${say("both")}; by the shape alone ${say("shape")}`);
  check(first("rough1") > first("rough0") - 0.03 && any("rough1") > any("rough0") - 0.03, "a rough texture that says nothing does no harm", `${say("rough1")}; by the shape alone ${say("rough0")}`); }
{ // a cream ball with a red patch, its colours at the corners: between them lies a line of pink triangles
  const N = 96, M = 48, pos = [], idx = [], col = [], at = (i, j) => j * N + i % N;
  for (let j = 0; j <= M; j++) for (let i = 0; i < N; i++) { const a = 2 * Math.PI * i / N, b = Math.PI * (j + 0.5) / (M + 1), x = 20 * Math.sin(b) * Math.cos(a), y = 20 * Math.sin(b) * Math.sin(a), z = 20 * Math.cos(b); pos.push(x, y, z); col.push(Math.hypot(x, z) < 8 && y < 0 ? [217, 38, 38] : [234.6, 224.4, 198.9]); }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) idx.push(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i, j), at(i + 1, j + 1), at(i + 1, j));
  const solid = { pos: Float32Array.from(pos), idx: Uint32Array.from(idx) }, T = C.meshTopology(solid), rgb = C.modelTriColours(solid, null, solid, { cc: idx.flatMap(v => col[v]), tex: [] }), calm = C.calmColours(T, rgb);
  const pal = C.modelPalette(T, rgb, 4), few = C.palApart(C.modelPalette(T, calm, 4)), share = (c, p) => { const l = C.modelColourLabels(T, c, p, 2), a = new Float64Array(p.length); for (let t = 0; t < T.n; t++) a[l[t]] += T.area[t] / T.total; return a; };
  const red = share(calm, few)[few.findIndex(c => c.rgb[1] < 100)], want = (1 - Math.sqrt(1 - 0.16)) / 2;
  check(pal.length === 4 && few.length === 2, "a cream ball with a red patch opens in two filaments, not four", `${pal.length} → ${few.length}`); check(Math.abs(red / want - 1) < 0.12, "and the patch keeps its size", `${pct(red)} of the ball, drawn as ${pct(want)}`);
  const near = [{ rgb: [1, 1, 1], keys: [[10, 0, 0]] }, { rgb: [2, 2, 2], keys: [[13, 0, 0]] }, { rgb: [3, 3, 3], keys: [[16, 0, 0]] }]; check(C.palApart(near).length === 1 && near[0].keys.length === 1 && C.palApart([near[0], { rgb: [9, 9, 9], keys: [[16, 0, 0]] }]).length === 2, "two you can tell apart stay two, and the list given is left as it was"); }
{ // small things: a mouth and two eyes on a face, on a sheet of half-millimetre triangles with colours at the corners; with and without a grainy texture
  const step = 0.5, W = 120, H = 80, rnd = C.seededRandom(11), make = (dots, noise) => { const pos = [], idx = [], col = [], at = (i, j) => j * (W + 1) + i;
    for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) { const x = i * step, z = j * step; let c = [242, 240, 230]; pos.push(x, 0, z); for (const [a, b, r, q] of dots) if (Math.hypot(x - a, z - b) < r) c = q; const g = noise * (rnd() - 0.5); col.push(c.map(v => Math.max(0, Math.min(255, v + g)))); }
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) idx.push(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j), at(i + 1, j + 1), at(i, j + 1));
    const s = { pos: Float32Array.from(pos), idx: Uint32Array.from(idx) }, T = C.meshTopology(s), rgb = C.calmColours(T, C.modelTriColours(s, null, s, { cc: idx.flatMap(v => col[v]), tex: [] })), pal = C.paletteDetails(T, rgb, C.palApart(C.modelPalette(T, rgb, 4)), 4), lab = C.modelColourLabels(T, rgb, pal, 2);
    return { pal, area: c => { const k = pal.findIndex(p => Math.hypot(...p.rgb.map((v, i) => v - c[i])) < 45); let a = 0; if (k >= 0) for (let t = 0; t < T.n; t++) if (lab[t] === k) a += T.area[t]; return a; } }; };
  const skin = [240, 190, 150], red = [194, 46, 31], black = [20, 20, 20], face = r => [[30, 20, 15, skin], [25, 24, r, black], [35, 24, r, black], [30, 14, 2, red]];
  for (const r of [1, 0.7]) { const f = make(face(r), 0), eyes = 2 * Math.PI * r * r; check(f.pal.length === 4 && Math.abs(f.area(red) / 12.6 - 1) < 0.3 && f.area(black) > 0.5 * eyes, `a face's mouth and its eyes, ${2 * r} mm across, keep their colours`, `mouth ${f.area(red).toFixed(1)} of 12.6 mm², eyes ${f.area(black).toFixed(1)} of ${eyes.toFixed(1)}`); }
  const g = make(face(1), 40); check(g.pal.length <= 5 && g.area(red) > 7, "on a grainy texture too", `${g.pal.length} colours, mouth ${g.area(red).toFixed(1)} mm²`);
  const plain = make([[30, 20, 15, skin]], 60); check(plain.pal.length === 2, "and grain alone takes no filament", `${plain.pal.length} colours`); }

console.log("\nsmooth borders between parts");
{ const { f, T, cls, R, area, own } = figures[0], p = f.names.indexOf("left arm"), S = C.partStops(R, own[p][own[p].length >> 1]), v1 = S.map(s => iouOf(T, cls, area[p], C.partTris(R, T, s.node), p)), g = S[v1.indexOf(Math.max(...v1))], lab = new Uint8Array(T.n); for (const t of C.partTris(R, T, g.node)) lab[t] = 1;
  const v = C.labelValues(f.solid, lab, 1), ed = C.meshEditor(f.solid), v0 = C.checkMesh(f.solid); ed.cutValues(v); const cut = ed.solid(), m = C.checkMesh(cut);
  check(m.open === v0.open && Math.abs(m.volume - v0.volume) < v0.volume * 1e-4, "an arm's border cut into the mesh leaves no gap and the same volume", `${pct(g.area / R.total)} of the surface, ${v0.tris} → ${m.tris} triangles, ${m.open} open edges`);
  check(m.tris > v0.tris && m.tris < v0.tris * 1.2, "and adds few triangles", pct(m.tris / v0.tris - 1));
}

console.log("\nthe brush inside a part, and Fill's first triangle");
{ const { f, T, cls, R, area, own } = figures[0]; let out = 0, inn = 0, freeOut = 0, freeAll = 0;
  for (const name of ["left arm", "left hand", "nose", "belt"]) { const p = f.names.indexOf(name), t = own[p][own[p].length >> 1], ce = [0, 1, 2].map(k => (f.solid.pos[f.solid.idx[3 * t] * 3 + k] + f.solid.pos[f.solid.idx[3 * t + 1] * 3 + k] + f.solid.pos[f.solid.idx[3 * t + 2] * 3 + k]) / 3);
    const S = C.partStops(R, t), v = S.map(s => iouOf(T, cls, area[p], C.partTris(R, T, s.node), p)), keep = new Uint8Array(T.n); for (const x of C.partTris(R, T, S[v.indexOf(Math.max(...v))].node)) keep[x] = 1;
    const grid = C.triangleGrid(T, 5), paint = k => { const q = new Uint8Array(T.n).fill(255); C.paintStroke(T, grid, q, [ce], 5, 1, null, 0, k); return q; }, a = paint(null), b = paint(keep);
    for (let x = 0; x < T.n; x++) { if (a[x] === 1) { freeAll++; if (!keep[x]) freeOut++; } if (b[x] === 1) { inn++; if (!keep[x]) out++; } } }
  check(inn > 20 && out === 0, "a 5 mm brush that stays inside paints nothing beside its part", `${inn} triangles, ${out} outside; without it ${freeOut} of ${freeAll} outside`);
  // a box from 0 to 20 mm, 10 mm high: clicks a hair from its edge, and right on it, told apart by the way the face looks
  const b = C.extrudePolysAt([{ outer: [[0, 0], [20, 0], [20, 20], [0, 20]], holes: [] }], 0, 10), TB = C.meshTopology(b); let good = 0, all = 0;
  for (const [p, n] of [[[19.999, 10, -10], [0, 1, 0]], [[20, 9.999, -10], [1, 0, 0]], [[20, 10, -10], [0, 1, 0]], [[20, 10, -10], [1, 0, 0]], [[20, 10, -20], [0, 0, -1]]]) {
    const t = C.nearestFace(b, TB, p, n, 2); all++; if (t >= 0 && [0, 1, 2].reduce((v, k) => v + TB.nrm[3 * t + k] * n[k], 0) > 0.99) good++; }
  check(good === all, "a click a hair from a box's edge fills the face that was clicked, not the one round the corner", `${good} of ${all}`);
}
console.log("\na photo's hidden sides, part by part");
{ const PF = require("./tools-photo-figure.js")(C), COL = { base: "base", leg: "white", boot: "boots", body: "shirt", belt: "hair", arm: "shirt", hand: "skin", neck: "skin", head: "skin", ear: "skin", nose: "skin", eye: "hair", hair: "hair" }, W = 600, H = 900, sum = { false: [0, 0], true: [0, 0] };
  for (const { f, T, cls, R } of figures.slice(0, 3)) {
    const tc = Int8Array.from(cls, c => PF.NAMES.indexOf(COL[kind(f.names[c])])), fit = { a: 1 / 125, tx: 0.5, ty: 0.93, rot: 0, mirror: false }, im = PF.render(f.solid, T, tc, "front", fit, W, H, 5), pal = C.photoPalette(im.rgba, im.mask, W, H, 6);
    const view = C.photoView(im.rgba, W, H, f.solid, "front", { ...fit, tx: 0.5 + 4 / W }, pal, im.mask, true), seen = new Uint8Array(T.n); for (const t of C.photoRaster(f.solid, "front", fit, W, H).id) if (t >= 0) seen[t] = 1;
    for (const parts of [false, true]) { const paint = new Uint8Array(T.n).fill(255); C.paintFromPhotos(f.solid, T, paint, [view], { slots: pal.map((_, i) => i), fill: true, speck: 1, parts: parts ? R : undefined });
      const map = pal.map((_, c) => { const a = new Float64Array(8); for (let t = 0; t < T.n; t++) if (paint[t] === c && seen[t]) a[tc[t]] += T.area[t]; return a.indexOf(Math.max(...a)); }), g = [0, 0], n = [0, 0];
      for (let t = 0; t < T.n; t++) { n[seen[t]] += T.area[t]; if (map[paint[t]] === tc[t]) g[seen[t]] += T.area[t]; } sum[parts][0] += g[0] / n[0] / 3; sum[parts][1] += g[1] / n[1] / 3; } }
  check(sum.true[0] > 0.9 && sum.true[0] > sum.false[0] + 0.03 && sum.true[1] > sum.false[1] - 0.005, "one photo of the front, a little off: the back comes out right more often, and what the photo shows stays as good", `the back ${pct(sum.false[0])} → ${pct(sum.true[0])}, the front ${pct(sum.false[1])} → ${pct(sum.true[1])}`); }
if (process.env.CORE) { console.log(fails ? `\n${fails} FAILED` : "\nall passed"); process.exit(fails ? 1 : 0); }

// ---------- the app ----------
const boot = require("./tools-test-env.js");
const env = boot(file), win = env.window, document = win.document, $$ = s => [...document.querySelectorAll(s)];
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function settle() { const MF = win.MakerForge, r0 = MF.rev; for (let i = 0; i < 40 && MF.rev === r0 && !MF.busy; i++) await sleep(30); for (let i = 0; i < 1200; i++) { if (!MF.busy) { await sleep(40); if (!MF.busy) return true; } await sleep(25); } return false; }
(async () => {
  await sleep(900);
  const MF = win.MakerForge, st = () => MF.state, P = MF.paint;
  const { f, T, cls, own } = figures[0];
  const stl = s => { const n = s.idx.length / 3, a = new ArrayBuffer(84 + 50 * n), d = new DataView(a); d.setUint32(80, n, true); let o = 84;   // as a file has it: z up
    for (let t = 0; t < n; t++) { o += 12; for (let k = 0; k < 3; k++) { const i = 3 * s.idx[3 * t + k]; d.setFloat32(o, s.pos[i], true); d.setFloat32(o + 4, -s.pos[i + 2], true); d.setFloat32(o + 8, s.pos[i + 1], true); o += 12; } o += 2; } return a; };
  const open = async () => { await P.importModel(new win.File([stl(f.solid)], "figure.stl")); await settle(); };
  await open(); $$("#tabs button").find(b => b.dataset.k === "paint").click(); await settle();
  const repaint = async ops => { st().paint.ops = ops; P.repaint(); await settle(); };
  // where the figure stands in the app, and the middle of a triangle of one of its parts there
  const lo = [1e9, 1e9, 1e9]; const s0 = MF.parts[0].solid; for (let i = 0; i < s0.pos.length; i++) lo[i % 3] = Math.min(lo[i % 3], s0.pos[i]); const l1 = [1e9, 1e9, 1e9]; for (let i = 0; i < f.solid.pos.length; i++) l1[i % 3] = Math.min(l1[i % 3], f.solid.pos[i]);
  const off = lo.map((v, k) => v - l1[k]);
  const spot = (name, share) => { const p = f.names.indexOf(name), t = own[p][own[p].length >> 1], q = [0, 1, 2].map(k => [0, 1, 2].map(j => f.solid.pos[3 * f.solid.idx[3 * t + k] + j])), c = [0, 1, 2].map(j => (q[0][j] + q[1][j] + q[2][j]) / 3 + off[j]), u = q[1].map((x, j) => x - q[0][j]), w = q[2].map((x, j) => x - q[0][j]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], L = Math.hypot(...n) || 1; return [...c, ...n.map(v => v / L), share, 0]; };
  const R = figures[0].R, bestShare = name => { const p = f.names.indexOf(name), t = own[p][own[p].length >> 1], S = C.partStops(R, t), v = S.map(s => iouOf(T, cls, figures[0].area[p], C.partTris(R, T, s.node), p)); return S[v.indexOf(Math.max(...v))].area / R.total; };
  const area = () => P.info.area;

  console.log("\nthe Part step in the app");
  const arm = { k: "part", at: [spot("left arm", bestShare("left arm"))], slot: 1 }, one = v => JSON.parse(JSON.stringify(v));
  await repaint([one(arm)]); const a0 = area()[1], want = figures[0].area[f.names.indexOf("left arm")];
  check(a0 > want * 0.8 && a0 < want * 1.2, "a painted arm is the arm", `${a0.toFixed(0)} of ${want.toFixed(0)} mm²`);
  { const m = MF.parts.map(p => C.checkMesh(p.solid)); check(m.every(x => x.open === 0), "the painted mesh is closed", m.map(x => x.tris + " triangles").join()); }
  for (const d of ["fine", "coarse"].filter(d => P.cleanPaint({ detail: d }).detail === d)) { st().paint.detail = d; await repaint([one(arm)]); check(Math.abs(area()[1] - a0) < a0 * 0.05, `the same arm at paint detail "${d}"`, `${area()[1].toFixed(0)} mm²`); }
  st().paint.detail = "normal";
  await repaint([{ k: "height", slots: [0, 2, 3], cuts: [30, 60] }, one(arm)]); check(Math.abs(area()[1] - a0) < a0 * 0.05, "the same arm over height bands", `${area()[1].toFixed(0)} mm²`);
  await repaint([one(arm), { k: "part", at: arm.at.map(a => a.slice()), slot: 255 }]); check(!(area()[1] > 0), "rubbing the part out takes it all away");
  await repaint([{ k: "parts", count: 12, slots: [0, 1, 2, 3], turn: 0 }]); const c0 = one(area());
  check(Object.keys(c0).length === 4, "Parts of the model uses every colour it was given", Object.entries(c0).map(([k, v]) => `${+k + 1}: ${v.toFixed(0)}`).join(", ") + " mm²");
  await repaint([{ k: "parts", count: 12, slots: [0, 1, 2, 3], turn: 1 }]); check(JSON.stringify(area()) !== JSON.stringify(c0), "moving the colours round changes them");
  await repaint([{ k: "parts", count: 40, slots: [0, 1, 2, 3], turn: 0 }]); check(JSON.stringify(area()) !== JSON.stringify(c0), "so does asking for more parts");

  console.log("\nwhat the last step cost, under the list");
  { const said = () => { const m = /About ([\d\s.,]+) colour changes?: .*?(?:\(the last step (added|saved) ([\d\s.,]+)\))?\.$/.exec((document.querySelector("#paintSummary") || { textContent: "" }).textContent.trim()), n = v => +String(v).replace(/\D/g, ""); return m ? { all: n(m[1]), d: m[2] ? (m[2] === "added" ? 1 : -1) * n(m[3]) : 0 } : {}; };
    const armOf = (slot, name) => ({ k: "part", at: [spot(name, bestShare(name))], slot }), A = armOf(1, "left arm"), B = armOf(2, "hair"), H = armOf(3, "right arm");
    await repaint([A]); const s1 = said(); await repaint([A, B]); const s2 = said(), real = MF.checks.layers.changes;
    check(s1.all > 0 && s2.all === real && s2.d === s2.all - s1.all && s2.d > 0, "it gives the print's own number, and what the step added", `${s1.all}, then ${s2.all}: ${s2.d} more`);
    await repaint([A, B, H]); await repaint([B, H]); const s3 = said(); check(s3.all > 0 && !s3.d, "after deleting an earlier step it doesn't guess", JSON.stringify(s3));
    await repaint([A]); check(said().all === s1.all, "back to one step: the same number as before", `${said().all}`);
    const c0 = st().model.scale; st().model.scale = (c0 || 1) * 1.3; MF.rebuild(false); await settle(); const big = said(); await repaint([A, B]); const s4 = said(); st().model.scale = c0; MF.rebuild(false); await settle();
    check(big.all > s1.all && s4.all > s2.all && s4.d === s4.all - big.all, "on a bigger model it compares with the same size, not the smaller one", `${big.all}, then ${s4.all}: ${s4.d} more`); }

  console.log("\nthe brush, and Fill");
  const hand = spot("left hand", bestShare("left hand")), r = 5, br = x => ({ k: "brush", slot: 1, r, pts: [hand.slice(0, 3)], n: hand.slice(3, 6), ...x });
  await repaint([br({})]); const free = area()[1]; await repaint([br({ in: [hand] })]); const inside = area()[1];
  check(inside > 0 && inside < free * 0.999, "a brush kept inside the hand paints less than one that isn't", `${inside.toFixed(0)} of ${free.toFixed(0)} mm²`);

  console.log("\nproject files");
  { const c = P.cleanPaint({ ops: [{ k: "part", at: [[1e9, "x", 0, 9, 9, 9, 1e9, -5]].concat(Array(9000).fill([0, 0, 0, 0, 1, 0, 0.1, 0])), slot: 99 }, { k: "parts", count: 1e9, slots: [0, 1, 99, "<img>"], turn: -1e9 }, { k: "parts", count: 5, slots: "<img>" }, { k: "part", at: "no", slot: 1 },
      { k: "brush", slot: 1, r: 3, pts: [[0, 0, 0]], in: Array(9000).fill([0, 0, 0, 0, 1, 0, 0.1, 0]) }] });
    const all = c.ops.reduce((n, o) => n + ((o.k === "part" ? o.at : o.in) || []).length, 0), bad = JSON.stringify(c).includes("<img") || c.ops.some(o => ((o.k === "part" ? o.at : o.in) || []).some(q => q.length !== 8 || !q.every(Number.isFinite)));
    check(all <= 4000 && !bad, "a hostile file's parts are limited, with proper numbers only", `${all} spots kept in ${c.ops.length} steps`);
    const ps = c.ops.find(o => o.k === "parts"); check(ps && ps.count === 60 && ps.slots.every(v => v >= 0 && v < MF.state.slots.length) && ps.turn >= 0 && c.ops.filter(o => o.k === "parts").length === 1, "the number of parts too", ps && JSON.stringify(ps));
    const t0 = Date.now(); st().paint = c; P.repaint(); await settle(); check(Date.now() - t0 < 15000 && MF.parts.length > 0, "and it still builds", `${Date.now() - t0} ms`); st().paint = P.cleanPaint({ on: true, detail: "normal", ops: [] }); }
  { const old = { ops: [{ k: "brush", slot: 1, r: 3, pts: [[0, 0, 0]] }, { k: "fill", slot: 2, p: [0, 0, 0], angle: 30 }, { k: "photo", slots: [0, 1] }] }, c = P.cleanPaint(one(old));
    check(!JSON.stringify(c).match(/"in"|"n":/) && c.ops[2].parts === false && c.ops.length === 3, "steps from an older project gain nothing: they paint as they did"); }

  console.log("\nthe helper thread");
  { const had = P.part.helperMin; P.part.helperMin = 1000; await open(); await repaint([one(arm)]); for (let i = 0; i < 200 && P.part.jobs; i++) await sleep(50); await settle();
    check(P.part.jobs === 0 && area()[1] > 0 && Math.abs(area()[1] - a0) < a0 * 0.05, "a big model's parts are found beside the page, and paint the same", `${(area()[1] || 0).toFixed(0)} mm²`); P.part.helperMin = had; }

  console.log("\nthe tools on the view");
  { const d = document.querySelector("#paintDock"); check(!d.hidden && ["part", "brush", "fill", "erase"].every(k => d.querySelector(`[data-d="t-${k}"]`)), "Part, Brush, Fill and Eraser are there on the Paint tab");
    d.querySelector('[data-d="t-part"]').click(); check(P.ui.tool === "part", "a click picks the tool"); d.querySelector('[data-d="t-brush"]').click(); const b = d.querySelector(".pd-inside"); check(!b.hidden, "Stay inside shows with the brush"); b.click(); check(P.ui.inside === true, "and switches on"); b.click();
    const r0 = P.ui.r; d.querySelector('[data-d="more"]').click(); check(P.ui.r > r0, "+ makes the brush bigger", `${r0} → ${P.ui.r} mm`);
    const key = (k, x) => document.body.dispatchEvent(new win.KeyboardEvent("keydown", Object.assign({ key: k, bubbles: true, cancelable: true }, x))), r1 = P.ui.r;
    key("[", { ctrlKey: true, altKey: true, modifierAltGraph: true }); check(P.ui.r < r1, "[ works with AltGr, as on a Swedish keyboard", `${r1} → ${P.ui.r} mm`); const r2 = P.ui.r; key("[", { ctrlKey: true }); check(P.ui.r === r2, "Ctrl and [ stays the browser's own"); key("p"); check(P.ui.tool === "part", "P picks the Part tool");
    $$("#tabs button").find(b => b.dataset.k === "make").click(); await sleep(50); check(d.hidden, "they leave with the Paint tab"); }
  console.log("\nin the app: a model with its own colours");
  { const q = coloured({ f: figures[1].f, T: figures[1].T, cls: figures[1].cls }, 10), I = q.f.solid.idx, V = q.f.solid.pos, badge = q.names.indexOf("badge");
    // an OBJ with a colour at each corner: the badge red, the rest as it is, or all of it green
    const obj = paint => { const col = new Float64Array(V.length), w = new Float64Array(V.length / 3); for (let t = 0; t < q.T.n; t++) for (let k = 0; k < 3; k++) { const v = I[3 * t + k]; w[v]++; for (let j = 0; j < 3; j++) col[3 * v + j] += paint(t)[j]; }
      const out = []; for (let v = 0; v < w.length; v++) out.push(`v ${V[3 * v]} ${V[3 * v + 1]} ${V[3 * v + 2]} ` + [0, 1, 2].map(j => (col[3 * v + j] / w[v] / 255).toFixed(4)).join(" ")); for (let t = 0; t < I.length; t += 3) out.push(`f ${I[t] + 1} ${I[t + 1] + 1} ${I[t + 2] + 1}`); return out.join("\n"); };
    const load = async text => { st().paint.ops = []; await P.importModel(new win.File([text], "figure.obj")); await settle(); await sleep(60); await settle(); }, tree = () => { const p = MF.parts[0], b = p.pc.base || p.pc; return { R: b.canon && b.canon.parts, T: b.canon && b.canon.topo, rgb: b.canon && b.canon.rgb, model: b.modelRgb }; };
    const ask = async () => { await repaint([{ k: "parts", count: 12, slots: [0, 1, 2, 3], turn: 0 }]); return tree(); };       // (any step that uses the parts)
    await load(obj(t => [q.rgb[3 * t], q.rgb[3 * t + 1], q.rgb[3 * t + 2]])); check(st().paint.ops.some(o => o.k === "model"), "it opens in its own colours"); const a = await ask(), red = (r, t) => r[3 * t] > 130 && r[3 * t + 1] < 80 && r[3 * t + 2] < 80;
    let t0 = -1, big = 0, c = [0, 0, 0], w = 0; for (let t = 0; t < a.T.n; t++) if (red(a.rgb, t)) { w += a.T.area[t]; for (let j = 0; j < 3; j++) c[j] += a.T.cen[3 * t + j] * a.T.area[t]; } c = c.map(v => v / w); let bd = 1e9; for (let t = 0; t < a.T.n; t++) { const d = Math.hypot(...[0, 1, 2].map(j => a.T.cen[3 * t + j] - c[j])); if (d < bd && red(a.rgb, t)) { bd = d; t0 = t; } }
    const S = C.partStops(a.R, t0), g = S[C.partGuess(a.R, S)], step = { k: "part", at: [[...[0, 1, 2].map(j => a.T.cen[3 * t0 + j]), ...[0, 1, 2].map(j => a.T.nrm[3 * t0 + j]), g.area / a.R.total, 0]], slot: 1 };
    await repaint([one(step)]); const got = area()[1]; check(Math.abs(got / q.area[badge] - 1) < 0.25, "a click on the badge paints the badge, though nothing in the shape shows it", `${got.toFixed(1)} mm² of ${q.area[badge].toFixed(1)}`);
    await repaint([br({ pts: [c], n: step.at[0].slice(3, 6), r: 6, in: one(step.at) })]); check(area()[1] > 0 && area()[1] < 1.3 * q.area[badge], "and a wide brush can stay inside it", `${area()[1].toFixed(1)} mm² with a 12 mm brush`);
    await repaint([one(step)]); const text = MF.projectPayload(true), open = async v => { const inp = document.querySelector("#projInput"); Object.defineProperty(inp, "files", { value: [new win.File([v], "p.json", { type: "application/json" })], configurable: true }); inp.dispatchEvent(new win.Event("change")); await sleep(500); await settle(); await sleep(60); await settle(); };
    await open(text); check(Math.abs(area()[1] - got) < 0.02 * got, "saved and opened again: the same badge", `${(area()[1] || 0).toFixed(1)} mm²`);
    { const had = P.part.helperMin; P.part.helperMin = 1000; const p = MF.parts[0], b = p.pc.base || p.pc; b.canon.parts = b.canon.masks = b.canon.nodes = b.cutAt = b.sharp = b.live = b.painted = null; p.paintSig = null; P.repaint(); await sleep(70); await settle(); for (let i = 0; i < 200 && P.part.jobs; i++) await sleep(50); await settle();
      check(P.part.jobs === 0 && Math.abs(area()[1] - got) < 0.02 * got, "found beside the page: the same badge", `${(area()[1] || 0).toFixed(1)} mm²`); P.part.helperMin = had; }
    // no filament for the lines in between; a step from an older project (it does not say rims) paints as it did
    { const m = P.cleanPaint({ on: true, ops: [{ k: "model", colours: 4, pal: [{ rgb: [230, 40, 40], keys: [[24, 66, 46]] }, { rgb: [235, 225, 200], keys: [[45, -1, 14]] }, { rgb: [228, 162, 145], keys: [[36, 22, 19]] }], slots: [0, 1, 2], use: "model", smooth: true }] }).ops[0], bad = P.cleanPaint({ on: true, ops: [{ ...m, rims: "<b>" }, { ...m, rims: false }] }).ops;
      check(!("rims" in m) && !("rims" in bad[0]) && bad[1].rims === false, "a step from an older project stays as it was, and nonsense is dropped"); }
    // the same shape in another colour: neither its parts nor its colours are the first one's
    await load(obj(() => [40, 160, 70])); const col = tree().model; let green = 0; for (let t = 0; col && t < col.length / 3; t++) if (Math.abs(col[3 * t] - 40) < 6 && Math.abs(col[3 * t + 1] - 160) < 6) green++; check(col && green === col.length / 3, "the same shape opened again in another colour has the new one", col && `${green} of ${col.length / 3} triangles`);
    await ask(); await repaint([one(step)]); check(!(Math.abs((area()[1] || 0) / q.area[badge] - 1) < 0.25), "and the badge that is not there any more is no part of it", `${(area()[1] || 0).toFixed(1)} mm²`); }

  const errs = env.errors || []; console.log("errors:", errs.length ? errs : "none"); if (errs.length) fails++;
  console.log(fails ? `\n${fails} FAILED` : "\nall passed"); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
