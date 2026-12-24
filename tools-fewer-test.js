// Fewer colour changes (Session 100): what the Layers page offers must save what it says. A colour into its neighbour, the smallest specks
// cleaned away, the model laid down another way.
//   node tools-fewer-test.js index.html          (CORE=1 runs only the geometry part)
const fs = require("fs");
const file = process.argv[2] || "index.html";
let src = fs.readFileSync(file, "utf8");
if (/\.html?$/.test(file)) { const s = src.indexOf("(function (global) {"); src = src.slice(s, src.indexOf("</script>", s)); }
globalThis.earcut = require("earcut");
new Function(src)();
const C = globalThis.PRCore;
let fails = 0;
const check = (ok, what, got) => { console.log(`${ok ? "  ok  " : "  FAIL"} ${what}${got !== undefined ? "  (" + got + ")" : ""}`); if (!ok) fails++; };
const count = (list, h) => C.colourChanges(C.layerSlots(list, h)).changes;
// a standing plate, 60 wide, 40 high and 6 thick, its front cut into small squares: paint(x, y) says the colour of a spot of the front
function plate(paint, step) {
  const e = C.meshEditor(C.extrudePolysAt([{ outer: [[0, 0], [60, 0], [60, 40], [0, 40]], holes: [] }], 0, 6)); e.refine(step || 1.2, 2e5);
  // laid flat by extrude (Y up): stood up, its top face to the front
  const s = e.solid(), pos = new Float32Array(s.pos.length); let low = Infinity; for (let i = 0; i < pos.length; i += 3) { pos[i] = s.pos[i]; pos[i + 1] = -s.pos[i + 2]; pos[i + 2] = s.pos[i + 1]; low = Math.min(low, pos[i + 1]); } for (let i = 1; i < pos.length; i += 3) pos[i] -= low;
  const solid = { pos, idx: s.idx }, T = C.meshTopology(solid), p = new Uint8Array(T.n);
  for (let t = 0; t < T.n; t++) if (T.nrm[3 * t + 2] > 0.9) p[t] = paint(T.cen[3 * t], T.cen[3 * t + 1]);
  return { solid, T, p };
}
const near = (x, y, a, b, r) => Math.hypot(x - a, y - b) < r, specks = [[8, 8], [20, 31], [33, 5], [47, 22], [55, 35], [14, 20]];
const areaOf = (T, p, c) => { let a = 0; for (let t = 0; t < T.n; t++) if (p[t] === c) a += T.area[t]; return a; };

console.log("one colour printed in another");
{
  const { solid, p } = plate((x, y) => near(x, y, 30, 20, 8) ? 1 : specks.some(s => near(x, y, ...s, 1.6)) ? 2 : 0), bits = C.layerSlots([{ pos: solid.pos, idx: solid.idx, paint: p, slot: 0 }], 0.2), keep = Array.from(bits).join();
  let bad = 0; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (a !== b) { const q = p.map(c => c === a ? b : c); if (C.changesWith(bits, a, b) !== count([{ pos: solid.pos, idx: solid.idx, paint: q, slot: 0 }], 0.2)) bad++; }
  check(!bad, "counted from the layers alone, the same as painting it and counting again"); check(Array.from(bits).join() === keep, "and the layers given are left as they were");
}

