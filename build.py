#!/usr/bin/env python3
"""Inline src/core.js, src/examples.js and the fonts in fonts/ into src/app.html, producing index.html."""
import base64, html, json, re
from pathlib import Path
root = Path(__file__).resolve().parent
app = (root / "src/app.html").read_text(encoding="utf-8")
core = (root / "src/core.js").read_text(encoding="utf-8")
assert app.count("/*CORE*/") == 1, "placeholder /*CORE*/ must appear exactly once"
assert app.count("/*FONTS*/{}") == 1, "placeholder /*FONTS*/{} must appear exactly once"
assert app.count("/*EXAMPLES*/") == 1, "placeholder /*EXAMPLES*/ must appear exactly once"
# the built-in examples: their drawings and which Start button opens which (Session 19)
examples = (root / "src/examples.js").read_text(encoding="utf-8")
assert app.count("/*THUMBS*/{}") == 1, "placeholder /*THUMBS*/{} must appear exactly once"
# pictures of each example for the Start sidebar, made by tools-thumbs.js (the buttons show icons without them)
thumbs_file = root / "examples/start-thumbs.json"
thumbs = json.loads(thumbs_file.read_text(encoding="utf-8")) if thumbs_file.exists() else {}
assert all(isinstance(k, str) and isinstance(v, str) and v.startswith(("data:image/webp;base64,", "data:image/png;base64,")) and "<" not in v for k, v in thumbs.items()), "examples/start-thumbs.json: data URLs only"
# one WOFF2 file per font, weight and alphabet (copied from @fontsource by tools-fonts.js), keyed
# "<font>-<alphabet>-<weight>", e.g. "pacifico-latin-400"
files = sorted((root / "fonts").glob("*-normal.woff2"))
assert files, "fonts/ is empty: run node tools-fonts.js"
fonts = {f.name[:-len("-normal.woff2")]: base64.b64encode(f.read_bytes()).decode("ascii") for f in files}
# the fonts' copyright notices and licences travel with every copy of the page, as a comment
licences = (root / "fonts/LICENSES.md").read_text(encoding="utf-8")
assert "*/" not in licences and "</script" not in licences.lower(), "fonts/LICENSES.md cannot go into a script comment"
font_js = "/*\n" + licences + "*/" + json.dumps(fonts, separators=(",", ":"))
# the user manual, MANUAL.md, as HTML for the app's Help window: headings, paragraphs, lists, tables, bold,
# italics, code and links; its screenshots stay in the repository (they would make the page far bigger)
def slug(s):
    return re.sub(r"\s", "-", re.sub(r"[^\w\s-]", "", s.lower()).strip())
def inline(s):
    s = html.escape(s, quote=True)
    s = re.sub(r"`([^`]+)`", r"<code>\1</code>", s)
    s = re.sub(r"\*\*([^*]+)\*\*", r"<b>\1</b>", s)
    s = re.sub(r"(?<![*\w])\*([^*]+)\*(?![*\w])", r"<i>\1</i>", s)
    def link(m):
        text, url = m.group(1), m.group(2)
        if url.startswith("#"): return f'<a href="{url}" data-anchor="{url[1:]}">{text}</a>'
        if url.startswith("https://"): return f'<a href="{url}" target="_blank" rel="noopener">{text}</a>'
        return text
    return re.sub(r"\[([^\]]+)\]\(([^)\s]+)\)", link, s)
def items_html(kind, items):          # a list, and the lists under its points: each item is [its text, the items under it, how far in it stands]
    return f"<{kind}>" + "".join(f"<li>{inline(t)}{items_html('ul', sub) if sub else ''}</li>" for t, sub, _ in items) + f"</{kind}>"
def manual_html(md):
    out, para, lst, table, gap = [], [], None, [], False
    def flush():
        nonlocal para, lst, table
        if para: out.append("<p>" + inline(" ".join(para)) + "</p>"); para = []
        if lst: out.append(items_html(*lst)); lst = None
        if table:
            rows = [[c.strip() for c in r.strip().strip("|").split("|")] for r in table if not re.match(r"^\|[\s:|-]+\|$", r.strip())]
            out.append("<table>" + "".join("<tr>" + "".join(f"<{'th' if i == 0 else 'td'}>{inline(c)}</{'th' if i == 0 else 'td'}>" for c in r) + "</tr>" for i, r in enumerate(rows)) + "</table>")
            table = []
    for line in md.splitlines():
        s = line.rstrip()
        if s.startswith("!["): flush(); continue
        if lst and (not s or s.lstrip().startswith("![")): gap = True; continue      # a list goes on after an empty line or a picture under a point
        if gap and not re.match(r"^(\s|(-|\d+\.)\s)", s): flush()
        gap = False
        m = re.match(r"^(#{1,4})\s+(.*)$", s)
        if m:
            flush(); n = len(m.group(1))
            if n > 1: out.append(f'<h{n + 1} id="m-{slug(m.group(2))}">{inline(m.group(2))}</h{n + 1}>')
            continue
        if s.startswith("|"): table.append(s); continue
        m = re.match(r"^(-|\d+\.)\s+(.*)$", s)
        if m:
            kind = "ul" if m.group(1) == "-" else "ol"
            if para or table or (lst and lst[0] != kind): flush()
            if not lst: lst = (kind, [])
            lst[1].append([m.group(2), [], 0]); continue
        if s.startswith("  ") and lst:
            m = re.match(r"^( +)-\s+(.*)$", s); deep = len(m.group(1)) if m else None; at = lst[1][-1]
            while at[1] and (deep is None or at[1][-1][2] < deep): at = at[1][-1]      # the point it goes under; a line that is no point goes on with the last one
            if m: at[1].append([m.group(2), [], deep])
            else: at[0] += " " + s.strip()
            continue
        if not s.strip(): flush(); continue
        if lst or table: flush()
        para.append(s.strip())
    flush()
    return "".join(out)
manual = manual_html((root / "MANUAL.md").read_text(encoding="utf-8"))
assert "</script" not in manual.lower()
assert app.count('/*MANUAL*/""') == 1, 'placeholder /*MANUAL*/"" must appear exactly once'
out = app.replace("/*CORE*/", core).replace("/*EXAMPLES*/", examples).replace("/*THUMBS*/{}", json.dumps(thumbs, separators=(",", ":"))).replace('/*MANUAL*/""', json.dumps(manual)).replace("/*FONTS*/{}", font_js)
# the version badge in the header follows package.json (it was typed by hand, and 0.54.0 shipped saying v0.53.1)
version = json.loads((root / "package.json").read_text(encoding="utf-8"))["version"]
out, n_badge = re.subn(r'(id="verBadge">)v[0-9][0-9A-Za-z.\-]*(<)', lambda m: m.group(1) + "v" + version + m.group(2), out)
if n_badge != 1:
    raise SystemExit("build.py: the version badge (id=\"verBadge\") was not found once in src/app.html")
# so do the styles' own (freshStyles() in the page fetches app.css again when a browser kept an older release's copy)
out, n_css = re.subn(r'(:root\{--mf-styles:")v[0-9][0-9A-Za-z.\-]*(")', lambda m: m.group(1) + "v" + version + m.group(2), out)
if n_css != 1:
    raise SystemExit("build.py: the styles' release (:root{--mf-styles:...}) was not found once in src/app.html")
(root / "index.html").write_text(out, encoding="utf-8")
print("built index.html", len(out.encode("utf-8")), "bytes, with", len(files), "font files and", len(thumbs), "start pictures")
