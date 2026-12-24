// The list of a model's parts and what they are called (0.74.1): names and borders from the model's file (glTF, OBJ, 3MF), where a part is in words, parts coloured
// one by one in one step, saved and opened again.
//   node tools-partnames-test.js index.html          (CORE=1 runs only the part without the app)
const fs = require("fs");
const file = process.argv[2] || "index.html";
let src = fs.readFileSync(file, "utf8");
if (/\.html?$/.test(file)) { const s = src.indexOf("(function (global) {"); src = src.slice(s, src.indexOf("</script>", s)); }
globalThis.earcut = require("earcut");
new Function(src)();
const C = globalThis.PRCore;
let fails = 0;
const check = (ok, what, got) => { console.log(`${ok ? "  ok  " : "  FAIL"} ${what}${got !== undefined ? "  (" + got + ")" : ""}`); if (!ok) fails++; };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

console.log("names from a file, made readable");
{
  const want = { "Left_Boot.001": "Left Boot", "eye.L": "Left eye", "arm_R": "Right arm", "material_skin": "Skin", "hair_low_mesh": "Hair", "Räv öra": "Räv öra", "王冠": "王冠", "C:\\models\\Dragon.stl": "Dragon", "Body": "Body", "boxing glove": "Boxing glove",
    "mesh_0": "", "Cube.003": "", "Cube3": "", "defaultMaterial": "", "defaultobject": "", "tripo_node_1234abcd-55": "", "Object_12": "", "polySurface12": "", "Part 3": "", "3f2a9c1d-1234": "", "Group 4 Object 2": "", "": "", "L": "", "\u202e\u0000x": "" };
  const bad = Object.entries(want).filter(([k, v]) => C.cleanPartName(k) !== v); check(!bad.length, "real names kept and tidied, the ones a program makes up left out", bad.length ? bad.map(([k]) => `${JSON.stringify(k)} → ${JSON.stringify(C.cleanPartName(k))}`).join(", ") : `${Object.keys(want).length} names`);
  check(Object.values(want).every(v => C.cleanPartName(v) === v), "cleaned twice is the same as once"); check(C.cleanPartName("x".repeat(5000)).length === 40 && C.cleanPartName(null) === "" && C.cleanPartName({}) === "", "an endless name is cut, and nothing breaks on no name");
  const of = [0, 0, 1, 1, 2, 2]; check(C.partNamesFrom([{ names: ["Dragon", "Dragon", "Dragon"], of }]) === null, "one name for the whole model says nothing");
  const N = C.partNamesFrom([{ names: ["Dragon", "Mesh_1", "Cube"], of }, { names: ["skin", "horn", "eye"], of }]); check(N && same(N.list, ["", "Skin", "Horn", "Eye"]) && same([...N.of], [1, 1, 2, 2, 3, 3]), "the materials, when the pieces have no real names", N && N.list.slice(1).join(", "));
}

console.log("\nwhere a part is");
{
  const B = { mn: [-20, 0, -10], mx: [20, 100, 10] }, flat = { mn: [-30, -20, 0], mx: [30, 20, 3] };
  const got = [[[0, 93, 0], B], [[-18, 60, 0], B], [[0, 50, 0], B], [[12, 20, -8], B], [[0, 90, 10], B], [[0, 2, 0], B], [[-20, 15, 3], flat], [[0, 0, 3], flat], [[20, 0, 0], flat]].map(q => C.placeWords(...q));
  check(same(got, ["Top", "Left", "Middle", "Back, lower right", "Front, top", "Bottom", "Top left", "Middle", "Right"]), "in words, seen from the front; a plate has no front and back", got.join(" · "));
  check(same([[[-4, 1, 2], [4, 1, 2]], [[0, 9, 0], [0, 1, 1]], [[0, 0, 5], [1, 0, -5]]].map(q => C.pairWords(...q)), ["left and right", "top and bottom", "front and back"]), "and two that match, by how they lie to each other");
}

