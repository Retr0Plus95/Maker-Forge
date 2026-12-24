// Home and garden (Session 99): PRCore.home in Node (every setting at its ends for each kind: every part closed, outward, finite and on
// the bed, no support; the hook's and the bracket's thickness worked out again here from the load; the screws' holes and the drain holes
// open, checked with rays; two brackets on one plate that don't touch; pots that lean and twist no more than prints; the letters Å, Ä, Ö;
// cleaning), then the Home and garden object and its quick starts in the app (CORE=1 skips it).
// Usage: node tools-home-test.js index.html     (CORE=1 for the library only)
const path = require("path");
let fails = 0;
const check = (ok, what, detail) => { console.log(`  ${ok ? "ok  " : "FAIL"} ${what}${detail !== undefined ? `  (${detail})` : ""}`); if (!ok) fails++; };
// the faces a ray from o along d (unit) crosses before `far`
function hits(sol, o, d, far){ const P = sol.pos, I = sol.idx; let n = 0;
  for (let t = 0; t < I.length; t += 3){ const a = 3*I[t], b = 3*I[t + 1], c = 3*I[t + 2];
    const e1 = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], e2 = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]];
    const pv = [d[1]*e2[2] - d[2]*e2[1], d[2]*e2[0] - d[0]*e2[2], d[0]*e2[1] - d[1]*e2[0]], det = e1[0]*pv[0] + e1[1]*pv[1] + e1[2]*pv[2]; if (Math.abs(det) < 1e-12) continue;
    const tv = [o[0] - P[a], o[1] - P[a + 1], o[2] - P[a + 2]], u = (tv[0]*pv[0] + tv[1]*pv[1] + tv[2]*pv[2])/det; if (u < 0 || u > 1) continue;
    const qv = [tv[1]*e1[2] - tv[2]*e1[1], tv[2]*e1[0] - tv[0]*e1[2], tv[0]*e1[1] - tv[1]*e1[0]], v = (d[0]*qv[0] + d[1]*qv[1] + d[2]*qv[2])/det; if (v < 0 || u + v > 1) continue;
    const tt = (e2[0]*qv[0] + e2[1]*qv[1] + e2[2]*qv[2])/det; if (tt > 0 && tt < far) n++; }
  return n; }

