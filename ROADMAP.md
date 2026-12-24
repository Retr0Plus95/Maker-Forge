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
- **0.79 Organisers** (moved in Sessions 90 and 97; its first half done in 0.74.0): Gridfinity bins and baseplates, with names on the ledge
  in a second colour, and trays that fill a drawer, are in. Left: tool holders traced from a photo of the tool, and numbers 33 to 37, 42, 45 and 47 of the 100 below.
- **0.82 Phone, tablet and controller cases and stands** (moved in Sessions 90 and 97), with a far larger device list and a "measure mine" wizard.
- **0.73 The painter sees what you mean** (done in 0.73.0, the owner's request, Session 98): the Part tool, suggestions, what a click costs, Parts of the model,
  the brush that stays inside a part, the tools on the view, sharper edges, far fewer triangles, hidden sides of a photo by parts.
- **0.83 Jigsaws, games and toys** (moved in Sessions 81, 90 and 98): tile games, dice, tokens, board-game inserts worked out from the box's size.
- **0.74 A cleaner interface, and home and garden** (done in 0.74.0, Session 99, the owner's request): every tab in named groups and sections, Start from as a
  window sorted by what things are for, find a setting, what you changed; hooks and brackets worked out from the load, planters with drainage and
  a saucer, plant labels, cable holders, wall plates; bins, baseplates and drawer trays from 0.79. Left: numbers 38 to 41, 43 and 44 of the 100 below.
- **0.76 Wearables and gifts** (moved in Session 90): badges, medals, keychains in sets, ornaments, cookie cutters and stamps as kits.
- **0.77 Lithophanes and lamps** (moved in Sessions 89 and 90): lamp bases with the electronics box built in, colour lithophanes (CMYW), night lights.

### 0.70 Electronics, complete
- A real parts database (several hundred boards and modules), updated without a new release.
- Boards from a photo with AI finding the corners, holes and ports; from a datasheet drawing.
- Wiring that checks itself (voltages, pin conflicts), a schematic export, a firmware starter for more platforms.
- Battery, heat and antenna advice together: "this box will run 3 weeks and stay under 45°C".
- DIN, 19-inch rack, VESA and Eurorack panels as starting points.

### 0.75 Painter and colour, complete
- What 0.73 left: the paint on the put-together view of the bird house, lamp and extractor (**done in 0.73.1**, Session 100: painted as it
  stands), a steadying brush (**done in 0.73.2**: the brush follows on a short string), parts told apart by colour as well as shape on a model that has its own colours
  (**done in 0.73.3**), names for the parts found (**done in 0.74.1**).
- Paint on shaped boxes and every generator; colour by height, by part, by picture, by AI ("make it look like oak").
- Filament library with real swatches and translucency; a preview of how thin colours show through.
- Fewer swaps: the app reorders colours and suggests where a colour change by layer does the job of an AMS (**done in 0.73.4**: it says what each saving
  gives, and does it with a click).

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

## 100 more improvements (Session 99)

Asked for by the owner in Session 99, after going through every page of the app for the new interface. None is in the lists of
Sessions 12, 13 and 36 in `HANDOFF.md`; the first two were small enough to build at once. The number stays with the idea for good; the release in brackets is where it fits
best. **The ten to do first** are marked ★: each is small next to what it gives.

**Finding your way and changing settings**
1. Type a sum in any number box (`120/2 + 3`, `2 in`): it is worked out when you leave the box. (**done in 0.74.0**)
2. What you changed: every setting that differs from the start in one list, each with its own way back. (**done in 0.74.0**)
3. Star a setting, and a page called Mine keeps the ones you use the most for each object. (0.85)
4. Find a setting finds actions as well: "turn over", "download STL", "dark colours", done from the same box. (0.85)
5. A lock on any setting, so a quick start or Start this object over leaves it alone. (0.85)
6. Your own starting values: "always make my boxes with 2.4 mm walls", kept per object. (0.85)
7. Copy the look (font, colours, edges, texture) from one project and put it on another. (0.85)
8. Drag sideways on a setting's name to change it, slower with Shift, on a phone as well. (0.90)
9. A second page open beside the first on a wide screen, for example the openings next to the colours. (0.90)
10. A small picture for each setting that isn't clear from its name: how it looks low and how it looks high. (0.85)

**The 3D view**
11. ★ Click a size in the view (`83.5 mm`) and type the one you want. (0.80)
12. ★ Click any part of any object and its page opens, as openings on a project box do. (0.80)
13. Wall thickness as colours on the model, thin in red, with the number under the pointer. (0.80)
14. What it was a moment ago, drawn as a faint outline while you change a setting. (0.80)
15. Click a hole for its diameter, a wall for its thickness, two faces for their angle. (0.80)
16. Cut open along any direction, with a handle you drag through the model. (0.80)
17. Names for views, saved with the project, and a picture from all of them in one go. (0.85)
18. A short clip of the model turning, to post or to put on a project's page. (0.85)
19. Put it on your desk: the model through the phone's camera at its real size. (0.90)
20. A SpaceMouse or a game controller turns the view. (0.90)

**Project boxes and electronics**
21. ★ The screws you own: tick the lengths and sizes in your drawer, and every object uses those and says which goes where. (0.70)
22. A pocket for anything: open a model of a part, and the box gets a cradle of its shape. (0.70)
23. No-go areas drawn on the plan of the inside, for tall parts, antennas and hot ones. (0.70)
24. The wiring as a cutting list: each wire's length, thickness and colour, worked out from the plan. (0.70)
25. Lid and plug check: can the lid come off, and every plug go in, with the others in place? (0.70)
26. A front panel designer: scales round knobs, frames, words and lines, also as a sheet to print on paper or cut with a laser. (0.70)
27. One design in small, medium and large, kept in step when you change it. (0.70)
28. Rubber corners and feet in TPU that push onto any box, sized for a drop from a table. (0.59)
29. Boxes that lock together side by side and on top of each other. (0.59)
30. A dust filter frame with magnets for any fan or vent, washable. (0.70)
31. Potting: how much resin the box takes, a fill line inside, and which openings to tape. (0.70)
32. A warning when a board exists in versions with different holes, with a picture of how to tell yours. (0.70)

**Home, garden and storage**
33. ★ Hang anything: a back for SKÅDIS, pegboard, a French cleat or openGrid on bins, hooks and trays, as project boxes have. (0.79)
34. ★ Bins with a place for each thing: bits, drills, batteries, SD cards, nozzles, from its size and how many. (0.79)
35. Plan a whole drawer: draw the bins on a grid the size of your drawer and get the list to print. (0.79)
36. Compartments of different sizes: drag the walls on a plan of the bin or tray. (0.79)
37. Lids for the bins, plain or see-through, that still let them stack. (0.79)
38. Load test: a small hook to hang a luggage scale on; type what it held, and every load follows your own filament. (0.74)
39. A shelf on hidden rods, and a corner shelf, with the load worked out as for the bracket. (0.74)
40. A pot that waters itself: a reservoir, a wick, and a float that shows the level. (0.74)
41. Hanging pots, pot feet, trellis clips and a drip tray for a whole windowsill. (0.74)
42. ★ Hose and pipe adapters from two measured diameters: vacuum cleaners, dust ports, garden hoses, aquariums. (0.79)
43. Scoops, funnels and measures of an exact volume, the amount in raised numbers. (0.74)
44. A door stop from the gap under your door, a window wedge, a cupboard bumper. (0.74)
45. A box that hides a power strip and its cables, with air holes and a cable at each end. (0.79)
46. Stands from a size: headphones, controllers, glasses, plates, a guitar, checked so they don't tip. (0.82)
47. Drawer organisers that sit on a slope, for spices, paint tubes and wrenches. (0.79)

**Names, signs and gifts**
48. ★ The numbers, names or codes of a list on any object: 30 bins, tags or medals, each with its own, laid out on plates. (0.76)
49. ★ Emoji of our own: a free drawn set built in, so a heart looks the same on every computer. (0.76)
50. Take hold of one letter in the view: move it, turn it, give it another size or colour. (0.76)
51. Your handwriting as letters: fill in a printed sheet, photograph it, and write with it. (0.76)
52. Letters in every script, joined and placed the way each is written: Arabic, Hebrew, Hindi, Thai, Chinese. (0.90)
53. A gift box for what you just made, sized round it, with a name on the lid. (0.76)
54. A child's drawing as a flat figure on a stand, in its own colours. (0.76)
55. A voice or a song as a sound wave on a plaque or a keychain, read on your own computer. (0.76)
56. The night sky on a date and at a place, worked out in the app, on a plaque or a lamp. (0.77)
57. A run, ride or hike from a GPX file: its line on a medal, its hills as a relief. (0.76)
58. Shop and library cards as barcodes on one key tag, each read back by the app before you print it. (0.76)
59. Cake toppers with a name and a number, on sticks that take a wooden skewer. (0.76)
60. An advent calendar: 24 small drawers with numbers, in a house or a tree. (0.76)

**Photos and pictures**
61. Keep the face in the middle: a crop that finds faces, on your own computer. (0.77)
62. A healing brush for scratches, dust and red eyes in old photos before they become a lithophane. (0.77)
63. Several photos in one lithophane, with thin frames between them. (0.77)
64. Stained glass: a picture cut into pieces of see-through filament with dark lines between them. (0.77)
65. A photo as one continuous raised line, thicker where it is dark. (0.77)
66. Take hold of a traced outline's points and move, add or remove them before it is built. (0.75)
67. Bead and brick pictures: a photo as rows of squares in the filaments you have, with a count of each. (0.75)
68. A light under it: how a lithophane looks by day, at dusk and lit, side by side. (0.77)

**Mechanisms and repairs**
69. Springs from the force and travel you need: coil, leaf, ring and torsion, with how long each lasts. (0.78)
70. Which thread is this: type a diameter and a pitch, or photograph it beside a ruler, and get its name. (0.78)
71. Pulleys for GT2 and other belts, with the belt's length for the distance between them. (0.78)
72. A cam drawn from the movement you want, with its follower. (0.78)
73. Wheels and rollers: a hub for your shaft, a TPU tyre, a bearing if you have one. (0.78)
74. A sleeve or a clamp that mends a broken pipe, rod or handle, from its diameter. (0.78)
75. Bendy animals: cut any model into links that move, joined as they print. (0.83)
76. How it moves, for every mechanism: a slider that turns it, with the spot that touches first in red. (0.78)

**Printing**
77. ★ Which filament for this: a few questions (sun, heat, bending, food, load) and a plain answer with the reason. (0.85)
78. Weak and strong ways: arrows for the load, and the way to lay the part so its layers don't come apart. (0.80)
79. How much is left on each spool, and a warning when a print needs more. (0.75)
80. The first layer's squish taken off the bottom edge of every object with a fit, not only the traced parts and jigsaws. (0.60)
81. No AMS: any two-colour object as pieces that press or glue together, one colour a piece. (0.75)
82. Print one thing at a time: the plate laid out so the nozzle clears what is already printed. (0.61)
83. The colour change waste put to use: a small extra object made of it. (0.75)
84. ★ Drop a downloaded 3MF back in and the whole project opens again, settings and all. (0.61)
85. Names for downloads made your way: `{name}-{size}-{date}`. (0.61)
86. A card for the printer: each pause with its height, a picture and what to put in, on paper or on your phone. (0.61)
87. What it will feel like: a scrap of the surface, 20 × 20 mm, to try a texture and a layer height first. (0.61)

**Learning and everyone**
88. Five lessons inside the app that see what you did and say what's next, from a name tag to a box with a lid. (0.85)
89. Words explained where they stand: hold on "bridge", "brim" or "overhang" for a line and a picture. (0.85)
90. The panel on the right, for left-handed makers and for tablets. (0.90)
91. A quiet mode for shared screens: names, pictures and recent projects hidden until you leave it. (0.90)
92. One shelf for Forge, Bench and Shaper: the projects of all three in one list on the same computer. (0.85)

**Under the hood**
93. Split `src/app.html` into one file per area, joined by `build.py`, so two people can work at once without clashing. (0.80)
94. The app from the command line: `maker-forge make box.json -o box.3mf`, for scripts and for the other tools. (0.80)
95. A project saved by every release so far, opened by the newest one in each test run. (0.95)
96. A random-clicks run every night on GitHub, which writes an issue with the steps that broke something. (0.95)
97. The browser check in Firefox and Safari's engine too. (0.95)
98. Types checked in `src/core.js` from its comments, without a build step. (0.95)
99. Copy what went wrong: when a build fails, one button copies the settings and the message for a report. Nothing is sent. (0.85)
100. What each release adds to the page's size and to the start's time, written in the pull request. (0.95)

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
