# Maker Forge roadmap: from 0.57 to 2.5

Written in Session 66 (November 2026) at the owner's request: every good idea still open, sorted into releases, with
**2.0 as the fully parametric app** and **2.5 as the finished product**. It is a plan, not a promise: each release gets
its own pull request, its "Session N" notes in `HANDOFF.md`, and can be reordered. What is already built is in
`CHANGELOG.md`.

## What stays true in every release

- **Free and open source (MIT), no account needed to make and download anything.** Nothing a maker can do today moves
  behind a login or a price.
- **Your work stays on your device** unless you choose to share it. No tracking, no analytics.
- **Works offline as one file.** Online parts (the library, the marketplace, AI help) are extras the app works without.
- **Everything prints.** Closed meshes, on the bed, no support where it can be avoided, and the checks say so honestly.
- **Plain words.** Written for makers, not engineers. Every release updates the manual and lists its fixes under **Fixed**.

## The four stages

| Stage | Releases | What it is for |
| --- | --- | --- |
| Finish the workshop | 0.58 to 0.95 | Every object as good as the project box; the engine rebuilt underneath |
| **1.0** | 1.0 | Stable: file format frozen, every object tested on real prints, translated |
| Parametric | 1.1 to 2.0 | Sketches, constraints, a history you can edit, your own generators |
| Community | 2.1 to 2.5 | The library, the marketplace, makers' tools, the finished product |

---

## Stage 1: finish the workshop (0.58 to 0.95)

### 0.58 Engine I, step one: one solid per colour (done, Session 68)
E1 below, for every object at once: each colour's pieces joined into one solid by Manifold on a helper thread after every
change, used by the files and the weight. The rest of Engine I (E2 to E5) is next, before the shaped boxes, because E4's
shared face frames make most of their list one feature instead of one per shape.

### 0.59 Shaped boxes, complete
What 0.57 left on rectangles only, built in the shapes' own frames:
- Levels, dividers and cable channels in round, hexagonal and octagonal boxes (plates cut to the shape).
- Mounting ears and strap loops round a curved wall; rain hoods and clear windows. (Wall textures and bands: done in 0.61.)
- Inlaid and raised art, and the inlaid lid logo, on every shape; boards under a sloped lid.
- Magnet and hinged lids on the polygon shapes; a bayonet (quarter-turn) lid for round boxes.
- Drilling templates for every shape (a round wall unrolled); the behind-the-wall check round a curve.
- New shapes: a wedge (sloped front *and* back), a pill (stadium), a triangle, a rounded "soap bar", your own outline
  drawn or traced from a picture.
- Splitting a shaped box into parts for a small bed.

### Engine I, the rest (with or before 0.59)
Engine steps E2 to E5 below: the print check on the joined solids, cached builds, builds off the page's thread, shared face
frames, curves by chord error. Nothing new to see except that it is faster and the shapes are cleaner.

### 0.60 Shared features (the rest of the Session 64 list)
- **Embed anything with a pause:** a magnet, nut, NFC tag, coin or weight in any object; the export says the layer to pause at.
- **Threads on anything:** twist lids for jars and tea lights, lamp fittings, tripod and GoPro mounts, bottle threads.
- **Split anything too big for the bed**, with pins, dovetails or screws, and an assembly guide.
- **Assembly steps, What you'll need and names in 3D** for every multi-part object, not only boxes.
- **The box's style** (chamfers, rounds, textures, bands) on signs, plaques, phone cases and name plates.
- **Fits everywhere:** the calibration card's numbers used by every object that has a fit.

### 0.61 Files for slicers
- 3MF with settings inside: filament per part, layer pauses, colour changes, "no support here" hints
  (Bambu Studio / OrcaSlicer and PrusaSlicer, each checked in the real slicer).
- STEP export for the parametric objects (so they open in Fusion, FreeCAD, Onshape).
- Send to printer where the printer allows it from a browser (Bambu LAN, OctoPrint, Moonraker), off by default.
- A printable PDF: the assembly guide, the parts list, the drilling templates, the wiring plan.