function coreTests(C){
  const K = C.home, S = K.settings, near = (a, b, t) => Math.abs(a - b) <= t;
  const sup = p => C.analyzePrint([{ name:p.name, slot:0, pos:p.solid.pos, idx:p.solid.idx }], { overhang:45, bridge:10 }).overhang.area;
  console.log("\nevery setting at its ends, for each thing to make");
  {
    const more = { hook:[{}, { fix:"tape" }, { fix:"door" }], bracket:[{}], planter:S.shape.opts.map(shape => ({ shape })), label:[{}, { way:"along" }], cable:[{}, { cableFix:"screws" }], plate:S.size.opts.map(size => ({ size, holes:2 })) };
    const cases = [], bad = [], needs = [];
    for (const kind of Object.keys(K.kinds)) for (const e of more[kind]){ const B = { kind, ...e }; cases.push(B);
      for (const [k, sp] of Object.entries(S)){ if (k === "kind" || k in e || !K.shown(k, K.clean(B))) continue;
        if (Array.isArray(sp)) cases.push({ ...B, [k]:sp[1] }, { ...B, [k]:sp[2] }); else if (sp.bool) cases.push({ ...B, [k]:!sp.def }); else if (sp.text) cases.push({ ...B, [k]:"" }, { ...B, [k]:"ÅKERBÄR, RÖD LÖK, A" }); else sp.opts.forEach(o => cases.push({ ...B, [k]:o })); } }
    cases.push({ kind:"planter", across:240, tall:30, taper:50, shape:"square", twist:120, rim:true }, { kind:"planter", across:40, tall:240, potWall:6, drains:12, drain:15 }, { kind:"cable", cable:2, cables:1, neck:60, cableFix:"screws", screw:"5", holderT:6 },
      { kind:"cable", cable:14, cables:10, neck:100 }, { kind:"plate", size:"own", plateW:40, plateH:40, screwGap:220, holes:3, hole:45, screw:"5" }, { kind:"hook", load:25, reach:90, width:10, plateTall:30, lip:0, screw:"5" }, { kind:"bracket", shelf:60, depth:250, wide:16, screw:"5", brackets:2 });
    let n = 0; const seen = new Set();
    for (const c of cases){ const m = K.make(c);
      for (const p of m.printed){ n++;
        for (const s of [p.solid, p.letters].filter(Boolean)) if (C.checkMesh(s).open || !(C.signedVolume(s) > 0) || [...s.pos].some(x => !Number.isFinite(x))) bad.push(`${JSON.stringify(c)} ${p.name}`);
        if (Math.abs(C.solidBounds(p.solid).mn[1]) > 1e-3) bad.push(`${JSON.stringify(c)} ${p.name} off the bed`);
        const key = `${p.key}|${C.signedVolume(p.solid).toFixed(1)}`; if (seen.has(key)) continue; seen.add(key);      // the same shape again
        if (p.key !== "saucer" || m.settings.shape === "round") if (!/^label/.test(p.key)){ const a = sup(p); if (a > 2) needs.push(`${JSON.stringify(c)} ${p.name} ${a.toFixed(0)}`); } } }
    check(!bad.length, `${cases.length} sets, ${n} parts (and their letters): each closed, outward, finite and on the bed`, bad.slice(0, 3).join(" | ") || "none open");
    check(!needs.length, `none of the ${seen.size} different shapes needs support`, needs.slice(0, 4).join(" | ") || "none");
  }
  console.log("\nwhat they hold");
  {
    const g = 9.81, st = { pla:10, petg:9, asa:7.5 }, bad = [];
    for (const material of Object.keys(st)) for (const [load, reach, width] of [[1, 30, 18], [3, 35, 18], [8, 50, 25]]){ const m = K.make({ kind:"hook", material, load, reach, width });
      const T = Math.max(4, Math.ceil(Math.sqrt(6*load*g*reach/(width*st[material]))*2)/2), kg = width*T*T*st[material]/6/reach/g;
      if (!near(m.info.thick, T, 1e-9) || !near(m.info.holds, kg, 1e-6) || !m.info.checks[0].ok) bad.push(`${material} ${load} kg: ${m.info.thick} mm, ${T} here`); }
    check(!bad.length, "a hook's arm is as thick as bending asks, worked out again here", bad.join(" | ") || "nine hooks");
    const thin = K.make({ kind:"hook", load:10, thick:4 }), big = K.make({ kind:"hook", load:25, reach:90, width:10 });
    check(!thin.info.ok && /thicker or wider/.test(thin.info.warn.join()) && !big.info.ok && big.info.thick === 26, "one too thin for its load, or a load no arm here takes, fails its check and says what to change");
    const kgs = [1, 5, 15, 40].map(shelf => K.make({ kind:"bracket", shelf })), more = K.make({ kind:"bracket", shelf:40, brackets:4 });
    check(kgs.every(m => m.info.ok && m.info.holds >= m.settings.shelf) && kgs.every((m, i) => !i || m.info.thick >= kgs[i - 1].info.thick) && more.info.thick < kgs[3].info.thick, "brackets grow with the shelf's load, and thinner ones do when more share it", kgs.map(m => `${m.settings.shelf} kg: ${m.info.thick} mm`).join(", ") + `; 40 kg on four: ${more.info.thick} mm`);
    const tape = K.make({ kind:"hook", fix:"tape", load:3 }), light = K.make({ kind:"hook", fix:"tape", load:0.2, plateTall:120, width:30 });
    check(!tape.info.ok && light.info.ok, "foam tape is told off for 3 kg, and passes for 0.2 kg on a big plate", tape.info.checks[1].why);
  }
  console.log("\nholes you can put a screw through, and water out of");
  {
    const m = K.make({ kind:"hook" }), H = m.plan, w = H.w, sol = m.printed[0].solid, b = C.solidBounds(sol);
    // through the back plate (x) at each screw's height: nothing in the way, on the screw's axis; plastic beside it
    const free = []; for (let z = b.mn[2] + 1; z < b.mx[2] - 1; z += 0.5) if (!hits(sol, [b.mn[0] - 1, w/2, z], [1, 0, 0], 300)) free.push(z);
    const runs = free.filter((z, i) => !i || z - free[i - 1] > 0.6).length;
    check(runs === 2, "the hook's back plate has two open holes, with nothing in front of them", `${runs} open, ${free.length*0.5} mm of the height`);
    const br = K.make({ kind:"bracket" }), bs = br.printed[0].solid, bb = C.solidBounds(bs), y = br.plan.ws + (br.plan.w - br.plan.ws)/2, wall = [], shelf = [];
    for (let z = 1; z < bb.mx[2]; z += 0.5) if (!hits(bs, [bb.mn[0] - 1, y, z], [1, 0, 0], 400)) wall.push(z);
    for (let x = 1; x < bb.mx[0]; x += 0.5) if (!hits(bs, [x, y, bb.mn[2] - 1], [0, 0, 1], 400)) shelf.push(x);
    const groups = L => L.filter((v, i) => !i || L[i] - L[i - 1] > 0.6).length;
    check(groups(wall) === 2 && groups(shelf) === 2, "a screwdriver reaches all four of the bracket's screws, past the strut", `${groups(wall)} to the wall, ${groups(shelf)} to the shelf`);
    const pot = K.make({ kind:"planter", drains:5 }), ps = pot.printed[0].solid, inner = 120*0.75/2; let open = 0, n = 0;
    for (let i = 0; i < 24; i++){ const a = i/24*Math.PI*2, r = (inner - 2.4 - 3.5 - 2)*0.65; n++; if (!hits(ps, [r*Math.cos(a), -5, r*Math.sin(a)], [0, 1, 0], 200)) open++; }
    check(open >= 5 && open < 15 && hits(ps, [0, -5, 0], [0, 1, 0], 200) === 2, "the pot's five drain holes go through its floor, and only they do", `${open} of ${n} rays`);
    const lit = K.make({ kind:"planter", taper:100, rim:false, across:100, tall:100, potWall:2 }).plan.litres;
    check(near(lit, Math.PI*48*48*97.6*0.9/1e6, 0.02), "and the soil it holds is its inside, filled to 90%", `${lit.toFixed(2)} litres`);
    const pl = K.make({ kind:"plate", size:"eu", holes:1, hole:20 }).printed[0].solid;
    check([[30, 0], [-30, 0], [0, 0], [0, 9]].every(([x, z]) => !hits(pl, [x, -5, z], [0, 1, 0], 50)) && [[0, 12], [20, 0], [34.5, 0]].every(([x, z]) => hits(pl, [x, -5, z], [0, 1, 0], 50) === 2), "a European wall plate has its screws 60 mm apart and its cable hole in the middle");
  }
  console.log("\npots that print, names that read");
  {
    const lean = (shape, over) => { const m = K.make({ kind:"planter", shape, twist:120, ...over }); return [m.plan.twist, m.info.warn.join()]; };
    check(lean("square")[0] < 120 && /held to/.test(lean("square")[1]) && lean("round")[0] === 0, "a twist too steep to print is held, and said", `square ${lean("square")[0]}°`);
    check(/foot is made/.test(K.make({ kind:"planter", tall:30, across:200, taper:50 }).info.warn.join()), "a wall that would lean out more than 45° gets a wider foot, and says so");
    const w = t => C.strokeText(t, 0, 0, 6, false).segs.length, hgt = t => { const s = C.strokeText(t, 0, 0, 6, false).segs; return Math.max(...s.flatMap(q => [q[1], q[3]])); };
    check(["Å", "Ä", "Ö", "É", "Ü"].every(ch => w(ch) > 0 && hgt(ch) <= 3.25) && w("RÖD") > w("RD"), "Å, Ä, Ö, É and Ü are drawn, no taller than the other letters");
    const L = K.make({ kind:"label", names:"mynta, , Vitlök,persilja;<b>" });
    check(L.printed.length === 3 && L.printed.map(p => p.words).join() === "MYNTA,VITLÖK,PERSILJAB" && L.printed.every(p => p.letters), "a label for each name, empty ones left out", L.printed.map(p => p.words).join(", "));
    const c = K.clean({ kind:"__proto__", load:"1e9", reach:NaN, names:5, saucer:"yes", drains:-4, extra:1, shape:["round"], count:Infinity });
    check(c.kind === "hook" && c.load === 25 && c.reach === 35 && c.names === "BASIL, MINT, THYME" && c.saucer === true && c.drains === 0 && !("extra" in c) && c.shape === "round" && c.count === 1, "odd settings are put right");
  }
}
async function nestTest(C){
  console.log("\ntwo brackets on one plate");
  const make = require("./models/manifold.js"), M = await (make.default || make)({ wasmBinary:require("fs").readFileSync(path.join(__dirname, "models/manifold.wasm")) }); M.setup();
  const bad = []; let n = 0;
  for (const over of [{}, { depth:60 }, { depth:250 }, { shelf:60 }, { shelf:1 }, { wide:60, screw:"5" }, { thick:30, depth:60 }, { thick:5 }]){
    const m = C.home.make({ kind:"bracket", ...over }), s = m.printed[0].solid, t = C.affineSolid(s, [-1,0,0, 0,1,0, 0,0,-1], [m.plan.nest[0], 0, m.plan.nest[1]]);
    const cut = C.cutBase(M, s), r = C.cutSolid(cut, [{ solid:t, keep:false }]); n++;
    const kept = r.removed[0]; C.cutFree(cut);
    if (r.bad[0] || kept > 1e-3) bad.push(`${JSON.stringify(over)} ${kept.toFixed(1)}`);
  }
  check(!bad.length, `${n} pairs, one turned to face the other: they never touch`, bad.join(" | ") || "none");
}

