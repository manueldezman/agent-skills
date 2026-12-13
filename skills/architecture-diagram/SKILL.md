---
name: architecture-diagram
description: Generate a hand-drawn Excalidraw style architecture diagram from pasted content, a README, or a described system. Produces an editable Excalidraw file, an SVG, a PNG, and a README with domain groups, systems, stores, actors, and labeled connections. Use when the user says "architecture diagram", "architectural diagram", "system diagram", "show the architecture", "map the system", "component diagram", "how do the pieces fit", or asks how the parts of a product connect.
---

# Architecture diagram

An architecture diagram shows the parts of a system and how they connect.
It shows no step order.
It uses domain groups, boxes for systems and stores, labeled arrows for calls, and one color per domain.
The output is an Excalidraw source, an SVG, a PNG, and a README.

Use this skill when the user asks for an architecture diagram or a system diagram.
Do not add numbered steps.
Step order belongs to the process diagram skill.

## What you produce

Write four files into a folder named after the diagram.

- `<name>.excalidraw` is the editable source.
- `<name>.svg` is the vector export.
- `<name>.png` is the raster export.
- `README.md` describes the domains, the boxes, and the line styles.

The engine writes the four files.
You write one spec file that describes the diagram.

## Workflow

1. Read the source. List the actors, the systems, the stores, the external services, and the repos.
2. Group the parts by domain. A domain is one owner or one runtime, for example the product repo, the docs repo, CI, the agent, and hosting.
3. Draw one box per part. Use a short noun label. Put the detail in the README, not in the box.
4. Draw one arrow per connection. Label the arrow with the action, for example "reads", "deploys", or "opens a PR".
5. Mark each edge as solid or dashed. Solid is a synchronous call. Dashed is async work or a cross repo call.
6. Write the spec. Read `reference/spec-schema.md` first. Start from `reference/example-architecture-spec.cjs` and replace the groups, nodes, and edges.
7. Run the engine. Set `DIAGRAM_OUT` to the folder that will hold the diagram folder.
8. Open the PNG and check it. Look for boxes that touch, arrows that cross a label, a domain group that cuts a box, and a legend that covers a node.
9. Fix the spec and run the engine again. Two rounds is normal.
10. Run the validator on the output folder.
11. Show the PNG to the user and give the path to the folder.

## Spec

A spec is a CommonJS file.
It exports one diagram object.

```js
const { COLORS } = require('<path to _diagram-tools>/diagram-engine.cjs');

module.exports = {
  name: 'my-architecture',
  width: 1500,
  height: 960,
  title: { text: 'Title', center: true, y: 44 },
  groups: [],
  nodes: [],
  edges: [],
  legend: {},
  readme: '# My architecture\n',
};
```

The full field list is in `reference/spec-schema.md`.
The ready example is `reference/example-architecture-spec.cjs`.

## Layout

Use a 1500 wide canvas.

- Put the calling system on the left and the called system on the right.
- Put shared services, CI, and hosting in their own domain group.
- Node width is 220 and height is 60. Use a wider box for a system with a long name.
- Keep 100 pixels between columns and 160 pixels between rows.
- Draw a dashed group behind each domain. Put the domain name at the top left or top right of the group.
- Put the legend in a free corner, usually `x: 1000, y: 760, w: 460, h: 190`.
- Do not use a badge. A badge means step order.
- If a straight arrow crosses a box, add `points` to route around it.
- Put an edge label in the gap between two groups, not on a group border.

## Lines

- Solid lines mark synchronous calls.
- Dashed lines mark async work and cross repo calls.
- Red marks a failure path.
- Every arrow that carries meaning needs a short verb label.

## Copy rules

- Short sentences. Present tense. Active voice. Use "you".
- No colons, no semicolons, no em-dashes, no contractions, no bold.
- Use American spelling.
- One term for one thing across the diagram.
- Do not put a full sentence in a node. Use a short noun.
- Do not add a component the source does not name.

## Commands

Set `SKILL_DIR` to the shared tools folder.
In this repository the folder is `skills/_diagram-tools`. After a local install it is `$HOME/.agents/skills/_diagram-tools`.

```bash
SKILL_DIR="<path to _diagram-tools>"
DIAGRAM_OUT="/absolute/path/to/assets" node "$SKILL_DIR/diagram-engine.cjs" "/absolute/path/to/my-architecture.spec.cjs"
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
- Do not add step numbers or a step order.
- Do not use a raster image of a diagram as the source.
- Keep one frame per diagram.
