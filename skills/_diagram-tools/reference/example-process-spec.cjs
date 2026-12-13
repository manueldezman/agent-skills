const { COLORS } = require('../diagram-engine.cjs');

const process = {
  name: 'docs-sync-process',
  width: 1500,
  height: 960,
  title: { text: 'From a product change to a docs pull request', center: true, y: 44 },
  subtitle: null,
  groups: [
    { x: 40, y: 110, w: 1260, h: 160, color: COLORS.product, label: 'Phase 1  Product PR', labelInside: true, labelAlign: 'right', fill: '#f7fafe' },
    { x: 40, y: 330, w: 1260, h: 160, color: COLORS.gates, label: 'Phase 2  Merge to main', labelInside: true, labelAlign: 'right', fill: '#fdf9f3' },
    { x: 40, y: 550, w: 1260, h: 160, color: COLORS.docs, label: 'Phase 3  Docs PR', labelInside: true, labelAlign: 'right', fill: '#f3fbf7' },
  ],
  nodes: [
    { id: 'open-pr', x: 80, y: 160, w: 220, h: 60, color: COLORS.product, fill: '#eef4fc', lines: ['You open or update', 'a PR'] },
    { id: 'impact-job', x: 400, y: 160, w: 220, h: 60, color: COLORS.gates, fill: '#fdf1e4', lines: ['Impact job runs'] },
    { id: 'comment', x: 720, y: 160, w: 220, h: 60, color: COLORS.gates, fill: '#fdf1e4', lines: ['Comment lists', 'affected pages'] },
    { id: 'review-merge', x: 1040, y: 160, w: 220, h: 60, color: COLORS.product, fill: '#eef4fc', lines: ['You review and merge'] },

    { id: 'draft-job', x: 80, y: 380, w: 220, h: 60, color: COLORS.gates, fill: '#fdf1e4', lines: ['Draft job starts'] },
    { id: 'find-pages', x: 400, y: 380, w: 220, h: 60, color: COLORS.gates, fill: '#fdf1e4', lines: ['Impact script', 'finds pages'] },
    { id: 'agent-edit', x: 720, y: 380, w: 220, h: 60, color: COLORS.agent, fill: '#f2ecfb', lines: ['OpenCode edits the pages'] },

    { id: 'push-branch', x: 80, y: 600, w: 220, h: 60, color: COLORS.docs, fill: '#eaf7f1', lines: ['Push a docs branch'] },
    { id: 'docs-pr', x: 400, y: 600, w: 220, h: 60, color: COLORS.docs, fill: '#eaf7f1', lines: ['Docs PR opens', 'for review'] },
  ],
  edges: [
    { from: 'open-pr', to: 'impact-job', color: COLORS.product, label: 'opens a PR', labelAt: { x: 350, y: 132 }, badge: { number: 1, x: 350, y: 190 } },
    { from: 'impact-job', to: 'comment', color: COLORS.gates, label: 'reads depends_on', labelAt: { x: 670, y: 132 }, badge: { number: 2, x: 670, y: 190 } },
    { from: 'comment', to: 'review-merge', color: COLORS.gates, label: 'lists pages', labelAt: { x: 990, y: 132 }, badge: { number: 3, x: 990, y: 190 } },

    { from: 'review-merge', to: 'draft-job', style: 'dashed', color: COLORS.product, badge: { number: 4, x: 670, y: 300 }, points: [{ x: 1150, y: 220 }, { x: 1150, y: 300 }, { x: 190, y: 300 }, { x: 190, y: 380 }] },

    { from: 'draft-job', to: 'find-pages', color: COLORS.gates, label: 'runs the script', labelAt: { x: 350, y: 352 }, badge: { number: 5, x: 350, y: 410 } },
    { from: 'find-pages', to: 'agent-edit', color: COLORS.gates, label: 'runs the agent', labelAt: { x: 670, y: 352 }, badge: { number: 6, x: 670, y: 410 } },

    { from: 'agent-edit', to: 'push-branch', style: 'dashed', color: COLORS.agent, badge: { number: 7, x: 670, y: 520 }, points: [{ x: 830, y: 440 }, { x: 830, y: 520 }, { x: 190, y: 520 }, { x: 190, y: 600 }] },

    { from: 'push-branch', to: 'docs-pr', color: COLORS.docs, label: 'opens a PR', labelAt: { x: 350, y: 572 }, badge: { number: 8, x: 350, y: 630 } },
  ],
  legend: {
    x: 1000,
    y: 760,
    w: 460,
    h: 170,
    items: [
      { swatch: COLORS.product, text: 'Product repo' },
      { swatch: COLORS.docs, text: 'Docs repo' },
      { swatch: COLORS.gates, text: 'GitHub Actions job' },
      { swatch: COLORS.agent, text: 'OpenCode agent' },
      { badge: 1, text: 'A numbered circle marks the step order' },
    ],
  },
  readme: `# From a product change to a docs pull request

This diagram shows the process from a product change to a documentation pull request. It follows the workflow in the tutorial "How to keep your documentation in sync with your product."

## Phases

- Phase 1 covers the product PR. You open a PR, the impact job runs, the job comments the affected docs pages, and you review and merge.
- Phase 2 starts at the merge. The draft job starts, the impact script finds the affected pages, and OpenCode edits them.
- Phase 3 covers the docs repo. The workflow pushes a branch, and the docs PR opens for review.

## Colors

- Blue marks product work.
- Orange marks GitHub Actions jobs.
- Purple marks the OpenCode agent.
- Green marks docs work.

## Lines

- Solid lines mark synchronous work.
- Dashed lines mark the async merge trigger and the cross repo push.
`,
};

module.exports = [process];
