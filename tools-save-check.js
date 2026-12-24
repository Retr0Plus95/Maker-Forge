// Saved work (Session 97), in real Chromium, whose database (IndexedDB) the other tests' page does not have:
//   * a project with many photos, and one beside another app that fills the small storage (localStorage), come back after a reload;
//   * what 0.71 saved moves over unchanged, with its pictures and its recent list, and the newest of two is opened;
//   * a full browser and one that refuses say so, keep saying it in the header, and stop when a save works again;
//   * each picture is kept once, and goes when no project has it; two tabs cannot take each other's pictures away;
//   * opening a project or a share link keeps what was there (recent list, Undo with its pictures); a new picture never takes another's name.
// Usage: node tools-save-check.js index.html   (part of check:browser; the visits run side by side, about 25 s)
//   OLD=some/older/index.html   also save with that release and open it with this one (else its saved form is written by hand)
// Pictures of the header and the help land in browser-check/ (git-ignored).
const path = require("path"), fs = require("fs"), os = require("os"), { chromium } = require("playwright");
const NM = path.join(__dirname, "node_modules"), OUT = path.join(__dirname, "browser-check");
const LIBS = [[/three@[\d.]+\/build\/three\.min\.js/, "three/build/three.min.js"], [/OrbitControls\.js/, "three/examples/js/controls/OrbitControls.js"],
  [/earcut@[\d.]+\/dist\/earcut\.min\.js/, "earcut/dist/earcut.min.js"], [/jszip@[\d.]+\/dist\/jszip\.min\.js/, "jszip/dist/jszip.min.js"]];
let fails = 0;
const file = path.resolve(process.argv[2] || "index.html"), html = fs.readFileSync(file, "utf8"), AT = "http://forge.test/";

