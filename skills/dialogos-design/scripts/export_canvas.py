#!/usr/bin/env python3
"""Export the Dialogos Doop canvas into the GitHub export package.

Reads the live canvas over the Doop MCP endpoint, saves 2x PNGs and vector PDFs
through export_frame, extracts the light/dark :root tokens from the frame HTML,
writes README.md, tokens.css, tokens.json and the zip, and refreshes the handoff
tokens and 02-reader refs.

Default target layout (under --repo/design):
  export/README.md
  export/light/NN-slug.png      (780x1688)
  export/dark/NN-slug.png       (780x1688)
  export/dialogos-light-mode.pdf
  export/dialogos-dark-mode.pdf
  export/dialogos-light-and-dark.pdf
  export/tokens.css
  export/tokens.json
  export/dialogos-ui-export.zip
  handoff/tokens.json
  handoff/refs/02-reader/{screen.html,light.png,dark.png}

Run from anywhere:
  python3 export_canvas.py
  python3 export_canvas.py --repo /root/projects/dialogos --verify
"""
import argparse
import base64
import json
import os
import re
import sqlite3
import struct
import sys
import time
import urllib.error
import urllib.request
import zipfile

MCP_URL = os.environ.get("DOOP_MCP_URL", "https://doop.design/mcp")
DB_PATH = os.environ.get("OPENCODE_DB", "/root/.oc-opencode2/data/opencode/opencode.db")
INTEGRATION_ID = os.environ.get("DOOP_INTEGRATION_ID", "mcp_d4eb98069ea52ea5")
UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36"

SCREEN_RE = re.compile(r"^(Light|Dark) mode · (\d+) (.+)$")
PDFS = [
    ("dialogos-light-mode.pdf", "light"),
    ("dialogos-dark-mode.pdf", "dark"),
    ("dialogos-light-and-dark.pdf", "both"),
]


def get_token():
    token = os.environ.get("DOOP_TOKEN")
    if token:
        return token
    conn = sqlite3.connect(DB_PATH)
    row = conn.execute(
        "select value from credential where integration_id=? and active=1",
        (INTEGRATION_ID,),
    ).fetchone()
    if not row:
        raise SystemExit("No Doop token: set DOOP_TOKEN or use an active opencode MCP credential")
    return json.loads(row[0])["access"]


TOKEN = get_token()


def mcp_call(name, arguments):
    payload = {
        "jsonrpc": "2.0",
        "id": 1,
        "method": "tools/call",
        "params": {"name": name, "arguments": arguments},
    }
    req = urllib.request.Request(
        MCP_URL,
        data=json.dumps(payload).encode(),
        headers={
            "Content-Type": "application/json",
            "Accept": "application/json, text/event-stream",
            "Authorization": "Bearer " + TOKEN,
        },
    )
    with urllib.request.urlopen(req, timeout=120) as r:
        body = r.read().decode()
    items = [json.loads(line[6:]) for line in body.splitlines() if line.startswith("data: ")]
    if not items:
        items = [json.loads(body)]
    for item in items:
        if "error" in item:
            raise RuntimeError(f"{name}: {item['error']}")
        if "result" in item:
            result = item["result"]
            if result.get("isError"):
                raise RuntimeError(f"{name}: " + json.dumps(result.get("content"))[:500])
            return result.get("content", [])
    raise RuntimeError(f"{name}: no result")


def mcp_text(name, arguments):
    content = mcp_call(name, arguments)
    return "\n".join(c.get("text", "") for c in content if c.get("type") == "text")


def mcp_json(name, arguments):
    return json.loads(mcp_text(name, arguments))


def with_retry(label, fn, attempts=5, delay=1.2):
    last = None
    for i in range(attempts):
        try:
            return fn()
        except Exception as e:  # noqa: BLE001 - transient DNS/network errors happen
            last = e
            print(f"  retry {i + 1}/{attempts} {label}: {e}", file=sys.stderr)
            time.sleep(delay)
    raise last