console.log("paint on a flat top");
{
  const e = C.meshEditor(C.extrudePolysAt([{ outer: [[0, 0], [60, 0], [60, 40], [0, 40]], holes: [] }], 0, 3)); e.refine(2, 2e5); const s = e.solid(), T = C.meshTopology(s), side = up => { const p = new Uint8Array(T.n); for (let t = 0; t < T.n; t++) if (up * T.nrm[3 * t + 1] > 0.9 && T.cen[3 * t] > 30) p[t] = 1; return [...C.layerSlots([{ pos: s.pos, idx: s.idx, paint: p, slot: 0 }], 0.2)].join(""); };
  check(side(1) === "111111111133333" && side(-1) === "333111111111111", "goes through the solid layers under it, as in a slicer: 5 from a top, 3 from an underside", side(1) + " " + side(-1));
  // a wall cut by stripes leaves slivers lower than a layer: they are wall, not top
  const w = C.meshEditor(C.extrudePolysAt([{ outer: [[0, 0], [20, 0], [20, 20], [0, 20]], holes: [] }], 0, 10)); w.refine(3, 2e5); w.cutMany(1, [5, 5.02]);
  const ws = w.solid(), wt = C.meshTopology(ws), wp = new Uint8Array(wt.n); let slim = 0; for (let t = 0; t < wt.n; t++) if (Math.abs(wt.nrm[3 * t + 1]) < 0.1 && wt.cen[3 * t + 1] > 5 && wt.cen[3 * t + 1] < 5.02) { wp[t] = 1; slim++; }
  const wl = [...C.layerSlots([{ pos: ws.pos, idx: ws.idx, paint: wp, slot: 0 }], 0.2)]; check(slim > 20 && wl.every(v => v === 1), "a sliver of a wall is not taken for a top", `${slim} slivers`);
  const thin = C.extrudePolysAt([{ outer: [[0, 0], [9, 0], [9, 9], [0, 9]], holes: [] }], 3, 3.4), U = C.meshTopology(thin), q = new Uint8Array(U.n).fill(1), l = [...C.layerSlots([{ pos: s.pos, idx: s.idx, paint: null, slot: 0 }, { pos: thin.pos, idx: thin.idx, paint: q, slot: 0 }], 0.2)].join("");
  check(l.replace(/0+$/, "") === "11111111111111122", "but not out of a thin part into the one below it", l);
}

console.log("specks");
{
  const { solid, T, p } = plate((x, y) => near(x, y, 30, 20, 8) ? (near(x, y, 30, 20, 1) ? 3 : 1) : specks.some(s => near(x, y, ...s, 0.9)) ? 2 : 0, 0.5), q = p.slice(), big = areaOf(T, p, 1), dot = areaOf(T, p, 3);
  const n = C.paintTidy(solid, T, q, 0, 6);
  check(n === specks.length + 1 && !areaOf(T, q, 2) && !areaOf(T, q, 3), "each speck goes", `${n} of ${specks.length + 1}`);
  check(Math.abs(areaOf(T, q, 1) - big - dot) < 1e-3, "one inside the big spot takes the big spot's colour, the others the plate's", `${big.toFixed(1)} mm² → ${areaOf(T, q, 1).toFixed(1)}`);
  const again = q.slice(); check(C.paintTidy(solid, T, again, 0, 6) === 0 && again.join() === q.join(), "a second time finds nothing");
  const r = p.slice(); check(C.paintTidy(solid, T, r, 0, 0.001) === 0 && r.join() === p.join(), "nothing that small: nothing changes");
  const leave = p.map(c => c === 0 ? C.PAINT_LEAVE ?? 255 : c); C.paintTidy(solid, T, leave, 0, 6); check([...leave].every((c, t) => (c === 255 ? 0 : c) === q[t]), "unpainted counts as the part's own colour");
  // confetti: specks that touch grow together, and what is left is no smaller than asked for
  const rnd = C.seededRandom(7), z = p.map((c, t) => T.nrm[3 * t + 2] > 0.9 ? Math.floor(4 * rnd()) : 0), t0 = Date.now(); C.paintTidy(solid, T, z, 0, 3);
  const w = z.slice(); check(C.paintTidy(solid, T, w, 0, 3) === 0, "confetti: no spot under the size is left", `${Date.now() - t0} ms for ${T.n} triangles`);
  // a small separate piece in a colour of its own is no speck
  const cube = C.extrudePolysAt([{ outer: [[0, 0], [1, 0], [1, 1], [0, 1]], holes: [] }], 0, 1), two = { pos: Float32Array.from([...solid.pos, ...cube.pos.map((v, i) => v + (i % 3 ? 0 : 100))]), idx: Uint32Array.from([...solid.idx, ...Array.from(cube.idx, i => i + solid.pos.length / 3)]) };
  const T2 = C.meshTopology(two), p2 = new Uint8Array(T2.n); p2.fill(5, T.n); C.paintTidy(two, T2, p2, 0, 50); check([...p2.slice(T.n)].every(c => c === 5), "a small piece of its own keeps its colour");
}

