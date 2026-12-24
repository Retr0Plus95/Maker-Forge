// Many strokes (Session 100): a stroke added on top cuts and paints only itself, and the model comes out the same as when all of them are done again,
// also after Undo; a painting of more than 400 steps is saved whole; a stroke in pieces is one step in the Paint list.
//   node tools-strokes-test.js index.html          (CORE=1 runs only the geometry part)
const fs = require("fs");
const file = process.argv[2] || "index.html";
let src = fs.readFileSync(file, "utf8");
if (/\.html?$/.test(file)) { const s = src.indexOf("(function (global) {"); src = src.slice(s, src.indexOf("</script>", s)); }
globalThis.earcut = require("earcut");
new Function(src)();
const C = globalThis.PRCore;
let fails = 0;
const check = (ok, what, got) => { console.log(`${ok ? "  ok  " : "  FAIL"} ${what}${got !== undefined ? "  (" + got + ")" : ""}`); if (!ok) fails++; };
const same = (a, b) => a.length === b.length && Buffer.compare(Buffer.from(a.buffer, a.byteOffset, a.byteLength), Buffer.from(b.buffer, b.byteOffset, b.byteLength)) === 0;
const sameSolid = (a, b) => same(a.pos, b.pos) && same(a.idx, b.idx);

console.log("an editor put aside and gone on from");
{
  const box = C.extrudePolysAt([{ outer: [[0, 0], [60, 0], [60, 40], [0, 40]], holes: [] }], 0, 12), e0 = C.meshEditor(box), rnd = C.seededRandom(4);
  e0.refine(3, 1e5); const fine = e0.solid();
  const cuts = Array.from({ length: 40 }, () => { const x = 60 * rnd(), z = -40 * rnd(), a = 6.28 * rnd(); return C.strokeField(Array.from({ length: 6 }, (_, k) => [x + k * Math.cos(a), 12, z + k * Math.sin(a)]), 1 + 2 * rnd()); });
  const whole = C.meshEditor(fine); cuts.forEach(c => whole.cutField(c.f, c.box)); const want = whole.solid();
  const part = C.meshEditor(fine); cuts.slice(0, 25).forEach(c => part.cutField(c.f, c.box));
  const kept = part.keep(), at25 = part.solid(), src25 = part.source(); cuts.slice(25, 33).forEach(c => part.cutField(c.f, c.box));
  const back = C.meshEditor(null, kept);
  check(sameSolid(back.solid(), at25) && same(back.source(), src25), "starts as the mesh it was put aside with", `${at25.idx.length / 3} triangles`);
  back.mark(); cuts.slice(25).forEach(c => back.cutField(c.f, c.box));
  check(sameSolid(back.solid(), want) && same(back.source(), whole.source()), "and the same cuts after it give the same mesh, to the last bit", `${want.idx.length / 3} triangles`);
  const m = back.sinceMark(), T = C.meshTopology(want), T25 = C.meshTopology(at25); let off = 0;
  for (let t = 0; t < T.n; t++) if (Math.abs([0, 1, 2].reduce((v, k) => v + (T.cen[3 * t + k] - T25.cen[3 * m[t] + k]) * T25.nrm[3 * m[t] + k], 0)) > 1e-3) off++;
  check(!off && m.length === T.n, "each triangle knows which one it was cut from");
  check(sameSolid(C.meshEditor(null, kept).solid(), at25), "what was put aside stays as it was");
  const bytes = Object.values(kept).concat(Object.values(kept.E), Object.values(kept.idx || {})).reduce((n, v) => n + (v && v.byteLength || 0), 0) / (at25.idx.length / 3); check(kept.idx && bytes < 110, "and is small", `${bytes.toFixed(0)} bytes a triangle`);
}
if (process.env.CORE) { console.log(fails ? `\n${fails} FAILED` : "\nall passed"); process.exit(fails ? 1 : 0); }