def doop(name, arguments, agent="opencode", llm="deepseek"):
    args = dict(arguments)
    args.setdefault("agent_name", agent)
    args.setdefault("llm_model", llm)
    return mcp_call(name, args)


def doop_json(name, arguments):
    args = dict(arguments)
    args.setdefault("agent_name", "opencode")
    args.setdefault("llm_model", "deepseek")
    return mcp_json(name, args)


def download(url, dest):
    def go():
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        with urllib.request.urlopen(req, timeout=120) as r:
            data = r.read()
        if not data:
            raise RuntimeError(f"empty download {url}")
        with open(dest, "wb") as fh:
            fh.write(data)
        return len(data)

    return with_retry("download " + os.path.basename(dest), go)


def png_size(path):
    with open(path, "rb") as fh:
        sig = fh.read(24)
    if sig[:8] != b"\x89PNG\r\n\x1a\n":
        raise ValueError(f"not a PNG: {path}")
    return struct.unpack(">II", sig[16:24])


def slugify(text):
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def parse_root_tokens(html, which="first"):
    matches = re.findall(r":root\s*\{([^}]*)\}", html)
    if not matches:
        raise ValueError("no :root token block found")
    block = matches[0] if which == "first" else matches[-1]
    out = {}
    for decl in block.split(";"):
        if ":" not in decl:
            continue
        name, value = decl.split(":", 1)
        name = name.strip()
        if name.startswith("--"):
            out[name[2:]] = value.strip()
    return out


def build_inventory(canvas):
    frames = canvas.get("frames", [])
    themes = {"light": {}, "dark": {}}
    for f in frames:
        m = SCREEN_RE.match(f.get("name", ""))
        if not m:
            continue
        theme = m.group(1).lower()
        num = m.group(2)
        title = m.group(3).strip()
        slug = f"{num}-{slugify(title)}"
        themes[theme][num] = {
            "id": f["id"],
            "name": f["name"],
            "num": num,
            "title": title,
            "slug": slug,
        }
    for theme in ("light", "dark"):
        if not themes[theme]:
            raise SystemExit(f"no {theme} screens found on the canvas")
    light_nums = set(themes["light"])
    dark_nums = set(themes["dark"])
    if light_nums != dark_nums:
        raise SystemExit(f"light/dark screen mismatch: {sorted(light_nums ^ dark_nums)}")
    order = sorted(light_nums, key=int)
    for n in order:
        if themes["light"][n]["slug"] != themes["dark"][n]["slug"]:
            raise SystemExit(f"slug mismatch on screen {n}")
    return themes, order


def export_png(frame_id, dest):
    meta = doop_json("export_frame", {"frame_id": frame_id, "format": "png", "scale": 2})
    url = meta.get("download_url") or meta.get("image_url")
    if not url:
        raise RuntimeError(f"export_frame png returned no url: {meta}")
    with_retry("png " + os.path.basename(dest), lambda: _fetch_to(url, dest))
    w, h = png_size(dest)
    if meta.get("width") and meta.get("height") and (w, h) != (meta["width"], meta["height"]):
        raise RuntimeError(f"{dest}: PNG is {w}x{h}, metadata said {meta['width']}x{meta['height']}")
    return {"width": w, "height": h, "bytes": os.path.getsize(dest)}


def _fetch_to(url, dest):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=120) as r:
        data = r.read()
    if not data:
        raise RuntimeError("empty response")
    with open(dest, "wb") as fh:
        fh.write(data)


def export_pdf(frame_ids, dest):
    content = doop(
        "export_frame",
        {"frame_id": frame_ids[0], "format": "pdf", "frame_ids": frame_ids[1:]},
    )
    blob = None
    pages = None
    for c in content:
        if c.get("type") == "resource":
            inner = c.get("resource") or {}
            if inner.get("blob"):
                blob = inner["blob"]
        elif c.get("type") == "text":
            try:
                j = json.loads(c["text"])
                pages = j.get("pages", pages)
            except Exception:
                pass
    if not blob:
        raise RuntimeError(f"export_frame pdf returned no resource blob for {dest}")
    data = base64.b64decode(blob)
    if not data.startswith(b"%PDF"):
        raise RuntimeError(f"{dest}: not a PDF")
    with open(dest, "wb") as fh:
        fh.write(data)
    return {"pages": pages, "bytes": len(data)}


