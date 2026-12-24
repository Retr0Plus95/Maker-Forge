// Painting objects whose parts print apart (the lamp, the bird house, the extractor) as they stand put together (Session 100):
// where each part goes; paint kept with its part and not with its spot on the plates; copies painted alike; mirrored and repeated
// strokes round the object; a box or lasso that takes only what is seen; only the parts painted on cut small; the meshes the same
// as before with the faster edge table; saving, old projects, hostile ones and the files.
//   node tools-together-test.js index.html          (CORE=1 runs only the geometry part)
const fs = require("fs");
const file = process.argv[2] || "index.html";
let src = fs.readFileSync(file, "utf8");
if (/\.html?$/.test(file)) { const s = src.indexOf("(function (global) {"); src = src.slice(s, src.indexOf("</script>", s)); }
globalThis.earcut = require("earcut");
new Function(src)();
const C = globalThis.PRCore;
let fails = 0;
const check = (ok, what, got) => { console.log(`${ok ? "  ok  " : "  FAIL"} ${what}${got !== undefined ? "  (" + got + ")" : ""}`); if (!ok) fails++; };
const put = (P, p, i) => [0, 1, 2].map(r => P.m[3 * r] * p[i] + P.m[3 * r + 1] * p[i + 1] + P.m[3 * r + 2] * p[i + 2] + P.t[r]);

console.log("where each printed part goes");
{ const sets = { flower: [{}, { petals: 8 }, { power: "18650" }, { servo: "DS3218" }], bird: [{}, { solar: "none" }, { keyholes: "two" }], fume: [{}, { fans: 1 }, { fan: "80", board: 0 }] };
  for (const k in sets) { let worst = 0, n = 0, missing = 0, det = 0;
    for (const raw of sets[k]) { const L = C[k].make(raw), by = Object.fromEntries(L.printed.map(q => [q.key, q]));
      for (const t of k === "flower" ? [0, 0.4, 1] : [0]) { const parts = L.assembly(t).parts, seen = new Set();
        for (const q of parts) { if (!q.place) { if (q.role !== "bought") missing++; continue; } seen.add(q.key + q.n); const m = q.place.m, a = by[q.key].solid.pos, b = q.solid.pos; n++;
          det = Math.max(det, Math.abs(m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6]) - 1));
          for (let i = 0; i < a.length; i += 3) put(q.place, a, i).forEach((v, r) => { worst = Math.max(worst, Math.abs(v - b[i + r])); }); }
        if (seen.size !== L.printed.reduce((s, q) => s + (q.count || 1), 0)) missing++; } }
    check(!missing && worst < 1e-3 && det < 1e-6, `${k}: every printed part has its place, turned and never mirrored`, `${n} parts, ${worst.toExponential(1)} mm off at most`); } }

console.log("\nthe edge table that cuts models small");
{ const rnd = C.seededRandom(3), A = new Map(), B = new C.EdgeMap(10); let same = true;
  for (let i = 0; i < 200000 && same; i++) { const k = Math.floor(rnd() * 300) * 67108864 + Math.floor(rnd() * 300) + 1, r = rnd();
    if (r < 0.5) { const v = Math.floor(rnd() * 1e12) - 1; A.set(k, v); B.set(k, v); } else if (r < 0.8) same = A.delete(k) === B.delete(k); else same = A.get(k) === B.get(k) && A.has(k) === B.has(k); }
  const ka = [...A.keys()], kb = B.keys(); check(same && A.size === B.size && ka.length === kb.length && ka.every((k, i) => k === kb[i]), "keeps what a Map keeps, in the same order, through 200,000 changes", `${B.size} keys`); }