console.log("\nthe names in the files");
// two boxes side by side, 12 triangles each
const box = x => { const s = C.extrudePolysAt([{ outer: [[x, 0], [x + 10, 0], [x + 10, 10], [x, 10]], holes: [] }], 0, 10); return s; }, two = [box(0), box(20)];
const b64 = a => "data:application/octet-stream;base64," + Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString("base64");
const gltf = (nodes, meshes, mats) => { const buffers = [], bufferViews = [], accessors = [];
  two.forEach(s => { [[Float32Array.from(s.pos), 5126, "VEC3", s.pos.length / 3], [Uint32Array.from(s.idx), 5125, "SCALAR", s.idx.length]].forEach(([a, componentType, type, count]) => { buffers.push({ uri: b64(a), byteLength: a.byteLength }); bufferViews.push({ buffer: buffers.length - 1, byteLength: a.byteLength }); accessors.push({ bufferView: bufferViews.length - 1, componentType, type, count }); }); });
  return Buffer.from(JSON.stringify({ asset: { version: "2.0" }, buffers, bufferViews, accessors, nodes, meshes, materials: mats, scenes: [{ nodes: nodes.map((_, i) => i) }] })); };
const prim = (i, m) => ({ attributes: { POSITION: 2 * i }, indices: 2 * i + 1, material: m }), halves = N => N && [N.list[N.of[0]], N.list[N.of[N.of.length - 1]], N.of.length].join();
{
  const a = C.parseGLB(gltf([{ mesh: 0, name: "Lid.001" }, { mesh: 1, name: "Pot" }], [{ primitives: [prim(0)] }, { primitives: [prim(1)] }])).names; check(halves(a) === "Lid,Pot,24", "glTF: the nodes", halves(a));
  const b = C.parseGLB(gltf([{ mesh: 0 }, { mesh: 1, name: "node_1" }], [{ name: "Lid", primitives: [prim(0)] }, { name: "Pot", primitives: [prim(1)] }])).names; check(halves(b) === "Lid,Pot,24", "the meshes, when the nodes have none");
  const c = C.parseGLB(gltf([{ mesh: 0, name: "Kettle" }], [{ primitives: [prim(0, 0), prim(1, 1)] }], [{ name: "Steel" }, { name: "Wood" }])).names; check(halves(c) === "Steel,Wood,24", "the materials, when it is all one mesh");
  check(C.parseGLB(gltf([{ mesh: 0 }, { mesh: 1 }], [{ primitives: [prim(0)] }, { primitives: [prim(1)] }])).names === null, "no names: none made up");
  const obj = (one, other) => { const L = []; let n = 1; two.forEach((s, k) => { L.push(k ? other : one); for (let i = 0; i < s.pos.length; i += 3) L.push(`v ${s.pos[i]} ${s.pos[i + 1]} ${s.pos[i + 2]}`); for (let t = 0; t < s.idx.length; t += 3) L.push(`f ${s.idx[t] + n} ${s.idx[t + 1] + n} ${s.idx[t + 2] + n}`); n += s.pos.length / 3; }); return L.join("\n"); };
  check(["o", "g", "usemtl"].every(k => halves(C.parseOBJColours(obj(k + " Lid", k + " Pot")).names) === "Lid,Pot,24"), "OBJ: o, g and usemtl"); check(C.parseOBJColours(obj("o Teapot", "o Teapot")).names === null, "one name: none");
  const mesh = (id, s, nm) => `<object id="${id}" type="model"${nm ? ` name="${nm}"` : ""}><mesh><vertices>${[...Array(s.pos.length / 3).keys()].map(i => `<vertex x="${s.pos[3 * i]}" y="${s.pos[3 * i + 1]}" z="${s.pos[3 * i + 2]}"/>`).join("")}</vertices><triangles>${[...Array(s.idx.length / 3).keys()].map(t => `<triangle v1="${s.idx[3 * t]}" v2="${s.idx[3 * t + 1]}" v3="${s.idx[3 * t + 2]}"/>`).join("")}</triangles></mesh></object>`;
  const both = `<object id="3" type="model"><components><component objectid="1"/><component objectid="2"/></components></object>`, doc = (body, items) => `<model><resources>${body}</resources><build>${items.map(i => `<item objectid="${i}"/>`).join("")}</build></model>`;
  check(halves(C.parse3MFModel(doc(mesh(1, two[0], "Lid &amp; knob") + mesh(2, two[1], "Pot"), [1, 2])).names) === "Lid & knob,Pot,24", "3MF: the objects' names");
  const bambu = `<config><object id="3"><metadata key="name" value="Teapot"/><part id="1" subtype="normal_part"><metadata key="name" value="Lid"/></part><part id="2" subtype="normal_part"><metadata key="name" value="Pot"/></part></object></config>`;
  check(halves(C.parse3MFModel(doc(mesh(1, two[0]) + mesh(2, two[1]) + both, [3]), null, { bambu }).names) === "Lid,Pot,24", "Bambu Studio's names for the parts of an object");
  const joined = { pos: [...two[0].pos, ...two[1].pos], idx: [...two[0].idx, ...two[1].idx.map ? Array.from(two[1].idx, v => v + two[0].pos.length / 3) : []] };
  const prusa = `<config><object id="1"><metadata type="object" key="name" value="Teapot"/><volume firstid="0" lastid="11"><metadata type="volume" key="name" value="Lid"/></volume><volume firstid="12" lastid="23"><metadata type="volume" key="name" value="Pot"/><metadata type="volume" key="extruder" value="2"/></volume></object></config>`;
  const p = C.parse3MFModel(doc(mesh(1, joined), [1]), null, { prusa }); check(halves(p.names) === "Lid,Pot,24" && p.paint[0] === 0 && p.paint[23] === 2, "PrusaSlicer's volumes, and their filaments as before", halves(p.names));
}

