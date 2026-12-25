# Export format and publishing

The Dialogos design package lives in the Dialogos repo under `design/`:

```
design/
  README.md                    index for the current package
  RULES.md                     binding copy/design rules
  fonts/                       self-hosted woff2 + fonts.css (SIL OFL)
  export/                      the clean export (this doc)
    README.md                  screen table + frame links + notes
    light/NN-slug.png          25 PNGs, 780×1688 (2× of 390×844)
    dark/NN-slug.png           25 PNGs, 780×1688
    dialogos-light-mode.pdf    25 pages, vector, text selectable
    dialogos-dark-mode.pdf     25 pages
    dialogos-light-and-dark.pdf 50 pages (all light then all dark)
    tokens.css                 :root light + [data-theme="dark"] dark
    tokens.json                {"light": {...}, "dark": {...}} without `--`
    dialogos-ui-export.zip     README + PDFs + tokens + 50 PNGs (56 entries)
  handoff/                     agent-facing design contract (samples only)
    README.md, manifest.json, tokens.json
    components/VoiceOrb.md
    features/02-reader.md
    refs/02-reader/{screen.html,light.png,dark.png}
```

## Screen order and slugs

Order is numeric by the number in the frame name (`Light mode · NN Title`):

`01-library`, `02-reader`, `03-selection`, `04-explain`, `05-ask`,
`06-player-selection`, `07-preparation`, `08-settings`, `09-import`,
`11-contents`, `12-player`, `13-notes`, `14-note-detail`, `15-save-note`,
`16-transcript`, `17-model-not-downloaded`, `18-model-downloading`,
`19-model-ready`, `20-model-failed`, `21-voice-sample-empty`,
`22-voice-sample-recording`, `23-voice-sample-review`,
`24-voice-sample-replace`, `25-preparation-error-missing-model`,
`26-preparation-error-missing-voice-sample`.

Slug rule: lowercase title, runs of non-alphanumerics → `-`. Number 10 is the
only remaining hole. The old export's `12-audiobook.png` is now `12-player.png`;
`16-transcript` was added to both themes (dark was missing before), and
`06-player-selection` replaced the old deleted `06-player.png` in both themes.

Screens 17–26 are the local-narration round:

- 17–20 Model sheet over dimmed Settings (Not downloaded / first-time setup,
  Downloading, Ready, Failed).
- 21–24 Voice sample (Empty, Recording, Review, Replace).
- 25–26 Preparation errors (missing model, missing voice sample).

07 Preparation and 08 Settings were updated in place: Settings keeps its
Narration group (Narration speed, Voice sample, Model) with no server address,
server mode, or laptop server section; Preparation shows Local narration.

## How to rebuild the export

Use the script in this skill:

```bash
python3 skills/dialogos-design/scripts/export_canvas.py
# or, if the token is not in the OpenCode sqlite DB:
DOOP_TOKEN=<bearer> python3 .../export_canvas.py --repo /root/projects/dialogos
```

What it does:

1. `get_canvas` → finds all `^(Light|Dark) mode · (\d+) (.+)$` frames, asserts
   the two themes have identical screen numbers/slugs.
2. Deletes old PNGs in `export/light/` and `export/dark/` (clean rebuild, no stale
   files such as `06-player.png` or zero-byte PNGs).
3. `export_frame({frame_id, format:"png", scale:2})` → downloads image URLs,
   checks each PNG signature and size is `780×1688`.
4. `export_frame({frame_id: first, format:"pdf", frame_ids: rest})` → saves the
   embedded base64 `resource.blob` for the light and dark PDFs; checks metadata
   page counts (25 / 25 / 50). Doop caps `frame_ids` at 40 items, so the
   combined 50-page `dialogos-light-and-dark.pdf` is merged locally from those
   two PDFs with `pypdf` (imported from `/tmp/opencode/pylibs` if not on
   `sys.path`).
5. Reads the live frame HTML with `get_frame`: first `:root{…}` of a light frame
   → light tokens; last `:root{…}` of a dark frame → dark tokens. Writes
   `tokens.css`, `tokens.json` and the handoff `tokens.json`.
6. Writes `export/README.md` with the screen/frame-link table and notes.
7. Rebuilds `dialogos-ui-export.zip`.
8. Refreshes every existing `handoff/refs/<slug>/` folder (currently
   `02-reader`): copies `light.png`/`dark.png` from the fresh export and rewrites
   `screen.html` from the live frame HTML (which includes the injected
   `@font-face` rules).
9. Verifies: 25 PNGs per theme, none empty, all `780×1688`; 3 PDFs exist.

## Token palette (current)

`tokens.css` uses `:root` for light and `[data-theme="dark"]` for dark. Full list:

