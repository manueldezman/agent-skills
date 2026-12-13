# Diagram spec schema

A spec is a CommonJS file that exports one diagram object or an array of diagram objects.
The engine reads the object and writes four files into a folder named after `name`.

## Diagram fields

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `name` | string | yes | Output folder name. Use kebab case. |
| `width` | number | yes | Canvas width in pixels. 1500 is the default. |
| `height` | number | yes | Canvas height in pixels. 960 fits three rows and a legend. |
| `title` | object | no | `{ text, center: true, y: 44 }`. |
| `subtitle` | object | no | `{ text, center: true, y: 80 }`. Use only when the title needs a second line. |
| `groups` | array | no | Dashed phases or domains. See below. |
| `nodes` | array | yes | Boxes with labels. See below. |
| `edges` | array | no | Arrows between nodes. See below. |
| `legend` | object | no | Color key. See below. |
| `readme` | string | yes | Markdown written next to the exports. |

## Node fields

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `id` | string | yes | Unique. Edges use this id. |
| `x`, `y` | number | yes | Top left corner. |
| `w`, `h` | number | yes | Width and height. 220 by 60 fits two short lines. |
| `color` | string | yes | Stroke color. Use a `COLORS` value. |
| `fill` | string | no | Background color. Use a light tint of `color`. |
| `lines` | array | yes | Label lines. Keep each line under about 24 characters. |
| `fontSize` | number | no | Default 15. |
| `textColor` | string | no | Default is ink. |
| `textAlign` | string | no | `center` by default. |
| `radius` | number | no | Corner radius. Default 8. |

## Edge fields

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `from` | string | yes | Source node id. |
| `to` | string | yes | Target node id. |
| `color` | string | no | Default is ink. Use the domain color. |
| `label` | string | no | Short label on the line. |
| `labelAt` | object | no | `{ x, y }` for the label center. Place it above the line. |
| `badge` | object | no | `{ number, x, y }`. A numbered circle. Use it to show step order. |
| `style` | string | no | `dashed` for cross repo or async work. Solid by default. |
| `failure` | boolean | no | Forces the failure color. |
| `points` | array | no | `[{ x, y }, ...]` for an elbow route. Omit for a straight line between node edges. |

## Group fields

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `x`, `y`, `w`, `h` | number | yes | Bounding box. |
| `color` | string | yes | Dashed border and label color. |
| `label` | string | yes | Phase or domain name. |
| `labelInside` | boolean | no | Put the label inside the box. |
| `labelAlign` | string | no | `right` puts the label at the top right. |
| `fill` | string | no | Very light tint of `color`. |
| `labelBold` | boolean | no | Use ink and bold for a domain title. |

## Legend fields

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `x`, `y`, `w`, `h` | number | yes | Box position and size. |
| `items` | array | yes | One row per item. |

Each legend item uses one marker and one text.

| Marker | Meaning |
| --- | --- |
| `swatch` | A color square. Pass the color. |
| `line` | A line sample. Pass the color. Add `dashed: true` for an async line. |
| `box` | A dashed box sample. Pass the color. |
| `badge` | A numbered circle. Pass the number. |
| `text` | The label. Required on every item. |

## Layout

Use this grid for a 1500 wide canvas.

- Left margin 80. Node width 220. Column gap 100. Columns start at 80, 400, 720, and 1040.
- Row height 60. Row gap 160. Rows start at 160, 380, and 600.
- Put each phase or domain group behind its row.
- Put the legend at `x: 1000, y: 760, w: 460, h: 170`.
- Put step badges above or below each arrow, not on top of a node.

## Colors

Import `COLORS` from the engine.

| Key | Hex | Domain |
| --- | --- | --- |
| `product` | `#2f6fd0` | Product repo |
| `docs` | `#17915f` | Docs repo |
| `gates` | `#d4761a` | Gates and automation jobs |
| `agent` | `#7c4dcc` | Agent work |
| `hosting` | `#0f9b9b` | Hosting and deploy |
| `failure` | `#d64545` | Failure path |
| `ink` | `#1f2933` | Text and neutral lines |
| `muted` | `#6b7280` | Secondary text |

Use one color per domain across a diagram.
Use dashed lines for cross repo calls and async work.
Use solid lines for synchronous calls.

## Minimal example

```js
const { COLORS } = require('<path to _diagram-tools>/diagram-engine.cjs');

module.exports = {
  name: 'build-to-deploy',
  width: 1500,
  height: 700,
  title: { text: 'From a commit to a live page', center: true, y: 44 },
  nodes: [
    { id: 'commit', x: 80, y: 160, w: 220, h: 60, color: COLORS.product, fill: '#eef4fc', lines: ['You push a commit'] },
    { id: 'build', x: 400, y: 160, w: 220, h: 60, color: COLORS.gates, fill: '#fdf1e4', lines: ['Build runs'] },
    { id: 'deploy', x: 720, y: 160, w: 220, h: 60, color: COLORS.hosting, fill: '#e6f6f6', lines: ['Site deploys'] },
  ],
  edges: [
    { from: 'commit', to: 'build', color: COLORS.product, label: 'triggers', labelAt: { x: 350, y: 132 }, badge: { number: 1, x: 350, y: 190 } },
    { from: 'build', to: 'deploy', color: COLORS.gates, label: 'on success', labelAt: { x: 670, y: 132 }, badge: { number: 2, x: 670, y: 190 } },
  ],
  legend: {
    x: 1000, y: 300, w: 440, h: 140,
    items: [
      { swatch: COLORS.product, text: 'Product repo' },
      { swatch: COLORS.gates, text: 'Build job' },
      { swatch: COLORS.hosting, text: 'Hosting' },
    ],
  },
  readme: '# Build to deploy\n\nThis diagram shows the path from a commit to a live page.\n',
};
```

Run the engine from the shared tools folder.
Set `DIAGRAM_OUT` to the folder that will hold the diagram folder.

```bash
DIAGRAM_OUT=/path/to/assets node diagram-engine.cjs /path/to/spec.cjs
```
