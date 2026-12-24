// Organisers (Session 99): PRCore.store in Node (every setting at its ends: every part closed, outward, finite and on the bed, no support;
// a bin sits in a baseplate and on another bin without touching wrongly, by cutting the solids with Manifold; the grid's own sizes; the
// compartments, the ledge, the scoop and the magnets' holes checked with rays; pieces that fit the bed and fill the drawer; cleaning),
// then the object and its quick starts in the app (CORE=1 skips it).
// Usage: node tools-store-test.js index.html     (CORE=1 for the library only)
const path = require("path"), fs = require("fs");
let fails = 0;
const check = (ok, what, detail) => { console.log(`  ${ok ? "ok  " : "FAIL"} ${what}${detail !== undefined ? `  (${detail})` : ""}`); if (!ok) fails++; };
const near = (a, b, t) => Math.abs(a - b) <= t;
// the distances at which a ray from o straight along d (unit) crosses the solid
function hits(sol, o, d, far){ const P = sol.pos, I = sol.idx, out = [];
  for (let t = 0; t < I.length; t += 3){ const a = 3*I[t], b = 3*I[t + 1], c = 3*I[t + 2];
    const e1 = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], e2 = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]];
    const pv = [d[1]*e2[2] - d[2]*e2[1], d[2]*e2[0] - d[0]*e2[2], d[0]*e2[1] - d[1]*e2[0]], det = e1[0]*pv[0] + e1[1]*pv[1] + e1[2]*pv[2]; if (Math.abs(det) < 1e-12) continue;
    const tv = [o[0] - P[a], o[1] - P[a + 1], o[2] - P[a + 2]], u = (tv[0]*pv[0] + tv[1]*pv[1] + tv[2]*pv[2])/det; if (u < 0 || u > 1) continue;
    const qv = [tv[1]*e1[2] - tv[2]*e1[1], tv[2]*e1[0] - tv[0]*e1[2], tv[0]*e1[1] - tv[1]*e1[0]], v = (d[0]*qv[0] + d[1]*qv[1] + d[2]*qv[2])/det; if (v < 0 || u + v > 1) continue;
    const tt = (e2[0]*qv[0] + e2[1]*qv[1] + e2[2]*qv[2])/det; if (tt > 0 && tt < (far || 1e4)) out.push(tt); }
  return out.sort((a, b) => a - b); }

