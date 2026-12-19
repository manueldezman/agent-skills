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
  text-selectable; combined PDF is all 14 light then all 14 dark.