console.log("laid down another way");
{
  const { solid, p } = plate((x, y) => near(x, y, 30, 20, 8) ? 1 : 0), list = [{ pos: solid.pos, idx: solid.idx, paint: p, slot: 0 }], W = C.layWays(list, 0.2), by = Object.fromEntries(W.map(w => [w.k, w]));
  check(W.length === 6 && by.now.changes === count(list, 0.2), "as it stands: the changes it has now", by.now.changes);
  check(W.every(w => { const R = w.R, d = R[0] * (R[4] * R[8] - R[5] * R[7]) - R[1] * (R[3] * R[8] - R[5] * R[6]) + R[2] * (R[3] * R[7] - R[4] * R[6]); return d === 1; }), "every way is a turn, never a mirror image");
  check(by.back.changes > 2 && by.back.changes <= 10 && by.face.changes <= 6 && by.now.changes > 60, "a standing plate with a spot on its front: hardly any lying down", `${by.now.changes} → ${by.back.changes}`);
  check(Math.abs(by.back.size[1] - 6) < 1e-3 && Math.abs(by.now.size[1] - 40) < 1e-3 && Math.abs(by.back.foot - 2400) < 1 && Math.abs(by.now.foot - 360) < 1 && by.back.over < 1, "and its height, its foot and what hangs over", `${by.back.size[1]} mm high on ${by.back.foot.toFixed(0)} mm²`);
}
if (process.env.CORE) { console.log(fails ? `\n${fails} FAILED` : "\nall passed"); process.exit(fails ? 1 : 0); }