def merge_pdfs(paths, dest):
    """Merge the per-theme PDFs into the combined PDF.

    Doop's export_frame accepts at most 40 frame_ids per PDF call, so a
    25+25-screen combined export is assembled locally from the two theme PDFs.
    """
    try:
        from pypdf import PdfWriter
    except ImportError:
        sys.path.insert(0, "/tmp/opencode/pylibs")
        from pypdf import PdfWriter
    writer = PdfWriter()
    for path in paths:
        writer.append(path)
    with open(dest, "wb") as fh:
        writer.write(fh)
    return {"pages": len(writer.pages), "bytes": os.path.getsize(dest)}


def tokens_css(light, dark):
    out = ["/* Dialogos UI tokens — light is :root, dark is [data-theme=\"dark\"] */", ":root {"]
    out += [f"  --{k}: {v};" for k, v in light.items()]
    out.append("}")
    out.append("")
    out.append('[data-theme="dark"] {')
    out += [f"  --{k}: {v};" for k, v in dark.items()]
    out.append("}")
    return "\n".join(out) + "\n"


def readme_text(order, themes, canvas_id):
    lines = [
        "# Dialogos UI export",
        "",
        "Two themes of one interface: **Light mode** and **Dark mode**. Same layout, same",
        "typography, same components; only the palette changes.",
        "",
        f"- {len(order)} screens per theme, 390×844, exported at 2× (780×1688)",
        f"- `dialogos-light-mode.pdf` — {len(order)} pages",
        f"- `dialogos-dark-mode.pdf` — {len(order)} pages",
        f"- `dialogos-light-and-dark.pdf` — {len(order) * 2} pages, light then dark",
        "- `tokens.css` / `tokens.json` — the two palettes",
        "- `dialogos-ui-export.zip` — this folder without the zip",
        "",
        f"Canvas: https://doop.design/c/{canvas_id}",
        "",
        "## Screens",
        "",
        "| # | Screen | Light | Dark |",
        "| --- | --- | --- | --- |",
    ]
    for n in order:
        lt = themes["light"][n]
        dk = themes["dark"][n]
        lines.append(
            f"| {n} | {lt['title']} | https://doop.design/c/{canvas_id}?frame={lt['id']} "
            f"| https://doop.design/c/{canvas_id}?frame={dk['id']} |"
        )
    lines += [
        "",
        "## Notes",
        "",
        "- Navigation is icon + label: Library, Reader, Player, Notes. Settings is not in the",
        "  tab bar; it opens from the Library top bar.",
        "- Light and dark are the same layout and type; only the tokens swap.",
        "- There is one Reader for PDF, EPUB, HTML and TXT, with Contents and Listen keys.",
        "- Notes are named containers of quotes from different books; the list shows names only.",
        "- The Player tab opens on the audio-ready list (06): only books with audio available,",
        "  hairline rows with the same-size Listen / Continue action.",
        "- Player playback (12) is the audiobook shell: lyrics, waveform, chapter selector, speed,",
        "  play, and a bookmark icon. The movable mic orb is the only Ask affordance on Reader",
        "  and Player.",
        "- Transcript uses the Player background and Inter type. Every line is 22px/600; the",
        "  only difference is an inline highlight on the current line.",
        "- Fonts are self-hosted woff2: Inter (UI, lyrics) and Newsreader (book page).",
        "- Button labels are sentence case; one action size everywhere.",
        "- Narration is local only: there is no server address or server mode. Settings (08)",
        "  keeps a Narration group with Narration speed, Voice sample, and Model.",
        "- The Model sheet (17–20) opens from the Model row in Settings. 17 (Not downloaded)",
        "  is the first-time setup: one sentence, Download / Not now.",
        "- Voice sample (21–24) covers empty, recording, review, and replace.",
        "- Preparation errors (25–26) keep the 07 layout with the failed stage and one fix action.",
        "- Error styling uses the `--danger` and `--danger-soft` tokens.",
        "",
    ]
    return "\n".join(lines)