// one visitor: their own storage, their own lines, printed together at the end
async function visitor(b, name, run, first = html){
  const lines = [], check = (ok, what, detail) => { lines.push(`  ${ok ? "ok  " : "FAIL"} ${what}${detail !== undefined ? `  (${detail})` : ""}`); if (!ok) fails++; };
  const ctx = await b.newContext({ viewport:{ width:1280, height:800 }, colorScheme:"dark" }), V = { ctx, html:first, errors:[], check };
  await ctx.route(/cdn\.jsdelivr\.net|huggingface\.co/, r => { const l = LIBS.find(([re]) => re.test(r.request().url())); if (!l) return r.abort();
    return r.fulfill({ status:200, contentType:"application/javascript", headers:{ "access-control-allow-origin":"*" }, body:fs.readFileSync(path.join(NM, l[1])) }); });
  await ctx.route(AT + "**", r => new URL(r.request().url()).pathname === "/" ? r.fulfill({ status:200, contentType:"text/html", body:V.html }) : r.fulfill({ status:404, body:"" }));
  V.ready = p => p.waitForFunction(() => window.MakerForge && MakerForge.rev > 0 && !MakerForge.busy, null, { timeout:40000 });
  V.page = async (hash = "", before) => { const p = await ctx.newPage(); p.setDefaultTimeout(30000); p.on("pageerror", e => V.errors.push(e.message)); if (before) await p.addInitScript(before); await p.goto(AT + hash); await V.ready(p); await V.shut(p); return p; };
  V.shut = p => p.evaluate(() => { const u = MakerForge.ui; if (u) u.starts(false); });      // Start from opens by itself the first time
  V.saved = async p => { await p.waitForTimeout(100); await p.waitForFunction(() => MakerForge.work.idle, null, { timeout:15000 }); };      // idle: no change waiting, no picture being written out, no save under way
  V.reload = async p => { await p.reload(); await V.ready(p); await V.shut(p); };
  V.tab = (p, k) => p.evaluate(k => [...document.querySelectorAll("#tabs button")].find(b => b.dataset.k === k).click(), k);
  V.board = async p => { await p.evaluate(() => { const s = document.querySelector("#objectSel"); s.value = "board"; s.dispatchEvent(new Event("change")); }); await p.waitForTimeout(400); await V.ready(p); await V.tab(p, "art"); };
  // a photo-like picture: smooth shapes with some grain, about 1.5 MB as the app keeps it, a different one for each seed
  V.photo = async (p, name, seed) => {
    const data = await p.evaluate(seed => { const n = 1200, c = document.createElement("canvas"); c.width = c.height = n; const g = c.getContext("2d"), d = g.createImageData(n, n); let r = seed * 7919 + 1;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++){ const k = (y*n + x)*4; r = (r*1103515245 + 12345) & 0x7fffffff; const v = r >> 28;
        d.data[k] = 128 + 90*Math.sin(x/90 + seed) + v; d.data[k+1] = 128 + 90*Math.sin(y/70 + seed*2) + v; d.data[k+2] = 40*seed % 200 + v; d.data[k+3] = 255; }
      g.putImageData(d, 0, 0); return c.toDataURL("image/png").split(",")[1]; }, seed);
    await p.locator("#fileInput").setInputFiles({ name:name + ".png", mimeType:"image/png", buffer:Buffer.from(data, "base64") });
    await p.waitForFunction(n => MakerForge.state.items.some(d => d.name === n && d.src), name);
  };
  // what is on the screen, in full: every setting and picture, without the moment it was saved
  // (keys in one order: cleaning a loaded project puts a few of a box's settings in another)
  V.now = p => p.evaluate(() => { const d = JSON.parse(MakerForge.projectPayload(), (k, v) => v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort((a, b) => a[0] < b[0] ? -1 : 1)) : v); return { names:d.state.items.map(i => i.name), pics:Object.keys(d.assets).length, size:JSON.stringify(d).length, all:JSON.stringify([d.state.base, d.state.slots, d.state.items, d.state.paint, d.state.model, d.assets]) }; });
  V.db = p => p.evaluate(() => new Promise((res, rej) => { const rq = indexedDB.open("makerforge-work"); rq.onerror = () => rej(rq.error); rq.onsuccess = () => { const db = rq.result, tx = db.transaction(["heads", "pictures"]), out = {};
    tx.objectStore("heads").getAll().onsuccess = e => out.heads = e.target.result; tx.objectStore("pictures").getAllKeys().onsuccess = e => out.pics = e.target.result; tx.oncomplete = () => { db.close(); res(out); }; }; }));
  V.warn = p => p.evaluate(() => { const b = document.querySelector("#saveWarn"); return { shown:!b.hidden && b.offsetWidth > 0, notice:document.querySelector("#notice").textContent }; });
  V.press = (p, text) => p.evaluate(t => { const b = [...document.querySelectorAll("#panel button")].find(b => b.textContent.includes(t)); if (!b) throw new Error("no button: " + t); b.click(); }, text);   // its section may be folded
  V.nudge = async p => { await V.tab(p, "art"); await p.evaluate(() => document.activeElement && document.activeElement.blur()); await p.keyboard.press("ArrowRight"); };
  const t0 = Date.now();
  try { await run(V, check); check(!V.errors.length, "no page errors", V.errors[0]); } catch (e){ check(false, "the visit ran to its end", e.message.split("\n")[0]); }
  await ctx.close();
  return `\n${name}  [${((Date.now() - t0)/1000).toFixed(0)} s]\n` + lines.join("\n");
}