console.log("\na box round part of the screen takes what is seen");
{ // an open box standing up, looked at from the front and above: the floor behind its front wall faces the camera and is hidden by the wall
  const w = 100, wall = C.extrudePolysAt([{ outer: [[0, 0], [w, 0], [w, w], [0, w]], holes: [[[3, 3], [3, w - 3], [w - 3, w - 3], [w - 3, 3]]] }], 0, 60), floor = C.extrudePolysAt([{ outer: [[1, 1], [w - 1, 1], [w - 1, w - 1], [1, w - 1]], holes: [] }], 0, 3);
  const ref = s => { const e = C.meshEditor(s); e.refine(4, 1e5); return e.solid(); }, box = ref(C.mergeSolids([wall, floor])), b = C.solidBounds(box);
  // a camera 600 mm away, a little above, near 0.5 and far 4000 as the app's
  const eye = [(b.mn[0] + b.mx[0]) / 2, 160, b.mx[2] + 600], at = [eye[0], 20, (b.mn[2] + b.mx[2]) / 2], n3 = v => { const l = Math.hypot(...v); return v.map(x => x / l); }, X = (a, c) => [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]], dot = (a, c) => a[0] * c[0] + a[1] * c[1] + a[2] * c[2];
  const z = n3(eye.map((v, k) => v - at[k])), x = n3(X([0, 1, 0], z)), y = X(z, x), f = 1 / Math.tan(20 * Math.PI / 180), nr = 0.5, fr = 4000, V = [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1];
  const Pm = [f, 0, 0, 0, 0, f, 0, 0, 0, 0, (fr + nr) / (nr - fr), -1, 0, 0, 2 * fr * nr / (nr - fr), 0], mul = (a, c) => { const o = Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[4 * j + i] += a[4 * k + i] * c[4 * j + k]; return o; }, M = mul(Pm, V);
  const scr = p => { const w = M[3] * p[0] + M[7] * p[1] + M[11] * p[2] + M[15]; return [(M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12]) / w, (M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13]) / w]; };
  const [ax, ay] = scr([b.mn[0] + 20, 8, b.mx[2]]), [bx, by] = scr([b.mx[0] - 20, 40, b.mx[2]]), poly = [[ax, ay], [bx, ay], [bx, by], [ax, by]], T = C.meshTopology(box), tris = C.areaTris(box, M, poly, false);
  let front = 0, hidden = 0; for (const t of tris) if (T.nrm[3 * t + 2] > 0.9 && T.cen[3 * t + 2] > b.mx[2] - 1) front += T.area[t]; else hidden += T.area[t];
  check(front > 1500 && hidden < 0.02 * front, "the wall, and not the floor and the far wall behind it", `${front.toFixed(0)} mm² of wall, ${hidden.toFixed(1)} mm² behind it`);
  // a second part in front of it: a board over its left half
  const board = C.transformSolid(C.extrudePolysAt([{ outer: [[-10, 0], [50, 0], [50, 2], [-10, 2]], holes: [] }], -5, 70), 1, b.mn[0], 0, b.mx[2] + 12), half = C.areaTris(box, M, poly, false, [{ solid: board, m: M }]); let left = 0, right = 0;
  for (const t of half) if (T.cen[3 * t] < b.mn[0] + 46) left += T.area[t]; else right += T.area[t];
  check(right > 0.35 * front && left < 0.02 * front, "with another part in front of its left half, only the right half", `${left.toFixed(0)} and ${right.toFixed(0)} mm²`); }
if (process.env.CORE) { console.log(fails ? `\n${fails} FAILED` : "\nall passed"); process.exit(fails ? 1 : 0); }