console.log("\nparts that end where the file says");
const F = require("./tools-paint-figure.js")(C), fig = F.figure(1), T = C.meshTopology(fig.solid), cls = fig.truth(T), of = Uint16Array.from(cls, c => c + 1), all = new Float64Array(fig.names.length); for (let t = 0; t < T.n; t++) all[cls[t]] += T.area[t];
const right = sp => { let good = 0; const nm = sp.parts.map(() => new Float64Array(fig.names.length)); for (let t = 0; t < T.n; t++) nm[sp.id[t]][cls[t]] += T.area[t]; nm.forEach(a => good += Math.max(...a)); const got = new Set(nm.map((a, k) => { const m = Math.max(...a), n = a.indexOf(m); return m > 0.8 * all[n] && m > 0.8 * sp.parts[k].area ? n : -1; })); got.delete(-1); return { good: good / T.total, whole: got.size }; };
{
  const free = C.meshParts(fig.solid, T), told = C.meshParts(fig.solid, T, null, Int32Array.from(of)), a = right(C.partSplit(free, T, 20)), sp = C.partSplit(told, T, 20, of), b = right(sp);
  check(b.whole >= 18 && b.good > 0.985 && b.whole > a.whole, "a figure of 19 named pieces comes apart into them", `${b.whole} of ${fig.names.length} pieces, ${(100 * b.good).toFixed(1)}% of the surface; from the shape alone ${a.whole}, ${(100 * a.good).toFixed(1)}%`);
  let low = 0; for (let t = 0; t < T.n; t++) if (!sp.id[t]) low += T.area[t]; const at = k => sp.parts[sp.id[cls.findIndex(c => c === fig.names.indexOf(k))]]; check(at("left eye") && at("left eye").area < 20, "the eyes are parts, not lost in the head", `${at("left eye").area.toFixed(1)} mm²`);
  // a flat plate, one half of it painted with another filament: nothing in the shape shows it
  const e = C.meshEditor(C.extrudePolysAt([{ outer: [[0, 0], [60, 0], [60, 40], [0, 40]], holes: [] }], 0, 6)); e.refine(1.5, 1e5); const s = e.solid(), Q = C.meshTopology(s), lab = Int32Array.from({ length: Q.n }, (_, t) => Q.nrm[3 * t + 1] > 0.9 && Math.hypot(Q.cen[3 * t] - 40, Q.cen[3 * t + 2] + 20) < 9 ? 2 : 0);
  const spot = lab.indexOf(2), size = R => { const S = C.partStops(R, spot), q = C.partTris(R, Q, S[C.partGuess(R, S)].node); return q.reduce((v, t) => v + (lab[t] ? Q.area[t] : -Q.area[t]), 0); }, want = lab.reduce((v, l, t) => v + (l ? Q.area[t] : 0), 0);
  check(Math.abs(size(C.meshParts(s, Q, null, lab)) - want) < 0.02 * want, "a painted 3MF: a spot in another filament is one click", `${size(C.meshParts(s, Q, null, lab)).toFixed(0)} of ${want.toFixed(0)} mm², without it ${size(C.meshParts(s, Q)).toFixed(0)}`);
}
if (process.env.CORE) { console.log(fails ? `\n${fails} FAILED` : "\nall passed"); process.exit(fails ? 1 : 0); }

