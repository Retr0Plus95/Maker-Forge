// A browser that refuses what Maker Forge needs (LibreWolf asks for each website, with only a small sign by the address): 3D graphics
// (WebGL), and reading back what was drawn (canvas), where it hands over random dots. The page must say so and where to allow it,
// not stop empty or build a name plate without its name; and the card must stay away when all is well.
// Usage: node tools-blocked-test.js index.html
const boot = require("./tools-test-env.js");
const file = process.argv[2] || "index.html";
let fails = 0;
const check = (ok, what) => { console.log(`  ${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) fails++; };
async function page(title, opts, then){
  console.log("\n" + title);
  const { window, errors } = boot(file, opts), $ = s => window.document.querySelector(s);
  await new Promise(r => setTimeout(r, 300));
  const seen = [...$("#blocked").querySelectorAll("[data-for]")].filter(e => !e.hidden).map(e => e.dataset.for);
  then({ window, errors, $, card: !$("#blocked").hidden, title: $("#blockedTitle").textContent, only: k => seen.length > 0 && seen.every(x => x === k) });
  window.close();
}
(async () => {
  await page("3D refused", { no3D: true }, ({ window, errors, $, card, title, only }) => {
    check(card && /blocking 3D/.test(title) && only("3d"), "the card says 3D is blocked, and only that");
    check(window.document.activeElement === $("#blockedGo") && typeof $("#blockedGo").onclick === "function", "Try again is ready, with the focus");
    check(errors.length > 0 && errors.every(e => /WebGL/.test(e)), "nothing else went wrong");
  });
  await page("random dots", { canvasNoise: 255 }, ({ window, errors, $, card, title, only }) => {
    check(card && /scrambling pictures/.test(title) && only("canvas"), "the card says pictures are scrambled, and only that");
    check(!!window.MakerForge && !errors.length, "the app started behind it");
    $("#blockedSkip").click(); check($("#blocked").hidden, "it can be put away");
  });
  await page("a little noise, as other browsers add", { canvasNoise: 3 }, ({ card }) => check(!card, "no card"));
  await page("all allowed", {}, ({ window, errors, card }) => { check(!card, "no card"); check(!!window.MakerForge && !errors.length, "the app starts"); });
  console.log(fails ? `\n${fails} FAILED` : "\nall good"); process.exit(fails ? 1 : 0);
})();
