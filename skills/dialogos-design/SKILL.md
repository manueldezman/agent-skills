---
name: dialogos-design
description: >
  Binding design rules for Dialogos app screens and UI frames, including copy
  discipline, light/dark parity, navigation, type, actions, Doop MCP workflow,
  export format, and approval gates. Use whenever designing, editing, reviewing,
  exporting, publishing, or writing specs or handoff for Dialogos frames (Doop
  canvas or HTML), or when the user asks for a Dialogos screen, redesign, or
  design fix.
---

# Dialogos Design

Rules established with the user for Dialogos frames. They override convenience
and default design habits.

## Copy

- **Never add explanatory, reassurance, privacy, disclaimer, or helper lines to
  a frame unless explicitly asked.** Frames carry only the copy the user asked
  for or that is essential to the task.
- Known lines to omit: "Stored on this phone only…", "Saved with a link back
  to…", "Chapter headings drive navigation…", "The file stays on this phone…",
  "Paragraph text goes only to your laptop server…", "Finished steps stay saved.
  Pause any time and resume."

## Working rules

- Ask a clarifying question before changing direction. Never assume intent.
- Change only what was asked. Never edit other frames as a side effect.
- Export only after every fix is approved. Then do one clean rebuild; never
  leave an export half-refreshed.

## Layout and type

- Product frames: 390 × 844. They must not scroll.
- Light and dark are one design: same layout and type; only the tokens swap.
- Navigation: Library · Reader · Player · Notes. Icons with a small text label
  underneath (not text-only tabs). Settings is not in the tab bar; it opens from
  the Library top bar.
- No uppercase button style. Sentence case for all buttons. Only tiny metadata
  labels may be uppercase.
- One action size everywhere (Selection, Explain, Ask): same height, label size
  and icon size. On Player selection (06), Listen and Continue have identical
  fixed size.
- Explain = Ask + Copy only. No Simpler/Deeper.
- Only one Ask affordance: the movable mic orb on Reader and Player. No
  duplicate Ask buttons.
- Notes are the book, not a separate tab: named containers of up to about ten
  quotes from different books. The Notes list shows names only.
- Reader is one surface for every text format (PDF, EPUB, HTML, TXT): the same
  shell, with Contents and Listen.
- The Player tab lists only books with audio available (prepared narration or
  original audio); the Reader lists books that can be read.
- Player selection (06) is the Player tab root: hairline ledger rows, each with
  one action (Continue in progress, Listen otherwise).
- Selection and Ask page backgrounds match the Reader page.
- Transcript shares the Player's background and type; every line is the same
  size and weight; the only difference is the inline mark highlight.
- Player playback (12) is the audiobook shell plus waveform, chapter selector,
  speed, play, and Save passage as a bookmark icon.
- Fonts are self-hosted woff2 with `@font-face`; no Google Fonts `<link>`.
- Narration is local only: no Server mode, no server address, and no "Laptop TTS
  server" section. Settings keeps its existing Narration group: Narration speed,
  Voice sample, Model. Do not call it a new narration section.
- Model status (17–20) is a small bottom sheet over dimmed Settings. 17 (Not
  downloaded) is also the first-time setup: one sentence, Download / Not now.
- Voice sample (21–24): empty, recording, review, replace. Destructive actions
  are icon-only buttons with `aria-label` (e.g. trash for Remove sample), never
  visible text labels.
- Preparation errors (25–26) reuse the 07 layout with the failed stage, a
  `--danger` message box, and one bottom action. Danger uses `--danger` /
  `--danger-soft`.

## Tools, export, and references

- Canvas: Doop `Tui4bwIhIG` (`https://doop.design/c/Tui4bwIhIG`). Use the Doop
  MCP tools (`get_guide` first, then `get_canvas`, `get_frame`, `set_frame_html`,
  `inspect_frame`, `get_frame_screenshot`, `export_frame`, `upload_font`).
  Every frame must end at `problemCount: 0`.
- `references/doop-mcp.md` — Doop MCP call reference, working loop, retry and
  overlap gotchas, canvas frame inventory.
- `references/export-format.md` — export and handoff folder formats, token
  table, rebuild/verification steps, GitHub publish flow.
- `references/learnings.md` — self-hosted font setup, Doop font-library
  constraints, typography/surface details, removed copy lines.
- `scripts/export_canvas.py` — rebuilds the clean export from the live canvas
  (2× PNGs, tokens, README, zip, handoff tokens/refs) and verifies it. PNG only:
  never generate PDFs (the user did not ask for them):

  ```bash
  python3 skills/dialogos-design/scripts/export_canvas.py
  ```

- Export is gated on approval: rebuild only when the user asks, then do one
  clean rebuild and push to `manueldezman/Dialogos` (`design/`). Current
  inventory: 25 screens per theme (01–09, 11–26), 50 product frames; the
  script's default `--expect-screens` is 25.