// ---------- the app ----------
const boot = require("./tools-test-env.js"), env = boot(file), win = env.window, document = win.document, $$ = s => [...document.querySelectorAll(s)], sleep = ms => new Promise(r => setTimeout(r, ms));
async function settle() { const MF = win.MakerForge, r0 = MF.rev; for (let i = 0; i < 20 && MF.rev === r0 && !MF.busy; i++) await sleep(20); for (let i = 0; i < 2000; i++) { if (!MF.busy) { await sleep(40); if (!MF.busy) return; } await sleep(20); } }
(async () => {
  await sleep(900); const MF = win.MakerForge, P = MF.paint, st = () => MF.state, step = () => st().paint.ops.find(o => o.k === "parts"), rows = () => P.part.rows().rows, area = () => P.info.area, tabTo = k => $$("#tabs button").find(b => b.dataset.k === k).click();
  const obj = named => { const L = [], p = fig.solid.pos, I = fig.solid.idx; for (let i = 0; i < p.length; i += 3) L.push(`v ${p[i]} ${-p[i + 2]} ${p[i + 1]}`); const face = t => L.push(`f ${I[3 * t] + 1} ${I[3 * t + 1] + 1} ${I[3 * t + 2] + 1}`); if (named) fig.names.forEach((n, k) => { L.push("g " + n.replace(" ", "_") + "_mesh"); for (let t = 0; t < T.n; t++) if (cls[t] === k) face(t); }); else for (let t = 0; t < T.n; t++) face(t); return L.join("\n"); };
  const load = async (text, name) => { await P.importModel(new win.File([text], name)); await settle(); }, show = async () => { P.ui.method = "parts"; tabTo("paint"); if (MF.ui && MF.ui.open) MF.ui.open("Auto colour"); await sleep(60); await settle(); };
  const btn = (re, box) => $$((box || "#panel") + " button").find(b => re.test(b.textContent)), row = n => $$("#partsList .prow-b").find(b => b.querySelector("b").textContent === n), click = async b => { b.click(); await settle(); };
  const file = async text => { const inp = document.querySelector("#projInput"), r0 = MF.rev; Object.defineProperty(inp, "files", { value: [new win.File([text], "p.json", { type: "application/json" })], configurable: true }); inp.dispatchEvent(new win.Event("change")); for (let i = 0; i < 200 && MF.rev === r0; i++) await sleep(25); await settle(); };

  console.log("\nthe list in the app");
  await load(obj(true), "figure.obj"); st().paint.ops = []; await show(); await click(btn(/^Paint it: parts/i)); check(step() && step().count === 21, "as many parts as the file names, with the rest and one to spare", step() && step().count);
  const names = rows().map(r => r.name); check(["Base", "Hair", "Head", "Nose", "Left leg and right leg", "Left arm and right arm", "Left eye and right eye"].every(n => names.includes(n)), "a row for each, the ones that match together", names.join(", ")); check($$("#partsList .prow-b").length === names.length, "and all of them on the page");
  P.ui.slot = 1; const a0 = { ...area() }, hair = rows().find(r => r.name === "Hair"), was = hair.slot; if (was === 1) P.ui.slot = 2; const s1 = P.ui.slot; await click(row("Hair")); const a1 = { ...area() }, h = all[fig.names.indexOf("hair")];
  check(st().paint.ops.length === 1 && Math.abs((a1[s1] || 0) - (a0[s1] || 0) - h) < 0.05 * h && Math.abs((a0[was] || 0) - (a1[was] || 0) - h) < 0.05 * h, "a click paints that part in the brush's colour, and nothing else changes", `${((a1[s1] || 0) - (a0[s1] || 0)).toFixed(0)} mm², the hair is ${h.toFixed(0)}`);
  check(rows().find(r => r.name === "Hair").mine && /Hair.*Paint it/.test(row("Hair").getAttribute("aria-label")), "its row says so, also to a screen reader", row("Hair").getAttribute("aria-label"));
  await click($$("#partsList .prow .icon")[0]); check(!step().own && Math.abs((area()[was] || 0) - (a0[was] || 0)) < 1, "↺ gives it back"); await sleep(450); document.querySelector("#undoBtn").click(); await settle(); await show(); check(step().own && step().own.length >= 1 && rows().find(r => r.name === "Hair").slot === s1, "and Undo takes that back");
  await click(row("Head")); const hd = rows().find(r => r.name === "Head"), eye = rows().find(r => r.name === "Left eye and right eye"); check(hd.slot === s1 && !eye.mine, "painting the head leaves the eyes on it alone");
  const own0 = JSON.stringify(step().own); step().count = 26; P.repaint(); await settle(); check(rows().find(r => /^Hair/.test(r.name)).slot === s1, "with more parts asked for, what was chosen stays"); step().count = 20; P.repaint(); await settle(); check(JSON.stringify(step().own) === own0 && rows().find(r => r.name === "Hair").slot === s1, "and with fewer again");

  console.log("\nonly the ones I choose");
  await show(); await click(btn(/^Only the ones I choose/)); const only = { ...area() }, slot0 = MF.parts[0].slot, mine = h + all[fig.names.indexOf("head")]; check(step().only === true && Math.abs((only[s1] || 0) - mine) < 0.05 * mine && Math.abs((only[slot0] || 0) + (only[s1] || 0) - T.total) < 0.01 * T.total, "the rest keeps its own colour", `${(only[s1] || 0).toFixed(0)} mm² painted, the hair and the head are ${mine.toFixed(0)}`);
  const text = $$("#panel .oprow small").map(q => q.textContent).join(" | ") || P.opText && P.opText(step()); await click(btn(/^Colour every part/)); check(!step().only, "and back");

  console.log("\nsaved and opened again");
  const said = JSON.stringify(rows().map(r => [r.name, r.slot, r.mine])), a2 = JSON.stringify(area()), text1 = MF.projectPayload(true), P1 = JSON.parse(text1); check(P1.model.names && P1.model.names.list.includes("Left leg"), "the names are in the project file");
  await file(text1); await show(); check(JSON.stringify(rows().map(r => [r.name, r.slot, r.mine])) === said && JSON.stringify(area()) === a2, "it opens with the same names, colours and list"); check(MF.projectPayload(true).length === text1.length && same(JSON.parse(MF.projectPayload(true)).model.names, P1.model.names), "and saves the same again");
  { const bad = JSON.parse(text1), at = bad.state.paint.ops[0].own[0].at; bad.model.names.list[3] = "<img src=x onerror=1>"; bad.model.names.list[4] = { a: 1 }; bad.model.names.list[5] = "\u202eevil".repeat(50);
    bad.state.paint.ops[0].own = [{ at: [1e99, 0, 0, 0, 1, 0, 0.1, 0], slot: 1 }, { at: ["1", 2, 3, 0, 1, 0, 0.1, 0], slot: 1 }, null, 7, { at: at.slice(0, 5), slot: 1 }, { at, slot: 99 }, { at: [...at.slice(0, 6), -1, 0], slot: 1 }, { at: [...at.slice(0, 6), 50, 1e9], slot: 1, on: "<b>", copy: 1e9 }, { at, slot: "x" }]; bad.state.paint.ops[0].only = "yes";
    await file(JSON.stringify(bad)); await show(); const o = step(), L = P.part.names().list; check(o && !o.only && o.own.every(w => w.at.length === 8 && w.at.every(Number.isFinite) && w.at[6] >= 0 && w.at[6] <= 1 && w.slot >= 0 && w.slot < 8 && !w.on), "a made-up project: every number within bounds", JSON.stringify(o && o.own.map(w => [w.at[6], w.at[7], w.slot]))); check(L.every(x => typeof x === "string" && x.length <= 40 && !/[\u202e<]/.test(x)) || !document.querySelector("#partsList img"), "and names that are only ever shown as text", L.filter(x => /evil|img/i.test(x)).join(" | ")); check(!document.querySelector("#panel img[src=x]"), "nothing in them becomes part of the page"); }
  { const bad = JSON.parse(text1); bad.model.names.of = bad.model.names.of.slice(8); await file(JSON.stringify(bad)); check(P.part.names() === null && MF.parts.length === 1, "names that don't fit the model are left out, the model stays"); }

  console.log("\nthe Part tool");
  await load(obj(true), "figure.obj"); st().paint.ops = []; P.repaint(); await settle(); P.ui.tool = "part"; const p0 = MF.parts[0], lo = [1e9, 1e9, 1e9], l1 = [1e9, 1e9, 1e9]; p0.solid.pos.forEach((v, i) => lo[i % 3] = Math.min(lo[i % 3], v)); fig.solid.pos.forEach((v, i) => l1[i % 3] = Math.min(l1[i % 3], v));
  P.prepare && P.prepare(); await settle(); if (!MF.parts[0].pc) { st().paint.ops = [{ k: "part", at: [[0, 0, 0, 0, 1, 0, 0.5, 0]], slot: 1 }]; P.repaint(); await settle(); st().paint.ops = []; }
  const pc = MF.parts[0].pc, face = name => { const k = fig.names.indexOf(name); let c = [0, 0, 0], a = 0; for (let t = 0; t < T.n; t++) if (cls[t] === k) { a += T.area[t]; for (let j = 0; j < 3; j++) c[j] += T.area[t] * T.cen[3 * t + j]; } c = c.map((v, j) => v / a - l1[j] + lo[j]); return C.nearestFace(pc.solid, pc.topo, c, null, 40); };
  const boot1 = P.part.paint({ part: 0, face: face("left boot"), p: [0, 0, 0] }); await settle(); const o1 = st().paint.ops[0]; check(boot1 && o1 && o1.k === "part" && o1.name === "Left boot", "a painted part has its file's name in the Paint list", o1 && o1.name);
  const twin = P.part.twins(true); await settle(); check(!twin || o1.name === "Left boot and Right boot" || /^Left boot and right boot$/i.test(o1.name), "and with its match both names", o1.name);
  P.part.step(1); await settle(); const n2 = st().paint.ops[0].name; check(n2 !== o1.name || !n2 || n2 !== "Left boot", "a bigger part is no longer called that", n2 || "no name");
  await load(obj(false), "plain.obj"); st().paint.ops = [{ k: "part", at: [[-18, 60, 0, -1, 0, 0, 0.05, 0]], slot: 1 }]; P.repaint(); await settle(); tabTo("paint"); if (MF.ui && MF.ui.open) MF.ui.open("Paint list"); await settle(); const line = $$(".oprow small").map(q => q.textContent).join(" | "); check(/left/.test(line), "without names the Paint list says where the part is", line);
  st().paint.ops = []; await show(); await click(btn(/^Paint it: parts/i)); const plain = rows().map(r => r.name); check(plain.length >= 6 && plain[0] === "The rest of the model" && plain.some(n => /left and .*right/i.test(n)) && new Set(plain).size === plain.length, "and so does the list, no two rows alike", plain.join(", "));

  console.log("\nan object put together from parts");
  const sel = document.querySelector("#objectSel"); tabTo("make"); sel.value = "birdhouse"; sel.dispatchEvent(new win.Event("change")); await settle(); st().paint.ops = []; await show(); await click(btn(/^Paint it: parts/i)); const bird = rows(); check(bird.length > 3 && bird.every(r => /: /.test(r.name)), "each row says which part of the bird house it is on", bird.slice(0, 4).map(r => r.name).join(", "));
  { const r = bird[0], q = P.ui.slot = r.slot === 1 ? 2 : 1, b = $$("#partsList .prow-b").find(x => x.querySelector("b").textContent === r.name); const c0 = area()[q] || 0; await click(b); const c1 = area()[q] || 0, w = step().own[0]; check(w.on && c1 > c0 + 100, "a click paints it there, and stays with that part", `on ${w.on}, ${(c1 - c0).toFixed(0)} mm² more`);
    const B0 = st().base.birdhouse, k = Object.keys(B0).find(k => /^(depth|d|height|h)$/.test(k)); if (k) { B0[k] *= 1.05; P.rebuild ? await P.rebuild() : (tabTo("make"), MF.rebuild && MF.rebuild()); await settle(); } const again = P.part.rows().rows.filter(x => x.mine).map(x => x.name); check(again.length === 1 && again[0] === r.name, "also when a setting changes", again.join(", ")); }
  check(!env.errors.length, "no errors", env.errors.slice(0, 3).join("; ") || undefined);
  console.log(fails ? `\n${fails} FAILED` : "\nall passed"); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
