---
name: process-diagram
description: Generate a hand-drawn Excalidraw style process diagram from pasted content, a README, or a described workflow. Produces an editable Excalidraw file, an SVG, a PNG, and a README with numbered steps, phase bands, domain colors, and a legend. Use when the user says "process image", "process diagram", "process flow", "step by step diagram", "diagram this process", "make a flow for this", or asks how work moves from one state to a result end to end.
---

# Process diagram

A process diagram shows one path from a start event to a result.
It uses numbered steps, phase bands, and one color per domain.
The output is an Excalidraw source, an SVG, a PNG, and a README.

Use this skill when the user asks for a process image or a process diagram.
Do not draw a generic box chart.
Follow the numbered path and the phase structure in this skill.

## What you produce

Write four files into a folder named after the diagram.

- `<name>.excalidraw` is the editable source.
- `<name>.svg` is the vector export.
- `<name>.png` is the raster export.
- `README.md` describes the phases, the colors, and the line styles.

The engine writes the four files.
You write one spec file that describes the diagram.

## Workflow

1. Read the source. Find the start event, the result, and each change of state between them. If the user pasted a wall of text, pick the main path and leave out side notes.
2. Name the phases. Most processes have two or three. A phase is a place where ownership changes, for example from a product repo to a docs repo.
3. List the steps in order. Give each step a verb and an object. Keep the label under 24 characters per line and at most two lines.
4. Choose a color for each domain. Product work is blue, docs work is green, automation is orange, agent work is purple, hosting is teal, and a failure path is red.
5. Write the spec. Read `reference/spec-schema.md` first. Start from `reference/example-process-spec.cjs` and replace the nodes and edges.
6. Run the engine. Set `DIAGRAM_OUT` to the folder that will hold the diagram folder.
7. Open the PNG and check it. Look for text that leaves its box, arrows that cross a label, a legend that covers a node, and a step order that reads wrong.
8. Fix the spec and run the engine again. Two rounds is normal.
9. Run the validator on the output folder.
10. Show the PNG to the user and give the path to the folder.

## Spec

A spec is a CommonJS file.
It exports one diagram object.

```js
const { COLORS } = require('<path to _diagram-tools>/diagram-engine.cjs');

module.exports = {
  name: 'my-process',
  width: 1500,
  height: 960,
  title: { text: 'Title', center: true, y: 44 },
  groups: [],
  nodes: [],
  edges: [],
  legend: {},
  readme: '# My process\n',
};
```

The full field list is in `reference/spec-schema.md`.
The ready example is `reference/example-process-spec.cjs`.

## Layout

Use a 1500 wide canvas.

- Columns start at 80, 400, 720, and 1040.
- Node width is 220 and height is 60.
- Rows start at 160, 380, and 600, one row per phase.
- Draw a dashed group behind each phase row.
- Put the legend at `x: 1000, y: 760, w: 460, h: 170`.
- Place a numbered badge near each arrow, not on a node.
- Route a cross phase edge with `points` so it does not cross a node. If a straight line passes through a box, add points to go around it.
- Put an edge label in the gap between two phases, not on a group border.

## Lines

- Solid lines mark synchronous work on one repo.
- Dashed lines mark async work or a cross repo call.
- Red marks a failure path.
- Every line that carries meaning needs a short label.

## Copy rules

- Short sentences. Present tense. Active voice. Use "you".
- No colons, no semicolons, no em-dashes, no contractions, no bold.
- Use American spelling.
- One term for one thing across the diagram.
- Do not put a full sentence in a node. Use two or three words.
- Do not add a claim the source does not support.

## Commands

Set `SKILL_DIR` to the shared tools folder.
In this repository the folder is `skills/_diagram-tools`. After a local install it is `$HOME/.agents/skills/_diagram-tools`.

```bash
SKILL_DIR="<path to _diagram-tools>"
DIAGRAM_OUT="/absolute/path/to/assets" node "$SKILL_DIR/diagram-engine.cjs" "/absolute/path/to/my-process.spec.cjs"
```

Validate every diagram in the output folder.

```bash
node "$SKILL_DIR/validate-excalidraw.cjs" "/absolute/path/to/assets"
```

If `roughjs` or `sharp` is missing, install the dependencies once.

```bash
cd "$SKILL_DIR" && npm install
```

The engine also searches the known module folders on this machine, so the install is usually not needed.

## Where to save

- If the user names a folder, save there.
- If the work belongs to a docs project, save to its `assets` folder.
- If nothing points to a folder, save to `./assets` in the current directory.
- Always save the spec next to the exports as `<name>.spec.cjs`, so the diagram can be rebuilt.

## Rules

- Do not edit the engine.
- Express every change in the spec.
- Do not use a raster image of a diagram as the source.
- Do not add a step that the source does not describe.
- Keep one frame per diagram.