async function coreTests(C){
  const K = C.store, S = K.settings, make = require("./models/manifold.js"), M = await (make.default || make)({ wasmBinary:fs.readFileSync(path.join(__dirname, "models/manifold.wasm")) }); M.setup();
  const support = s => { const j = C.joinSolid(M, s); return C.analyzePrint([{ name:"a", slot:0, pos:j.pos, idx:j.idx }], { overhang:45, bridge:10 }); };
  console.log("\nevery setting at its ends");
  {
    const cases = [], bad = [], needs = [];
    for (const kind of S.kind.opts) for (const e of kind === "bin" ? [{ nx:2, ny:1 }, { nx:1, ny:2, cy:2, magnets:true }] : [{}]){ const B = { kind, ...e }; cases.push(B);
      for (const [k, sp] of Object.entries(S)){ if (k === "kind" || !K.shown(k, K.clean(B))) continue; if (Array.isArray(sp)) cases.push({ ...B, [k]:sp[1] }, { ...B, [k]:sp[2] }); else if (sp.text) cases.push({ ...B, [k]:"" }, { ...B, [k]:"M3 × 12, Åäö/%:.-+,".repeat(12) }); else cases.push({ ...B, [k]:!K.clean(B)[k] }); } }
    cases.push({ units:2, cx:10, cy:10, wall:3 }, { nx:6, ny:6, units:16, magnets:true, cx:1 }, { kind:"base", gx:16, gy:16, magnets:true }, { kind:"drawer", dw:60, dd:60, cx:10, cy:10, wall:3 }, { kind:"drawer", dw:900, dd:900, cx:1, cy:1, dh:150 });
    let n = 0; const seen = new Set();
    for (const c of cases) for (const w of K.make(c).plan.written || []) if (w && (C.checkMesh(w.solid).open || !(C.signedVolume(w.solid) > 0))) bad.push(`${JSON.stringify(c)} letters`);
    for (const c of cases) for (const p of K.make(c).printed){ n++; const s = p.solid;
      if (C.checkMesh(s).open || !(C.signedVolume(s) > 0) || [...s.pos].some(x => !Number.isFinite(x)) || Math.abs(C.solidBounds(s).mn[1]) > 1e-3) bad.push(`${JSON.stringify(c)} ${p.name}`);
      const key = `${s.idx.length}|${C.signedVolume(s).toFixed(1)}`; if (seen.has(key) || s.idx.length > 200000) continue; seen.add(key);
      // a bin's feet leave a small notch where two meet at its edge, which a slicer bridges: nothing bigger
      const big = support(s).flats.filter(f => f.kind === "support" && f.area > 8); if (big.length) needs.push(`${JSON.stringify(c)} ${big[0].area.toFixed(0)} mm² at ${big[0].y.toFixed(1)}`); }
    check(!bad.length, `${cases.length} sets, ${n} parts: each closed, outward, finite and on the bed`, bad.slice(0, 3).join(" | ") || "none open");
    check(!needs.length, `none of the ${seen.size} different shapes needs support`, needs.slice(0, 4).join(" | ") || "none");
  }
  console.log("\nbins sit in the plate, and on each other");
  {
    const bin = K.make({ nx:2, ny:1, units:3 }).printed[0].solid, base = K.make({ kind:"base", gx:2, gy:1 }).printed[0].solid, mag = K.make({ kind:"base", gx:2, gy:1, magnets:true }).printed[0].solid;
    const meet = (a, b, dy, dx) => { const cut = C.cutBase(M, a), t = C.transformSolid(b, 1, dx || 0, dy, 0), r = C.cutSolid(cut, [{ solid:t, keep:false }]).removed[0]; C.cutFree(cut); return r; };
    check(meet(base, bin, 0.001) < 1e-3, "a bin set down in the plate rests on its foot and touches nothing else");
    check(meet(base, bin, 0.001, 0.2) < 1e-3 && meet(base, bin, 0.001, 0.6) > 1, "it has about a third of a millimetre to move, no more");
    check(meet(mag, bin, 3.201) < 1e-3, "the same in a plate with magnets, 3.2 mm higher");
    check(meet(bin, bin, 21.001) < 1e-3, "a bin on top of another sits in its lip, exactly three steps of 7 mm up");
    const b = C.solidBounds(bin); check(near(b.size[0], 83.5, 0.01) && near(b.size[2], 41.5, 0.01) && near(b.mx[1], 25.1, 0.01), "two squares are 83.5 mm wide and one 41.5, half a millimetre under the grid", b.size.map(v => v.toFixed(1)).join(" × "));
    // the foot, against the published profile: 35.6 mm at the bed, 37.2 from 0.8 mm up, 41.5 at the top
    const one = K.make({ nx:1, ny:1 }).printed[0].solid, at = y => { const h = hits(one, [-50, y, 0.3], [1, 0, 0]); return h[h.length - 1] - h[0]; };
    check(near(at(0.05), 35.7, 0.02) && near(at(1.7), 37.2, 0.02) && near(at(4), 40, 0.02) && near(at(10), 41.5, 0.02), "the foot has Gridfinity's profile", [0.05, 1.7, 4, 10].map(y => at(y).toFixed(2)).join(", "));
  }
  console.log("\ninside");
  {
    const m = K.make({ nx:3, ny:2, units:6, cx:3, cy:2 }), s = m.printed[0].solid, P = m.plan, deep = (x, z) => hits(s, [x, 100, z], [0, -1, 0])[0];
    const cell = [P.cw + 1.2, P.cd + 1.2], c = (i, j) => [(i - 1)*cell[0], (j - 0.5)*cell[1]];
    check([0, 1, 2].every(i => [0, 1].every(j => near(100 - deep(...c(i, j)), 6.2, 0.02))), "six compartments, each open down to the floor, 6.2 mm up", `${P.cw.toFixed(1)} × ${P.cd.toFixed(1)} mm`);
    check([-0.5, 0.5].every(i => 100 - deep(i*cell[0], c(0, 0)[1]) > 40.5) && 100 - deep(c(1, 0)[0], 0) > 40.5, "with a wall between them");
    const plain = K.make({ nx:3, ny:2, units:6, cx:3, cy:2, ledge:false, scoop:false }).printed[0].solid, zb = -P.D/2 + 1.2 + 6, zf = P.D/2 - 1.2 - 4;
    check(near(100 - deep(0, zb), 40.9, 0.02) && near(100 - hits(plain, [0, 100, zb], [0, -1, 0])[0], 6.2, 0.02), "the label's ledge is at the back, and goes when it is turned off");
    check(100 - deep(0, zf) > 7 && near(100 - hits(plain, [0, 100, zf], [0, -1, 0])[0], 6.2, 0.02), "the scoop is at the front, and goes too");
    const mg = K.make({ nx:1, ny:1, magnets:true }).printed[0].solid, up = (x, z) => hits(mg, [x, -1, z], [0, 1, 0])[0] - 1;
    check([[13, 13], [-13, 13], [13, -13], [-13, -13]].every(([x, z]) => near(up(x, z), 2.4, 0.02)) && near(up(0, 0), 0, 0.02), "four holes in the foot for magnets, 26 mm apart and 2.4 mm deep");
    const mb = K.make({ kind:"base", gx:1, gy:1, magnets:true }).printed[0].solid, dn = (x, z) => 100 - hits(mb, [x, 100, z], [0, -1, 0])[0];
    check(near(dn(13, 13), 0.8, 0.02) && near(dn(0, 0), 3.2, 0.02), "and four in the plate under them");
  }
  console.log("\nnames on the ledge");
  {
    const m = K.make({ nx:3, cx:3, names:"m3, m4 ,m5" }), w = m.plan.written[0], b = C.solidBounds(w.solid), s = m.printed[0].solid, P = m.plan, top = 35 - 1.1, h = C.solidBounds(s);
    check(m.plan.written.length === 1 && w.words === "M3, M4, M5" && near(b.mx[1], top + 0.6, 0.01) && near(b.mn[1], top - 0.02, 0.01), "three names, 0.6 mm out of the ledge", `${w.words}, from ${b.mn[1].toFixed(2)} to ${b.mx[1].toFixed(2)} mm`);
    // every point of the letters stands on the ledge, clear of the lip's 2.6 mm at the back and of its front edge
    const zs = [...w.solid.pos].filter((v, i) => i % 3 === 2), xs = [...w.solid.pos].filter((v, i) => i % 3 === 0), back = h.mn[2] + 2.6, on = [];
    for (let i = 0; i < w.solid.pos.length; i += 9*Math.max(1, Math.floor(w.solid.pos.length/900))) on.push(near(100 - hits(s, [w.solid.pos[i], 100, w.solid.pos[i + 2]], [0, -1, 0])[0], top, 0.02));
    check(Math.min(...zs) >= back + 0.5 && Math.max(...zs) <= back + P.ledge - 0.5 && on.every(Boolean), "all of it on the ledge, half a millimetre or more from its edges", `${(Math.min(...zs) - back).toFixed(1)} and ${(back + P.ledge - Math.max(...zs)).toFixed(1)} mm`);
    const mid = [-1, 0, 1].map(i => i*(P.cw + 1.2)), groups = mid.map(c => xs.filter(x => Math.abs(x - c) < P.cw/2 - 0.9)); check(groups.reduce((a, g) => a + g.length, 0) === xs.length && groups.every((g, i) => g.length && near((Math.min(...g) + Math.max(...g))/2, mid[i], 0.6)), "each in the middle of its own compartment, inside its walls");
    const full = K.make({ nx:2, ny:1, units:3, names:"SCREWS, NUTS" }), all = C.mergeSolids([full.printed[0].solid, full.plan.written[0].solid]), cut = C.cutBase(M, C.joinSolid(M, all)), hit = C.cutSolid(cut, [{ solid:C.transformSolid(full.printed[0].solid, 1, 0, 21.001, 0), keep:false }]).removed[0]; C.cutFree(cut);
    check(hit < 1e-3, "a bin still stacks on top without touching the names", `${hit.toFixed(4)} mm³`);
    const words = x => K.make(x).plan.written.map(q => q && q.words).join(" | "), wide = x => C.solidBounds(K.make(x).plan.written[0].solid).size[0];
    check(words({ count:3, names:"A, B, C" }) === "A | B | C" && words({ count:2, cx:2, names:"A, B, C" }) === "A, B | C" && words({ count:2, names:"A" }) === "A | ", "one name each when there are no more names than bins, else one for each compartment");
    const last = C.solidBounds(K.make({ count:2, cx:2, names:"A, B, C" }).plan.written[1].solid); check(last.mx[0] < 0, "the last bin's only name is over its own compartment", `x ${last.mn[0].toFixed(1)} to ${last.mx[0].toFixed(1)}`);
    const c1 = C.solidBounds(K.make({ cx:2, names:"RESISTORS 10K" }).plan.written[0].solid); check(near((c1.mn[0] + c1.mx[0])/2, 0, 0.6) && wide({ cx:2, names:"RESISTORS 10K" }) > 60, "a single name goes across the whole bin, over the wall between", `${c1.size[0].toFixed(0)} mm wide`);
    check(/too long/.test(K.make({ nx:1, cx:2, names:"PHILLIPS SCREWS, B" }).info.warn.join()) && /1 name left over/.test(K.make({ names:"A, B, C" }).info.warn.join()), "a name too long to read, and one too many, are pointed out");
    check(!K.make({ names:"" }).plan.written.length && !K.make({ ledge:false }).plan.written.length && !K.make({ names:" , ," }).plan.written.length, "no names, no letters");
  }
  console.log("\npieces for your bed, and a drawer filled");
  {
    const big = K.make({ kind:"base", gx:9, gy:7 }, [256, 256, 256]), small = K.make({ kind:"base", gx:9, gy:7 }, [180, 180, 180]), fits = (m, b) => m.printed.every(p => { const s = C.solidBounds(p.solid).size; return s[0] <= b && s[2] <= b; });
    const squares = m => m.printed.reduce((a, p) => { const s = C.solidBounds(p.solid).size; return a + Math.round(s[0]/42)*Math.round(s[2]/42); }, 0);
    check(fits(big, 256) && fits(small, 180) && squares(big) === 63 && squares(small) === 63 && small.printed.length > big.printed.length, "a 9 × 7 plate in pieces that fit the bed, every square there once", `${big.printed.length} pieces, ${small.printed.length} on a 180 mm bed`);
    const dr = K.make({ kind:"drawer", dw:620, dd:410, cx:6, cy:3, play:1.5 }), w = Math.max(...dr.printed.map(p => p.name.slice(-1))), row = dr.printed.filter(p => /A\d$/.test(p.name)).reduce((a, p) => a + C.solidBounds(p.solid).size[0] + 0.4, 0);
    check(near(row, 617, 0.01) && fits(dr, 256), "trays side by side fill the drawer to the room you leave", `${dr.printed.length} trays, a row of them ${row.toFixed(1)} mm in 620`);
    const one = K.make({ kind:"drawer", dw:600, dd:100, cx:1 }); check(one.plan.cx === 3 && /bigger than your printer/.test(one.info.warn.join()), "a compartment wider than the bed is divided, and it says so");
    check(!K.make({ nx:1, cx:6 }).info.ok, "compartments too narrow for a finger are pointed out");
    const c = K.clean({ kind:"constructor", nx:"7e9", ny:null, units:{}, lip:1, cx:-2, extra:2 }); check(c.kind === "bin" && c.nx === 6 && c.ny === 1 && c.units === 5 && c.lip === true && c.cx === 1 && !("extra" in c), "odd settings are put right");
  }
}

