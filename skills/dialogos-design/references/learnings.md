# Learnings from the Dialogos redesign

Details that are easy to get wrong when editing the Dialogos screens again.

## Self-hosted fonts

- Files live in `design/fonts/` (SIL Open Font License 1.1):
  - `Inter-Variable.woff2` — one file, `wght` 100–900. The 400/500/600/700
    downloads were byte-identical; keep one variable file.
  - `Newsreader-Variable.woff2` — `wght` 200–800 + `opsz` 6–72, roman.
  - `Newsreader-Variable-Italic.woff2` — same axes, italic.
- To get the full variable woff2, request Google Fonts CSS with a modern browser
  User-Agent and `family=Newsreader:ital,opsz,wght@0,6..72,300..600;1,6..72,300..600`
  (Latin subset URLs). A file missing the `opsz` axis wraps the italic chapter
  title (it was a 16pt instance). Verify axes with fontTools (`fvar`).
- `design/fonts/fonts.css` declares the clean family `"Newsreader"` for local
  use. However, Doop's font library named the uploaded Newsreader faces
  `"Newsreader 16pt 16pt"` (from the font's internal name), so the **Doop frame
  CSS must reference `"Newsreader 16pt 16pt"`** for Doop to inject those
  `@font-face` rules. `"Inter"` is injected by its normal name.
- Doop injects `@font-face` automatically for families in its library; never use
  data-URI fonts or Google Fonts `<link>` tags in frames. `get_frame` HTML shows
  the injected faces.
- Doop Free holds only 2 font families. Uploading a renamed third family fails
  (`the Free plan holds 2 font families...`). There is no delete/rename font
  family tool. To replace a face, keep the same internal family name as the
  library key (`Newsreader 16pt 16pt`) and upload new tickets for the files.
- `upload_font({local_file:true})` gives a one-time URL valid ~15 minutes; the
  curl response names the resulting family. A fresh ticket is needed per file.
- This was reported to Doop via `report_issue` (library naming / no
  delete-or-rename family tool).

## Theme tokens and surfaces

- Light and dark are one design: same layout and type; only the token block
  changes. Pages use the same `:root` token names from `export/tokens.css`.
- `--page` is the book page: light **`#FFFFFF`** (changed from the old lavender
  `#F2EDFA`), dark **`#111E18`**. Selection and Reader book page use `--page`.
- Notes list and Note detail use `--note-bg` (`#FFFFFF` light / `#111E18` dark).
- Ask (05) still uses `--ground` (cream light / `#0B1410` dark) unless the user
  decides otherwise; it was an open question whether it should match Reader.
- Orb is inverted per theme: `--orb-bg` dark green in light, chartreuse in dark;
  ring uses `3px ground gap + 1.5px accent`.
- Player/Transcript gradient background uses `--lyr-base`, `--lyr-veil`, and
  `--lyr-1..4`; dark values are deeper green/brown/blue.

## Typography rules

- UI and lyrics: **Inter**. Book page and editorial titles: **Newsreader**.
- Tiny metadata labels may be uppercase with tracking; **all button labels are
  sentence case** — no uppercase button style. One action size everywhere
  (40 px min-height keys).
- Explain = **Ask + Copy** only (no Simpler/Deeper).
- Only one Ask affordance: the movable 52×52 mic orb on Reader and Player. No
  duplicate Ask button; on Player the orb was added without a reserved lane
  after the user rejected one.
- Transcript/Player hierarchy:
  - Player lyrics: full hierarchy; neighbours 22 px Inter 400 with blur/fade
    by distance; current line 22 px Inter 600. Restored the last lyric line
    after removing the briefly-added reserved lane.
  - Transcript: same Player gradient background (`LYR_CSS`) and Inter type;
    every line is **22 px, weight 600, line-height 1.35**, all fully visible.
    The only differentiator is an **inline** highlight: inner `<span>` with
    `background: var(--highlight); padding: 1px; box-decoration-break: clone`
    (-webkit too), hugging the text. Never a full-width block or left border.
- Notes are the book, not a separate tab: named containers of up to ~10 quotes
  from different books; Notes list shows names only.
- Reader is one shell for PDF, EPUB, HTML, TXT: ribbon, italic Newsreader
  chapter title, rule, serif body, circled folio; Contents/Listen keys.

## Copy discipline (user was explicit)

Never add explanatory, reassurance, privacy, disclaimer, or helper footer lines
unless asked. Removed lines included:

- "Stored on this phone only. No account, no sync." (Settings)
- "Saved with a link back to Meditations, page 35." (Save note)
- "Chapter headings drive navigation. Audio generation and timestamps stay
  paragraph-level, so a chapter list never blocks playback." (Contents)
- "The file stays on this phone. PDF, HTML, TXT and audiobooks use their own
  readers and processors." (Import)
- "Paragraph text goes only to your laptop server. Finished audio and the PDF
  stay on this phone." (Preparation)
- "Finished steps stay saved. Pause any time and resume." (Preparation)

Also do not add a reserved lane, remove content, or change another screen as a
side effect. When the user says a change was not asked for, revert it exactly.

## Verification and export pitfalls

- Every frame change needs `inspect_frame` → `problemCount: 0`, then a
  screenshot check. Overlap detection caught the orb covering a lyric line.
- `set_frame_html` had transient DNS failures; retry loop needed.
- Old partial export problems (fixed by the full rebuild): zero-byte
  `dark/09-import.png`, dark `16-transcript.png` missing, stale `06-player.png`,
  `12-audiobook.png` old name, PDFs built before latest edits. Always clean the
  light/dark folders and rebuild all three PDFs and zip together.
- The previous handoff `refs/02-reader` images and `handoff/tokens.json`
  (`page: #F2EDFA`) were stale; `scripts/export_canvas.py` now refreshes them
  from the live canvas.
- `export_frame` PDF pages are 390×844 frame-sized (293.04×633.12 pt), vector and
  text-selectable; combined PDF is all 15 light then all 15 dark.

## Local narration (25-screen round)

- **No server at all.** The user rejected Server mode, server address, and the
  "Laptop TTS server" section. Settings keeps its existing Narration group:
  Narration speed (`How fast the cloned voice reads`, `1.0×`), Voice sample
  (`Default voice`), Model (`Not downloaded`). Do not call it a new narration
  section. Preparation (07) shows the Local narration status row with mic icon,
  `On this phone · My voice`, `Ready`.
- **Model states live in a small bottom sheet over dimmed Settings** (`.ql-sheet`,
  `.ql-dim`), opened from the Model row. 17 is both `Not downloaded` and the
  first-time setup: title `Download the model`, one sentence `The narration
  model downloads once to this phone.`, meta `Not downloaded · 184 MB`,
  Download / Not now. 18 adds 4 px accent progress bar with `42%` and
  `78 of 184 MB`; 19 shows ledger row `Narration model / On this phone / 184 MB`
  and danger `Remove`; 20 uses `--danger` box `The download stopped at 38%.` +
  Retry. Size/percent values are placeholders.
- **Voice sample 21–24**: empty (`Default voice`, 0:00, Record + Import WAV),
  recording (`0:07`, danger dot + uppercase Recording, Stop + disabled Import
  WAV at 0.4), review (58 px `.ql-bigplay` + duration, small `Record again` text
  action, Save sample + Import WAV), replace (current `My voice 0:12` row,
  new take 0:09, Replace sample + Import WAV).
- **Remove sample is an icon-only button.** It started as text, then icon +
  label, and the user rejected both: it is now a 36 px danger-colored trash
  icon button next to the play button in the current-sample row, with
  `aria-label="Remove sample"` and no visible label. Match the app's stroke
  icon style (1.8 stroke, 17 px).
- **Preparation errors 25–26** reuse the 07 layout: header `Preparing`, title
  `Deep Work`, Overall 0%, 4 px empty bar, `0 of 218 paragraphs voiced` /
  `Stopped`, stages 01 Text extraction Done ✓ · 02 Audio generation Failed
  (danger row + danger dot) · 03 Word timestamps Waiting; danger box
  `.pe-err`; bottom main button `Open Settings` / `Open Voice sample`.
- New tokens `--danger` (`#A33B2B` light / `#FF7A6B` dark) and `--danger-soft`
  (`rgba(163,59,43,.12)` / `rgba(255,122,107,.14)`) must be in every frame's
  `:root`; otherwise export token extraction from frame 01 drops them.
- **Doop `export_frame` PDF cap**: `frame_ids` accepts at most 40 items, so the
  50-page combined PDF cannot be exported in one call. Export the two 25-page
  theme PDFs and merge them with `pypdf` (`export_canvas.py` does this).
- **Canvas layout**: keep Light and Dark as disjoint blocks. Light rows run
  y = 0 … 8550; Dark rows shifted to y = 10050 … 18600 (950 px row spacing,
  450 px columns). Dark 06/25 were aligned back to x = 0 after a stray-offset
  check.
