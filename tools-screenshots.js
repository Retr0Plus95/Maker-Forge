// Screenshots for the README and the user manual: opens the built app in Chromium (Playwright), sets up each
// scene from a quick start's example and saves JPEGs to docs/manual/ and docs/images/. Run it after the look
// of the app or an example changes:
//
//   node tools-screenshots.js index.html        (ONLY=overview,gallery for just some)
//
// Needs Playwright with Chromium, like tools-browser-check.js.
"use strict";
const fs = require("fs"), path = require("path"), { execSync } = require("child_process");

function loadPlaywright() {
  try { return require("playwright"); } catch (e) {}
  try { return require(path.join(execSync("npm root -g", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim(), "playwright")); } catch (e) {}
  console.error("Playwright is not installed: npm i --no-save playwright && npx playwright install chromium");
  process.exit(2);
}
const { chromium } = loadPlaywright();
const FILE = path.resolve(process.argv[2] || "index.html"), NM = path.join(__dirname, "node_modules");
const LIBS = [
  [/three@[\d.]+\/build\/three\.min\.js/, "three/build/three.min.js"],
  [/three@[\d.]+\/examples\/js\/controls\/OrbitControls\.js/, "three/examples/js/controls/OrbitControls.js"],
  [/earcut@[\d.]+\/dist\/earcut\.min\.js/, "earcut/dist/earcut.min.js"],
  [/jszip@[\d.]+\/dist\/jszip\.min\.js/, "jszip/dist/jszip.min.js"],
  // Manifold (Session 32), which the app downloads when artwork is engraved or inlaid: from its copy in models/
  [/manifold-3d@[\d.]+\/manifold\.js/, "../models/manifold.js"],
  [/manifold-3d@[\d.]+\/manifold\.wasm/, "../models/manifold.wasm"],
];
const ONLY = process.env.ONLY ? process.env.ONLY.split(",") : null;
const MANUAL = path.join(__dirname, "docs/manual"), IMAGES = path.join(__dirname, "docs/images");
fs.mkdirSync(MANUAL, { recursive: true }); fs.mkdirSync(IMAGES, { recursive: true });
// the photo test's figure, its photos and its GLB (Session 20), made here and handed to the page as files
const { encodePNG } = require("./tools-test-env.js"), TMP = fs.mkdtempSync(path.join(require("os").tmpdir(), "mf-shots-"));
const figureKit = () => { globalThis.earcut = globalThis.earcut || require("earcut"); require(path.join(__dirname, "src", "core.js")); const PC = globalThis.PRCore; return { PC, F: require("./tools-photo-figure.js")(PC) }; };

(async () => {
  const browser = await chromium.launch().catch(() => chromium.launch({ executablePath: "/opt/pw-browsers/chromium" }));
  const open = async (w = 1440, h = 900) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: "light" });
    const page = await ctx.newPage();
    await page.route("**/*", r => { const u = r.request().url(); for (const [re, f] of LIBS) if (re.test(u)) return r.fulfill({ path: path.join(NM, f), contentType: "application/javascript" }); r.continue(); });
    page.on("pageerror", e => console.log("  page error:", e.message));
    await page.goto("file://" + FILE);
    await page.waitForFunction(() => window.MakerForge && !MakerForge.busy, null, { timeout: 120000 }); await page.evaluate(() => { const u = window.MakerForge.ui; if (u) u.starts(false); });     // Start from opens by itself the first time
    return { ctx, page };
  };
  const idle = async page => { await page.waitForTimeout(300); await page.waitForFunction(() => !MakerForge.busy, null, { timeout: 300000 }); await page.waitForTimeout(800); };
  const preset = async (page, k) => { await page.evaluate(k => [...document.querySelectorAll("#presetGallery button.preset")].find(b => b.dataset.k === k).click(), k); await idle(page); };
  const object = async (page, k) => { await page.evaluate(k => { const s = document.querySelector("#objectSel"); s.value = k; s.dispatchEvent(new Event("change")); }, k); await idle(page); };
  const tab = async (page, k) => { await page.click(`#tabs button[data-k="${k}"]`); await page.waitForTimeout(400); };
  const railPage = async (page, re) => {
    await page.evaluate(src => { const t = MakerForge.ui.pages.find(t => new RegExp(src, "i").test(t)); if (t) MakerForge.ui.open(t); }, re); await page.waitForTimeout(400);
  };
  // the Art tab's How it prints section (Raised, Engraved, Inlaid)
  const howItPrints = async page => { await page.evaluate(() => MakerForge.ui.open("How it prints")); await page.waitForTimeout(500); };
  const quiet = page => page.evaluate(() => { document.querySelector("#notice").classList.remove("show"); const a = document.activeElement; if (a && a.blur) a.blur(); });
  const shot = async (page, file, clip) => { await quiet(page); await page.waitForTimeout(200); await page.screenshot({ path: file, type: "jpeg", quality: 84, clip }); console.log("  " + path.relative(__dirname, file)); };

  const scenes = {
    // Session 98: the Part tool on the test figure (one arm painted, the other suggested), then the whole model by its parts
    async parts() {
      const { PC } = figureKit(), f = require("./tools-paint-figure.js")(PC).figure(0.8), s = f.solid, n = s.idx.length / 3, d = Buffer.alloc(84 + 50 * n), file = path.join(TMP, "figure.stl"); d.writeUInt32LE(n, 80);
      for (let t = 0, o = 84; t < n; t++, o += 2) { o += 12; for (let k = 0; k < 3; k++, o += 12) { const i = 3 * s.idx[3 * t + k]; d.writeFloatLE(s.pos[i], o); d.writeFloatLE(-s.pos[i + 2], o + 4); d.writeFloatLE(s.pos[i + 1], o + 8); } } fs.writeFileSync(file, d);
      const { ctx, page } = await open(); await page.setInputFiles("#stlInput", file); await page.waitForFunction(() => MakerForge.state.base.type === "stl" && !MakerForge.busy, null, { timeout: 60000 }); await idle(page);
      await page.evaluate(() => { ["#f0c3a0", "#c8372d", "#27406b", "#5b3a24"].forEach((h, i) => { MakerForge.state.slots[i].hex = h; }); ["Skin", "Red", "Navy", "Brown"].forEach((n, i) => { MakerForge.state.slots[i].name = n; }); MakerForge.rebuild(false); }); await idle(page);
      await tab(page, "paint"); await railPage(page, "Brush and fill"); if (await page.$('#vDim[aria-pressed="true"]')) await page.click("#vDim"); await page.click('#paintDock [data-d="t-part"]'); await idle(page);
      const lo = [1e9, 1e9, 1e9]; for (let i = 0; i < s.pos.length; i++) lo[i % 3] = Math.min(lo[i % 3], s.pos[i]);
      const T = PC.meshTopology(s), cls = f.truth(T), front = name => { const p = f.names.indexOf(name); let b = -1; const c = [0, 0, 0]; let a = 0; for (let t = 0; t < T.n; t++) if (cls[t] === p) { a += T.area[t]; for (let k = 0; k < 3; k++) c[k] += T.cen[3 * t + k] * T.area[t]; } return c.map((v, k) => v / a - lo[k]); };
      const at = p => page.evaluate(p => { const s = MakerForge.parts[0].solid, lo = [1e9, 1e9, 1e9]; for (let i = 0; i < s.pos.length; i++) lo[i % 3] = Math.min(lo[i % 3], s.pos[i]); const v = MakerForge.camera.position.clone(); v.set(p[0] + lo[0], p[1] + lo[1], p[2] + lo[2]).project(MakerForge.camera); const r = document.querySelector("#view canvas").getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; }, front(p));
      for (const [key, name, twins] of [["2", "body"], ["4", "hair"], ["3", "left leg", true], ["2", "left arm"]]) { await page.keyboard.press(key); const [x, y] = await at(name); await page.mouse.move(x - 3, y); await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.up(); await idle(page); if (twins) { await page.keyboard.press("Enter"); await idle(page); } }
      await shot(page, path.join(IMAGES, "paint-parts.jpg"));
      await page.evaluate(() => { MakerForge.state.paint.ops = [{ k: "parts", count: 12, slots: [0, 1, 2, 3], turn: 0 }]; MakerForge.paint.repaint(); }); await railPage(page, "Auto colour"); await idle(page);
      await page.evaluate(() => { const b = [...document.querySelectorAll("#panel .method")].find(b => /^Parts of the model/.test(b.textContent)); if (b) b.click(); }); await idle(page);
      await shot(page, path.join(IMAGES, "paint-parts-auto.jpg")); await ctx.close();
    },
    // the whole app on the Make tab, the iron-on patch example
    async overview() { const { ctx, page } = await open(); await preset(page, "Iron-on patch"); await shot(page, path.join(MANUAL, "overview.jpg")); await ctx.close(); },
    // the Start from window with its pictures, and the app on the phone case
    async sidebar() {
      const { ctx, page } = await open(1440, 1000); await preset(page, "Phone case");
      await shot(page, path.join(IMAGES, "phone-case-example.jpg")); await page.evaluate(() => MakerForge.ui.starts(true)); await page.waitForTimeout(600);
      await page.evaluate(() => { const b = document.querySelector("#startsBody"); if (b) b.scrollTop = 0; });   // from the top: the Find box and the chips
      const box = await (await page.$("#starts")).boundingBox();
      await shot(page, path.join(MANUAL, "start-sidebar.jpg"), { x: box.x, y: box.y, width: box.width, height: Math.min(box.height, 1000 - box.y) }); await ctx.close();
    },
    // Session 99: things from the home and storage libraries, side by side on a plain ground
    async home() {
      const { ctx, page } = await open(1300, 760);
      const lay = (list, file, cam) => page.evaluate(([list, cam]) => {
        const C = window.MakerForge.core, scene = new THREE.Scene(); scene.background = new THREE.Color(0xe9eef3);
        scene.add(new THREE.HemisphereLight(0xffffff, 0x8f99a8, 0.95)); const sun = new THREE.DirectionalLight(0xffffff, 0.6); sun.position.set(-0.6, 1.2, 0.7); scene.add(sun);
        const box = new THREE.Box3(), put = (sol, col, at, turn) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(sol.pos), 3)); g.setIndex([...sol.idx]);
          const flat = g.toNonIndexed(); flat.computeVertexNormals(); const m = new THREE.Mesh(flat, new THREE.MeshStandardMaterial({ color:new THREE.Color(col).convertSRGBToLinear(), roughness:0.7, side:THREE.DoubleSide }));
          m.rotation.set(...(turn || [0, 0, 0])); m.updateMatrixWorld(); const b = new THREE.Box3().setFromObject(m); m.position.set(at[0], at[1] - b.min.y, at[2]); scene.add(m); m.updateMatrixWorld(); box.expandByObject(m); };
        for (const q of list) { const r = C[q.lib].make(q.set).printed; const p = r[q.part || 0]; put(p.solid, q.col, q.at, q.turn); if (p.letters) put(p.letters, q.ink, [q.at[0], q.at[1] + (q.lift || 0), q.at[2]], q.turn);
          const w = C[q.lib].make(q.set).plan.written; if (w && w[0]) put(w[0].solid, q.ink, [q.at[0], q.at[1] + C.solidBounds(w[0].solid).mn[1], q.at[2]]); }
        const c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()).length(), view = new THREE.PerspectiveCamera(26, 1300 / 560, 1, 5000);
        view.position.set(c.x + cam[0] * size, c.y + cam[1] * size, c.z + cam[2] * size); view.lookAt(c);
        const R = new THREE.WebGLRenderer({ antialias:true, preserveDrawingBuffer:true }); R.setPixelRatio(1); R.setSize(1300, 560); R.outputEncoding = THREE.sRGBEncoding; R.render(scene, view); return R.domElement.toDataURL("image/jpeg", 0.86);
      }, [list, cam]).then(u => { fs.writeFileSync(path.join(IMAGES, file), Buffer.from(u.split(",")[1], "base64")); console.log("  docs/images/" + file); });
      const up = [-Math.PI / 2, 0, 0], leaf = 0x3f8f6b, clay = 0xc8714a, cream = 0xf0ead8, night = 0x2b3a4a, gold = 0xe0a63a;
      await lay([{ lib:"home", set:{ kind:"planter", shape:"ribs", twist:30 }, part:0, col:clay, at:[0, 8, 0] }, { lib:"home", set:{ kind:"planter", shape:"ribs", twist:30 }, part:1, col:night, at:[0, 0, 0] },
        { lib:"home", set:{ kind:"bracket" }, col:gold, at:[185, 0, 10] }, { lib:"home", set:{ kind:"hook" }, col:leaf, at:[-150, 0, 20] },
        { lib:"home", set:{ kind:"label", names:"BASIL" }, col:cream, ink:leaf, at:[-150, 0, 105], lift:2.4 }, { lib:"home", set:{ kind:"cable" }, col:night, at:[-60, 0, 125] }, { lib:"home", set:{ kind:"plate", holes:1 }, col:cream, at:[40, 0, 130] }], "home-garden.jpg", [0.08, 0.62, 1.02]);
      await lay([{ lib:"store", set:{ kind:"base", gx:4, gy:2 }, col:night, at:[0, 0, 0] }, { lib:"store", set:{ nx:2, ny:1 }, col:gold, ink:night, at:[-42, 0, -21] }, { lib:"store", set:{ nx:1, ny:1, units:4, cx:1, names:"M3" }, col:leaf, ink:cream, at:[21, 0, -21] },
        { lib:"store", set:{ nx:2, ny:1, units:3, cx:3, names:"10K, 47K, 1M" }, col:cream, ink:leaf, at:[-42, 0, 80] }, { lib:"store", set:{ kind:"drawer", dw:200, dd:150, cx:3, cy:2, dh:40 }, col:clay, at:[215, 0, 20] }], "bins-trays.jpg", [0.06, 0.78, 0.92]);
      await ctx.close();
    },
    // Session 33: the business card's example, front (it prints face down, so the view is turned over) and back, in the
    // app, and the two side by side, close up, for the manual
    async card() {
      const { ctx, page } = await open(); await preset(page, "Business card");
      await railPage(page, "Name and details"); await shot(page, path.join(IMAGES, "business-card.jpg"));
      const close = async () => { await page.evaluate(() => { const MF = window.MakerForge, c = MF.controls, cam = MF.camera, box = new THREE.Box3();
        MF.scene.traverse(o => { if (o.isMesh && o.userData && o.userData.part != null) box.expandByObject(o); });
        const mid = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3()), d = 2.15*Math.max(sz.x, sz.z*1.6);
        c.target.copy(mid); cam.position.set(mid.x, mid.y + d*Math.cos(0.5), mid.z + d*Math.sin(0.5)); c.update(); MF.requestRender(); });
        await page.waitForTimeout(600); return (await (await page.$("#view")).screenshot({ type: "jpeg", quality: 90 })).toString("base64"); };
      const front = await close();
      await page.click("#vFlip"); await page.waitForTimeout(500); await railPage(page, "QR code"); await idle(page);
      await shot(page, path.join(IMAGES, "business-card-back.jpg"));
      const back = await close();
      await ctx.close();
      const c2 = await browser.newContext({ viewport: { width: 1300, height: 600 } }), p2 = await c2.newPage();     // a blank page, not the app
      await p2.setContent(`<body style="margin:0;background:#eef1f4;font:600 17px system-ui,sans-serif;color:#22303c">
        <div style="display:flex;gap:20px;padding:18px;width:1260px;box-sizing:border-box;justify-content:center">${[front, back].map((b, i) =>
        `<figure style="margin:0;text-align:center"><img src="data:image/jpeg;base64,${b}" style="width:600px;display:block;border-radius:14px">
         <figcaption style="margin-top:8px">${["The front, as it comes off the bed", "The back"][i]}</figcaption></figure>`).join("")}</div></body>`);
      await p2.waitForTimeout(400);
      const el = await p2.$("div"); await el.screenshot({ path: path.join(MANUAL, "business-card.jpg"), type: "jpeg", quality: 84 });
      console.log("  docs/manual/business-card.jpg"); await c2.close();
    },
    async art() { const { ctx, page } = await open(); await preset(page, "Iron-on patch"); await tab(page, "art");
      await page.evaluate(() => { const b = [...document.querySelectorAll("#panel .seg button")].find(x => /split/i.test(x.textContent)); if (b) b.click(); });
      await page.waitForTimeout(400); await shot(page, path.join(MANUAL, "art-tab.jpg")); await ctx.close(); },
    async colours() { const { ctx, page } = await open(); await preset(page, "Jigsaw puzzle"); await tab(page, "colour"); await shot(page, path.join(MANUAL, "colours-tab.jpg")); await ctx.close(); },
    async paint() { const { ctx, page } = await open(); await object(page, "turned"); await tab(page, "paint"); await idle(page); await shot(page, path.join(MANUAL, "paint-tab.jpg")); await ctx.close(); },
    async export() { const { ctx, page } = await open(); await preset(page, "Car badge"); await tab(page, "export"); await idle(page);
      // each colour joined into one solid (Session 68): its row and the exact weight are in the picture
      await page.waitForFunction(() => !MakerForge.join.can() || MakerForge.join.fresh(), null, { timeout: 60000 }).catch(() => {}); await page.waitForTimeout(500);
      await shot(page, path.join(MANUAL, "export-tab.jpg")); await ctx.close(); },
    async help() { const { ctx, page } = await open(); await preset(page, "Lithophane"); await page.click("#helpBtn"); await page.waitForTimeout(500);
      await shot(page, path.join(MANUAL, "help.jpg")); await ctx.close(); },
    // Session 21: three phone screens side by side: the patch with its settings, Start from, the More menu
    async phone() {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: "light" });
      const page = await ctx.newPage();
      await page.route("**/*", r => { const u = r.request().url(); for (const [re, f] of LIBS) if (re.test(u)) return r.fulfill({ path: path.join(NM, f), contentType: "application/javascript" }); r.continue(); });
      await page.goto("file://" + FILE);
      await page.waitForFunction(() => window.MakerForge && !MakerForge.busy, null, { timeout: 120000 }); await page.evaluate(() => { const u = window.MakerForge.ui; if (u) u.starts(false); });     // Start from opens by itself the first time
      await page.evaluate(() => document.querySelector('#presetGallery button[data-k="Iron-on patch"]').click()); await idle(page);
      const pics = [];
      const grab = async () => { await quiet(page); await page.waitForTimeout(300); pics.push((await page.screenshot({ type: "jpeg", quality: 88 })).toString("base64")); };
      await grab();
      await page.tap("#startBtn"); await page.waitForTimeout(400); await grab(); await page.tap("#startsToggle"); await page.waitForTimeout(300);
      await page.tap("#moreBtn"); await page.waitForTimeout(300); await grab();
      await ctx.close();
      const c2 = await browser.newContext({ viewport: { width: 1300, height: 900 } }), p2 = await c2.newPage();     // a blank page, not the app
      await p2.setContent(`<body style="margin:0;background:#eef1f4;font:600 17px system-ui,sans-serif;color:#22303c">
        <div style="display:flex;gap:26px;padding:22px;width:1260px;box-sizing:border-box;justify-content:center">${pics.map((b, i) =>
        `<figure style="margin:0;text-align:center"><img src="data:image/jpeg;base64,${b}" style="width:390px;display:block;border-radius:26px;border:8px solid #1d2733;box-shadow:0 8px 24px rgba(0,0,0,.18)">
         <figcaption style="margin-top:10px">${["The model on top, the settings below", "Start from opens over the page", "Less-used buttons in the ⋯ menu"][i]}</figcaption></figure>`).join("")}</div></body>`);
      await p2.waitForTimeout(400);
      const el = await p2.$("div"); await el.screenshot({ path: path.join(IMAGES, "phone.jpg"), type: "jpeg", quality: 84 });
      console.log("  docs/images/phone.jpg"); await c2.close();
    },
    // Session 20: the test figure as a GLB with a colour picture (what AI model makers give), opened in its colours
    async modelcolours() {
      const { F, PC } = figureKit(), small = F.figure(2.5), cls = F.truth(PC.meshTopology(small.solid), small.partOf), f = path.join(TMP, "footballer.glb");
      fs.writeFileSync(f, F.figureGLB(small.solid, cls, encodePNG));
      const { ctx, page } = await open();
      await page.evaluate(() => { const MF = window.MakerForge; MF.state.items.length = 0; MF.state.active = -1; MF.state.printer.colors = 6; document.querySelector("#objectSel").value = "stl"; });
      await page.setInputFiles("#stlInput", f);
      await page.waitForFunction(() => window.MakerForge.model.colour && window.MakerForge.state.paint.ops.some(o => o.k === "model"), null, { timeout: 180000 });
      await idle(page); await tab(page, "paint"); await page.evaluate(() => { MakerForge.ui.open("Auto colour"); }); await idle(page);
      await shot(page, path.join(IMAGES, "model-colours.jpg")); fs.unlinkSync(f); await ctx.close();
    },
    // Session 20: a photo on a bookshelf, the figure fixed by hand with brush strokes, then lined up again
    async photofix() {
      const { F, PC } = figureKit(), fig = F.figure(), topo = PC.meshTopology(fig.solid), cls = F.truth(topo, fig.partOf), W = 600, H = 800;
      const shelf = F.onShelfBackground(F.render(fig.solid, topo, cls, "front", { a: 6.3 / H, tx: 310 / H, ty: 760 / H, rot: 0.04, mirror: false }, W, H, 1), W, H, 11);
      const fPhoto = path.join(TMP, "shelf.png"), fObj = path.join(TMP, "footballer.obj"), raw = fig.raw, lines = [];
      fs.writeFileSync(fPhoto, encodePNG(W, H, shelf.rgba));
      for (let i = 0; i < raw.pos.length; i += 3) lines.push(`v ${raw.pos[i]} ${-raw.pos[i + 2]} ${raw.pos[i + 1]}`);
      for (let i = 0; i < raw.idx.length; i += 3) lines.push(`f ${raw.idx[i] + 1} ${raw.idx[i + 1] + 1} ${raw.idx[i + 2] + 1}`);
      fs.writeFileSync(fObj, lines.join("\n"));
      // how far each pixel is from the figure and from the background, for strokes that keep clear of the other
      const dist = inside => { const d = new Float32Array(W * H).fill(1e9), q = []; for (let i = 0; i < W * H; i++) if (inside(i)) { d[i] = 0; q.push(i); }
        for (let h = 0; h < q.length; h++) { const i = q[h], x = i % W, y = (i - x) / W; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy, j = Y * W + X;
          if (X >= 0 && Y >= 0 && X < W && Y < H && d[j] > d[i] + 1) { d[j] = d[i] + 1; q.push(j); } } } return d; };
      const dOut = dist(i => shelf.mask[i]), dIn = dist(i => !shelf.mask[i]);
      const { ctx, page } = await open(1440, 1000);
      await page.evaluate(() => { const MF = window.MakerForge; MF.state.items.length = 0; MF.state.active = -1; MF.state.printer.colors = 6; document.querySelector("#objectSel").value = "stl"; });
      await page.setInputFiles("#stlInput", fObj);
      await page.waitForFunction(() => /^footballer\.obj/.test((window.MakerForge.state.base.stl || {}).name || ""), null, { timeout: 180000 });
      await idle(page); await tab(page, "paint");
      await page.setInputFiles("#photoInput", fPhoto);
      await page.waitForFunction(() => { const o = window.MakerForge.paint.photo.op; return o && o.views.length === 1 && window.MakerForge.paint.photo.info(o); }, null, { timeout: 240000 });
      await idle(page);
      // the photo card is on the Auto colour page (the Paint tab opens on the brush)
      await page.evaluate(() => { MakerForge.ui.open("Auto colour"); }); await page.waitForTimeout(300);
      const pass = async (re, r, gap, step, far) => {
        await page.evaluate(([src, r]) => { window.MakerForge.paint.ui.photoFixR = r * 100; const b = [...document.querySelectorAll("#panel .seg.tool button")].find(b => new RegExp(src).test(b.textContent)); b.click(); }, [re, r]);
        await page.waitForTimeout(300);
        await page.evaluate(() => document.querySelector("canvas.photoPrev").scrollIntoView({ block: "center" }));
        // the strokes as the test paints them, sent as pointer events inside the page (thousands of separate mouse
        // moves take most of an hour in software-rendered Chromium; tools-browser-check.js checks a real mouse stroke)
        const strokes = [];
        for (let fy = step / 2; fy < 1; fy += step) { let cur = null;
          for (let fx = 0; fx <= 1.0001; fx += 0.01) { const i = Math.min(H - 1, Math.round(fy * H)) * W + Math.min(W - 1, Math.round(fx * W)), ok = far[i] > (r + gap) * H;
            if (ok) { if (!cur) strokes.push(cur = []); cur.push([fx, fy]); } else cur = null; } }
        await page.evaluate(async strokes => {
          const c = document.querySelector("canvas.photoPrev"), q = c.getBoundingClientRect(), k = Math.min(q.width / c.width, q.height / c.height);
          const x0 = q.left + (q.width - c.width * k) / 2, y0 = q.top + (q.height - c.height * k) / 2, w = c.width * k, h = c.height * k;
          const ev = (type, [fx, fy]) => c.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, pointerType: "mouse", clientX: x0 + fx * w, clientY: y0 + fy * h }));
          for (const st of strokes) { ev("pointerdown", st[0]); for (const pt of st.slice(1)) ev("pointermove", pt); ev("pointerup", st[st.length - 1]); await new Promise(r => requestAnimationFrame(r)); }
        }, strokes);
      };
      // big strokes first, then a small brush near the edges (as tools-photo-test.js does)
      await pass("Take away", 0.04, 0.015, 0.05, dOut); await pass("Take away", 0.01, 0.005, 0.01, dOut);
      await pass("Add to the figure", 0.02, 0.01, 0.025, dIn); await pass("Add to the figure", 0.005, 0.003, 0.006, dIn);
      const nFix = await page.evaluate(() => (window.MakerForge.paint.photo.op.views[0].fix || []).length); console.log(`  ${nFix} strokes painted on the photo`);
      await page.waitForTimeout(1200); await idle(page);
      await page.evaluate(() => [...document.querySelectorAll("#panel button")].find(b => /Line it up again/.test(b.textContent)).click());
      await page.waitForTimeout(500); await idle(page);
      await page.evaluate(() => document.querySelector("canvas.photoPrev").scrollIntoView({ block: "start" }));
      await page.waitForTimeout(300);
      await shot(page, path.join(IMAGES, "photo-fix.jpg"));
      [fPhoto, fObj].forEach(f => fs.unlinkSync(f)); await ctx.close();
    },
    // Session 32: the footballer opened in its own colours, cut flat at the feet, with a 10 inlaid in the white patch on its back
    async cutfigure() {
      const { F, PC } = figureKit(), small = F.figure(2.5), cls = F.truth(PC.meshTopology(small.solid), small.partOf), f = path.join(TMP, "footballer.glb");
      fs.writeFileSync(f, F.figureGLB(small.solid, cls, encodePNG));
      const { ctx, page } = await open();
      await page.evaluate(() => { const MF = window.MakerForge; MF.state.items.length = 0; MF.state.active = -1; MF.state.printer.colors = 6; document.querySelector("#objectSel").value = "stl"; });
      await page.setInputFiles("#stlInput", f);
      await page.waitForFunction(() => window.MakerForge.model.colour && window.MakerForge.state.paint.ops.some(o => o.k === "model"), null, { timeout: 180000 });
      await idle(page);
      await page.evaluate(() => { window.MakerForge.state.base.stl.flat = 3; window.MakerForge.rebuild(true); }); await idle(page);
      await tab(page, "art");
      await page.evaluate(() => [...document.querySelectorAll("#panel button")].find(b => b.textContent.trim() === "Add text").click()); await idle(page);
      await page.evaluate(() => {
        const MF = window.MakerForge, C = MF.core, b = C.solidBounds(MF.parts[0].solid0 || MF.parts[0].solid), d = MF.state.items[MF.state.items.length - 1];
        const lum = h => { const n = parseInt(h.slice(1), 16); return 0.3 * (n >> 16) + 0.59 * (n >> 8 & 255) + 0.11 * (n & 255); };
        d.text.value = "10"; d.text.font = "Bebas Neue"; d.text.weight = 400; d.src = null; d.thumb = null; d._imgKey = ""; d._srcSig = "";
        d.place = { c: [(b.mn[0] + b.mx[0]) / 2, b.mn[1] + (b.mx[1] - b.mn[1]) * 0.62, b.mn[2]], n: [0, 0, -1] };
        d.width = (b.mx[0] - b.mn[0]) * 0.3; d.cut = "inlay"; d.depth = 0.8;
        d.forceSlot = MF.state.slots.map((s, i) => [lum(s.hex), i]).sort((x, y) => x[0] - y[0])[0][1]; d.solids = null;   // the darkest, on the shirt's white number patch
        MF.render(); MF.rebuild(false);
      });
      await idle(page);
      await page.evaluate(() => { const MF = window.MakerForge, c = MF.controls, cam = MF.camera, t = c.target; MF.render(); cam.position.set(t.x + 55, t.y + 30, t.z - 150); c.update(); MF.requestRender(); });
      await howItPrints(page);
      if (process.env.DEBUG) console.log(await page.evaluate(() => { const MF = window.MakerForge, C = MF.core, d = MF.state.items[MF.state.items.length - 1];
        let ink = 0; for (const v of d._cm.idx) if (v >= 0) ink++;
        return JSON.stringify({ cells: d._cm.idx.length, ink, src: [d.src.width, d.src.height], parts: MF.parts.map(q => [q.name, q.inlay ? "inlay" : "", C.checkMesh(q.solid).tris, C.checkMesh(q.solid).volume.toFixed(1), !!q.paint]), info: d._cutInfo }); }));
      await shot(page, path.join(IMAGES, "cut-figure.jpg")); fs.unlinkSync(f); await ctx.close();
    },
    // Session 32: the coaster's picture inlaid flush (a smooth top), with Raised, Engraved and Inlaid on the Art tab
    async artcut() {
      const { ctx, page } = await open(); await object(page, "hex"); await tab(page, "art");
      await page.evaluate(() => { const b = [...document.querySelectorAll("#panel .seg button")].find(x => x.dataset.k === "inlay"); if (b) b.click(); });
      await idle(page); await howItPrints(page); await shot(page, path.join(MANUAL, "art-cut.jpg")); await ctx.close();
    },
    async tracer() { const { ctx, page } = await open(); await preset(page, "Trace a part"); await shot(page, path.join(IMAGES, "tracer-example.jpg")); await ctx.close(); },
    async lightbox() { const { ctx, page } = await open(); await preset(page, "Lightbox"); await shot(page, path.join(IMAGES, "lightbox-example.jpg")); await ctx.close(); },
    // a gallery of examples, rendered large on a clear background and set out in a grid with their names
    async gallery() {
      const list = [["preset", "Iron-on patch"], ["preset", "Car badge"], ["preset", "Phone case"], ["preset", "Jigsaw puzzle"], ["preset", "Circuit board"], ["preset", "Bobble head"],
        ["preset", "Ornament"], ["preset", "Plastic canvas"], ["preset", "Lithophane"], ["preset", "Lightbox"], ["object", "hex"], ["object", "box"],
        ["preset", "Kids' puzzle"], ["preset", "Tea light"], ["object", "turned"], ["object", "sphere"], ["preset", "Project box"], ["object", "cylinder"]];
      const names = { hex: "Coaster (hex prism)", box: "Plaque", turned: "Painted vase", sphere: "Painted planet", cylinder: "Cactus pot" };
      const tiles = [];
      for (const [kind, k] of list) {
        const { ctx, page } = await open(1200, 900);
        if (kind === "preset") await preset(page, k); else await object(page, k);
        tiles.push([names[k] || k, await page.evaluate(() => MakerForge.thumb(480, 360))]);
        await ctx.close(); process.stdout.write(".");
      }
      console.log("");
      // a blank page, not the app's: the app's own timers would look for its elements after they are replaced
      const ctx = await browser.newContext({ viewport: { width: 1500, height: 900 }, colorScheme: "light" }), page = await ctx.newPage();
      await page.setContent(`<body style="margin:0;background:#eef1f4;font:600 17px system-ui,sans-serif;color:#22303c">
        <div style="display:grid;grid-template-columns:repeat(6,1fr);gap:10px;padding:14px;width:1472px;box-sizing:border-box">${tiles.map(([n, u]) =>
        `<figure style="margin:0;background:#fff;border-radius:12px;padding:6px 6px 8px;text-align:center"><img src="${u}" style="width:100%;display:block">${n.replace(/</g, "&lt;")}</figure>`).join("")}</div></body>`);
      await page.waitForTimeout(400);
      const el = await page.$("div"); await el.screenshot({ path: path.join(IMAGES, "examples-gallery.jpg"), type: "jpeg", quality: 86 });
      console.log("  docs/images/examples-gallery.jpg"); await ctx.close();
    },
  };
  for (const [name, fn] of Object.entries(scenes)) if (!ONLY || ONLY.includes(name)) { console.log(name); await fn(); }
  await browser.close(); fs.rmSync(TMP, { recursive: true, force: true });
})().catch(e => { console.error(e); process.exit(1); });