// ---------- the app ----------
const boot = require("./tools-test-env.js");
const env = boot(file), win = env.window, document = win.document, $$ = s => [...document.querySelectorAll(s)];
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function settle() { const MF = win.MakerForge, r0 = MF.rev; for (let i = 0; i < 40 && MF.rev === r0 && !MF.busy; i++) await sleep(30); for (let i = 0; i < 1200; i++) { if (!MF.busy) { await sleep(40); if (!MF.busy) return true; } await sleep(25); } return false; }
(async () => {
  await sleep(900);
  const MF = win.MakerForge, st = () => MF.state, P = MF.paint, one = v => JSON.parse(JSON.stringify(v));
  const tab = async k => { $$("#tabs button").find(b => b.dataset.k === k).click(); await settle(); };
  const open = async k => { st().paint.ops = []; const s = document.querySelector("#objectSel"); await tab("make"); s.value = k; s.dispatchEvent(new win.Event("change")); await settle(); await tab("paint"); };
  const repaint = async ops => { st().paint.ops = one(ops); P.repaint(); await settle(); };
  const part = (key, n) => MF.parts.find(p => p.own && p.own.key === key && p.own.n === (n || 0));
  // the painted area of a part in one filament, and the middle of it, in the part's own coordinates
  const painted = (p, slot) => { let a = 0; const c = [0, 0, 0]; if (p.paint) for (let t = 0; t < p.paint.length; t++) if (p.paint[t] === slot) { const T = p.pc.topo; a += T.area[t]; for (let k = 0; k < 3; k++) c[k] += T.area[t] * (T.cen[3 * t + k] - p.own.at[k]); } return { a, c: c.map(v => v / (a || 1)) }; };
  const near = (a, b, d) => Math.hypot(...a.map((v, k) => v - b[k])) < d, where = s => s.c.map(v => v.toFixed(1)).join(" ");
  // a spot on the outside of a part: where a ray from outside along -dir first meets it, in its own coordinates
  const spotOn = (p, from, dir) => { const s = p.solid0 || p.solid, B = C.meshBVH(s.pos, s.idx), o = from.map((v, k) => v + p.own.at[k]), h = C.bvhRaycast(B, s.pos, s.idx, o, dir, 1e4, 0); return h && { p: o.map((v, k) => v + dir[k] * h.t - p.own.at[k]), n: dir.map(v => -v) }; };

  // the middle of a part's biggest triangle that faces up, in its own coordinates
  const topOf = p => { const s = p.solid0 || p.solid, T = C.meshTopology(s); let b = -1; for (let t = 0; t < T.n; t++) if (T.nrm[3 * t + 1] > 0.9 && (b < 0 || T.area[t] > T.area[b])) b = t; return [0, 1, 2].map(k => T.cen[3 * b + k] - p.own.at[k]); };

  console.log("\npaint that stays with its part");
  await open("birdhouse"); const roof = () => part("roof"), body = () => part("body");
  const R0 = spotOn(roof(), [20, 200, 10], [0, -1, 0]), dot = { k: "brush", on: "roof", slot: 2, r: 5, facing: null, pts: [R0.p], mirror: false };
  await repaint([dot]); let s = painted(roof(), 2); check(s.a > 60 && near(s.c, R0.p, 2.5), "a stroke on the roof lands on the roof, where it was made", `${s.a.toFixed(0)} mm² at ${where(s)}`);
  check(MF.parts.every(p => p === roof() || (!p.paint && !p.pc)), "the parts nothing is painted on stay as they were built", MF.parts.map(p => `${p.name} ${p.solid.idx.length / 3}`).join(", "));
  const at0 = roof().own.at.slice(); st().printer.bed = [180, 180, 180]; MF.build.schedule(); await settle(); s = painted(roof(), 2);
  check(!near(roof().own.at, at0, 1) && s.a > 60 && near(s.c, R0.p, 2.5), "a smaller bed lays the parts out elsewhere: the paint goes along", `${at0.map(v => v.toFixed(0))} → ${roof().own.at.map(v => v.toFixed(0))}`);
  st().printer.bed = [256, 256, 256]; const h0 = body().solid0.pos.length; st().base.birdhouse.set.bird = Object.keys(C.bird.birds).find(k => k !== st().base.birdhouse.set.bird); MF.build.schedule(); await settle(); s = painted(roof(), 2);
  check(s.a > 60, "a house for another bird: still painted on its roof", `${s.a.toFixed(0)} mm²`);
  st().base.birdhouse.set = C.bird.clean({}); MF.build.schedule(); await settle();

  console.log("\nmirrored strokes go to the other side of the object");
  { const B = C.solidBounds(body().solid0), side = spotOn(body(), [-300, 60, 10], [1, 0, 0]);
    await repaint([{ k: "brush", on: "body", slot: 1, r: 4, facing: [1, 0, 0], pts: [side.p], mirror: true }]); const p = body(), T = p.pc.topo; let l = 0, r = 0; for (let t = 0; t < p.paint.length; t++) if (p.paint[t] === 1) (T.cen[3 * t] - p.own.at[0] < 0 ? l += T.area[t] : r += T.area[t]);
    check(l > 30 && Math.abs(l - r) < 0.1 * l, "one side wall and the other", `${l.toFixed(0)} and ${r.toFixed(0)} mm²`); }

  console.log("\na box over the house as it stands");
  { // straight at the front from far away: x and y of the screen are the house's own
    const V = MF.paint.together(0), front = V.place.get("front#0"), sc = 1 / 300, m = [sc, 0, 0, 0, 0, sc, 0, 0, 0, 0, -1 / 2000, 0, 0, -0.4, 0, 1], area = { k: "area", m, poly: [[-0.1, -0.3], [0.1, -0.3], [0.1, -0.1], [-0.1, -0.1]], slot: 3, through: false, put: 0 };
    await repaint([area]); const a = Object.fromEntries(MF.parts.map(p => [p.own.key, painted(p, 3).a])); check(front && a.front > 2000 && !(a.body > 0.03 * a.front) && !a.loft && !a.roof, "the front is painted; the body, the floor and the loft behind it are not", Object.entries(a).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(", "));
    await repaint([Object.assign({}, area, { through: true })]); check(painted(body(), 3).a > 2000, "right through takes the back wall too", `body ${painted(body(), 3).a.toFixed(0)} mm²`); }

  console.log("\ncopies alike, one of them, and round the lamp");
  await open("flower"); const N = part("petal").own.count, Q = part("petal"), q0 = spotOn(Q, [0, 200, 5], [0, -1, 0]), pd = { k: "brush", on: "petal", slot: 2, r: 4, facing: null, pts: [q0.p], mirror: false }, petals = () => Array.from({ length: N }, (_, i) => painted(part("petal", i), 2));
  await repaint([pd]); let A = petals(); check(A.every(x => x.a > 20 && Math.abs(x.a - A[0].a) < 0.02 * A[0].a && near(x.c, A[0].c, 0.2)), `a stroke on one petal is on all ${N}, at the same spot`, A.map(x => x.a.toFixed(0)).join(" "));
  await repaint([Object.assign({}, pd, { copy: 2 })]); A = petals(); check(A.every((x, i) => i === 2 ? x.a > 20 : !x.a), "with copies alike off, only on that one", A.map(x => x.a.toFixed(0)).join(" "));
  await repaint([Object.assign({}, pd, { copy: 2, radial: N })]); A = petals(); check(A.every(x => x.a > 20 && near(x.c, A[2].c, 0.4)), `repeated ${N} times round, it lands on every petal`, A.map(x => x.a.toFixed(0)).join(" "));
  await repaint([Object.assign({}, pd, { copy: 1, mirror: true })]); A = petals(); check(A.filter(x => x.a > 20).length === 2 && A[1].a > 20, "mirrored, on the petal across too", A.map(x => x.a.toFixed(0)).join(" "));
  await repaint([{ k: "fill", on: "petal", p: q0.p, n: [0, 1, 0], slot: 3, same: false, angle: 40 }]); A = Array.from({ length: N }, (_, i) => painted(part("petal", i), 3)); check(A.every(x => x.a > 200 && Math.abs(x.a - A[0].a) < 1), "a fill does the same", A.map(x => x.a.toFixed(0)).join(" "));
  check(/on every petal/.test(P.opText(pd)) && /on petal 3/.test(P.opText(Object.assign({}, pd, { copy: 2 }))) && /on a part this model does not have/.test(P.opText(Object.assign({}, pd, { on: "roof" }))), "the Paint list says where each step is", P.opText(pd));
  { const g0 = part("stem").geom, r0 = part("petal").paint; await repaint([pd, { k: "brush", on: "head", slot: 1, r: 3, facing: null, pts: [topOf(part("head"))], mirror: false }]); const g1 = part("petal").geom, p1 = part("petal").paint;
    st().paint.ops.push({ k: "brush", on: "head", slot: 3, r: 2, facing: null, pts: [topOf(part("head"))], mirror: false }); P.repaint(); await settle();
    check(part("petal").geom === g1 && part("petal").paint === p1 && part("stem").geom === g0 && painted(part("head"), 3).a > 5, "a new stroke on the head leaves the petals and the stem as they are"); }

  console.log("\nthe view");
  { const shown = () => { const o = []; MF.scene.traverse(m => { if (m.isMesh && m.userData.part != null) o.push(m); }); return o; }; await repaint([pd]); let m = shown(), i = MF.parts.indexOf(part("petal", 1)), M = m.find(x => x.userData.part === i);
    check(P.shownTogether && m.length === MF.parts.length && M.geometry === part("petal", 1).geom, "the Paint tab shows the lamp put together, made of the painted parts");
    M.updateMatrixWorld(true); const v = MF.flower.assembly(0).parts.find(x => x.key === "petal" && x.n === 1).solid.pos, own = part("petal", 1).solid0.pos, w = M.position.clone(); let worst = 0; for (let k = 0; k < own.length; k += 30) { w.set(own[k], own[k + 1], own[k + 2]).applyMatrix4(M.matrix); worst = Math.max(worst, Math.hypot(w.x - v[k], w.y - v[k + 1], w.z - v[k + 2])); }
    check(worst < 1e-3, "each part is drawn exactly where it goes", `${worst.toExponential(1)} mm`);
    const wide = document.querySelector("#stSize").textContent; await tab("make"); check(shown().some(x => x.geometry === part("petal", 1).geom) && document.querySelector("#stSize").textContent === wide, "and so does the Make tab, paint and all", wide);
    st().base.flower.show = "plates"; await tab("paint"); P.repaint(); await settle(); check(!P.shownTogether && shown().every(x => x.position.length() < 1e-6), "Parts to print shows them laid out"); st().base.flower.show = "lamp"; }

  console.log("\nsaving, old projects, the files");
  { const ops = [pd, Object.assign({}, pd, { copy: 2, mirror: true }), { k: "fill", on: "head", copy: 0, p: [0, 1, 2], n: [0, 1, 0], slot: 1, same: false, angle: 30 }, { k: "part", on: "petal", at: [[1, 2, 3, 0, 1, 0, 0.5, 0]], slot: 1 }, { k: "area", m: Array.from({ length: 16 }, (_, i) => i), poly: [[0, 0], [1, 0], [1, 1]], slot: 1, through: false, put: 0.35 }];
    const back = P.cleanPaint({ on: true, ops: one(ops) }).ops; check(back.length === 5 && ops.every((o, i) => back[i].on === o.on && back[i].copy === o.copy && back[i].put === o.put), "a saved project keeps which part and which copy");
    const bad = P.cleanPaint({ on: true, ops: [Object.assign({}, pd, { on: "<img src=x>", copy: "2" }), Object.assign({}, pd, { copy: 1e9 }), Object.assign({}, ops[4], { put: 7 })] }).ops; check(bad[0].on === undefined && bad[0].copy === undefined && bad[1].copy <= 60 && bad[2].put === 1, "odd values are left out or brought into range");
    // a stroke as 0.73 kept it: on the plates, no part named
    const p2 = part("petal", 2), old = { k: "brush", slot: 1, r: 4, facing: null, pts: [q0.p.map((v, k) => v + p2.own.at[k])], mirror: false }; await repaint([old]);
    check(painted(p2, 1).a > 20 && !painted(part("petal", 0), 1).a, "a stroke from an older project stays on the part it was painted on", `${painted(p2, 1).a.toFixed(0)} mm²`);
    await repaint([Object.assign({}, pd, { on: "roof" })]); check(MF.parts.every(p => !painted(p, 2).a), "a stroke for a part this object doesn't have paints nothing");
    // (the files themselves need a real browser: tools-parts-paint-check.js)
    await repaint([pd]); const want = petals().reduce((a, x) => a + x.a, 0), out = MF.exportParts(); let got = 0, low = Infinity;      // (one part for each filament)
    for (const p of out) { const q = p.solid || p, T = p.paint && C.meshTopology(q); low = Math.min(low, C.solidBounds(q).mn[1]); if (T) for (let t = 0; t < T.n; t++) if (p.paint[t] === 2) got += T.area[t]; }
    check(Math.abs(got - want) < 0.01 * want && Math.abs(low) < 1e-3, "what is exported: the parts as they print, with the paint of every petal", `${got.toFixed(0)} of ${want.toFixed(0)} mm²`); }
  console.log(fails ? `\n${fails} FAILED` : "\nall passed"); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