def sync_handoff(repo, themes, light_tokens, dark_tokens, order):
    handoff = os.path.join(repo, "design", "handoff")
    if not os.path.isdir(handoff):
        print("handoff dir missing; skipping handoff sync")
        return
    with open(os.path.join(handoff, "tokens.json"), "w") as fh:
        json.dump({"light": light_tokens, "dark": dark_tokens}, fh, indent=2)
        fh.write("\n")
    # Existing sample feature refs are refreshed from the live canvas.
    for n in order:
        lt = themes["light"][n]
        ref_dir = os.path.join(handoff, "refs", lt["slug"])
        if not os.path.isdir(ref_dir):
            continue
        dark = themes["dark"][n]
        lt_png = os.path.join(repo, "design", "export", "light", lt["slug"] + ".png")
        dk_png = os.path.join(repo, "design", "export", "dark", dark["slug"] + ".png")
        _copy(lt_png, os.path.join(ref_dir, "light.png"))
        _copy(dk_png, os.path.join(ref_dir, "dark.png"))
        html = with_retry(
            f"get_frame {lt['id']}",
            lambda: mcp_text(
                "get_frame",
                {
                    "frame_id": lt["id"],
                    "agent_name": "opencode",
                    "llm_model": "deepseek",
                    "intent": "refresh handoff reference markup",
                },
            ),
        )
        # get_frame text is JSON encoded; keep raw html when it is a JSON object.
        try:
            html = json.loads(html).get("html", html)
        except Exception:
            pass
        with open(os.path.join(ref_dir, "screen.html"), "w") as fh:
            fh.write(html)
        print("handoff ref refreshed:", lt["slug"])


def _copy(src, dst):
    with open(src, "rb") as a, open(dst, "wb") as b:
        b.write(a.read())