// ---------- the app ----------
const boot = require("./tools-test-env.js");
const env = boot(file), win = env.window, document = win.document;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await sleep(900);
  const MF = win.MakerForge, P = MF.paint, st = () => MF.state;
  const settle = async () => { await sleep(60); for (let i = 0; i < 4000 && (MF.busy || P.sharpPending); i++) await sleep(20); await sleep(60); };
  const press = b => b.dispatchEvent(new win.MouseEvent("click", { bubbles: true })), button = t => [...document.querySelectorAll("button")].find(b => b.textContent.trim().startsWith(t));
  const changes = () => MF.checks.layers ? MF.checks.layers.changes : 0, num = t => +String(t).replace(/,/g, "");
  const stl = s => { const n = s.idx.length / 3, b = new ArrayBuffer(84 + 50 * n), v = new DataView(b); v.setUint32(80, n, true); let o = 84; for (let t = 0; t < n; t++) { o += 12; for (let k = 0; k < 3; k++) { const i = 3 * s.idx[3 * t + k]; v.setFloat32(o, s.pos[i], true); v.setFloat32(o + 4, -s.pos[i + 2], true); v.setFloat32(o + 8, s.pos[i + 1], true); o += 12; } o += 2; } return b; };
  await settle();
  const { solid } = plate(() => 0, 4);
  await P.importModel(new win.File([stl(solid)], "plate.stl")); await settle();
  st().printer.colors = 4; st().printer.layer = 0.2;
  st().slots.length = 0; [["#f4f1ea", "White"], ["#c12e1f", "Red"], ["#d2493a", "Coral"], ["#12633f", "Green"]].forEach(([hex, name]) => st().slots.push({ hex, name, mat: "PLA", price: 22 }));
  const front = MF.parts[0].solid0 || MF.parts[0].solid, B = C.solidBounds(front), cx = (B.mn[0] + B.mx[0]) / 2, zf = B.mx[2], at = (x, y) => [cx - 30 + x, B.mn[1] + y, zf];
  const dot = (slot, r, x, y) => ({ k: "brush", slot, r, pts: [[...at(x, y), 0, 0, 1]], ...(P.cleanPaint({ on: true, ops: [{ k: "brush", slot, r, pts: [[...at(x, y), 0, 0, 1]] }] }).ops[0] || {}) });
  const paint = [dot(1, 8, 30, 20), dot(2, 2.4, 8, 15), dot(2, 2.4, 50, 26), dot(3, 0.5, 12, 33), dot(3, 0.5, 52, 6)];
  const repaint = async ops => { st().paint.on = true; st().paint.ops = JSON.parse(JSON.stringify(ops)); P.changed(); await settle(); };
  const toPage = async t => { press([...document.querySelectorAll("#secrail button")].find(b => (b.dataset.title || b.title || b.textContent).startsWith(t))); await sleep(40); };
  [...document.querySelectorAll("#tabs button")].find(b => b.dataset.k === "paint").click(); await settle();
  await repaint(paint);
  console.log("in the app");
  check(Math.max(B.mx[1] - B.mn[1]) > 39 && changes() > 60, "a standing plate with a red spot, two coral and two green specks", `${changes()} colour changes`);

  const offers = () => P.savers.merges(), M = offers(), c0 = changes(), coral = M.find(m => m.from === 2);
  check(coral && coral.to === 1, "coral, which barely shows, is offered as red, not as white", M.map(m => `${st().slots[m.from].name} → ${st().slots[m.to].name}, ${m.less} fewer`).join("; "));
  check(!M.some(m => m.from === 0 || m.from === 1), "the plate's white and the big red spot are not");
  const sum = document.querySelector("#paintSummary"); check(document.querySelector("#paintSaver") && /covers/.test(sum.textContent), "the one that costs most is said in the paint summary too", sum.textContent.match(/\w+ covers.*?them/)?.[0]);
  const row = button("Paint it Red"); check(!!row, "with a button"); press(row); await settle();
  check(changes() === c0 - coral.less, "pressed: exactly as many fewer as it said", `${c0} − ${coral.less} = ${changes()}`); check(st().paint.ops.at(-1).k === "swap", "it is a step in the Paint list");
  check(document.querySelector("#layerSum").textContent.includes(`About ${changes()} colour changes`), "the Layers page follows without being opened again");
  press(document.querySelector("#undoBtn")); await settle(); check(changes() === c0, "and Undo brings it back", changes());

  press(button("Look for more ways to save")); await settle(); const S = P.savers.tried; check(S.spots && S.spots.n === 2 && S.way && S.way.k === "back", "looked for more: the two specks under 1 mm², and laid on its back", `${S.spots && S.spots.n} specks, ${S.way && S.way.changes} changes lying on its ${S.way && S.way.k}`);
  { const c = changes(), less = S.spots.less; press(button("Clean them away")); await settle(); check(changes() === c - less && less > 0, "the specks cleaned away: as many fewer as it said", `${c} − ${less} = ${changes()}`); check(st().paint.ops.at(-1).k === "tidy" && !P.info.area[3], "no green is left"); }
  await sleep(450);                               // two clicks within 0.4 s are one step to undo
  press(button("Look for more ways to save")); await settle(); const w = P.savers.tried.way, c1 = changes(), a1 = JSON.stringify(P.info.area); press(button("Turn it")); await settle();
  check(changes() === w.changes && c1 - w.less === w.changes && c1 > 60, "laid on its back: the changes it said", `${c1} → ${changes()}`); check(JSON.stringify(P.info.area) === a1, "with the same paint on it");
  { const top = MF.checks.layers.bits; check(top.length <= 31, "and it is as low as the plate is thick", `${top.length} layers`); check(top[top.length - 1] >> 1 & 1, "its painted front up"); }
  press(document.querySelector("#undoBtn")); await settle(); check(changes() === c1 && !st().model.orient, "Undo stands it back", changes());

  // saved and opened; nonsense; nothing to offer
  const ops = P.cleanPaint({ on: true, ops: [{ k: "tidy", min: "x" }, { k: "tidy", min: 1e9 }, { k: "tidy", min: -4 }, { k: "tidy", min: 2.5, evil: "<b>" }] }).ops;
  check(ops.map(o => o.min).join() === "1,1000,0.01,2.5" && !("evil" in ops[3]), "a step from a file is kept within bounds", ops.map(o => o.min).join());
  await repaint([dot(1, 8, 30, 20)]); check(!offers().length && !document.querySelector("#paintSaver"), "two colours that are both needed: nothing is offered");
  await repaint([]); check(!offers().length, "nothing painted: nothing is offered");
  check(!env.errors || !env.errors.length, "no errors", env.errors && env.errors.length ? String(env.errors[0]).slice(0, 200) : undefined);
  console.log(fails ? `\n${fails} FAILED` : "\nall passed"); process.exit(fails ? 1 : 0);
})().catch(e => { console.log(e); process.exit(1); });