(async () => {
  global.window = global; global.earcut = require("earcut"); require("./src/core.js");
  coreTests(global.PRCore);
  try { await nestTest(global.PRCore); } catch (err){ check(false, "two brackets on one plate", err.message); }
  if (process.env.CORE !== "1"){
    console.log("\nin the app");
    const file = path.resolve(process.argv[2] || "index.html"), env = require("./tools-test-env.js")(file), W = env.window, sleep = ms => new Promise(r => setTimeout(r, ms));
    for (let i = 0; i < 1500 && !(W.MakerForge && !W.MakerForge.busy && W.MakerForge.parts.length); i++) await sleep(20);
    const MF = W.MakerForge, D = W.document, C = MF.core, settle = async () => { await sleep(80); for (let i = 0; i < 1500; i++){ if (!MF.busy){ await sleep(80); if (!MF.busy) return; } await sleep(20); } };
    const start = async k => { [...D.querySelectorAll("#presetGallery button.preset")].find(b => b.dataset.k === k).click(); await settle(); };
    const solids = () => MF.parts.every(p => !C.checkMesh(p.solid).open && C.solidBounds(p.solid).mn[1] > -0.01);
    for (const [k, kind, parts] of [["Flowerpot", "planter", 2], ["Plant labels", "label", 6], ["Wall hook", "hook", 1], ["Shelf bracket", "bracket", 2]]){
      await start(k); const bad = MF.checks.list.filter(r => r.k === "bad" || /Bigger|float|support/i.test(r.t));
      check(MF.state.base.type === "home" && MF.state.base.home.set.kind === kind && MF.parts.length === parts && solids() && !bad.length, `the ${k} quick start: ${parts} part${parts > 1 ? "s" : ""}, closed, on the bed, nothing wrong`, bad.map(r => r.t).join(", ") || MF.parts.map(p => p.name).join(", "));
    }
    const plates = new Set(MF.parts.map(p => p.plate)); check(plates.size === 1, "its two brackets share a plate");
    MF.state.base.home.set.count = 5; await MF.rebuild(false); await settle();
    check(MF.parts.length === 5 && new Set(MF.parts.map(p => p.plate)).size === 3, "five of them take three plates");
    await start("Plant labels"); const slots = MF.parts.map(p => p.slot);
    check(new Set(slots).size === 2 && MF.parts.filter(p => /^Letters/.test(p.name)).every(p => p.slot === MF.state.base.home.secondSlot), "a label's letters are in the second filament");
    // every setting in the panel changes the model
    const text = D.querySelector('#panel input.txt'); text.value = "åkerbär, vitlök"; text.dispatchEvent(new W.Event("input")); await sleep(400); await settle();
    check(MF.parts.map(p => p.name).join() === "Label ÅKERBÄR,Letters ÅKERBÄR,Label VITLÖK,Letters VITLÖK", "names typed in the panel become labels, Å and Ö too", MF.parts.map(p => p.name).join(", "));
    const inp = D.querySelector("#projInput"), open = async t => { const f = new W.File([t], "p.json", { type:"application/json" }), r0 = MF.rev;
      Object.defineProperty(inp, "files", { value:[f], configurable:true }); inp.dispatchEvent(new W.Event("change")); for (let i = 0; i < 100 && MF.rev === r0; i++) await sleep(30); await settle(); };
    const saved = MF.projectPayload(true); MF.state.base.home.set.names = "X"; await open(saved); check(MF.state.base.home.set.names === "ÅKERBÄR, VITLÖK" && MF.parts.length === 4, "a saved project keeps them");
    const st = JSON.parse(MF.projectPayload()).state; st.base.home = { set:{ kind:"hook", load:1e9, reach:"<img src=x>", material:"__proto__", count:1e9 }, secondSlot:-4 }; await open(JSON.stringify({ app:"Maker Forge", v:6, state:st }));
    { const S = MF.state.base.home; check(S.set.load === 25 && S.set.reach === 35 && S.set.material === "petg" && S.set.count === 12 && S.secondSlot === 0 && MF.parts.length === 12, "a hostile project: markup and huge numbers are cleaned, and it builds"); }
    check(env.errors.length === 0, "no page errors", env.errors.join(" | "));
  }
  console.log(fails ? `\n${fails} FAILED` : "\nall passed");
  process.exit(fails ? 1 : 0);
})();