(async () => {
  global.window = global; global.earcut = require("earcut"); require("./src/core.js");
  await coreTests(global.PRCore);
  if (process.env.CORE !== "1"){
    console.log("\nin the app");
    const env = require("./tools-test-env.js")(path.resolve(process.argv[2] || "index.html")), W = env.window, sleep = ms => new Promise(r => setTimeout(r, ms));
    for (let i = 0; i < 1500 && !(W.MakerForge && !W.MakerForge.busy && W.MakerForge.parts.length); i++) await sleep(20);
    const MF = W.MakerForge, D = W.document, C = MF.core, settle = async () => { await sleep(80); for (let i = 0; i < 1500; i++){ if (!MF.busy){ await sleep(80); if (!MF.busy) return; } await sleep(20); } };
    const start = async k => { [...D.querySelectorAll("#presetGallery button.preset")].find(b => b.dataset.k === k).click(); await settle(); };
    for (const [k, kind, parts] of [["Storage bin", "bin", 2], ["Bin baseplate", "base", 1], ["Drawer tray", "drawer", 2]]){
      await start(k); for (let i = 0; i < 300 && !MF.print; i++) await sleep(20); await sleep(50);
      const bad = MF.checks.list.filter(r => r.k === "bad" || (r.k !== "ok" && /Bigger|float|support/i.test(r.t)));
      check(MF.state.base.type === "store" && MF.state.base.store.set.kind === kind && MF.parts.length === parts && MF.parts.every(p => !C.checkMesh(p.solid).open && C.solidBounds(p.solid).mn[1] > -0.01) && !bad.length, `the ${k} quick start: ${parts} part${parts > 1 ? "s" : ""}, closed, on the bed, no supports asked for`, bad.map(r => r.t).join(", ") || MF.parts.map(p => p.name).join(", "));
    }
    check(!D.querySelector("#presetGallery .objcard[data-k=store]"), "the object itself isn't shown twice: the bin's quick start stands for it");
    await start("Storage bin"); MF.state.base.store.set.count = 9; await MF.rebuild(false); await settle();
    const nine = MF.parts.filter(p => p.key !== "letters"), letters = MF.parts.filter(p => p.key === "letters");
    check(letters.length === 2 && letters.every((p, i) => p.slot === 1 && p.plate === nine[i].plate && Math.abs(C.solidBounds(p.solid).mn[1] - 33.88) < 0.02 && C.solidBounds(p.solid).mn[0] > C.solidBounds(nine[i].solid).mn[0] && C.solidBounds(p.solid).mx[0] < C.solidBounds(nine[i].solid).mx[0]), "the names in the second filament, each on its own bin", letters.map(p => p.name).join(", "));
    check(nine.length === 9 && nine.every(p => Number.isInteger(p.plate)), "nine bins, laid out on plates", `${new Set(MF.parts.map(p => p.plate)).size} plate(s)`);
    const inp = D.querySelector("#projInput"), open = async t => { const f = new W.File([t], "p.json", { type:"application/json" }), r0 = MF.rev;
      Object.defineProperty(inp, "files", { value:[f], configurable:true }); inp.dispatchEvent(new W.Event("change")); for (let i = 0; i < 100 && MF.rev === r0; i++) await sleep(30); await settle(); };
    const was = JSON.stringify(MF.state.base.store); await open(MF.projectPayload(true)); check(JSON.stringify(MF.state.base.store) === was && MF.parts.length === 11, "a saved project brings them all back");
    const st = JSON.parse(MF.projectPayload()).state; st.base.store = { set:{ kind:"bin", nx:1e9, count:4, names:"<b>x</b>, " + "Ö".repeat(400) }, secondSlot:9e9 }; await open(JSON.stringify({ app:"Maker Forge", v:6, state:st }));
    { const S = MF.state.base.store; check(S.set.nx === 6 && S.set.names.length === 240 && !/[<>]/.test(S.set.names) && S.secondSlot === 15 && MF.parts.filter(p => p.key === "bin").length === 4, "a hostile project: markup and huge numbers are cleaned, and it builds", `${S.set.names.length} letters`); }
    check(env.errors.length === 0, "no page errors", env.errors.join(" | "));
  }
  console.log(fails ? `\n${fails} FAILED` : "\nall passed");
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