// ---------- the app ----------
const boot = require("./tools-test-env.js");
const env = boot(file), win = env.window, document = win.document, $$ = s => [...document.querySelectorAll(s)];
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function settle() {
  const MF = win.MakerForge, r0 = MF.rev; for (let i = 0; i < 12 && MF.rev === r0 && !MF.busy; i++) await sleep(10);
  const wait = () => MF.busy || MF.paint.sharpPending;                 // (a big model is cut half a second after the last stroke)
  for (let i = 0; i < 1200; i++) { if (!wait()) { await sleep(20); if (!wait()) return true; } await sleep(15); } return false;
}
(async () => {
  await sleep(900);
  const MF = win.MakerForge, st = () => MF.state, P = MF.paint, one = v => JSON.parse(JSON.stringify(v));
  const tab = async k => { $$("#tabs button").find(b => b.dataset.k === k).click(); await settle(); };
  const s = document.querySelector("#objectSel"); s.value = "hex"; s.dispatchEvent(new win.Event("change")); await settle(); await tab("paint");
  const b = C.solidBounds(MF.parts[0].solid), rnd = C.seededRandom(9), top = b.mx[1];
  const brush = (n, r) => { const x = b.mn[0] + (b.mx[0] - b.mn[0]) * rnd(), z = b.mn[2] + (b.mx[2] - b.mn[2]) * rnd(), a = 6.28 * rnd();
    return { k: "brush", slot: 1 + Math.floor(rnd() * 3), r: r || 1 + rnd(), facing: null, pts: Array.from({ length: n || 8 }, (_, k) => [x + 0.7 * k * Math.cos(a), top, z + 0.7 * k * Math.sin(a)]), mirror: false }; };
  const put = async ops => { st().paint.ops = ops; P.repaint(); await sleep(70); await settle(); };
  const shot = () => { const p = MF.parts[0]; return { pos: p.solid.pos.slice(), idx: p.solid.idx.slice(), paint: p.paint.slice(), area: C.meshTopology(p.solid).area }; };
  // everything cut and painted again from the start, for comparison
  const afresh = async () => { const p = MF.parts[0], base = p.pc.base || p.pc; base.sharp = base.live = base.painted = null; p.paintSig = null; P.repaint(); await sleep(70); await settle(); return shot(); };
  const differ = (a, b) => { let d = 0, w = 0; for (let t = 0; t < a.paint.length; t++) { w += a.area[t]; if (a.paint[t] !== b.paint[t]) d += a.area[t]; } return d / w; };
  const compare = async what => { const cut = !!MF.parts[0].pc.base, a = shot(), b = await afresh(), eq = cut && sameSolid(a, b), d = eq ? differ(a, b) : 1; check(d < 2e-4, what, eq ? `${a.idx.length / 3} triangles, the same mesh; ${(1e6 * d).toFixed(0)} millionths of it in another colour` : cut ? "ANOTHER MESH" : "NOT CUT"); };

  console.log("\nstrokes one at a time, and all again");
  const ops = Array.from({ length: 30 }, () => brush());
  ops[12] = { k: "fill", p: [b.mn[0] + 5, 0, (b.mn[2] + b.mx[2]) / 2], n: [0, -1, 0], slot: 2, same: false, angle: 30 }; ops[20] = { k: "swap", from: 1, to: 3 };
  for (let i = 1; i <= 24; i++) await put(ops.slice(0, i)); await compare("24 steps, painted one after the other");
  ops[25] = { k: "height", slots: [255, 2], cuts: [top - 0.6] }; for (let i = 25; i <= 30; i++) await put(ops.slice(0, i)); await compare("6 more, with height bands among them");
  for (let i = 30; i < 41; i++) { ops.push(brush()); await put(ops.slice(0, i + 1)); }
  const live = (MF.parts[0].pc.base || MF.parts[0].pc).live; check(live && live.stops.length >= 1 && live.stops.length <= 3, "the state is put aside now and then", live && live.stops.map(q => q.names.length).join(", ") + " strokes in");
  await put(ops.slice(0, 40)); await compare("one taken back"); await put(ops.slice(0, 41)); await put(ops.slice(0, 34)); await compare("seven taken back");
  await put([...ops.slice(0, 34), brush()]); await compare("and another painted instead");
  await put([...ops.slice(0, 10), ...ops.slice(11, 34)]); await compare("a step in the middle removed");
  { const o = one(ops.slice(0, 34)); o[5].slot = 0; await put(o); await compare("a step given another colour"); o[6].hide = true; await put(o); await compare("a step hidden"); }
  await put(one(ops.slice(0, 34))); st().slots[1].hex = "#123456"; P.repaint(); await sleep(70); await settle(); await compare("a filament of another colour");

  console.log("\nparts, strokes that stay inside theirs, areas and mirrored strokes, one at a time on a figure");
  { const f = require("./tools-paint-figure.js")(C).figure(1.1, {}), stl = q => { const n = q.idx.length / 3, a = new ArrayBuffer(84 + 50 * n), d = new DataView(a); d.setUint32(80, n, true); let o = 84;      // as a file has it: z up
      for (let t = 0; t < n; t++) { o += 12; for (let k = 0; k < 3; k++) { const v = 3 * q.idx[3 * t + k]; d.setFloat32(o, q.pos[v], true); d.setFloat32(o + 4, -q.pos[v + 2], true); d.setFloat32(o + 8, q.pos[v + 1], true); o += 12; } o += 2; } return a; };
    st().paint.ops = []; await P.importModel(new win.File([stl(f.solid)], "figure.stl")); await settle(); await tab("paint"); P.prepare(); await sleep(70); await settle();
    const base = MF.parts[0].solid0, T = C.meshTopology(base), any = share => { const t = Math.floor(rnd() * T.n); return [T.cen[3 * t], T.cen[3 * t + 1], T.cen[3 * t + 2], T.nrm[3 * t], T.nrm[3 * t + 1], T.nrm[3 * t + 2], share, 0]; };
    const on = (more, q) => { q = q || any(0); const a = 6.28 * rnd(); return { k: "brush", slot: 1 + Math.floor(rnd() * 3), r: 1.5 + rnd(), facing: null, pts: Array.from({ length: 6 }, (_, k) => [q[0] + 0.6 * k * Math.cos(a), q[1] + 0.6 * k * Math.sin(a), q[2]]), n: q.slice(3, 6), mirror: false, ...more }; };
    const sc = 1 / 60, area = () => { const x = 0.6 * rnd() - 0.4, y = 0.6 * rnd() - 0.2; return { k: "area", m: [sc, 0, 0, 0, 0, sc, 0, 0, 0, 0, -1 / 2000, 0, 0, -0.8, 0, 1], poly: [[x, y], [x + 0.2, y], [x + 0.2, y + 0.2], [x, y + 0.2]], slot: 1 + Math.floor(rnd() * 3), through: rnd() < 0.5 }; };
    const inside = () => { const q = any(0.06); return on({ in: [q] }, q); }, part = () => ({ k: "part", at: [any(0.05)], slot: 1 + Math.floor(rnd() * 3) });
    const list = [on(), part(), on({ mirror: true }), inside(), area(), on({ radial: 3 }), { k: "parts", count: 9, slots: [0, 1, 2, 3], turn: 0 }, on(), inside(), part(), on(), area(), on(), on(), inside(), on(), part(), on(), on({ mirror: true }), inside(), on(), on()];
    for (let i = 1; i <= 9; i++) await put(list.slice(0, i)); await compare("9 steps of every kind"); for (let i = 10; i <= list.length; i++) await put(list.slice(0, i)); await compare(`all ${list.length}`);
    const kept = MF.parts[0].pc.base.live; check(kept && kept.stops.length > 0 && kept.names.length === list.length, "the half-cut figure is kept", kept && `${kept.stops.length} put aside`);
    await put(list.slice(0, 19)); await compare("three taken back"); for (let i = 20; i <= list.length; i++) await put(list.slice(0, i)); await compare("and painted again");
    { const L = MF.parts[0].pc.base.live; await tab("make"); const q = document.querySelector("#objectSel"); q.value = "hex"; q.dispatchEvent(new win.Event("change")); await sleep(120); await settle(); await tab("paint"); await put([]); check(L && !MF.parts.some(p => p.pc && p.pc.live === L) && MF.parts.length > 1, "another object: what was kept for the figure is let go"); } }

  console.log("\na long painting");
  { const many = Array.from({ length: 1500 }, () => brush(3, 0.8)), back = P.cleanPaint({ on: true, ops: one(many) }).ops;
    check(back.length === 1500 && JSON.stringify(back[1499].pts) === JSON.stringify(many[1499].pts), "1500 strokes are saved, and 1500 come back", back.length);
    const mad = P.cleanPaint({ on: true, ops: Array.from({ length: 30000 }, () => ({ k: "brush", slot: 1, r: 1, pts: [[0, 0, 0]] })) }).ops.length; check(mad === 10000, "a file with 30,000 is cut off at 10,000", mad); }

  console.log("\na stroke in pieces is one step");
  { const a = brush(), c = Object.assign(brush(), { go: true, slot: a.slot }), d = Object.assign(brush(), { go: true, slot: a.slot }), e = brush();
    const rows = () => $$(".oprow"), btn = (i, re) => [...rows()[i].querySelectorAll("button")].find(q => re.test(q.getAttribute("aria-label"))), again = async () => { await tab("make"); await tab("paint"); };
    await put([a, c, d, e]); await again(); check(rows().length === 2 && /24 points/.test(rows()[0].textContent), "three pieces and a stroke are two rows", rows().map(r => r.querySelector("small").textContent.trim()).join(" | "));
    btn(0, /^Hide/).click(); await settle(); check([a, c, d].every(o => o.hide) && !e.hide, "hidden together"); btn(0, /^Show/).click(); await settle(); check(st().paint.ops.every(o => !o.hide), "and shown together");
    btn(0, /down$/).click(); await settle(); check(st().paint.ops[0] === e && st().paint.ops[1] === a && st().paint.ops[3] === d, "moved together");
    btn(1, /^Remove/).click(); await settle(); check(st().paint.ops.length === 1 && st().paint.ops[0] === e, "removed together");
    await put([e, a, c, d]); await again(); $$("button").find(q => /^Undo the last stroke/.test(q.textContent)).click(); await settle(); check(st().paint.ops.length === 1, "Undo the last stroke takes all of it");
    const k = P.cleanPaint({ on: true, ops: one([c, a, d, { k: "swap", from: 1, to: 2 }, d]) }).ops; check(!k[0].go && !k[1].go && k[2].go === true && !k[4].go, "a saved project keeps the pieces together, and a piece of nothing is a stroke"); }
  console.log(fails ? `\n${fails} FAILED` : "\nall passed"); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
