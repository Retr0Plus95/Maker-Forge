// The settings' pages and their groups (Session 99): every section any object or tab can show is in the table that sorts them (PAGE_GROUPS),
// under a group with a known icon and a line saying what is in it; no group is empty or has the same section twice; the find box
// finds settings and goes to them; a list's rows fold; what was open stays open.
//   node tools-pages-test.js index.html
"use strict";
const path = require("path"), boot = require("./tools-test-env.js");
let fails = 0;
const check = (ok, what, detail) => { console.log(`  ${ok ? "ok  " : "FAIL"} ${what}${detail !== undefined && detail !== "" ? `  (${detail})` : ""}`); if (!ok) fails++; };
(async () => {
  const env = boot(path.resolve(process.argv[2] || "index.html")), win = env.window, { document } = win, sleep = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 400 && !(win.MakerForge && win.MakerForge.rev > 0 && !win.MakerForge.busy); i++) await sleep(50);
  const MF = win.MakerForge, U = MF.ui, all = s => [...document.querySelectorAll(s)];
  const settle = async () => { const r0 = MF.rev; for (let i = 0; i < 30 && MF.rev === r0 && !MF.busy; i++) await sleep(20); for (let i = 0; i < 2000; i++){ if (!MF.busy){ await sleep(30); if (!MF.busy) return; } await sleep(20); } };
  const pick = async k => { const s = document.querySelector("#objectSel"); s.value = k; s.dispatchEvent(new win.Event("change")); await settle(); };
  const tab = async k => { all("#tabs button").find(b => b.dataset.k === k).click(); await sleep(20); };
  U.starts(false);

  console.log("\nthe table");
  {
    const bad = [], noHint = [];
    for (const [key, groups] of Object.entries(U.table)) {
      const seen = new Set(), names = new Set();
      for (const [short, title, icon, list] of groups) {
        if (!U.icons[icon]) bad.push(`${key} ${short}: no icon "${icon}"`);
        if (names.has(short)) bad.push(`${key}: two groups called ${short}`); names.add(short);
        if (short.length > 12) bad.push(`${key}: "${short}" is too long for the rail`);
        list.forEach((x, i) => { const [n, shown] = x.split("="); if (seen.has(n)) bad.push(`${key}: "${n}" twice`); seen.add(n);
          if ((list.length > 1 && !(n === "Basics" && i === 0)) && !U.hints[n] && !U.hints[shown]) noHint.push(`${key}: ${n}`); });
      }
      if (groups.length > 9) bad.push(`${key}: ${groups.length} groups`);
    }
    check(!bad.length, "every group has its own short name and an icon, no section is in two", bad.join("; "));
    check(!noHint.length, "every section with a heading says what is in it", noHint.join("; "));
  }

  console.log("\nevery object and tab");
  {
    const lost = new Set(), empty = [], types = [...document.querySelector("#objectSel").options].map(o => o.value); let pages = 0;
    const look = where => { for (const g of U.groups) { pages += g.pages.length; if (g.id === "More") g.pages.forEach(p => lost.add(`${where}: ${p}`)); }
      all("#panel > .section").forEach(d => { if (!d.querySelector(".secbody").children.length) empty.push(`${where}: ${d.dataset.title}`); }); };
    for (const t of types) { await pick(t); await tab("make"); look(t); }
    // the settings that only show for a choice
    await pick("enclosure"); const E = MF.state.base.enclosure;
    Object.assign(E, { board:"pi", more:[{ kind:"relay1", x:0, y:0 }], w:300, d:120, h:60 }); MF.rebuild(false); await settle(); MF.render(); look("a long box");
    await pick("nameplate"); MF.state.base.nameplate.list = true; MF.render(); look("a list of names");
    await pick("nock"); Object.assign(MF.state.base.nock.set, { mount:"pushin", ribs:4 }); MF.rebuild(false); await settle(); MF.render(); look("a push-in nock");
    for (const t of ["art", "colour", "paint", "export"]) { await tab(t); look(t); }
    // artwork on it: the Art tab's pages for a picture
    all("#presetGallery button").find(b => b.dataset.k === "Iron-on patch").click(); await settle(); await tab("art"); look("art with a picture"); await tab("export"); look("export of a patch"); await tab("paint"); look("paint on a patch");
    check(!lost.size, "each section has its place (none ends up under More)", [...lost].join("; "));
    check(!empty.length, "and something in it", empty.join("; ")); console.log(`  ${pages} sections looked at`);
  }

  console.log("\ngroups and sections");
  {
    await pick("enclosure"); await tab("make");
    const groups = () => all("#secrail button"), open = () => all("#panel > .section").filter(d => !d.hidden);
    const b = groups().find(x => x.dataset.group === U.groups[1].id); b.click();
    check(b.getAttribute("aria-pressed") === "true" && open().every(d => d.dataset.group === b.dataset.group) && open().length === U.groups[1].pages.length, "a button on the left shows its group's sections", open().map(d => d.dataset.title).join(", "));
    check(document.querySelector("#sheetTitle").textContent === U.groups[1].title, "with the group's name over them");
    const sec = open().find(d => d.querySelector(".sechead")), head = sec.querySelector(".sechead"), was = head.getAttribute("aria-expanded") === "true"; head.click();
    check(sec.querySelector(".secbody").hidden === was && head.getAttribute("aria-expanded") === String(!was), "a section folds and unfolds, and says so to a screen reader");
    const title = sec.dataset.title; MF.render(); const again = all("#panel > .section").find(d => d.dataset.title === title);
    check(again.querySelector(".secbody").hidden === was && document.querySelector("#sheetTitle").textContent === U.groups[1].title, "and is as you left it when the panel is drawn again");
    b.isConnected || groups().find(x => x.dataset.group === U.groups[1].id).click(); check(document.querySelector(".app").classList.contains("no-left"), "the open group's button again: the panel closes");
    groups()[0].click(); check(!document.querySelector(".app").classList.contains("no-left"), "and opens with any of them");
  }

  console.log("\nfind a setting");
  {
    const input = document.querySelector("#findInput"), box = document.querySelector("#findBox"), list = () => all("#findList button[data-i]");
    const type = t => { input.value = t; input.dispatchEvent(new win.Event("input")); };
    document.dispatchEvent(new win.KeyboardEvent("keydown", { key:"/", bubbles:true })); check(!box.hidden, "/ opens it"); type("corner radius");
    check(list().length && /corner radius/i.test(list()[0].textContent), "a setting by its name", list().slice(0, 3).map(b => b.textContent).join(" | "));
    const h = U.find("mounting holes in the floor")[0]; type("mounting holes in the floor"); input.dispatchEvent(new win.KeyboardEvent("keydown", { key:"Enter", bubbles:true })); await sleep(20);
    const d = all("#panel > .section").find(x => x.dataset.title === h.page);
    check(box.hidden && !d.hidden && !d.querySelector(".secbody").hidden && d.querySelector(".found") && /Mounting holes/.test(d.querySelector(".found").textContent), "Enter goes there: its group, its section open, the setting marked", `${h.text}: ${h.where}`);
    check(U.find("share a link").some(x => x.tab === "export") && U.find("filament").some(x => x.tab === "colour"), "other tabs' pages too", U.find("share a link").map(x => x.where).join(" | "));
    check(!U.find("<b>").length && !U.find("").length, "nothing for nothing");
    document.querySelector("#findBtn").click(); type("lithophane lamp"); check(!list().length && /Start from/.test(document.querySelector("#findList").textContent), "an object's name: looks in Start from instead", document.querySelector("#findList").textContent);
    all("#findList .quiet")[0].click(); await sleep(20);
    check(document.querySelector(".app").classList.contains("starts-open") && document.querySelector("#startSearch").value === "lithophane lamp" && all("#presetGallery .startcard").filter(b => !b.hidden).some(b => b.dataset.k === "Lithophane lamp"), "there it is"); U.starts(false);
  }

  console.log("\na list's rows");
  {
    all("#presetGallery button").find(b => b.dataset.k === "Project box").click(); await settle(); await tab("make"); U.open("Openings");
    const rows = () => all('#panel .foldrow[data-row="cut"]'), openRows = () => rows().filter(r => !r.querySelector(".foldbody").hidden);
    const n = MF.state.base.enclosure.cut.length; check(rows().length === n && n > 1 && !openRows().length, "every opening is a row with its name and side, folded", rows().map(r => r.querySelector(".tt").textContent).join(" | "));
    rows()[0].querySelector(".foldhead").click(); rows()[1].querySelector(".foldhead").click();
    check(openRows().length === 1 && openRows()[0] === rows()[1], "one open at a time");
    const add = all("#panel button").find(b => b.textContent === "Add opening"); add.click(); await settle();
    check(rows().length === n + 1 && openRows().length === 1 && openRows()[0] === rows()[n], "a new one opens, ready to set");
    [...rows()[n].querySelectorAll("button")].find(b => b.textContent === "Remove").click(); await settle(); check(rows().length === n && !openRows().length, "taken away again");
  }
  if (env.errors.length) check(false, "no page errors", env.errors[0].split("\n")[0]);
  console.log("\nsums in number boxes, what you changed, starting over");
  const start = async k => { all("#presetGallery button.preset").find(b => b.dataset.k === k).click(); await settle(); };
  {
    const cases = [["120/2+3", 63], ["2*(3+4)", 14], ["12,5", 12.5], ["-4+10", 6], ["2in", 50.8], ["1cm+2mm", 12], ["10/4", 2.5], ["7-2-1", 4], ["3×2", 6], ["", NaN], ["5/0", NaN], ["2+", NaN], ["(1", NaN], ["alert(1)", NaN], ["1e9", NaN], ["constructor", NaN]];
    const wrong = cases.filter(([t, v]) => !Object.is(U.sumOf(t, true), v) && Math.abs(U.sumOf(t, true) - v) > 1e-9 || (Number.isNaN(v) && !Number.isNaN(U.sumOf(t, true))));
    check(!wrong.length && Number.isNaN(U.sumOf("2in", false)), "sums, brackets, a comma, inches and centimetres; nothing else is let through", wrong.map(w => w[0]).join(" | "));
    await start("Shelf bracket");
    check(!U.changed.length, "a quick start opens with nothing changed", U.changed.join("; "));
    const S = () => MF.state.base.home.set, box = () => all("#panel .field").find(f => /How deep the bracket is/.test(f.textContent)).querySelector("input[type=number], input[type=text]");
    const type = (el, keys) => { for (const k of keys) { const e = new win.KeyboardEvent("keydown", { key:k, bubbles:true, cancelable:true }); if (el.dispatchEvent(e)) { el.value += k; el.dispatchEvent(new win.Event("input", { bubbles:true })); } } };
    const el = box(); el.focus(); type(el, "/2+5");
    check(el.type === "text" && el.value === "180/2+5" && S().depth === 180, "a sign turns the box into a sum, and nothing is built yet", el.value);
    el.dispatchEvent(new win.KeyboardEvent("keydown", { key:"Enter", bubbles:true, cancelable:true })); await settle();
    check(el.type === "number" && S().depth === 95, "Enter works it out", S().depth);
    type(el, "*"); el.dispatchEvent(new win.Event("focusout", { bubbles:true })); await settle();
    check(el.type === "number" && +el.value === 95 && S().depth === 95, "a sum that makes no sense leaves the number as it was");
    const tick = all("#panel .check").find(l => l._get), was = tick._get(); tick.querySelector("input").click(); await settle();
    check(U.changed.length === 2 && U.changed.some(c => /180 → 95/.test(c)), "what you changed is listed, ticks and numbers", U.changed.join("; "));
    document.querySelector("#findBtn").click(); await sleep(20); const rows = all("#changedList .changed");
    check(rows.length === 2, "in the find box, before you type anything"); rows.find(r => /How deep/.test(r.textContent)).querySelector(".chback").click(); await settle();
    check(S().depth === 180 && all("#changedList .changed").length === 1, "each with its own way back"); document.querySelector("#findBtn").click();
    const sec = all("#panel .check").find(l => l._get && l._get() !== was).closest(".section"), reset = [...sec.querySelectorAll("button")].find(b => /Reset this section/.test(b.textContent)); if (reset) { reset.click(); await settle(); }
    check(!!reset && !U.changed.length, "Reset this section puts ticks back too");
    S().shelf = 40; MF.rebuild(false); await settle(); all("#panel button").find(b => /Start this object over/.test(b.textContent)).click(); await settle();
    check(S().kind === "bracket" && S().shelf === 15, "Start this object over goes back to how the quick start began: still a bracket", `${S().kind}, ${S().shelf} kg`);
    await pick("cylinder"); await pick("home"); S().kind = "planter"; S().load = 1; MF.rebuild(false); await settle(); MF.render(); all("#panel button").find(b => /Start this object over/.test(b.textContent)).click(); await settle();
    check(S().kind === "planter", "and a planter starts over as a planter");
  }

  console.log("\na quick start comes out the same whatever was open before");
  {
    const vol = () => MF.parts.reduce((a, p) => a + MF.core.signedVolume(p.solid), 0), sets = ["Light-up letters", "House number", "Neon sign", "Name keychain", "Double-sided tag", "Iron-on patch", "Car badge", "Ornament", "Gear pair", "Bolt and nut", "Frame for a photo", "Photo frame"], first = {}, off = [];
    for (const k of sets) { await start(k); first[k] = vol(); }
    for (const k of [...sets].reverse()) { await start(k); const v = vol(); if (Math.abs(v - first[k]) > 1e-3 * Math.abs(first[k])) off.push(`${k}: ${first[k].toFixed(0)} then ${v.toFixed(0)}`); }
    check(!off.length, `${sets.length} quick starts opened in one order and then the other`, off.join("; "));
    await start("Name keychain"); MF.state.base.nameplate.text = "Anna"; await start("Double-sided tag"); check(MF.state.base.nameplate.text === "Anna", "the name you typed comes along");
    const c0 = MF.state.slots.map(s => s.hex).join(); await start("Phone case"); const c1 = MF.state.slots.map(s => s.hex).join(); await start("Gear pair");
    check(c1 !== c0 && MF.state.slots[0].name !== "Black TPU", "a quick start's own colours leave with it", `${c0} → ${c1} → ${MF.state.slots.map(s => s.hex).join()}`);
    for (let i = 0; i < 200 && !MF.print; i++) await sleep(20); await sleep(150);
    const own = MF.checks.list.find(l => /doesn't use/.test(l.t)), pill = document.querySelector("#checkPill");
    check(own && own.k === "ok" && /^Ready to print/.test(pill.textContent) && pill.className === "pill", "a loaded filament the design doesn't use is said, not counted as something to check", `${own && own.t}; ${pill.textContent}`);
  }

  console.log(fails ? `\n${fails} failed` : "\nall passed");
  process.exit(fails ? 1 : 0);
})();
