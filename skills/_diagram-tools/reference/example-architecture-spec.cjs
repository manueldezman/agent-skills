const { COLORS } = require('../diagram-engine.cjs');

module.exports = {
  name: 'example-architecture',
  width: 1500,
  height: 960,
  title: { text: 'Web app architecture', center: true, y: 44 },
  groups: [
    { x: 40, y: 110, w: 360, h: 200, color: COLORS.product, label: 'Client', labelInside: true, labelAlign: 'right', fill: '#f7fafe' },
    { x: 440, y: 110, w: 420, h: 360, color: COLORS.product, label: 'API', labelInside: true, labelAlign: 'right', fill: '#f7fafe' },
    { x: 920, y: 110, w: 320, h: 360, color: COLORS.hosting, label: 'Data', labelInside: true, labelAlign: 'right', fill: '#f3fbfb' },
    { x: 440, y: 510, w: 420, h: 220, color: COLORS.gates, label: 'Async', labelInside: true, labelAlign: 'right', fill: '#fdf9f3' },
    { x: 920, y: 510, w: 320, h: 220, color: COLORS.docs, label: 'Delivery', labelInside: true, labelAlign: 'right', fill: '#f3fbf7' },
  ],
  nodes: [
    { id: 'browser', x: 80, y: 180, w: 280, h: 60, color: COLORS.product, fill: '#eef4fc', lines: ['Browser'] },
    { id: 'api', x: 480, y: 160, w: 340, h: 60, color: COLORS.product, fill: '#eef4fc', lines: ['HTTP API'] },
    { id: 'auth', x: 480, y: 300, w: 340, h: 60, color: COLORS.product, fill: '#eef4fc', lines: ['Session store'] },
    { id: 'db', x: 960, y: 160, w: 280, h: 60, color: COLORS.hosting, fill: '#e6f6f6', lines: ['Postgres'] },
    { id: 'stripe', x: 960, y: 300, w: 280, h: 60, color: COLORS.hosting, fill: '#e6f6f6', lines: ['Stripe'] },
    { id: 'queue', x: 480, y: 570, w: 340, h: 60, color: COLORS.gates, fill: '#fdf1e4', lines: ['Job queue'] },
    { id: 'worker', x: 480, y: 660, w: 340, h: 60, color: COLORS.gates, fill: '#fdf1e4', lines: ['Worker'] },
    { id: 'email', x: 960, y: 570, w: 280, h: 60, color: COLORS.docs, fill: '#eaf7f1', lines: ['Email provider'] },
    { id: 'cdn', x: 960, y: 660, w: 280, h: 60, color: COLORS.docs, fill: '#eaf7f1', lines: ['CDN'] },
  ],
  edges: [
    { from: 'browser', to: 'api', color: COLORS.product, label: 'HTTPS', labelAt: { x: 420, y: 200 } },
    { from: 'api', to: 'db', color: COLORS.hosting, label: 'SQL', labelAt: { x: 890, y: 178 } },
    { from: 'api', to: 'auth', color: COLORS.product, label: 'checks', labelAt: { x: 660, y: 272 } },
    { from: 'api', to: 'stripe', color: COLORS.hosting, label: 'charges', labelAt: { x: 890, y: 290 } },
    { from: 'api', to: 'queue', style: 'dashed', color: COLORS.gates, label: 'enqueues', labelAt: { x: 725, y: 480 }, points: [{ x: 800, y: 220 }, { x: 800, y: 480 }, { x: 650, y: 480 }, { x: 650, y: 570 }] },
    { from: 'queue', to: 'worker', color: COLORS.gates, label: 'delivers', labelAt: { x: 660, y: 632 } },
    { from: 'worker', to: 'email', color: COLORS.docs, label: 'sends', labelAt: { x: 890, y: 622 } },
    { from: 'worker', to: 'cdn', color: COLORS.docs, label: 'publishes', labelAt: { x: 890, y: 700 } },
  ],
  legend: {
    x: 40, y: 760, w: 460, h: 170,
    items: [
      { swatch: COLORS.product, text: 'Client and API' },
      { swatch: COLORS.gates, text: 'Async worker' },
      { swatch: COLORS.docs, text: 'Delivery' },
      { swatch: COLORS.hosting, text: 'Data and external service' },
      { line: COLORS.gates, dashed: true, text: 'A dashed line marks async work' },
    ],
  },
  readme: '# Web app architecture\n\nThis diagram shows the parts of a web app and how they connect.\nIt shows no step order.\n\n## Domains\n\n- Blue is the client and the API.\n- Orange is the async worker.\n- Green is delivery.\n- Teal is data and an external service.\n\n## Lines\n\n- Solid lines mark synchronous calls.\n- Dashed lines mark async work.\n',
};