def build(args):
    canvas_id = args.canvas
    repo = os.path.abspath(args.repo)
    out = os.path.abspath(args.out) if args.out else os.path.join(repo, "design", "export")
    print(f"canvas {canvas_id} -> {out}")
    canvas = doop_json("get_canvas", {"canvas_id": canvas_id, "intent": "list frames for export"})
    themes, order = build_inventory(canvas)
    print("screens:", ", ".join(f"{n} {themes['light'][n]['slug']}" for n in order))

    if not args.no_clean:
        for theme in ("light", "dark"):
            d = os.path.join(out, theme)
            os.makedirs(d, exist_ok=True)
            for f in os.listdir(d):
                if f.endswith(".png"):
                    os.remove(os.path.join(d, f))
    else:
        for theme in ("light", "dark"):
            os.makedirs(os.path.join(out, theme), exist_ok=True)

    # Token extraction from the live frame HTML (first :root = light, last = dark).
    first_light = themes["light"][order[0]]["id"]
    first_dark = themes["dark"][order[0]]["id"]
    light_html = json.loads(
        with_retry(
            "get_frame light tokens",
            lambda: mcp_text(
                "get_frame",
                {"frame_id": first_light, "agent_name": "opencode", "llm_model": "deepseek"},
            ),
        )
    )["html"]
    dark_html = json.loads(
        with_retry(
            "get_frame dark tokens",
            lambda: mcp_text(
                "get_frame",
                {"frame_id": first_dark, "agent_name": "opencode", "llm_model": "deepseek"},
            ),
        )
    )["html"]
    light_tokens = parse_root_tokens(light_html, "first")
    dark_tokens = parse_root_tokens(dark_html, "last")
    if light_tokens.get("page", "").upper() == dark_tokens.get("page", "").upper():
        print("warning: light and dark --page are identical; check the frames", file=sys.stderr)

    # PNGs.
    for theme in ("light", "dark"):
        for n in order:
            item = themes[theme][n]
            dest = os.path.join(out, theme, item["slug"] + ".png")
            meta = export_png(item["id"], dest)
            print(f"  {theme:5s} {item['slug']}: {meta['width']}x{meta['height']} {meta['bytes']} bytes")

    # PDFs.
    id_sets = {
        "light": [themes["light"][n]["id"] for n in order],
        "dark": [themes["dark"][n]["id"] for n in order],
        "both": [themes["light"][n]["id"] for n in order]
        + [themes["dark"][n]["id"] for n in order],
    }
    expected_pages = {"light": len(order), "dark": len(order), "both": len(order) * 2}
    pdf_meta = {}
    for filename, kind in PDFS:
        dest = os.path.join(out, filename)
        if kind == "both":
            meta = merge_pdfs(
                [os.path.join(out, "dialogos-light-mode.pdf"), os.path.join(out, "dialogos-dark-mode.pdf")],
                dest,
            )
        else:
            meta = export_pdf(id_sets[kind], dest)
        if meta.get("pages") not in (None, expected_pages[kind]):
            raise RuntimeError(f"{filename}: got {meta.get('pages')} pages, expected {expected_pages[kind]}")
        pdf_meta[filename] = meta
        print(f"  pdf {filename}: {meta.get('pages')} pages, {meta['bytes']} bytes")

    # Tokens.
    with open(os.path.join(out, "tokens.json"), "w") as fh:
        json.dump({"light": light_tokens, "dark": dark_tokens}, fh, indent=2)
        fh.write("\n")
    with open(os.path.join(out, "tokens.css"), "w") as fh:
        fh.write(tokens_css(light_tokens, dark_tokens))

    # README + zip.
    readme = readme_text(order, themes, canvas_id)
    with open(os.path.join(out, "README.md"), "w") as fh:
        fh.write(readme)
    zip_path = os.path.join(out, "dialogos-ui-export.zip")
    if os.path.exists(zip_path):
        os.remove(zip_path)
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("README.md", readme)
        for filename, _ in PDFS:
            z.write(os.path.join(out, filename), filename)
        for name in ("tokens.css", "tokens.json"):
            z.write(os.path.join(out, name), name)
        for theme in ("light", "dark"):
            for n in order:
                rel = f"{theme}/{themes[theme][n]['slug']}.png"
                z.write(os.path.join(out, rel), rel)
    print(f"  zip: {os.path.getsize(zip_path)} bytes ({len(order) * 2 + 6} entries)")

    if not args.no_handoff:
        sync_handoff(repo, themes, light_tokens, dark_tokens, order)

    # Summary / verify.
    failures = []
    if len(order) != args.expect_screens:
        failures.append(f"{len(order)} screens, expected {args.expect_screens}")
    for theme in ("light", "dark"):
        files = sorted(f for f in os.listdir(os.path.join(out, theme)) if f.endswith(".png"))
        if len(files) != len(order):
            failures.append(f"{theme}: {len(files)} PNGs, expected {len(order)}")
        for f in files:
            p = os.path.join(out, theme, f)
            if os.path.getsize(p) == 0:
                failures.append(f"empty {theme}/{f}")
            elif png_size(p) != (780, 1688):
                failures.append(f"{theme}/{f}: {png_size(p)}")
    for filename, kind in PDFS:
        if not os.path.exists(os.path.join(out, filename)):
            failures.append(f"missing {filename}")
    if failures:
        print("FAILED:", "; ".join(failures), file=sys.stderr)
        raise SystemExit(1)
    print(f"OK: {len(order)} light + {len(order)} dark PNGs (780x1688), 3 PDFs, tokens, README, zip")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--canvas", default="Tui4bwIhIG")
    ap.add_argument("--repo", default="/root/projects/dialogos")
    ap.add_argument("--out", default=None, help="export dir (default: <repo>/design/export)")
    ap.add_argument("--expect-screens", type=int, default=25)
    ap.add_argument("--no-clean", action="store_true", help="do not delete existing PNGs first")
    ap.add_argument("--no-handoff", action="store_true", help="do not sync handoff tokens/refs")
    ap.add_argument("--verify", action="store_true", help="accepted for convenience; verification always runs")
    args = ap.parse_args()
    build(args)


if __name__ == "__main__":
    main()
