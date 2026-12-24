// Painting part by part with a real mouse, a finger and the keyboard (Session 98), in Chromium: the part under the pointer
// lights up, a click paints it, Enter paints the parts like it, − and + change its size, a drag turns the view and paints
// nothing; quick clicks undo one at a time; a fast stroke has no gaps, one that leaves the model and comes back paints no line
// across, Shift draws a straight one, and one inside a part stays there; the phone's tools fit the screen. Part of npm run
// check:browser. OUT= a folder for pictures.
//   node tools-parts-paint-check.js index.html
const { chromium } = require("playwright"); const fs = require("fs"), path = require("path"), os = require("os");
const NM = path.join(__dirname, "node_modules"), OUT = process.env.OUT;
const LIBS = [[/three@[\d.]+\/build\/three\.min\.js/, "three/build/three.min.js"], [/OrbitControls\.js/, "three/examples/js/controls/OrbitControls.js"],
  [/earcut@[\d.]+\/dist\/earcut\.min\.js/, "earcut/dist/earcut.min.js"], [/jszip@[\d.]+\/dist\/jszip\.min\.js/, "jszip/dist/jszip.min.js"]];
let fails = 0; const check = (ok, what, got) => { console.log(`${ok ? "  ok  " : "  FAIL"} ${what}${got !== undefined ? "  (" + got + ")" : ""}`); if (!ok) fails++; };
// the test figure as an STL file (z up)
const file = path.resolve(process.argv[2] || "index.html"), html = fs.readFileSync(file, "utf8"), i0 = html.indexOf("(function (global) {");
globalThis.earcut = require("earcut"); new Function(html.slice(i0, html.indexOf("</script>", i0)))();
const f = require("./tools-paint-figure.js")(globalThis.PRCore).figure(1), T = globalThis.PRCore.meshTopology(f.solid), cls = f.truth(T), dir = fs.mkdtempSync(path.join(os.tmpdir(), "mf-parts-")), stl = path.join(dir, "figure.stl");
{ const s = f.solid, n = s.idx.length / 3, d = Buffer.alloc(84 + 50 * n); d.writeUInt32LE(n, 80); let o = 84;
  for (let t = 0; t < n; t++) { o += 12; for (let k = 0; k < 3; k++) { const i = 3 * s.idx[3 * t + k]; d.writeFloatLE(s.pos[i], o); d.writeFloatLE(-s.pos[i + 2], o + 4); d.writeFloatLE(s.pos[i + 1], o + 8); o += 12; } o += 2; } fs.writeFileSync(stl, d); }
const mid = name => { const p = f.names.indexOf(name), c = [0, 0, 0]; let a = 0; for (let t = 0; t < T.n; t++) if (cls[t] === p) { a += T.area[t]; for (let k = 0; k < 3; k++) c[k] += T.cen[3 * t + k] * T.area[t]; } return c.map(v => v / a); };
const lo = [1e9, 1e9, 1e9]; for (let i = 0; i < f.solid.pos.length; i++) lo[i % 3] = Math.min(lo[i % 3], f.solid.pos[i]);
const MID = Object.fromEntries(["left arm", "body", "hair", "left leg", "base"].map(n => [n, mid(n).map((v, k) => v - lo[k])]));