### 0.62 to 0.69 One object family per release, brought to the box's level
Each gets: a plan view, a catalogue with pictures, recipes, a fit test, Fix what it can, and real-print notes.
- **0.62 Signs and name plates:** layouts, multi-line, borders, backlit and edge-lit signs, house numbers, braille.
- **0.63 The mechanical parts library** (the owner's new direction, Session 81): every part a function returning a mesh, named
  connectors and a BOM line, one printer clearance and a fit coupon; servo mounts, fasteners, electronics mounts, LED holders,
  hinges, linkages with travel calculators, gears and racks, snap fits, bearing seats, couplers, the flexure spring.
- **Core primitives** (done in 0.63 with the library): revolve, loft, sweep, and thin shells from parametric surfaces.
- **0.64 The blooming flower lamp** (done in 0.64.0): one servo opening every petal through a runner and links, self-holding at both
  ends (an over-centre crank), a NeoPixel ring, a base that opens with screws, the travel animated and checked for collisions,
  plates, what you'll need and a starter sketch. Left for later: a pull line instead of the rod, more than one ring of petals.
- **0.65 The flower lamp's power and servos** (done in 0.65.0, the owner's request): batteries (18650, 3 × AA, LiPo) in cradles with a charge board and a switch, a USB-C socket or a DC jack in the wall, a DS3218 and your own servo's sizes.
- **0.66 The bird house** (done in 0.66.0, the owner's request, from their own bird house project): a nest box sized for its bird,
  with a loft for an ESP32-CAM looking down at the nest, a motion sensor, a battery or USB-C, a solar panel and the camera's sketch.
- **0.67 Arrow nocks** (done in 0.67.0, the owner's request): pushed into a hollow shaft, onto a wooden taper or over the shaft, made
  to the shaft and the bowstring, with a fit test and the weight in grains.
- **0.68 From the workshop: the owner's own projects in Maker Forge** (the owner, Session 90: "every project done should be a project
  incorporated into Maker Forge"). Each finished project of theirs becomes an object, a quick start or a recipe, credited to its repository:
  - the **RGB lamp controller**'s box (`Retr0Plus95/ESP32-LED-RGB-`, `enclosure/rgb-lamp-controller-box.forge.json`) and the
    **four-channel bench supply**'s case (`Retr0Plus95/FOUR-CHANNEL-PSU`, two boxes that bolt together, `case/maker-forge/`, with its
    swappable output plates) as one-click starts;
  - the **solder fume extractor** ("Sir Sucks-a-Lot", `Retr0Plus95/Solder-Fume-Extractor`) as a fan-and-filter box maker: one or two
    80 to 140 mm fans in line, a mesh and carbon filter tray, a front panel with the display and the knob, the duct, the rear cap;
  - the bird house (0.66) and the flower lamp (0.64) are already in.
  - **done in 0.68.0:** the arrow nocks remade on the owner's own design (`arrow_nock.scad`, Session 91).
  - **done in 0.70.0:** the RGB lamp controller's box and the bench supply's two halves as quick starts (Session 94).
  - **done in 0.71.0:** the fume extractor maker (Session 95). Every finished project of the owner's so far is in.
- **0.69 Looks and finding things** (done in 0.69.0, the owner's request, Session 91): the website's colours and background
  (forge.retr0plus.se's purple board) as a scheme, five more and your own colour, backgrounds behind the model, and Start from with
  a search, category chips (From the workshop among them), recent picks, New badges, small pictures and the objects regrouped.
- **0.72 Saved work** (done in 0.72.0, Session 97; the suite design's first step): the autosave and the recent list in the browser's database,
  failed saves said in words, and opening another project keeps the one you had.
- **0.78 Mechanisms** (moved in Sessions 90 and 91): what the parts library leaves: gear trains worked out from a ratio, latches, a parts kit maker.
- **0.79 Organisers** (moved in Sessions 90 and 97): Gridfinity-style bins and baseplates, drawer dividers, tool holders traced from a photo of the tool.
- **0.82 Phone, tablet and controller cases and stands** (moved in Sessions 90 and 97), with a far larger device list and a "measure mine" wizard.
- **0.73 The painter sees what you mean** (done in 0.73.0, the owner's request, Session 98): the Part tool, suggestions, what a click costs, Parts of the model,
  the brush that stays inside a part, the tools on the view, sharper edges, far fewer triangles, hidden sides of a photo by parts.
- **0.83 Jigsaws, games and toys** (moved in Sessions 81, 90 and 98): tile games, dice, tokens, board-game inserts worked out from the box's size.
- **0.74 Home and garden** (moved in Session 90): hooks, brackets worked out from the load, planters with drainage, cable clips, wall plates.
- **0.76 Wearables and gifts** (moved in Session 90): badges, medals, keychains in sets, ornaments, cookie cutters and stamps as kits.
- **0.77 Lithophanes and lamps** (moved in Sessions 89 and 90): lamp bases with the electronics box built in, colour lithophanes (CMYW), night lights.

### 0.70 Electronics, complete
- A real parts database (several hundred boards and modules), updated without a new release.
- Boards from a photo with AI finding the corners, holes and ports; from a datasheet drawing.
- Wiring that checks itself (voltages, pin conflicts), a schematic export, a firmware starter for more platforms.
- Battery, heat and antenna advice together: "this box will run 3 weeks and stay under 45°C".
- DIN, 19-inch rack, VESA and Eurorack panels as starting points.

### 0.75 Painter and colour, complete
- What 0.73 left: a steadying brush (a line smoothed as you draw), the paint on the put-together view of the bird house, lamp and extractor,
  parts told apart by colour as well as shape on a model that has its own colours, names for the parts found.
- Paint on shaped boxes and every generator; colour by height, by part, by picture, by AI ("make it look like oak").
- Filament library with real swatches and translucency; a preview of how thin colours show through.
- Fewer swaps: the app reorders colours and suggests where a colour change by layer does the job of an AMS.

### 0.80 Engine II: fast and exact
Engine steps E6 to E10 below. The app opens in under a second and every drag is live.

### 0.85 Help that knows what you are making
- **Describe anything:** the "Describe your project" box for every object, and a conversation that changes it
  ("make it 10 mm taller and add a switch on the left"). Your own key or a local model; never required.
- A guided first print for each kind of printer; printer profiles from the community.
- Fix-it: photograph the broken part, trace it, get a replacement.

### 0.90 Everyone can use it
- Translations (Swedish first, then German, French, Spanish, Japanese), right-to-left ready.
- Full keyboard and screen-reader use of every page; the 3D view described in words.
- A phone layout that is a real app (installable, offline), with the camera for tracing and measuring.
- Inches throughout, and imperial screws and nuts.

### 0.95 Proving it
- A print-tested gallery: every object and recipe printed, photographed, with the settings used.
- A public test page: any commit's test results and fingerprints. Performance budgets enforced in CI.
- Security review of project files, share links and every file the page downloads.

## 1.0 Stable
- The project file format is frozen and documented; every later version opens every 1.x file.
- No known bugs in the checks; every object's "what was tested on a real print" filled in.
- The manual as a searchable site and a printable book. A short video for each object.
- A plain `CONTRIBUTING.md`, good first issues, and the engine documented for developers.

---

## Stage 3: parametric (1.1 to 2.0)

The generators today are fixed recipes with sliders. 2.0 makes the app **fully parametric**: everything is a named
number, a sketch or a step you can go back and change, and the recipes are written in the same system anyone can use.

- **1.1 Named numbers.** Every setting can be a formula of others (`lid height = box height / 3`), with units.
  A table of your project's numbers; change one and everything follows.
- **1.2 Sketches.** Draw outlines with lines, arcs and splines, with dimensions and constraints (parallel, equal,
  tangent, symmetric). Any outline in the app (a box's shape, a sign, a pocket) can be a sketch.
- **1.3 Features.** Extrude, revolve, sweep, loft, shell, fillet, chamfer, pattern, mirror, boolean: as steps on
  true solids (Manifold, with exact rounds from signed distances where meshes are not enough).
- **1.4 History.** A timeline of steps; go back, change one, and the rest rebuilds. Steps can be switched off, reordered,
  grouped. Undo is the timeline.
- **1.5 Parts and assemblies.** Several parts in one project that fit each other by the calibrated fits, with joints
  (hinge, slide, thread, snap) that are checked for clashes and shown moving.
- **1.6 Generators as open recipes.** Every built-in object rewritten as a parametric recipe in a small, safe,
  documented language (and editable as blocks): read how the project box is made, change it, save your own.
- **1.7 Print-aware modelling.** Overhangs, bridges, thin walls and fits checked as you model, with one-click fixes
  (a teardrop, a chamfer, a split). Tolerances come from your printer's calibration.
- **1.8 Import as parametric.** STEP and mesh files in; find the planes, holes and cylinders; push, pull and re-dimension
  them. Scan to model from photos.
- **1.9 Release candidate:** every old project opens and converts; performance and the manual brought up to 2.0.
- **2.0 The fully parametric app.** Complete, free, open source. A box, a gear, a sign and your own design are all made
  of the same named numbers, sketches and steps.

---

## Stage 4: community (2.1 to 2.5)

These need a server, which the app has never had. They are **optional**: the app stays one offline file. See "Decisions
for the owner" below before any of it is built.

- **2.1 The library.** Publish a design as its recipe, not a dead mesh: others open it, change its numbers and print.
  Search, tags, collections, remixes that credit the original, licences chosen per design (CC and open hardware).
  Print-tested badges, photos of makes, the settings that worked.
- **2.2 Makers' tools.** A customiser page for your design that you can link or embed anywhere ("pick your name and
  size"), sets and variants, version history, comments, and print profiles shared per printer.
- **2.3 The marketplace.** Makers may sell designs or a licence to print and sell them; free designs stay first-class.
  Tips, bundles, commercial-use licences, and print-on-demand through local makers and print farms. The app and the
  free library never depend on it.
- **2.4 Workshops and teams.** Shared projects, review and comments on a design, classroom mode (a teacher's set of
  projects, no student accounts), a makerspace's printer queue.
- **2.5 The finished product.** Everything above polished together: one calm app that opens instantly, makes anything
  parametric, prints first time on your printer, and connects you to other makers if you want it. After 2.5: upkeep,
  new printers, new parts, and what the community asks for.

---

## The engine: ten more improvements

The solid stage of 0.57 is the start. In order:

- **E1 One solid for every part.** (Done in 0.58 for the files and the weight: each colour's pieces joined by Manifold on a
  helper thread.) Still to do: the print check on the joined solids, and the view.
- **E2 A feature graph with caching.** (Begun in 0.59: the core's heavy raster steps, a relief's depth and a painted model's mesh
  are kept by what went into them, which halves a change on lettered objects; boxes were already fast.) Each wall, post, cradle and opening is a node keyed by its inputs; a drag
  rebuilds only what moved.
- **E3 Builds on the helper thread**, cancellable, with a rough preview first and the exact solid after. (0.60: the rough
  preview while a slider is dragged and stoppable exact builds, on the page; the builds themselves still run there.)
- **E4 Shared frames.** (Begun in 0.61: a shaped box's walls unrolled along its outline, `G.frame`, carry the band and the
  texture as they carry labels; the next uses are the rest of the shaped-box list.) Every generator places features through one "face frame" (flat, curved, sloped), so an
  opening, a label or a texture written once works on every shape.
- **E5 Meshes made for printing.** (Done in 0.61 for circles: `C.segsFor`, 0.025 mm, never fewer sides than before.) Curves tessellated by chord error, not fixed segments; arcs exported as arcs where
  the slicer takes them.
- **E6 Signed-distance modelling** for real fillets, smooth blends, offsets and wall-thickness checks, meshed only at the end.
- **E7 Exact fits by simulation.** Lids, threads and snaps checked by moving the parts through their travel (the
  boolean check the tests already do), in the app, with the calibrated gaps.
- **E8 One layout solver** for Arrange, plates, nesting and jigsaws: faster, and able to pack several projects on a bed.
- **E9 The slicer's eye.** A built-in layer preview (real perimeters and bridges) so the support, bridge and thin-wall
  checks match what will print; time and filament estimates within a few percent.
- **E10 WebGPU and WASM where it pays:** picking, painting, distance fields and the layer preview on the GPU, with the
  plain path kept as the fallback and as the tests' reference.

## Decisions for the owner

1. **Where the library and marketplace live.** Your website is EU-hosted, with no third parties and no visitor data.
   A library needs accounts, uploads, moderation and takedowns; a marketplace adds payments, tax and refunds. Options:
   your own EU server, a federated or git-based library with no accounts, or linking out to existing sites. This decides
   2.1 to 2.4 more than any code does.
2. **Moderation and safety.** Who reviews uploads, and the rules for weapons parts, trademarks and copied designs.
3. **Money.** Whether the marketplace takes a cut (and of what), or stays donation-funded.
4. **One file or many.** Parametric modelling will outgrow a single HTML file; the choice is a small build step with
   an offline single-file edition kept alongside, or staying strictly one file and accepting limits.
5. **The recipe language.** A small language of our own, a safe subset of JavaScript, or blocks only.
6. **AI help.** Bring-your-own-key only, a local model, or a hosted option.

## Not planned
- Accounts or payment to use the app itself. Ads. Telemetry.
- Sculpting, animation or rendering: other free tools do these well.
- A slicer of our own: the app prepares files for the slicers people already use.
