// Looks and finding things (Session 92): the colour schemes (Retr0+, the owner's website, among them), your own colour, what's behind
// the model, Start from's tiles, kept in this browser and cleaned when read back; Start from's search, category chips, recent picks,
// New badges and regrouped objects.
// Usage: node tools-look-test.js index.html
const path = require("path"), boot = require(path.resolve(__dirname, "tools-test-env.js"));
let fails = 0;
const check = (ok, what, detail) => { console.log(`  ${ok ? "ok  " : "FAIL"} ${what}${detail !== undefined ? `  (${detail})` : ""}`); if (!ok) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const file = process.argv[2] || "index.html";
  const env = boot(file), win = env.window, document = win.document, all = s => [...document.querySelectorAll(s)];
  await sleep(800);
  const MF = win.MakerForge, root = document.documentElement;
  const settle = async () => { const r0 = MF.rev; for (let i = 0; i < 40 && MF.rev === r0 && !MF.busy; i++) await sleep(30); for (let i = 0; i < 3000; i++){ if (!MF.busy){ await sleep(40); if (!MF.busy) return; } await sleep(25); } };
  const saved = () => JSON.parse(win.localStorage.getItem("makerforge.prefs") || "{}");
  const openSettings = async () => { document.querySelector("#settingsBtn").click(); await sleep(30); };
  const closeModal = () => { const m = document.querySelector("#modal"); if (m) m.hidden = true; };

  console.log("\ncolour schemes and backgrounds");
  {
    check(!root.hasAttribute("data-scheme") && !root.hasAttribute("data-backdrop"), "Maker Forge's own colours to start with");
    await openSettings();
    const names = all(".schemes button").map(b => b.dataset.scheme);
    check(names.join() === "forge,retro,forest,sunset,rose,ocean,graphite,custom", "eight schemes in Settings, Retr0+ (the website) among them", names.join());
    all(".schemes button").find(b => b.dataset.scheme === "retro").click(); await sleep(30);
    check(root.getAttribute("data-scheme") === "retro" && saved().scheme === "retro" && /retr0plus/.test(document.querySelector("#modal").textContent), "Retr0+: the page takes the website's scheme, kept in this browser, and says what it is");
    const sel = all("#modal select").find(s => [...s.options].some(o => o.value === "dots"));
    sel.value = "dots"; sel.dispatchEvent(new win.Event("change")); await sleep(20);
    check(root.getAttribute("data-backdrop") === "dots" && saved().backdrop === "dots", "the perfboard dots behind the model");
    await openSettings(); all(".schemes button").find(b => b.dataset.scheme === "custom").click(); await sleep(30);
    const col = document.querySelector("#lookAccent");
    check(!!col && !root.hasAttribute("data-scheme"), "your own colour: a colour picker");
    col.value = "#ffcc00"; col.dispatchEvent(new win.Event("input")); await sleep(20);
    check(root.style.getPropertyValue("--accent") === "#ffcc00" && root.style.getPropertyValue("--accent-ink") === "#101418" && saved().accent === "#ffcc00", "it sets the accent, with dark text on a light colour", root.style.getPropertyValue("--accent-ink"));
    col.value = "#202060"; col.dispatchEvent(new win.Event("input")); await sleep(20);
    check(root.style.getPropertyValue("--accent-ink") === "#ffffff", "and light text on a dark one");
    await openSettings(); all(".schemes button").find(b => b.dataset.scheme === "forest").click(); await sleep(30);
    check(root.getAttribute("data-scheme") === "forest" && !root.style.getPropertyValue("--accent"), "another scheme clears your colour from the page (it stays saved)", saved().accent);
    // your own "Save my work" switch: this browser's, not the project's (Session 97)
    await openSettings(); const sw = all("#modal label.check").find(l => /Save my work/.test(l.textContent)).querySelector("input");
    sw.checked = false; sw.dispatchEvent(new win.Event("change")); await sleep(20);
    check(saved().autosave === false && !("autosave" in MF.state.view), "Save my work off: kept in this browser, not put in the project"); closeModal();
    // Easy reading's "Back to normal" leaves the colours alone
    document.querySelector("#easyBtn").click(); await sleep(30);
    all("#modal button").find(b => /Back to normal/.test(b.textContent)).click(); await sleep(30);
    check(root.getAttribute("data-scheme") === "forest" && saved().scheme === "forest" && saved().backdrop === "dots", "Easy reading's Back to normal leaves the colours and the background alone");
    check(saved().autosave === false, "and does not switch saving back on");
    closeModal();
  }

  console.log("\nStart from: search, chips, recent, New, small pictures");
  {
    const sb = document.querySelector("#startsBody"), shown = s => all(s).filter(b => !b.hidden && !b.closest("[hidden]"));
    const search = document.querySelector("#startSearch"), type = async t => { search.value = t; search.dispatchEvent(new win.Event("input")); await sleep(20); };
    const qs = "#presetGallery .preset", ob = "#presetGallery .objcard", names = s => shown(s).map(b => b.dataset.k).join();
    check(all(qs).length === 41 && shown(qs).length === 41, "all 41 quick starts (the tests and tools find them the same way)");
    // every object is there once: as a card of its own, or as the quick start that is that object just as it comes
    const types = [...document.querySelector("#objectSel").options].map(o => o.value), cards = all("#presetGallery .startcard").map(b => b.dataset.obj).filter(Boolean);
    check(types.every(t => cards.filter(c => c === t).length === 1) && cards.length === types.length, "and every object, once", types.filter(t => cards.filter(c => c === t).length !== 1).join());
    await type("lamp");
    const p = names(qs), o = names(ob);
    check(p === "Lithophane,Lithophane lamp,RGB lamp controller" && o === "flower", "\"lamp\" finds the lithophane lamp, the RGB lamp controller, the lithophane and the flower lamp", `${p} | ${o}`);
    await type("arrow");
    check(names("#presetGallery .startcard") === "nock" && shown("#startsBody .startgroup .objcat").length === 1, "\"arrow\" finds the arrow nocks, and only their group's heading is left", names("#presetGallery .startcard"));
    await type("zzqx");
    check(!document.querySelector("#startsNone").hidden, "nothing matching says so");
    await type("");
    all(".startchips button").find(b => b.dataset.cat === "workshop").click(); await sleep(20);
    check(shown(ob).map(b => b.dataset.k).sort().join() === "birdhouse,flower,fume,nock" && shown(qs).length === 3, "From the workshop: the owner's own projects (the flower lamp, the bird house, the nocks, the fume extractor, and their three boxes)");
    all(".startchips button").find(b => b.dataset.cat === "electronics").click(); await sleep(20);
    check(["Raspberry Pi case", "Project box", "Phone case", "Circuit board"].every(k => names(qs).split(",").includes(k)) && !shown(ob).length && !shown(qs).some(b => /keychain|Lithophane$/.test(b.dataset.k)), "Electronics: the boxes, the cases and the circuit board", names(qs));
    all(".startchips button").find(b => b.dataset.cat === "all").click(); await sleep(20);
    const heads = all("#startsBody .objcat").map(h => h.textContent);
    check(["Names, tags and cards", "Signs and letters", "Photos and pictures", "Gifts and decorations", "Toys, puzzles and sport", "Electronics and phones", "Repair and mechanics", "Home and garden", "Storage and drawers", "Basic shapes and your own"].every(h => heads.includes(h)),
      "everything grouped by what it is for", heads.join(" | "));
    check(all("#presetGallery .newbadge").map(b => b.closest(".startcard").dataset.k).sort().join() === "Bin baseplate,Drawer tray,Flowerpot,Plant labels,Shelf bracket,Storage bin,Wall hook,fume,home", "the newest objects and quick starts carry a New badge", all("#presetGallery .newbadge").map(b => b.closest(".startcard").dataset.k).join());
    await type("nock"); search.dispatchEvent(new win.KeyboardEvent("keydown", { key:"Enter" })); await settle();
    check(MF.state.base.type === "nock", "Enter opens the first thing found");
    await type("");
    check(!document.querySelector("#recentBox").hidden && all("#recentRow button").map(b => b.dataset.recent)[0] === "object:nock" && saved().recent[0] === "object:nock",
      "what you opened lately is at the top, kept in this browser", JSON.stringify(saved().recent));
    await openSettings(); all("#modal .seg button").find(b => /Small pictures/.test(b.textContent)).click(); await sleep(30); closeModal();
    check(document.querySelector("#startsBody").classList.contains("small") && saved().tiles === "small", "small pictures: three to a row");
  }

  console.log("\nStart from: the window, the first visit, pinned");
  {
    const app = document.querySelector(".app"), starts = document.querySelector("#starts"), key = k => document.dispatchEvent(new win.KeyboardEvent("keydown", { key:k, bubbles:true }));
    MF.ui.starts(false); check(!app.classList.contains("starts-open") && saved().seen === true, "closed once, it is remembered: the next visit starts with the model");
    document.querySelector("#crumb").click(); await sleep(60);
    check(app.classList.contains("starts-open") && document.querySelector(".sheet").inert === true && starts.getAttribute("role") === "dialog", "the object's name over the settings opens it; the page behind can't be reached");
    key("Escape"); await sleep(20); check(!app.classList.contains("starts-open") && !document.querySelector(".sheet").inert, "Escape closes it");
    document.querySelector("#startBtn").click(); await sleep(60); all("#presetGallery button").find(b => b.dataset.k === "Phone case").click(); await settle();
    check(MF.state.base.type === "phonecase" && !app.classList.contains("starts-open"), "choosing something closes it and shows the model");
    check(document.querySelector("#presetGallery [data-k='Phone case']").getAttribute("aria-pressed") === "true", "and it is marked as the one you have");
    // pinned: a sidebar beside the model, on a wide screen
    Object.defineProperty(win, "innerWidth", { value:1500, configurable:true }); win.dispatchEvent(new win.Event("resize")); await sleep(20);
    document.querySelector("#startBtn").click(); await sleep(40); document.querySelector("#startsPin").click(); await sleep(40);
    check(app.classList.contains("pinned") && !app.classList.contains("starts-open") && saved().pin === true && starts.getAttribute("role") === "complementary" && !document.querySelector(".sheet").inert, "pinned: it stands beside the model, kept in this browser");
    document.querySelector("#startsPin").click(); await sleep(20); check(!app.classList.contains("pinned") && saved().pin === false, "and unpinned");
  }

  console.log("\nread back from this browser, cleaned");
  {
    const bad = JSON.stringify({ scheme:"<b>", accent:"red;}body{x", backdrop:5, tiles:"huge", recent:["object:nock", "<img src=x>", 7, "preset:Bench supply (left)", "preset:Name keychain", "object:a/b"], pin:"yes", seen:1, ui:1.3, contrast:"high" });
    const env2 = boot(file, { storage:{ "makerforge.prefs":bad } }); await sleep(800);
    const r2 = env2.window.document.documentElement, MF2 = env2.window.MakerForge;
    const p2 = JSON.parse(env2.window.localStorage.getItem("makerforge.prefs") || "{}");
    check(!r2.hasAttribute("data-scheme") && !r2.hasAttribute("data-backdrop") && !r2.style.getPropertyValue("--accent") && r2.getAttribute("data-contrast") === "high",
      "odd saved values give the defaults (and the good ones, like high contrast, stay)");
    const rec = [...env2.window.document.querySelectorAll("#recentRow button")].map(b => b.dataset.recent);
    check(rec.join() === "object:nock,preset:Bench supply (left),preset:Name keychain", "the recent picks keep only real ones (a name with brackets too)", rec.join());
    check(env2.window.document.querySelector(".app").classList.contains("starts-open"), "and Start from opens by itself the first time");
    const env3 = boot(file, { storage:{ "makerforge.prefs":JSON.stringify({ scheme:"retro", backdrop:"blueprint", contrast:"high" }) } }); await sleep(800);
    const r3 = env3.window.document.documentElement;
    check(r3.getAttribute("data-scheme") === "retro" && r3.getAttribute("data-backdrop") === "blueprint" && r3.getAttribute("data-contrast") === "high", "a saved scheme and background come back when the page opens, with high contrast on top");
    const css = env3.window.document.querySelector("style").textContent;
    check(/\[data-contrast="high"\]\[data-scheme="retro"\]\{--ink:#ffffff/.test(css) && /:root\[data-scheme="retro"\]\{[^}]*--bg:#150a24/.test(css), "the website's colours, and its own high contrast, are in the page's styles");
  }

  console.log("\nthe manual inside the app");
  { document.querySelector("#helpBtn").click(); await sleep(60); const m = document.querySelector(".manual"), md = require("fs").readFileSync(require("path").join(__dirname, "MANUAL.md"), "utf8"), want = (md.match(/^ *(-|\d+\.) /gm) || []).length;
    check(m && m.querySelectorAll("li").length === want, "every point of it is a point, also the ones under another", m && `${m.querySelectorAll("li").length} of ${want}, ${m.querySelectorAll("li ul").length} lists under a point`);
    const loose = m && [...m.querySelectorAll("p, li")].map(q => q.textContent).filter(t => / - [A-Z].* - [A-Z]/.test(t) || /(^|[\s.])![A-Z]/.test(t)); check(m && !loose.length, "no dashes or picture captions left in the text", m && loose.length ? loose[0].slice(0, 120) : undefined); }

  if (env.errors.length) check(false, "no page errors", env.errors[0].split("\n")[0]);
  console.log(fails ? `\n${fails} failed` : "\nall passed");
  process.exit(fails ? 1 : 0);
})();
