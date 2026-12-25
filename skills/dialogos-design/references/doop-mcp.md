# Doop MCP tools and workflow

Dialogos lives on the Doop canvas **`Tui4bwIhIG`**:
https://doop.design/c/Tui4bwIhIG

In OpenCode the Doop MCP server is configured as remote
`https://doop.design/mcp`. The tools are `tools.doop.<tool>` inside `execute`.
Always pass `agent_name: "opencode"` (same name every call) and `llm_model:
"deepseek"`, and a short `intent` describing why. Before any Doop work, load the
instruction topic:

```js
const guide = await tools.doop.get_guide({topic: "doop-instructions"});
```

Other topics: `images`, `components`, `prototypes`, `redesigns`,
`comments-and-agents`, `export`, `imported-frames`, `print`.

## Core calls

| Call | Use |
| --- | --- |
| `get_canvas({canvas_id})` | Everything: `frames` (id, name, x, y, width, height, pageId), `pages`, `tokens`, `fonts`, `components`, `frameStatuses`. `view:"layout"` is lighter. |
| `get_frame({frame_id})` | Returns the frame record including `html` (with Doop-injected `@font-face` rules) and metadata. The text content is JSON. |
| `set_frame_html({frame_id, html})` | Replace a frame's HTML. Retry on transient `ENOTFOUND` / `EAI_AGAIN` / DNS errors (4–5 tries, ~1.2 s apart). |
| `edit_frame_html({frame_id, old_str, new_str})` | Surgical edit. `old_str` must occur exactly once. |
| `create_frame({canvas_id, name, html, x, y, width, height})` | Create a frame. Dialogos product frames are `390×844`, `pageId` defaults to Page 1; components go on the `Components` page. |
| `update_frame({frame_id, name, x, y, width, height})` | Rename/reposition/resize; does not rescale the design. |
| `delete_frame({frame_id})` | Remove a frame. Delete only what the user asked to remove. |
| `inspect_frame({frame_id, selectors?})` | Returns `problemCount` and `problems` (overlap/text/overflow findings with rects). `selectors` lists up to 20 selectors with rects. **Every finished frame must report `problemCount: 0`.** |
| `get_frame_screenshot({frame_id})` | Returns a rendered screenshot of the frame for visual verification after edits. |
| `export_frame({frame_id, format, scale?, frame_ids?})` | PNG/JPG returns URLs via text JSON (`image_url`, `download_url`, `width`, `height`); `png` scale 2 gives 780×1688. PDF returns an embedded `resource` with base64 `blob` plus text JSON metadata (`file_name`, `bytes`, `pages`); `frame_ids` is capped at 40 items, so the 50-frame combined PDF is assembled locally from the two per-theme PDFs (see `export-format.md`). |
| `export_layer({frame_id, element_id|selector, format, scale})` | Crop a single element as PNG/JPG. |
| `upload_font({canvas_id, local_file?, source_url?, file_name?})` | `local_file: true` returns a one-time `upload_url` and curl command; POST the `.woff2`/font file with `curl -sS -T <path> "<upload_url>"`. The response names the library family. One face per file; max 10 MB. |
| `get_tokens({canvas_id, format?})` | Canvas design tokens (note: this canvas's token table is legacy; the real screen tokens are in the frame HTML `:root` blocks). |
| `report_issue({category, message, tool?, canvas_id?, agent_name?})` | Report a Doop bug/missing capability; categories: `bug`, `tool_error`, `confusing`, `missing_capability`, `other`. |

## Working loop

1. Read the canvas (`get_canvas`) and find frame ids by exact name, e.g.
   `Light mode · 12 Player` (`QRTYFTKlra`) and `Dark mode · 12 Player`
   (`inA4zrJg54`).
2. Build or edit the matching HTML pair (light source + dark token injection).
   Product frames are 390×844 with `.ql` fixed at `390px × 844px; overflow:hidden`
   so they never scroll.
3. Push with `set_frame_html` (retry transient network errors).
4. Verify: `inspect_frame` → `problemCount === 0`, then
   `get_frame_screenshot` → check visual result (fonts, wraps, overlap, tab bar).
5. After any related component/token/font change, re-push **both** light and dark
   frames that depend on it, then re-run `inspect_frame` on all of them.

Pitfalls learned:

- `set_frame_html` can fail transiently with DNS `ENOTFOUND` / `EAI_AGAIN`.
  Wrap each call in a retry loop; do not assume the edit failed.
- `inspect_frame` catches geometric overlaps the eye misses (e.g. the VoiceOrb
  over a lyric line: `overlaps button by 38×52px`). Fix the layout, not the
  checker.
- A frame's `get_frame` HTML already contains the injected
  `<style>@font-face{font-family:"Inter";...}` and Newsreader faces; do not
  re-add Google Fonts `<link>` tags.
- Frame names carry the number and title with `·`, e.g.
  `Light mode · 05 Ask`; use that to map frames in automation.
- `isError` results come back in `result.isError` / content; handle them as
  errors instead of parsing.
- The 13 frames on the `Components` page (`Button`, `Badge`, `ProgressBar`,
  `PlayButton`, `SectionLabel`, `SearchField`, `Toggle`, `Waveform`, `DocRow`,
  `SettingRow`, `StatusBar`, `TabBar`, `VoiceOrb`) are legacy from the earlier
  design round: old tokens and DM Sans / JetBrains Mono / Space Grotesk. They
  are not the source for the 2026 Light/Dark export.

## Canvas inventory

Page 1 has 50 product frames, 25 per theme. The list lives in
`export/README.md` (generated by `scripts/export_canvas.py`). Current ids:

| # | Screen | Light | Dark |
| --- | --- | --- | --- |
| 01 | Library | `jJydpn5jqN` | `bTzSFEBQP6` |
| 02 | Reader | `JckJmZOcSs` | `OXTsgQJcHY` |
| 03 | Selection | `gESQFHAcCs` | `VPtpSY4826` |
| 04 | Explain | `6emX0bDCHj` | `5UM2Gpg-xb` |
| 05 | Ask | `hWlsfOopIG` | `1jNWG_6uoE` |
| 06 | Player selection | `SJ5tKQ-qOP` | `kzWAU12FGr` |
| 07 | Preparation | `u_PB29wbD3` | `iz0c1R6UfB` |
| 08 | Settings | `jaX6dLjIKa` | `-SK0LRwM7F` |
| 09 | Import | `uKA6V5P4X3` | `jKrVAHxTcB` |
| 11 | Contents | `cum8IAN94F` | `ryPfr36xrl` |
| 12 | Player | `QRTYFTKlra` | `inA4zrJg54` |
| 13 | Notes | `rN0rJwvRfn` | `onj49f2SOu` |
| 14 | Note detail | `bbCz7l9v9O` | `dxmmDPg02_` |
| 15 | Save note | `3-J6coeGL6` | `MeKCkJiPSY` |
| 16 | Transcript | `25Xqydl0gN` | `HylJDtnR_T` |
| 17 | Model · Not downloaded | `qpbakxcaYg` | `-DTHbWtT-F` |
| 18 | Model · Downloading | `7-Z4axIoVe` | `shh8u3ilIl` |
| 19 | Model · Ready | `1oClWNNett` | `L4sczyU2Gk` |
| 20 | Model · Failed | `NW2DrvNEs5` | `gUjeZTgyPs` |
| 21 | Voice sample · Empty | `6jl0C6hvLQ` | `JFdwJ94sRR` |
| 22 | Voice sample · Recording | `R9ymf_6trp` | `OvNGnQEq8F` |
| 23 | Voice sample · Review | `KEPGd2pOC1` | `BwlDXTOexK` |
| 24 | Voice sample · Replace | `7_9mi3PIZW` | `T8nqmwS-O3` |
| 25 | Preparation error · Missing model | `1exqaCNPGq` | `kc_G4yEM_f` |
| 26 | Preparation error · Missing voice sample | `j0vpvXI8_s` | `XG4mHkh4c8` |

Canvas layout: Light and Dark are two separate blocks with 450 px column
spacing (x = 0, 450, 900, 1350) and 950 px row spacing.

- Light: y = 0 … 9394 (rows 0, 950, 1900, 2850, 3800, 4750, 5700, 6650, 7600,
  8550).
- Dark: y = 10050 … 19444 (rows 10050, 11000, 11950, 12900, 13850, 14800,
  15750, 16700, 17650, 18600).

Keep these blocks disjoint: Light 21–26 at y = 7600/8550 must stay above the
Dark block, and Dark 07/09 sit near y = 11000. Align every frame to x ∈
{0, 450, 900, 1350} (no stray offsets).

Frame URL form: `https://doop.design/c/Tui4bwIhIG?frame=<frameId>`.

Current library fonts (see `learnings.md`): `Inter` (100–900) and
`Newsreader 16pt 16pt` (200–800 roman + italic). Frames reference
`"Inter"` and `"Newsreader 16pt 16pt"` in CSS so Doop injects them.

## Local helpers (this phone)

- Build source templates: `/tmp/opencode/doop/build/quiet_set/` (`qui_common.py`,
  `qui_a.py`, `qui_b.py`, `qui_c.py`, `qui_d.py`, `make_dark.py`).
  `qui_a.py`/`qui_b.py` write the legacy light screens (07/08 live in
  `qui_a.py`), `qui_c.py` writes `06_player_selection`, `qui_d.py` writes
  17–26 (model sheet, voice sample, preparation errors), and `make_dark.py`
  writes `dark_set/` by appending the dark `:root` block. This `/tmp` copy is
  scratch, not in git. The Player floor reads 06 → 12 → 16 (12 and 16 sit at
  x=450 and x=900 in both themes). Every frame `:root` includes `--danger` and
  `--danger-soft` so token extraction and components stay consistent.
- Preview servers used during review: `python3 -m http.server 8767` in
  `quiet_set` (light) and `8768` in `dark_set` (dark), bound to localhost.
- The raw MCP token lives in the OpenCode credential DB
  (`/root/.oc-opencode2/data/opencode/opencode.db`, integration
  `mcp_d4eb98069ea52ea5`). `scripts/export_canvas.py` reads it via sqlite or
  accepts `DOOP_TOKEN`. `tools.doop.*` in `execute` is the normal route.