| Token | Light | Dark |
| --- | --- | --- |
| `--danger` | `#A33B2B` | `#FF7A6B` |
| `--danger-soft` | `rgba(163,59,43,.12)` | `rgba(255,122,107,.14)` |
| `--lyr-1` | `#C9D48F` | `#6E7A2E` |
| `--lyr-2` | `#E3B79E` | `#8A4B2A` |
| `--lyr-3` | `#AEC4CF` | `#3E5A6B` |
| `--lyr-4` | `#C9D3DA` | `#1E2B38` |
| `--lyr-base` | `linear-gradient(160deg,#E6E3C8,#DDE3DE 45%,#D5DFE4)` | `linear-gradient(160deg,#4A5A2A,#2A3A32 45%,#1E2B38)` |
| `--lyr-veil` | `rgba(237,232,216,.5)` | `rgba(11,20,16,.35)` |
| `--blob` | `#0B1410` | `#C9F24A` |
| `--note-bg` | `#FFFFFF` | `#111E18` |
| `--orb-bg` | `#0B1410` | `#C9F24A` |
| `--orb-fg` | `#C9F24A` | `#0B1410` |
| `--sheet` | `#FFFFFF` | `#111E18` |
| `--ground` | `#EDE8D8` | `#0B1410` |
| `--ink` | `#0B1410` | `#EDE8D8` |
| `--muted` | `#5E6F64` | `#8CA396` |
| `--line` | `#D6CFBC` | `#22332A` |
| `--accent` | `#C9F24A` | `#C9F24A` |
| `--accent-ink` | `#0B1410` | `#0B1410` |
| `--faint` | `#8CA396` | `#5E6F64` |
| `--soft` | `#3B382F` | `#CFCBBD` |
| `--highlight` | `#DCEFA8` | `#2A3A1A` |
| `--page` | `#FFFFFF` | `#111E18` |
| `--surface` | `#F6F2E6` | `#111E18` |
| `--wave` | `#E4E1D8` | `#22332A` |
| `--line-strong` | `#C9C2B0` | `#2E4437` |
| `--title` | `#4E6114` | `#C9F24A` |
| `--body` | `#1A2218` | `#D6D2C4` |
| `--toc-active` | `#FDF3D6` | `#1A2A1F` |

Note: the Doop canvas token table (`get_tokens`) is legacy from the earlier
round (`--color-*`, Fraunces/Space Grotesk). The export extracts the current
tokens from the frame HTML `:root` blocks; do not overwrite them with
`get_tokens`.

## Verify a finished export

```bash
# PNG count/dimensions (stdlib)
python3 - <<'EOF'
import os, struct
base = "/root/projects/dialogos/design/export"
for theme in ("light", "dark"):
    files = sorted(f for f in os.listdir(f"{base}/{theme}") if f.endswith(".png"))
    assert len(files) == 25, (theme, len(files))
    for f in files:
        with open(f"{base}/{theme}/{f}", "rb") as fh:
            sig = fh.read(24)
        assert sig[:8] == b"\x89PNG\r\n\x1a\n"
        assert struct.unpack(">II", sig[16:24]) == (780, 1688), f
print("PNGs OK")
EOF

# PDF pages + zip entries (pypdf if installed at /tmp/opencode/pylibs)
PYTHONPATH=/tmp/opencode/pylibs python3 - <<'EOF'
import pypdf, zipfile
base = "/root/projects/dialogos/design/export"
for f, n in [("dialogos-light-mode.pdf", 25), ("dialogos-dark-mode.pdf", 25), ("dialogos-light-and-dark.pdf", 50)]:
    reader = pypdf.PdfReader(f"{base}/{f}")
    assert len(reader.pages) == n, (f, len(reader.pages))
    assert reader.pages[0].extract_text().strip(), f
z = zipfile.ZipFile(f"{base}/dialogos-ui-export.zip")
assert len(z.namelist()) == 56, len(z.namelist())
print("PDFs + zip OK")
EOF
```

Also confirm the PDFs render the self-hosted fonts and selectable text (the
export is vector, pages are 390×844 pt equivalents; no rasterization). Check a
couple of fresh PNGs visually (e.g. `02-reader`, `12-player`, `16-transcript`,
`17-model-not-downloaded`, `24-voice-sample-replace`) and that fonts in the
export are Inter/Newsreader, not fallback.

Note: token extraction reads the first `:root` of the first light frame and the
last `:root` of the first dark frame. `--danger` / `--danger-soft` must be
present in every frame's `:root` (01 included) or they will be missing from
`tokens.css` / `tokens.json`.

## GitHub publish

The repo remote is `https://github.com/manueldezman/Dialogos.git` (`main`).
Commit the package (untracked before):

```bash
cd /root/projects/dialogos
git add design/README.md design/RULES.md design/fonts design/export design/handoff
git commit -m "design: export light and dark themes, handoff, fonts, rules"
git push origin HEAD
```

The skill itself lives in `https://github.com/manueldezman/agent-skills.git`
under `skills/dialogos-design/`; commit and push its references/scripts there.

## Approval gate

Do not export or publish while fixes are still unapproved. Once the user asks to
export, do one complete clean rebuild (never leave half-refreshed folders,
zero-byte PNGs, or mixed-era screens), verify, then commit and push.