async function start(browser, size, touch) {
  const ctx = await browser.newContext({ viewport: size, hasTouch: !!touch }), page = await ctx.newPage(), errs = [];
  await page.route(/cdn\.jsdelivr\.net/, r => { const l = LIBS.find(([re]) => re.test(r.request().url())); return l ? r.fulfill({ status: 200, contentType: "application/javascript", body: fs.readFileSync(path.join(NM, l[1])) }) : r.abort(); });
  page.on("pageerror", e => errs.push(e.message));
  await page.goto("file://" + file); await page.waitForFunction(() => window.MakerForge && window.MakerForge.rev > 0 && !window.MakerForge.busy, null, { timeout: 60000 }); await page.evaluate(() => { const u = window.MakerForge.ui; if (u) u.starts(false); });     // Start from opens by itself the first time
  const settle = () => page.evaluate(async () => { const MF = window.MakerForge, sleep = ms => new Promise(q => setTimeout(q, ms)); for (let i = 0; i < 2400; i++) { if (!MF.busy) { await sleep(60); if (!MF.busy) return; } await sleep(25); } });
  const r0 = await page.evaluate(() => window.MakerForge.rev); await page.setInputFiles("#stlInput", stl); await page.waitForFunction(r => window.MakerForge.rev > r && !window.MakerForge.busy, r0, { timeout: 120000 }); await settle();
  await page.evaluate(() => { [...document.querySelectorAll("#tabs button")].find(b => b.dataset.k === "paint").click(); document.getElementById("vFront").click(); }); await settle();
  // until the view stands still
  const still = () => page.evaluate(async () => { const c = window.MakerForge.camera.position; let last = ""; for (let i = 0; i < 100; i++) { const k = [c.x, c.y, c.z].map(v => v.toFixed(3)).join(); if (k === last) return; last = k; await new Promise(q => setTimeout(q, 120)); } }); await still();
  // where a point of the figure is on the screen
  const at = p => page.evaluate(p => { const MF = window.MakerForge, s = MF.parts[0].solid, lo = [1e9, 1e9, 1e9]; for (let i = 0; i < s.pos.length; i++) lo[i % 3] = Math.min(lo[i % 3], s.pos[i]);
    const g = MF.parts[0].mesh || null, v = MF.camera.position.clone(); v.set(p[0] + lo[0], p[1] + lo[1], p[2] + lo[2]); if (g && g.localToWorld) g.localToWorld(v); v.project(MF.camera); const r = document.querySelector("#view canvas").getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; }, p);
  const st = () => page.evaluate(() => { const MF = window.MakerForge, P = MF.paint, k = P.part.pick, q = k.hot, c = MF.camera.position; return { ops: MF.state.paint.ops.map(o => ({ k: o.k, slot: o.slot, n: (o.at || o.pts || []).length, inside: !!o.in })), hot: q ? { at: q.at, of: q.stops.length } : null, lit: P.previewCount, twins: k.last ? k.last.twins.length : 0, area: P.info.area, cam: [c.x, c.y, c.z], say: document.querySelector(".pd-say").textContent }; });
  const over = async (x, y) => { await page.mouse.move(x - 4, y - 3); await page.mouse.move(x, y); await page.waitForTimeout(60); };
  const pic = async n => { if (OUT) { fs.mkdirSync(OUT, { recursive: true }); await page.screenshot({ path: path.join(OUT, n + ".png") }); } };
  return { ctx, page, errs, settle, still, at, st, over, pic };
}
async function desktop(browser) {
  const o = await start(browser, { width: 1400, height: 900 }), { page, settle, st, over, pic } = o, out = [], ok = (...a) => out.push(a);
  const arm = await o.at(MID["left arm"]), body = await o.at(MID.body), hair = await o.at(MID.hair), leg = await o.at(MID["left leg"]), n = async () => (await st()).ops.length;
  await page.click('#paintDock [data-d="t-part"]'); await page.waitForTimeout(200); await settle();
  await over(...arm); let s = await st(); ok(s.hot && s.lit > 100 && !s.ops.length, "pointing at an arm lights it up, and paints nothing yet", `${s.lit} triangles, size ${s.hot && s.hot.at + 1} of ${s.hot && s.hot.of}`);
  await page.waitForTimeout(700); s = await st(); ok(/colour change/.test(s.say), "resting there says what it would cost", s.say); await pic("part-hover");
  await page.keyboard.press("2"); await over(...arm); await page.mouse.down(); await page.mouse.up(); await settle(); s = await st(); const one = s.area[1];
  ok(s.ops.length === 1 && s.ops[0].k === "part" && one > 200, "a click paints it", `${one && one.toFixed(0)} mm²`); ok(s.twins === 1 && /Paint it too/.test(s.say), "and the other arm is suggested", s.say); await pic("part-suggest");
  await page.keyboard.press("Enter"); await settle(); s = await st(); ok(s.ops.length === 1 && s.ops[0].n === 2 && s.area[1] > one * 1.6, "Enter paints that one too, in the same step", `${s.area[1].toFixed(0)} mm²`);
  await page.keyboard.press("3"); await over(...body); await page.mouse.down(); await page.mouse.up(); await page.keyboard.press("4"); await over(...hair); await page.mouse.down(); await page.mouse.up(); await settle(); s = await st();
  ok(s.ops.map(q => q.slot).join() === "1,2,3", "the body and the hair, one straight after the other, in the colours of keys 3 and 4"); const h0 = s.area[3], k0 = s.hot; await page.waitForTimeout(500);
  await page.keyboard.press(k0 && k0.at > 0 ? "-" : "+"); await settle(); s = await st(); ok(s.ops.length === 3 && s.area[3] !== h0, "− or + straight after changes the part just painted", `${h0.toFixed(0)} → ${(s.area[3] || 0).toFixed(0)} mm²`); await pic("part-painted");
  await page.waitForTimeout(500); await page.keyboard.press("Control+z"); await settle(); await page.keyboard.press("Control+z"); await settle(); s = await st(); ok(s.ops.map(q => q.slot).join() === "1,2" && s.ops[0].n === 2, "undo goes back one step at a time: the size, then the hair", s.ops.map(q => q.k + " " + q.slot).join(", "));
  const c0 = s.cam, n0 = s.ops.length; await page.mouse.move(...leg); await page.mouse.down(); await page.mouse.move(leg[0] + 90, leg[1] + 5, { steps: 6 }); await page.mouse.up(); await settle(); s = await st();
  ok(s.ops.length === n0 && Math.hypot(...s.cam.map((v, k) => v - c0[k])) > 1, "a drag turns the view and paints nothing");
  const clear = async () => { for (let i = 0; i < 12 && await n(); i++) { await page.keyboard.press("Control+z"); await settle(); } }; await clear(); ok(!(await n()), "undo goes all the way back to the plain model");
  await page.evaluate(() => document.getElementById("vFront").click()); await settle(); await o.still();
  // the brush. drop: the last stroke off again, with Undo at once (within 0.4 s of a stroke it used to take the one before it too)
  const drop = async () => { const k = (await st()).ops.length; await page.keyboard.press("Control+z"); await settle(); const now = (await st()).ops.length; if (now !== k - 1) ok(false, "Undo straight after a stroke takes off that stroke only", `${k} steps → ${now}`); };
  const stroke = async (a, b, steps, mods) => { if (mods) await page.keyboard.down(mods); await page.mouse.move(...a); await page.mouse.down(); await page.mouse.move(...b, { steps }); await page.mouse.up(); if (mods) await page.keyboard.up(mods); await settle(); };
  await page.keyboard.press("b"); await page.keyboard.press("2"); await page.evaluate(() => { window.MakerForge.paint.ui.r = 2; });
  const top = [body[0], body[1] - 45], low = [body[0], body[1] + 40]; await stroke(top, low, 40); const slow = (await st()).area[1]; await drop();
  await stroke(top, low, 1); s = await st(); ok(s.area[1] > slow * 0.9 && s.area[1] < slow * 1.1, "a stroke in one jump is painted like a slow one", `${s.area[1].toFixed(0)} against ${slow.toFixed(0)} mm²`); await drop();
  { const box = await page.evaluate(() => { const r = document.querySelector("#view canvas").getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }), away = [box[0] + 40, body[1]], k0 = await n(); await page.waitForTimeout(450); await page.mouse.move(...arm); await page.mouse.down(); await page.mouse.move(arm[0] - 2, arm[1] + 6, { steps: 3 }); await page.mouse.move(...away, { steps: 6 }); await page.mouse.move(leg[0] - 60, leg[1], { steps: 4 }); await page.mouse.move(...leg, { steps: 4 }); await page.mouse.up(); await settle(); s = await st();
    const b = s.ops.slice(k0), jump = await page.evaluate(k => Math.max(...window.MakerForge.state.paint.ops.slice(k).map(o => Math.max(0, ...o.pts.slice(1).map((p, i) => Math.hypot(...p.map((v, j) => v - o.pts[i][j]))))), 0), k0);
    ok(b.length >= 2 && jump < 8, "a stroke that leaves the model and comes back elsewhere paints no line between", `${b.length} pieces, the longest gap ${jump.toFixed(1)} mm`);
    await page.waitForTimeout(450); await page.keyboard.press("Control+z"); await settle(); ok((await n()) === k0, "and one undo takes all of it back"); }
  await stroke(top, top, 1); const a1 = (await st()).area[1]; await stroke(low, low, 1, "Shift"); s = await st(); ok(s.area[1] > slow * 0.85 && a1 < slow * 0.6, "Shift and a click draws a straight line from where the last stroke stopped", `${a1.toFixed(0)} → ${s.area[1].toFixed(0)} mm²`);
  await clear(); await page.evaluate(() => { window.MakerForge.paint.ui.r = 6; }); const armDown = [arm[0] - 4, arm[1] + 30];
  await stroke(arm, armDown, 5); const free = (await st()).area[1]; await drop(); await page.keyboard.press("s"); await over(...arm); await stroke(arm, armDown, 5); s = await st();
  ok(s.ops.length && s.ops[s.ops.length - 1].inside && s.area[1] > 50 && s.area[1] < free * 0.97, "S keeps a wide brush inside the arm", `${s.area[1].toFixed(0)} mm², ${free.toFixed(0)} without`); await pic("brush-inside");
  ok(!o.errs.length, "no errors", o.errs.join("; ") || undefined); await o.ctx.close(); return ["with a mouse and the keyboard", out];
}
async function phone(browser) {
  const o = await start(browser, { width: 390, height: 844 }, true), { page, settle, st, pic } = o, out = [], ok = (...a) => out.push(a);
  await page.tap('#paintDock [data-d="t-part"]'); await settle(); await page.waitForTimeout(400); await page.evaluate(() => document.getElementById("vFront").click()); await o.still();
  const g = await page.evaluate(() => { const r = q => { const b = document.querySelector(q).getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; }; return { stage: r(".stage"), dock: r(".pd-main"), wide: document.documentElement.scrollWidth }; });
  ok(g.dock.l >= 0 && g.dock.r <= 390 && g.dock.b <= g.stage.b && g.wide <= 390, "the tools fit a phone, with nothing sideways", `${Math.round(g.dock.r - g.dock.l)} × ${Math.round(g.dock.b - g.dock.t)} px`);
  const body = await o.at(MID.body); await page.touchscreen.tap(...body); await settle(); let s = await st(); ok(s.ops.length === 1 && s.ops[0].k === "part", "a tap paints a part", s.area[1] && s.area[1].toFixed(0) + " mm²"); await pic("phone-part");
  const less = await page.evaluate(() => { const b = document.querySelector('#paintDock [data-d="less"]'); return !b.disabled; }), a0 = s.area[1]; await page.tap(`#paintDock [data-d="${less ? "less" : "more"}"]`); await settle(); s = await st(); ok(s.ops.length === 1 && s.area[1] !== a0, "and − or + changes its size", `${a0.toFixed(0)} → ${(s.area[1] || 0).toFixed(0)} mm²`);
  ok(!o.errs.length, "no errors", o.errs.join("; ") || undefined); await o.ctx.close(); return ["\non a phone", out];
}
// things drawn put together (the bird house, the lamp, the extractor): until Session 98 no paint tool could touch them
async function together(browser) {
  const o = await start(browser, { width: 1400, height: 900 }), { page, settle, st, pic } = o, out = [], ok = (...a) => out.push(a);
  for (const k of ["birdhouse", "flower", "fume"]) {
    await page.evaluate(k => { [...document.querySelectorAll("#tabs button")].find(b => b.dataset.k === "make").click(); const s = document.querySelector("#objectSel"); s.value = k; s.dispatchEvent(new Event("change")); }, k); await page.waitForTimeout(300); await settle();
    const look = () => page.evaluate(() => { const c = window.MakerForge.camera.position; return [c.x, c.y, c.z].map(v => v.toFixed(1)).join(); }), a = await look();
    await page.evaluate(() => [...document.querySelectorAll("#tabs button")].find(b => b.dataset.k === "paint").click()); await page.waitForTimeout(300); await settle(); await page.click('#paintDock [data-d="t-fill"]'); await page.waitForTimeout(200); await settle();
    const spot = await page.evaluate(() => { const r = document.querySelector("#view canvas").getBoundingClientRect(); for (let y = 0.3; y < 0.8; y += 0.03) for (let x = 0.2; x < 0.8; x += 0.03) { const q = { clientX: r.left + x * r.width, clientY: r.top + y * r.height }; if (document.elementFromPoint(q.clientX, q.clientY).tagName === "CANVAS" && window.MakerForge.paint.hit(q)) return [q.clientX, q.clientY]; } return null; });
    let s = null; if (spot) { await page.mouse.move(...spot); await page.mouse.down(); await page.mouse.up(); await settle(); s = await st(); }
    await page.evaluate(() => [...document.querySelectorAll("#tabs button")].find(b => b.dataset.k === "make").click()); await page.waitForTimeout(200);
    ok(spot && s.ops.length === 1 && s.area[1] > 5 && (await look()) === a, `${k}: its parts can be painted, and the other tabs show it put together as before`, s && s.area[1] && s.area[1].toFixed(0) + " mm²"); await page.evaluate(() => { window.MakerForge.state.paint.ops = []; });
  }
  // painted as it stands (Session 100). hits: the parts under a row of points; open: another object on the Paint tab, seen from the front
  const E = f => page.evaluate(f), open = async k => { await page.evaluate(k => { window.MakerForge.state.paint.ops = []; [...document.querySelectorAll("#tabs button")].find(b => b.dataset.k === "make").click(); const s = document.querySelector("#objectSel"); s.value = k; s.dispatchEvent(new Event("change")); }, k); await page.waitForTimeout(300); await settle();
    await E(() => { [...document.querySelectorAll("#tabs button")].find(b => b.dataset.k === "paint").click(); document.getElementById("vFront").click(); }); await page.waitForTimeout(100); await o.still(); };
  const find = (key, how) => page.evaluate(([key, how]) => { const MF = window.MakerForge, r = document.querySelector("#view canvas").getBoundingClientRect(), got = []; for (let y = 0.1; y < 0.85; y += 0.012) for (let x = 0.2; x < 0.8; x += 0.012) { const q = { clientX: r.left + x * r.width, clientY: r.top + y * r.height }; if (document.elementFromPoint(q.clientX, q.clientY).tagName !== "CANVAS") continue; const h = MF.paint.hit(q), p = h && MF.parts[h.part]; if (p && p.own.key === key) got.push([q.clientX, q.clientY]); } if (!got.length) return null; const c = [0, 1].map(k => got.reduce((a, q) => a + q[k], 0) / got.length); return how === "all" ? got : got.sort((a, b) => Math.hypot(a[0] - c[0], a[1] - c[1]) - Math.hypot(b[0] - c[0], b[1] - c[1]))[0]; }, [key, how || ""]);
  const paintOf = slot => page.evaluate(slot => { const a = {}; for (const p of window.MakerForge.parts) { if (!p.paint) continue; let n = 0; for (let t = 0; t < p.paint.length; t++) if (p.paint[t] === slot) n += p.pc.topo.area[t]; if (n) a[p.own.key + p.own.n] = Math.round(n); } return a; }, slot);
  await open("birdhouse"); { const d0 = await E(() => window.MakerForge.helper.done); await page.keyboard.press("b"); await page.keyboard.press("3"); const roof = await find("roof"), front = await find("front"); await page.mouse.move(roof[0] - 3, roof[1]); await page.mouse.move(...roof);
    await page.waitForFunction(() => window.MakerForge.paint.previewCount > 0, null, { timeout: 30000 }); ok((await E(() => window.MakerForge.helper.done)) > d0, "resting on the roof shows the brush there once the helper thread has cut it small"); await pic("together-house");
    // from the roof down over its edge onto the front
    await page.mouse.down(); await page.mouse.move(...front, { steps: 25 }); await page.mouse.up(); await settle(); const a = await paintOf(2), ops = await E(() => window.MakerForge.state.paint.ops.map(q => q.on)); ok(a.roof0 > 50 && a.front0 > 50 && !ops.includes("frame"), "one stroke from the roof onto the front paints both", `${JSON.stringify(a)}, in ${ops.length} pieces`);
    await page.keyboard.press("Control+z"); await settle(); ok(!(await E(() => window.MakerForge.state.paint.ops.length)) && !Object.keys(await paintOf(2)).length, "and one Undo takes it off both");
    await page.mouse.move(front[0] - 20, front[1] - 10); await page.mouse.down(); await page.mouse.move(front[0] + 20, front[1] - 10, { steps: 6 }); await page.mouse.up(); await settle();
    const file = await E(async () => { const MF = window.MakerForge, zip = await MF.paint.buildZip(MF.exportParts(), "house"), n = Object.keys(zip.files).find(k => /bambu.*\.3mf$/.test(k)), z = await window.JSZip.loadAsync(await zip.file(n).async("uint8array")); let c = 0; for (const k of Object.keys(z.files)) if (/\.model$/.test(k)) c += ((await z.file(k).async("string")).match(/paint_color="/g) || []).length; return { n, c }; });
    ok(file.c > 50, "and the paint is in the file for the slicer", `${file.c} painted triangles in ${file.n}`); ok(await E(() => document.querySelector("#paintDock .pd-alike").hidden), "nothing to paint alike on a house"); ok(await E(() => { const c = window.MakerForge.camera.position, t = window.MakerForge.controls.target; return Math.abs(c.x - t.x) < 0.01 && Math.abs(c.y - t.y) < 0.01 && c.z > t.z + 50; }), "the house is still seen from the front, as it was when the painting began"); }
  await open("flower"); { await page.keyboard.press("b"); await page.keyboard.press("3"); const pt = await find("petal"), vis = await E(() => !document.querySelector("#paintDock .pd-alike").hidden), dot = async () => { await page.mouse.move(pt[0] - 2, pt[1]); await page.mouse.down(); await page.mouse.move(pt[0] + 6, pt[1] + 4, { steps: 4 }); await page.mouse.up(); await settle(); };
    await dot(); const a = await paintOf(2), v = Object.values(a); ok(vis && v.length === 6 && Math.max(...v) - Math.min(...v) <= 3, "a stroke on a petal is on all six", JSON.stringify(a)); await pic("together-lamp");
    await page.keyboard.press("Control+z"); await settle(); await page.click("#paintDock .pd-alike"); await dot(); const b = await paintOf(2); ok(Object.keys(b).length === 1, "with All alike off, on that one", JSON.stringify(b)); await page.click("#paintDock .pd-alike"); }
  await open("fume"); { await page.keyboard.press("b"); await page.keyboard.press("3"); const knob = await E(() => { const MF = window.MakerForge; let k = null; MF.scene.traverse(m => { if (m.userData && m.userData.bought === "Knob") k = m; }); k.geometry.computeBoundingBox(); const v = k.geometry.boundingBox.getCenter(MF.camera.position.clone()); k.localToWorld(v); v.project(MF.camera); const r = document.querySelector("#view canvas").getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; });
    ok(!(await page.evaluate(q => window.MakerForge.paint.hit({ clientX: q[0], clientY: q[1] }), knob)), "the knob is in the way: nothing behind it is painted through it"); }
  ok(!o.errs.length, "no errors", o.errs.join("; ") || undefined); await o.ctx.close(); return ["\nobjects shown put together", out];
}
// a smooth ball, with a round patch that is only another colour: the parts are found on the helper thread, and the Part tool finds the patch (Session 100)
async function colours(browser) {
  const o = await start(browser, { width: 1400, height: 900 }), { page, settle, pic } = o, out = [], ok = (...a) => out.push(a);
  await page.evaluate(async () => {
    const N = 96, M = 48, v = [], f = [], at = (i, j) => 1 + j * N + (i % N); window.MakerForge.paint.part.helperMin = 1000;
    for (let j = 0; j <= M; j++) for (let i = 0; i < N; i++) { const a = 2 * Math.PI * i / N, b = Math.PI * (j + 0.5) / (M + 1) , x = 20 * Math.sin(b) * Math.cos(a), y = 20 * Math.sin(b) * Math.sin(a), z = 20 * Math.cos(b), red = Math.hypot(x, z) < 8 && y < 0; v.push(`v ${x} ${y} ${z} ` + (red ? "0.85 0.15 0.15" : "0.92 0.88 0.78")); }
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) f.push(`f ${at(i, j)} ${at(i, j + 1)} ${at(i + 1, j + 1)}`, `f ${at(i, j)} ${at(i + 1, j + 1)} ${at(i + 1, j)}`);
    for (let i = 1; i < N - 1; i++) f.push(`f ${at(0, 0)} ${at(i, 0)} ${at(i + 1, 0)}`, `f ${at(0, M)} ${at(i + 1, M)} ${at(i, M)}`);
    await window.MakerForge.paint.importModel(new File([v.concat(f).join("\n")], "ball.obj")); }); await page.waitForTimeout(300); await settle();
  await page.evaluate(() => { [...document.querySelectorAll("#tabs button")].find(b => b.dataset.k === "paint").click(); document.getElementById("vFront").click(); }); await page.waitForTimeout(200); await settle(); await o.still();
  const c = await page.evaluate(() => { const r = document.querySelector("#view canvas").getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  await page.keyboard.press("p"); await page.mouse.move(c[0] + 6, c[1]); await page.mouse.move(c[0], c[1]); await page.waitForFunction(() => { const p = window.MakerForge.parts[0], b = p.pc.base || p.pc; return b.canon && b.canon.parts && !window.MakerForge.paint.part.jobs; }, null, { timeout: 30000 }).catch(() => {}); await settle(); await page.mouse.move(c[0] + 3, c[1] + 2); await page.waitForTimeout(250); await pic("ball-hover");
  await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(200); await settle(); await pic("ball-painted");
  const r = await page.evaluate(() => { const MF = window.MakerForge, p = MF.parts[0], q = MF.state.paint.ops.find(x => x.k === "part"), b = p.pc.base || p.pc; let a = 0; if (q) { const T = p.pc.topo; for (let t = 0; t < T.n; t++) { const z = p.paint[t]; if (z === q.slot && Math.hypot(T.cen[3 * t] - q.at[0][0], T.cen[3 * t + 1] - q.at[0][1], T.cen[3 * t + 2] - q.at[0][2]) < 25) a += T.area[t]; } } return { step: !!q, share: q && q.at[0][6], helper: !!(b.canon && b.canon.parts && !b.canon.onPage), a }; });
  const want = (1 - Math.sqrt(1 - 0.16)) / 2; ok(r.step && r.helper, "a click with the Part tool on a patch that is only another colour", `share of the ball ${r.share && r.share.toFixed(3)}`); ok(r.step && Math.abs(r.share / want - 1) < 0.35, "takes the patch, not the ball", `the patch is ${want.toFixed(3)} of it`);
  const n = await page.evaluate(() => { const MF = window.MakerForge, m = MF.state.paint.ops.find(x => x.k === "model"); return { pal: m.pal.length, used: new Set(MF.parts[0].paint).size, size: document.querySelector("#paintDock").textContent.match(/Size \d+ of (\d+)/) }; });
  ok(n.pal === 2 && n.used === 2, "it opened in two filaments, none for the line in between", `${n.pal} colours`); ok(n.size && +n.size[1] <= 8, "with a handful of sizes to go through", n.size && n.size[0]);
  ok(!o.errs.length, "no errors", o.errs.join("; ") || undefined); await o.ctx.close(); return ["\na model with its own colours", out];
}
// fewer colour changes (Session 100): a standing sign with a picture on its front, what the Layers page offers, and each offer pressed with the mouse
async function fewer(browser) {
  const o = await start(browser, { width: 1400, height: 900 }), { page, settle, pic } = o, out = [], ok = (...a) => out.push(a);
  await page.evaluate(async () => {
    const W = 120, H = 80, v = [], f = [], near = (x, z, a, b, r) => Math.hypot(x - a, z - b) < r;
    const col = (x, z) => near(x, z, 30, 20, 9) ? "0.76 0.18 0.12" : near(x, z, 9, 16, 1.4) || near(x, z, 51, 25, 1.4) ? "0.87 0.36 0.28" : near(x, z, 12, 34, 0.6) || near(x, z, 50, 5, 0.6) ? "0.07 0.39 0.25" : "0.95 0.94 0.9";
    const at = (i, j, back) => 1 + (back ? (W + 1) * (H + 1) : 0) + j * (W + 1) + i;
    for (const y of [0, 6]) for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) v.push(`v ${i / 2} ${y} ${j / 2} ${y ? "0.95 0.94 0.9" : col(i / 2, j / 2)}`);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { f.push(`f ${at(i, j)} ${at(i + 1, j)} ${at(i + 1, j + 1)}`, `f ${at(i, j)} ${at(i + 1, j + 1)} ${at(i, j + 1)}`, `f ${at(i, j, 1)} ${at(i + 1, j + 1, 1)} ${at(i + 1, j, 1)}`, `f ${at(i, j, 1)} ${at(i, j + 1, 1)} ${at(i + 1, j + 1, 1)}`); }
    const side = (a, b, c, d) => f.push(`f ${a} ${b} ${c}`, `f ${a} ${c} ${d}`);
    for (let i = 0; i < W; i++) { side(at(i, 0), at(i, 0, 1), at(i + 1, 0, 1), at(i + 1, 0)); side(at(i, H), at(i + 1, H), at(i + 1, H, 1), at(i, H, 1)); }
    for (let j = 0; j < H; j++) { side(at(0, j), at(0, j + 1), at(0, j + 1, 1), at(0, j, 1)); side(at(W, j), at(W, j, 1), at(W, j + 1, 1), at(W, j + 1)); }
    await window.MakerForge.paint.importModel(new File([v.concat(f).join("\n")], "sign.obj")); }); await page.waitForTimeout(300); await settle();
  await page.evaluate(() => { [...document.querySelectorAll("#tabs button")].find(b => b.dataset.k === "paint").click(); document.getElementById("vFront").click(); }); await page.waitForTimeout(200); await settle(); await o.still();
  const count = () => page.evaluate(() => { const L = window.MakerForge.checks.layers; return L ? L.changes : 0; }), press = async (sel, text) => { const b = page.locator(sel, text ? { hasText: text } : undefined).first(); await b.scrollIntoViewIfNeeded({ timeout: 4000 }); await b.click({ timeout: 4000 }); await page.waitForTimeout(500); await settle(); };
  await pic("fewer-summary"); const c0 = await count(), said = await page.locator("#paintSummary").innerText();
  ok(/covers (less than )?[\d.]+% and costs about/.test(said), "the paint summary names the colour that costs most for the least", said.split("\n").find(l => /covers/.test(l)));
  // (the interface from 0.74 on opens a page by its name)
  if (await page.evaluate(() => { const u = window.MakerForge.ui; if (!u || !u.open) return false; u.open("Layers and colour changes"); return true; })) { await page.waitForTimeout(500); await settle(); } else await press('#secrail button[data-title^="Layers"]');
  await pic("fewer-page"); const M = await page.evaluate(() => window.MakerForge.paint.savers.merges());
  await press("#layersPage .saver button"); const c1 = await count(); ok(M.length && c1 === c0 - M[0].less, "its button on the Layers page saves what it said", `${c0} → ${c1}`);
  await press("#saverLook"); await pic("fewer-more"); const T = await page.evaluate(() => { const t = window.MakerForge.paint.savers.tried; return { n: t.spots && t.spots.n, way: t.way && { k: t.way.k, changes: t.way.changes } }; });
  ok(T.way && T.way.changes < 0.3 * c1, "standing, it would rather lie down", T.way ? `on its ${T.way.k}: ${T.way.changes} instead of ${c1}` : "nothing"); await press("#layersPage .saver button", "Turn it"); const c2 = await count(); await pic("fewer-turned"); ok(T.way && c2 === T.way.changes, "turned with one click", `${c2} colour changes`);
  const wide = await page.evaluate(() => { const b = document.getElementById("layersPage"); return b.scrollWidth - b.clientWidth; }); ok(wide <= 1, "nothing sticks out of the panel", `${wide} px`);
  ok(!o.errs.length, "no errors", o.errs.join("; ") || undefined); await o.ctx.close(); return ["\nfewer colour changes", out];
}
// the list of the parts found (0.74.1): on a model whose file names its pieces, with the mouse, the keyboard, and on a phone
async function list(browser) {
  const out = [], ok = (...a) => out.push(a), P = f.solid.pos, I = f.solid.idx, L = [];
  for (let i = 0; i < P.length; i += 3) L.push(`v ${P[i]} ${-P[i + 2]} ${P[i + 1]}`);
  f.names.forEach((n, k) => { L.push("g " + n.replace(" ", "_") + "_mesh"); for (let t = 0; t < T.n; t++) if (cls[t] === k) L.push(`f ${I[3 * t] + 1} ${I[3 * t + 1] + 1} ${I[3 * t + 2] + 1}`); });
  const named = path.join(dir, "named.obj"); fs.writeFileSync(named, L.join("\n"));
  for (const phone of [false, true]) {
    const o = await start(browser, phone ? { width: 390, height: 844 } : { width: 1400, height: 900 }, phone), { page, settle, pic } = o, say = phone ? "on a phone: " : "";
    const r0 = await page.evaluate(() => window.MakerForge.rev); await page.setInputFiles("#stlInput", named); await page.waitForFunction(r => window.MakerForge.rev > r && !window.MakerForge.busy, r0, { timeout: 120000 }); await settle();
    await page.evaluate(() => { [...document.querySelectorAll("#tabs button")].find(b => b.dataset.k === "paint").click(); document.getElementById("vFront").click(); const u = window.MakerForge.ui; if (u && u.open) u.open("Auto colour"); }); await page.waitForTimeout(300); await settle(); await o.still();
    const press = async (sel, text) => { const b = page.locator(sel, text ? { hasText: text } : undefined).first(); await b.scrollIntoViewIfNeeded({ timeout: 4000 }); await b.click({ timeout: 4000 }); await page.waitForTimeout(120); await settle(); };
    await press(".methods button", "Parts of the model"); await press("button", "Paint it: parts of the model");
    const rows = () => page.evaluate(() => [...document.querySelectorAll("#partsList .prow-b")].map(b => b.querySelector("b").textContent)), area = () => page.evaluate(() => window.MakerForge.paint.info.area), n = await rows();
    ok(["Head", "Hair", "Body", "Base", "Nose", "Left leg and right leg"].every(x => n.includes(x)), say + "a row for each piece, with the name its file gives it", `${n.length}: ${n.slice(0, 5).join(", ")}…`); await pic(phone ? "list-phone" : "list");
    if (!phone) {
      const row = page.locator("#partsList .prow-b", { hasText: /^Hair/ }).first(); await row.scrollIntoViewIfNeeded(); await row.hover(); await page.waitForTimeout(150); const lit = await page.evaluate(() => { let q = null; window.MakerForge.scene.traverse(m => { if (m.userData && /^row/.test(m.userData.lit || "") && m.visible) q = m; }); return q ? q.geometry.attributes.position.count / 3 : 0; });
      ok(lit > 100, "pointing at a row lights its part up on the model", `${lit} triangles`); await pic("list-hover");
    }
    const slot = phone ? 0 : 1; await press("#partsList .pchip.pick >> nth=" + slot); const a0 = await area(); await press("#partsList .prow-b", /^Hair/); const a1 = await area(), op = await page.evaluate(() => window.MakerForge.state.paint.ops.map(q => [q.k, (q.own || []).length]));
    ok(op.length === 1 && op[0][1] === 1 && (a1[slot] || 0) - (a0[slot] || 0) > 500, say + "a click paints it, in the same step", `${(a0[slot] || 0).toFixed(0)} → ${(a1[slot] || 0).toFixed(0)} mm²`);
    if (!phone) {
      const at = await page.evaluate(() => document.activeElement && document.activeElement.dataset.k); await page.keyboard.press("Tab"); await page.keyboard.press("Tab"); await page.keyboard.press("Enter"); await page.waitForTimeout(120); await settle();
      const now = await page.evaluate(() => ({ own: window.MakerForge.paint.part.rows().rows.filter(r => r.mine).map(r => r.name + " " + r.slot), on: document.activeElement.dataset.k })); ok(at && now.own.join() === "Hair 1,Head 1" && now.on, "the keyboard goes on from there: Tab to the next row, Enter paints it", now.own.join(", "));
      await press("#partsList .prow .icon"); ok((await page.evaluate(() => window.MakerForge.paint.part.rows().rows.filter(r => r.mine).map(r => r.name).join())) === "Head", "↺ gives a part back the colour it had");
    }
    const wide = await page.evaluate(() => { const b = document.getElementById("partsList"), low = [...b.querySelectorAll(".prow-b")].filter(q => q.offsetHeight < 44).length; return [b.scrollWidth - b.clientWidth, low]; }); ok(wide[0] <= 1 && !wide[1], say + "nothing sticks out, and every row is big enough for a finger", `${wide[0]} px`);
    ok(!o.errs.length, say + "no errors", o.errs.join("; ") || undefined); await pic(phone ? "list-phone-after" : "list-after"); await o.ctx.close();
  }
  return ["\nthe list of parts", out];
}
// a shaky hand: the same trembling line drawn with Steady hand off, a little and a lot (Session 100)
async function steady(browser) {
  const o = await start(browser, { width: 1400, height: 900 }), { page, settle, pic } = o, out = [], ok = (...a) => out.push(a);
  await page.evaluate(() => { [...document.querySelectorAll("#tabs button")].find(b => b.dataset.k === "make").click(); const s = document.querySelector("#objectSel"); s.value = "cylinder"; s.dispatchEvent(new Event("change")); }); await page.waitForTimeout(300); await settle();
  await page.evaluate(() => { [...document.querySelectorAll("#tabs button")].find(b => b.dataset.k === "paint").click(); document.getElementById("vTop").click(); }); await page.waitForTimeout(200); await settle(); await o.still();
  const c = await page.evaluate(() => { const r = document.querySelector("#view canvas").getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); await page.keyboard.press("b");
  const dock = () => page.evaluate(() => { const b = document.querySelector("#paintDock .pd-steady"); return { on: b.getAttribute("aria-pressed"), shown: !b.hidden }; });
  // 300 px across, up and down by 6 px at every step; how far its points are from one straight line, and where it ends
  const draw = async (name, up) => { await page.evaluate(() => { window.MakerForge.state.paint.ops = []; window.MakerForge.paint.repaint(); }); await page.waitForTimeout(120); await settle();
    await page.mouse.move(c[0] - 150, c[1]); await page.mouse.down(); for (let i = 1; i <= 60; i++) await page.mouse.move(c[0] - 150 + 5 * i, c[1] + (i === 60 ? 0 : i % 4 < 2 ? 6 : -6)); const line = await page.evaluate(() => document.querySelector(".areaSel .over").getAttribute("d")); if (name) await pic(name); await page.mouse.up(); await settle();
    return page.evaluate(line => { const MF = window.MakerForge, P = MF.state.paint.ops.flatMap(q => q.pts), z = P.slice(3, -1).map(q => q[2]), m = z.reduce((a, v) => a + v, 0) / z.length, x = P.map(q => q[0]); return { off: Math.sqrt(z.reduce((a, v) => a + (v - m) ** 2, 0) / z.length), from: Math.min(...x), to: Math.max(...x), n: P.length, line, gone: !document.querySelector(".areaSel .over").getAttribute("d") }; }, line); };
  const a = await draw(); await page.keyboard.press("w"); const d1 = await dock(), b = await draw("steady"); await page.evaluate(() => [...document.querySelectorAll(".seg button")].find(q => q.textContent === "A lot").click()); const e = await draw(); await page.keyboard.press("w"); const d0 = await dock();
  ok(d1.shown && d1.on === "true" && d0.on === "false", "the 〰 button, and W, turn it on and off"); ok(b.off < 0.35 * a.off && e.off < 0.2 * a.off, "a trembling line comes out straighter", [a, b, e].map(q => q.off.toFixed(3)).join(" → ") + " mm off");
  ok([b, e].every(q => Math.abs(q.to - a.to) < 0.6 && Math.abs(q.from - a.from) < 0.6), "and still starts and ends where the hand did", [a, b, e].map(q => `${q.from.toFixed(1)}…${q.to.toFixed(1)}`).join(", ")); ok(!a.line && /^M.*L/.test(b.line) && b.gone, "a line shows the string while drawing, and goes after");
  ok(!o.errs.length, "no errors", o.errs.join("; ") || undefined); await o.ctx.close(); return ["\na steady hand", out];
}
(async () => {
  const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader", "--ignore-gpu-blocklist"] });
  try { const only = (process.env.ONLY || "desktop,phone,together,steady,colours,fewer,list").split(","); runs = Object.entries({ desktop, phone, together, steady, colours, fewer, list }).filter(([k]) => only.includes(k));
    // three pages at a time: six at once made each too slow to follow the mouse
    for (let i = 0; i < runs.length; i += 3) for (const [title, out] of await Promise.all(runs.slice(i, i + 3).map(([, run]) => run(browser)))) { console.log(title); out.forEach(a => check(...a)); } }
  catch (e) { console.error(e); fails++; }
  await browser.close(); fs.rmSync(dir, { recursive: true, force: true }); console.log(fails ? `\n${fails} FAILED` : "\nall passed"); process.exit(fails ? 1 : 0);
})();
