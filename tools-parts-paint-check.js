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
  const o = await start(browser, { width: 1400, height: 900 }), { page, settle, st } = o, out = [], ok = (...a) => out.push(a);
  for (const k of ["birdhouse", "flower", "fume"]) {
    await page.evaluate(k => { [...document.querySelectorAll("#tabs button")].find(b => b.dataset.k === "make").click(); const s = document.querySelector("#objectSel"); s.value = k; s.dispatchEvent(new Event("change")); }, k); await page.waitForTimeout(300); await settle();
    const look = () => page.evaluate(() => { const c = window.MakerForge.camera.position; return [c.x, c.y, c.z].map(v => v.toFixed(1)).join(); }), a = await look();
    await page.evaluate(() => [...document.querySelectorAll("#tabs button")].find(b => b.dataset.k === "paint").click()); await page.waitForTimeout(300); await settle(); await page.click('#paintDock [data-d="t-fill"]'); await page.waitForTimeout(200); await settle();
    const spot = await page.evaluate(() => { const r = document.querySelector("#view canvas").getBoundingClientRect(); for (let y = 0.3; y < 0.8; y += 0.03) for (let x = 0.2; x < 0.8; x += 0.03) { const q = { clientX: r.left + x * r.width, clientY: r.top + y * r.height }; if (document.elementFromPoint(q.clientX, q.clientY).tagName === "CANVAS" && window.MakerForge.paint.hit(q)) return [q.clientX, q.clientY]; } return null; });
    let s = null; if (spot) { await page.mouse.move(...spot); await page.mouse.down(); await page.mouse.up(); await settle(); s = await st(); }
    await page.evaluate(() => [...document.querySelectorAll("#tabs button")].find(b => b.dataset.k === "make").click()); await page.waitForTimeout(200);
    ok(spot && s.ops.length === 1 && s.area[1] > 5 && (await look()) === a, `${k}: its parts can be painted, and the other tabs show it put together as before`, s && s.area[1] && s.area[1].toFixed(0) + " mm²"); await page.evaluate(() => { window.MakerForge.state.paint.ops = []; });
  }
  ok(!o.errs.length, "no errors", o.errs.join("; ") || undefined); await o.ctx.close(); return ["\nobjects shown put together", out];
}
(async () => {
  const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader", "--ignore-gpu-blocklist"] });
  try { for (const [title, out] of await Promise.all([desktop(browser), phone(browser), together(browser)])) { console.log(title); out.forEach(a => check(...a)); } }
  catch (e) { console.error(e); fails++; }
  await browser.close(); fs.rmSync(dir, { recursive: true, force: true }); console.log(fails ? `\n${fails} FAILED` : "\nall passed"); process.exit(fails ? 1 : 0);
})();