const VISITS = [
  ["a project with ten photos", async (V, check) => {
    const p = await V.page(); await V.board(p);
    for (let i = 1; i <= 10; i++) await V.photo(p, "photo" + i, i);
    await V.saved(p); const a = await V.now(p), w = await V.warn(p);
    check(a.size > 6e6, "too big for the small storage", (a.size/1e6).toFixed(1) + " M characters");
    check(!w.shown, "no warning");
    await V.reload(p); const c = await V.now(p);
    check(c.names.length === 10 && c.all === a.all, "all ten come back after a reload, exactly as they were", c.names.length);
    check(await p.evaluate(() => localStorage.getItem("makerforge.project") === null), "nothing of it in the small storage");
    // each picture once: after a change, still ten; one removed goes from the database
    await V.nudge(p); await V.saved(p); const d1 = await V.db(p);
    check(d1.pics.length === 10, "a change writes no picture again", d1.pics.length);
    await p.evaluate(() => { document.querySelector("#panel"); }); await p.keyboard.press("Delete"); await V.saved(p);
    const d2 = await V.db(p), left = (await V.now(p)).names.length;
    check(left === 9 && d2.pics.length === 9, "a removed picture goes from the database", `${left} on the screen, ${d2.pics.length} kept`);
    await p.evaluate(() => document.querySelector("#undoBtn").click()); await V.ready(p); await V.saved(p); await V.reload(p);
    check((await V.now(p)).names.length === 10 && (await V.now(p)).pics === 10, "Undo is saved too, with the picture back");
  }],
  ["beside another app that fills the small storage", async (V, check) => {
    const p = await V.page(); await p.evaluate(() => localStorage.setItem("bench.progress", "x".repeat(5.1e6)));
    await V.board(p); await V.photo(p, "mine", 3); await V.saved(p); const a = await V.now(p);
    check(!(await V.warn(p)).shown, "no warning"); await V.reload(p);
    check((await V.now(p)).all === a.all, "the project comes back");
    check(await p.evaluate(() => localStorage.getItem("bench.progress").length === 5.1e6), "the other app's work untouched");
  }],
  ["closed right after a change", async (V, check) => {
    const p = await V.page(); await V.board(p); await V.photo(p, "one", 1); await V.saved(p); await V.nudge(p);
    const u = await p.evaluate(() => MakerForge.state.items[0].offU);
    await V.reload(p); check(u > 0 && await p.evaluate(() => MakerForge.state.items[0].offU) === u, "a change made just before a reload is there", u + " mm");
    await V.tab(p, "art"); await p.evaluate(() => document.activeElement && document.activeElement.blur()); await p.keyboard.press("ArrowRight"); await p.keyboard.press("ArrowRight");
    const u2 = await p.evaluate(() => MakerForge.state.items[0].offU); await p.close(); const q = await V.page(), m = await V.now(q);
    check(u2 > u && await q.evaluate(() => MakerForge.state.items[0].offU) === u2 && m.pics === 1, "and one made just before the tab was closed, with the picture", u2 + " mm");
    await V.saved(q); await V.nudge(q); await V.saved(q); check((await V.db(q)).heads.length === 1, "the next save takes its place");
  }],
  ["what 0.71 saved", async (V, check) => {
    const OLD = process.env.OLD && fs.readFileSync(path.resolve(process.env.OLD), "utf8");
    let p, a;
    if (OLD){
      V.html = OLD; p = await V.page(); await V.board(p); await V.photo(p, "old one", 2); await p.waitForTimeout(1500); a = await V.now(p);
    } else {
      p = await V.page(); await V.board(p); await V.photo(p, "old one", 2); await V.saved(p); a = await V.now(p);
      await p.evaluate(async () => { const t = MakerForge.projectPayload(); await new Promise(r => { indexedDB.deleteDatabase("makerforge-work").onsuccess = r; }); localStorage.setItem("makerforge.project", t); });
    }
    await p.evaluate(() => { const d = JSON.parse(MakerForge.projectPayload()); d.state.items[0].name = "exported"; localStorage.setItem("makerforge.recent", JSON.stringify([{ name:"my board", when:1790000000000, payload:JSON.stringify(d) }])); });
    await p.close(); V.html = html; p = await V.page(); const c = await V.now(p);
    check(c.names[0] === "old one" && c.all === a.all, `the project is there, unchanged${OLD ? " (saved by the older release itself)" : ""}`, c.names.join());
    const st = await p.evaluate(() => ({ left:["makerforge.project", "makerforge.recent"].filter(k => localStorage.getItem(k) !== null), recent:MakerForge.work.info.recent }));
    check(!st.left.length, "and out of the small storage", st.left.join());
    check(st.recent.length === 1 && st.recent[0].name === "my board" && st.recent[0].when === 1790000000000, "the recent list too", JSON.stringify(st.recent.map(r => r.name)));
    check((await V.db(p)).pics.length === 1, "the picture both have is kept once");
    await V.tab(p, "export"); await V.press(p, "my board ·"); await p.waitForFunction(() => MakerForge.state.items[0].name === "exported"); await V.ready(p);
    check((await V.now(p)).pics === 1, "a recent project opens, with its picture");
    // an older copy of the app used after: the newest is opened, the other goes on the recent list
    await V.saved(p);
    await p.evaluate(() => { const d = JSON.parse(MakerForge.projectPayload()); d.state.items[0].name = "newer, from the old copy"; d.saved = new Date(Date.now() + 5000).toISOString(); localStorage.setItem("makerforge.project", JSON.stringify(d)); });
    await V.reload(p); check((await V.now(p)).names[0] === "newer, from the old copy", "of two saved projects the newest is opened");
    const both = await p.evaluate(async () => Promise.all(MakerForge.work.info.recent.map(async r => (await MakerForge.work.get(r.key)).data.state.items[0].name)));
    check(both.includes("exported"), "and the other is on the recent list", both.join(", "));
    await p.evaluate(() => { const d = JSON.parse(MakerForge.projectPayload()); d.state.items[0].name = "older"; d.saved = "2026-01-01T00:00:00.000Z"; localStorage.setItem("makerforge.project", JSON.stringify(d)); });
    await V.reload(p); check((await V.now(p)).names[0] === "newer, from the old copy" && await p.evaluate(() => MakerForge.work.info.recent.some(r => r.name === "Earlier work")), "an older one never takes its place");
  }],
  ["a full browser", async (V, check) => {
    // room for one photo (1.9 MB), not for two: with room for two, the second was sometimes saved before it was full; set before the first save (the browser remembers for a while how much room there was)
    const room = async (p, n) => { const c = await V.ctx.newCDPSession(p); await c.send("Storage.overrideQuotaForOrigin", n ? { origin:AT.slice(0, -1), quotaSize:n } : { origin:AT.slice(0, -1) }); };
    const p = await V.page(); await room(p, 3.5e6); await V.board(p); await V.photo(p, "one", 1); await V.saved(p); const before = await V.now(p);
    check(!(await V.warn(p)).shown, "one photo fits");
    for (let i = 2; i <= 4; i++) await V.photo(p, "photo" + i, i);
    await p.waitForFunction(() => MakerForge.work.info.trouble, null, { timeout:15000 });
    // (the notice itself gives way to the next one, about the pictures: the activity log keeps them all)
    await V.saved(p); const w = await V.warn(p), said = await p.evaluate(() => { const l = document.querySelector("#statusLine"); l.click(); const t = document.querySelector("#log").textContent; l.click(); return (/This browser is full.*?file\./.exec(t) || [""])[0]; });
    check(w.shown && /not saved/.test(said), "it says so, in words", said);
    fs.mkdirSync(OUT, { recursive:true }); await p.screenshot({ path:path.join(OUT, "save-full.png") });
    await p.waitForTimeout(6000); await V.nudge(p); await V.saved(p); check((await V.warn(p)).shown, "the header keeps saying it");
    await p.locator("#saveWarn").click(); await p.waitForTimeout(500); await p.screenshot({ path:path.join(OUT, "save-help.png") });
    const btns = await p.locator("#modalBody button").allTextContents(); check(/Save to a file/.test(btns[0]) && btns.length === 3, "and offers what to do", btns.join(" | "));
    const [dl] = await Promise.all([p.waitForEvent("download"), p.locator("#modalBody button", { hasText:"Save to a file" }).click()]);
    const f = path.join(os.tmpdir(), `mf-save-${process.pid}.json`); await dl.saveAs(f); const d = JSON.parse(fs.readFileSync(f, "utf8")); fs.unlinkSync(f);
    check(d.state.items.length === 4 && Object.keys(d.assets).length === 4, "Save to a file has everything", d.state.items.length + " pictures");
    await p.setViewportSize({ width:375, height:760 }); await p.waitForTimeout(700); await p.screenshot({ path:path.join(OUT, "save-phone.png") });
    const ph = await p.evaluate(() => { const r = document.querySelector("#saveWarn").getBoundingClientRect(); return { left:r.left, right:r.right, wide:document.documentElement.scrollWidth, w:innerWidth, bar:document.querySelector(".appbar").scrollWidth }; });
    check(ph.left >= 0 && ph.right <= ph.w && ph.wide <= ph.w && ph.bar <= ph.w, "it fits on a phone, with nothing to scroll sideways", JSON.stringify(ph));
    let asked = 0; p.on("dialog", x => { asked++; x.accept(); });
    await p.close({ runBeforeUnload:true }); await new Promise(r => setTimeout(r, 1200)); check(asked === 1, "the browser asks before the page closes");
    const q = await V.page(); await room(q, 3.5e6); check((await V.now(q)).all === before.all, "what was saved before it filled up is whole");
    for (let i = 2; i <= 4; i++){ if (i === 2) await V.tab(q, "art"); await V.photo(q, "photo" + i, i); }
    await q.waitForFunction(() => MakerForge.work.info.trouble, null, { timeout:15000 });
    await V.saved(q); await room(q, 0);                          // every photo tried, and only then room again
    await q.locator("#saveWarn").click(); await q.locator("#modalBody button", { hasText:"Try again" }).click(); await q.waitForFunction(() => !MakerForge.work.info.trouble);
    const w2 = await V.warn(q); check(!w2.shown && /saved in this browser again/.test(w2.notice), "with room again, Try again saves and the warning goes", w2.notice);
    await V.reload(q); check((await V.now(q)).names.length === 4, "and the work is there");
  }],
  ["making room", async (V, check) => {
    const room = async (p, n) => { const c = await V.ctx.newCDPSession(p); await c.send("Storage.overrideQuotaForOrigin", { origin:AT.slice(0, -1), quotaSize:n }); };
    // room for seven photos (1.9 MB each), not for eight. Chrome goes on counting the last few MB written, deleted or not, until its log file is full
    // (Session 100: with room for three photos, one deleted one was sometimes too many, for good), so what is forgotten here is well over that
    const p = await V.page(); await room(p, 14e6); await V.board(p); for (let i = 1; i <= 4; i++) await V.photo(p, "old" + i, i); await V.saved(p);
    await p.evaluate(() => { HTMLAnchorElement.prototype.click = () => {}; }); await p.keyboard.press("Control+s"); await p.waitForFunction(() => MakerForge.work.info.recent.length === 1);
    for (let i = 0; i < 4; i++){ await p.evaluate(() => document.activeElement && document.activeElement.blur()); await p.keyboard.press("Delete"); } await V.photo(p, "new1", 5); await V.saved(p);
    check((await V.db(p)).pics.length === 5, "a saved project on the recent list, another on the screen", (await V.db(p)).pics.length + " pictures");
    for (let i = 2; i <= 4; i++) await V.photo(p, "new" + i, i + 4); await p.waitForFunction(() => MakerForge.work.info.trouble);
    await p.locator("#saveWarn").click(); await p.locator("#modalBody button", { hasText:"Make room" }).click();
    await p.waitForFunction(() => !MakerForge.work.info.trouble && MakerForge.work.idle, null, { timeout:15000 }).catch(() => {});
    const d = await V.db(p), t = await p.evaluate(() => MakerForge.work.info); check(!t.trouble && !t.recent.length && d.pics.length === 4, "Make room forgets the recent list and the project on the screen is saved", `${d.heads.length} project, ${d.pics.length} pictures`);
    await V.reload(p); check((await V.now(p)).names.join() === "new1,new2,new3,new4", "and comes back", (await V.now(p)).names.join());
  }],
  ["saved work that cannot be read", async (V, check) => {
    let p = await V.page(); await V.board(p); await V.photo(p, "precious", 1); await V.saved(p); const a = await V.now(p); await p.close();
    p = await V.page("", () => { const real = IDBObjectStore.prototype.get; IDBObjectStore.prototype.get = function (k){ if (this.name === "bodies") throw new DOMException("disk", "UnknownError"); return real.call(this, k); }; });
    await p.waitForTimeout(900); const w = await V.warn(p); check(/could not be read/.test(w.notice) && /reload/.test(w.notice), "it says so", w.notice);
    await p.evaluate(() => { const s = document.querySelector("#objectSel"); s.value = "hex"; s.dispatchEvent(new Event("change")); }); await p.waitForTimeout(900); await V.ready(p); await p.close();
    p = await V.page(); const r = await p.evaluate(async () => { const l = MakerForge.work.info.recent; return Promise.all(l.map(async x => (await MakerForge.work.get(x.key)).data)); });
    const all = [(await V.now(p)).names.join(), ...r.map(d => d.state.items.map(i => i.name + ":" + (d.assets[i.asset] || "").length).join())];
    check(r.length === 1 && r[0].state.items[0].name === "precious" && Object.keys(r[0].assets).length === 1 && a.pics === 1, "and it is not written over: the next visit has both", all.join(" | "));
  }],
  ["a browser with no database, then one that refuses everything", async (V, check) => {
    const none = () => Object.defineProperty(window, "indexedDB", { get(){ throw new DOMException("no", "SecurityError"); } });
    const p = await V.page("", none); await V.board(p); await V.photo(p, "one", 1); await V.saved(p); const a = await V.now(p);
    check(!(await V.warn(p)).shown, "a small project is saved the old way"); await V.reload(p); check((await V.now(p)).all === a.all, "and comes back");
    await V.tab(p, "art"); for (let i = 2; i <= 6; i++) await V.photo(p, "photo" + i, i); await V.saved(p);
    check((await V.warn(p)).shown, "a big one says it is not saved");
    await V.tab(p, "art"); for (let i = 0; i < 5; i++){ await p.evaluate(() => document.activeElement && document.activeElement.blur()); await p.keyboard.press("Delete"); } await V.saved(p);
    check(!(await V.warn(p)).shown, "small enough again, the warning goes", (await V.now(p)).names.length + " picture(s)");
    await p.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException("no", "SecurityError"); }; }); await V.nudge(p); await V.saved(p);
    await p.locator("#saveWarn").click(); check(/refused/.test(await p.locator("#modalBody").textContent()), "a refusal is called a refusal");
  }],
  ["two tabs", async (V, check) => {
    const a = await V.page(); await V.board(a); await V.photo(a, "from a", 1); await V.saved(a);
    const b = await V.page(); await V.tab(b, "art"); await b.keyboard.press("Delete"); await b.waitForFunction(() => !MakerForge.state.items.length); await V.photo(b, "from b", 2); await V.saved(b);
    check((await V.db(b)).pics.length === 1, "the second tab's save takes the first one's picture out", (await V.db(b)).pics.length);
    await a.bringToFront(); await V.nudge(a); await V.saved(a); const n = await V.now(a); await a.close(); await b.close();
    const c = await V.page(), m = await V.now(c); check(m.all === n.all && m.pics === 1, "the first tab's next save brings it back: no project without its picture", m.names.join());
  }],
  ["opening other projects", async (V, check) => {
    let p = await V.page(); const link = await p.evaluate(async () => (await MakerForge.shareLink()).url.split("#")[1]);
    check(await p.evaluate(() => MakerForge.work.info.recent.length) === 0, "a new visitor has no recent projects");
    await V.board(p); await V.photo(p, "mine", 4); await V.saved(p); const a = await V.now(p); await p.close();
    p = await V.page("#" + link); await p.waitForFunction(() => /shared project/.test(document.querySelector("#notice").textContent)); await V.saved(p); const said = (await V.warn(p)).notice;
    check(/recent list/.test(said), "a share link says where your own work went", said);
    const r = await p.evaluate(async () => { const l = MakerForge.work.info.recent; return l.length === 1 && (await MakerForge.work.get(l[0].key)).data; });
    check(r && r.state.items[0].name === "mine" && Object.keys(r.assets).length === 1, "it is on the recent list, with its picture");
    await p.evaluate(() => document.querySelector("#undoBtn").click()); await p.waitForTimeout(300); await V.ready(p);
    check((await V.now(p)).all === a.all && await p.evaluate(() => !!MakerForge.state.items[0].src), "Undo brings it back, with its picture");
    await V.saved(p); await V.reload(p); check((await V.now(p)).all === a.all, "and it is what the next visit opens");
    // someone else's file, saved with "Save my work" off, and with picture numbers far above its artwork's
    const file = await p.evaluate(() => { const d = JSON.parse(MakerForge.projectPayload()), it = d.state.items[0]; d.state.view.autosave = false; it.name = "theirs"; it.uncut = "a5000"; d.assets.a5000 = d.assets[it.asset]; return JSON.stringify(d); });
    await p.locator("#projInput").setInputFiles({ name:"theirs.json", mimeType:"application/json", buffer:Buffer.from(file) }); await p.waitForFunction(() => MakerForge.state.items[0].name === "theirs"); await V.ready(p);
    await V.tab(p, "art"); await V.photo(p, "new", 5); await V.saved(p);
    const id = await p.evaluate(() => +MakerForge.state.items[1].asset.slice(1)); check(id > 5000, "a new picture never takes the name of one the project has", "a" + id);
    await V.reload(p); check((await V.now(p)).names.join() === "theirs,new", "their switch does not stop your saving", (await V.now(p)).names.join());
    // opened again and again without a change: no copies
    const n = await p.evaluate(() => MakerForge.work.info.recent.length); await V.tab(p, "export");
    for (let i = 0; i < 2; i++){ await V.press(p, " · "); await p.waitForTimeout(500); await V.ready(p); }
    const n2 = await p.evaluate(() => MakerForge.work.info.recent.length); check(n2 <= n + 1, "looking through the recent list does not fill it with copies", `${n} → ${n2}`);
    // your own switch, and Clear
    await p.locator("#moreBtn").click(); await p.locator("#settingsBtn").click(); await p.locator("#modalBody label.check", { hasText:"Save my work" }).locator("input").uncheck(); await p.locator("#modalClose").click();
    const was = (await V.now(p)).all; await V.nudge(p); await V.saved(p); await V.reload(p);
    check((await V.now(p)).all === was, "with saving off, changes are not kept");
    await p.locator("#moreBtn").click(); await p.locator("#settingsBtn").click(); check(!(await p.locator("#modalBody label.check", { hasText:"Save my work" }).locator("input").isChecked()), "and it stays off the next time");
    await p.locator("#modalBody button", { hasText:"Clear saved work" }).click(); await p.waitForFunction(() => /cleared/.test(document.querySelector("#notice").textContent)); const d = await V.db(p);
    check(!d.heads.length && !d.pics.length, "Clear saved work leaves nothing", `${d.heads.length} projects, ${d.pics.length} pictures`);
  }],
];

(async () => {
  const b = await chromium.launch({ args:["--enable-unsafe-swiftshader", "--use-angle=swiftshader", "--ignore-gpu-blocklist"] });
  const todo = VISITS.filter(([n]) => !process.env.ONLY || n.includes(process.env.ONLY)), out = [], next = async () => { for (;;){ const i = out.push(null) - 1; if (i >= todo.length) return; out[i] = await visitor(b, ...todo[i]); } };
  await Promise.all([next(), next(), next(), next()]);          // four at a time, one for each processor of a small machine
  console.log(out.filter(Boolean).join("\n")); await b.close();
  console.log(fails ? `\n${fails} FAILED` : "\nsaved work: all good"); process.exit(fails ? 1 : 0);
})();
