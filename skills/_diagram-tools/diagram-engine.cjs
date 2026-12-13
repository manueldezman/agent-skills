const fs = require('fs');
const path = require('path');

const moduleRoots = [
  path.join(__dirname, 'node_modules'),
  process.env.DIAGRAM_NODE_PATH,
].filter(Boolean);
for (const root of moduleRoots) {
  if (!module.paths.includes(root)) module.paths.push(root);
}

const rough = require('roughjs');
const sharp = require('sharp');

const OUT = process.env.DIAGRAM_OUT || path.dirname(__dirname);
const FONT = 'Virgil, Comic Sans MS, cursive';
const COLORS = {
  ink: '#1f2933',
  muted: '#6b7280',
  product: '#2f6fd0',
  docs: '#17915f',
  gates: '#d4761a',
  agent: '#7c4dcc',
  hosting: '#0f9b9b',
  failure: '#d64545',
  badge: '#f2c744',
};

let idCounter = 0;
function nextId(prefix) {
  idCounter += 1;
  return `${prefix}-${idCounter}`;
}

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function baseElement(extra) {
  return {
    id: extra.id || nextId(extra.type),
    type: extra.type,
    x: extra.x || 0,
    y: extra.y || 0,
    width: extra.width || 0,
    height: extra.height || 0,
    angle: extra.angle || 0,
    strokeColor: extra.strokeColor || COLORS.ink,
    backgroundColor: extra.backgroundColor || 'transparent',
    fillStyle: extra.fillStyle || 'solid',
    strokeWidth: extra.strokeWidth === undefined ? 2 : extra.strokeWidth,
    strokeStyle: extra.strokeStyle || 'solid',
    roughness: extra.roughness === undefined ? 1 : extra.roughness,
    opacity: extra.opacity === undefined ? 100 : extra.opacity,
    groupIds: extra.groupIds || [],
    frameId: null,
    roundness: extra.roundness === undefined ? null : extra.roundness,
    seed: extra.seed || ((idCounter * 7919) % 2147483647),
    version: 1,
    versionNonce: 1,
    isDeleted: false,
    boundElements: extra.boundElements || null,
    updated: 1,
    link: null,
    locked: false,
    ...(extra.type === 'text'
      ? {
          text: extra.text,
          fontSize: extra.fontSize || 15,
          fontFamily: 1,
          textAlign: extra.textAlign || 'center',
          verticalAlign: extra.verticalAlign || 'middle',
          containerId: extra.containerId || null,
          originalText: extra.originalText || extra.text,
          autoResize: true,
          lineHeight: extra.lineHeight || 1.25,
        }
      : {}),
    ...(extra.type === 'arrow'
      ? {
          points: extra.points,
          lastCommittedPoint: null,
          startBinding: null,
          endBinding: null,
          startArrowhead: null,
          endArrowhead: 'arrow',
          elbowed: false,
        }
      : {}),
  };
}

function nodeElements(node) {
  const rect = baseElement({
    type: 'rectangle',
    id: node.id,
    x: node.x,
    y: node.y,
    width: node.w,
    height: node.h,
    strokeColor: node.color,
    backgroundColor: node.fill || '#ffffff',
    strokeWidth: 2,
    roundness: { type: 3, value: node.radius === undefined ? 8 : node.radius },
    seed: 1000 + node.x + node.y,
  });

  const lines = node.lines || [node.label];
  const fontSize = node.fontSize || 15;
  const lineHeight = 1.3;
  const width = Math.max(
    node.w - 18,
    Math.max(...lines.map((line) => line.length * fontSize * 0.58))
  );
  const height = fontSize * lineHeight * lines.length;
  const textId = nextId('text');

  const text = baseElement({
    type: 'text',
    id: textId,
    x: node.x + (node.w - width) / 2,
    y: node.y + (node.h - height) / 2,
    width,
    height,
    strokeColor: node.textColor || COLORS.ink,
    backgroundColor: 'transparent',
    strokeWidth: 1,
    text: lines.join('\n'),
    fontSize,
    textAlign: node.textAlign || 'center',
    verticalAlign: 'middle',
    containerId: node.id,
    originalText: lines.join('\n'),
    lineHeight,
  });

  rect.boundElements = [{ type: 'text', id: textId }];
  return [rect, text];
}

function groupElements(group) {
  const rect = baseElement({
    type: 'rectangle',
    id: group.id || nextId('group'),
    x: group.x,
    y: group.y,
    width: group.w,
    height: group.h,
    strokeColor: group.color,
    backgroundColor: group.fill || '#ffffff',
    strokeWidth: 2,
    strokeStyle: 'dashed',
    roundness: { type: 3, value: 10 },
    seed: 300 + group.x + group.y,
  });

  const fontSize = group.labelBold ? 20 : 18;
  const width = Math.max(120, group.label.length * (fontSize / 2));
  const alignRight = group.labelAlign === 'right';

  const label = baseElement({
    type: 'text',
    id: nextId('text'),
    x: alignRight ? group.x + group.w - width - 14 : group.x + 14,
    y: group.labelInside ? group.y + 8 : group.y - 24,
    width,
    height: 24,
    strokeColor: group.labelBold ? COLORS.ink : group.color,
    backgroundColor: 'transparent',
    strokeWidth: 1,
    text: group.label,
    fontSize,
    textAlign: alignRight ? 'right' : 'left',
    verticalAlign: 'middle',
    containerId: null,
    originalText: group.label,
    lineHeight: 1.25,
  });

  return [rect, label];
}

function edgePoints(edge, nodes) {
  if (edge.points) return edge.points;
  const from = nodes.find((node) => node.id === edge.from);
  const to = nodes.find((node) => node.id === edge.to);
  const fc = { x: from.x + from.w / 2, y: from.y + from.h / 2 };
  const tc = { x: to.x + to.w / 2, y: to.y + to.h / 2 };
  if (Math.abs(tc.x - fc.x) >= Math.abs(tc.y - fc.y)) {
    return tc.x >= fc.x
      ? [{ x: from.x + from.w, y: from.y + from.h / 2 }, { x: to.x, y: to.y + to.h / 2 }]
      : [{ x: from.x, y: from.y + from.h / 2 }, { x: to.x + to.w, y: to.y + to.h / 2 }];
  }
  return tc.y >= fc.y
    ? [{ x: from.x + from.w / 2, y: from.y + from.h }, { x: to.x + to.w / 2, y: to.y }]
    : [{ x: from.x + from.w / 2, y: from.y }, { x: to.x + to.w / 2, y: to.y + to.h }];
}

function edgeElements(edge, nodes) {
  const points = edgePoints(edge, nodes);
  const first = points[0];
  const last = points[points.length - 1];
  const color = edge.failure ? COLORS.failure : edge.color || COLORS.ink;
  const relative = points.map((point) => ({ x: point.x - first.x, y: point.y - first.y }));

  const arrow = baseElement({
    type: 'arrow',
    id: nextId('arrow'),
    x: first.x,
    y: first.y,
    width: last.x - first.x,
    height: last.y - first.y,
    strokeColor: color,
    backgroundColor: 'transparent',
    strokeWidth: 2,
    strokeStyle: edge.style === 'dashed' ? 'dashed' : 'solid',
    roundness: { type: 2 },
    seed: 500 + first.x + first.y,
    points: relative,
  });

  const elements = [arrow];

  if (edge.label) {
    const fontSize = 13;
    const width = edge.label.length * fontSize * 0.56;
    const height = fontSize * 1.3;
    const pos = edge.labelAt || { x: (first.x + last.x) / 2, y: (first.y + last.y) / 2 };
    elements.push(
      baseElement({
        type: 'rectangle',
        id: nextId('label-bg'),
        x: pos.x - width / 2 - 4,
        y: pos.y - height / 2 - 2,
        width: width + 8,
        height: height + 4,
        strokeColor: 'transparent',
        backgroundColor: '#ffffff',
        strokeWidth: 0,
        roundness: { type: 3, value: 3 },
        seed: 600 + pos.x,
      })
    );
    elements.push(
      baseElement({
        type: 'text',
        id: nextId('text'),
        x: pos.x - width / 2,
        y: pos.y - height / 2,
        width,
        height,
        strokeColor: COLORS.muted,
        backgroundColor: 'transparent',
        strokeWidth: 1,
        text: edge.label,
        fontSize,
        textAlign: 'center',
        verticalAlign: 'middle',
        containerId: null,
        originalText: edge.label,
        lineHeight: 1.3,
      })
    );
  }

  return elements;
}

function badgeElements(badge) {
  if (!badge || !badge.number) return [];
  const radius = badge.radius || 15;
  const cx = badge.x;
  const cy = badge.y;
  const ellipseId = nextId('badge');
  const textId = nextId('text');
  const ellipse = baseElement({
    type: 'ellipse',
    id: ellipseId,
    x: cx - radius,
    y: cy - radius,
    width: radius * 2,
    height: radius * 2,
    strokeColor: COLORS.ink,
    backgroundColor: COLORS.badge,
    strokeWidth: 2,
    roundness: null,
    seed: 700 + cx + cy,
    boundElements: [{ type: 'text', id: textId }],
  });
  const text = baseElement({
    type: 'text',
    id: textId,
    x: cx - radius,
    y: cy - 8,
    width: radius * 2,
    height: 16,
    strokeColor: COLORS.ink,
    backgroundColor: 'transparent',
    strokeWidth: 1,
    text: String(badge.number),
    fontSize: 15,
    textAlign: 'center',
    verticalAlign: 'middle',
    containerId: ellipseId,
    originalText: String(badge.number),
    lineHeight: 1.25,
  });
  return [ellipse, text];
}

function legendElements(legend) {
  if (!legend) return [];
  const elements = [
    baseElement({
      type: 'rectangle',
      id: nextId('legend'),
      x: legend.x,
      y: legend.y,
      width: legend.w,
      height: legend.h,
      strokeColor: COLORS.muted,
      backgroundColor: '#ffffff',
      strokeWidth: 1,
      roundness: { type: 3, value: 6 },
      seed: 800 + legend.x,
    }),
  ];

  let itemY = legend.y + 24;
  for (const item of legend.items) {
    if (item.swatch) {
      elements.push(
        baseElement({
          type: 'rectangle',
          id: nextId('swatch'),
          x: legend.x + 16,
          y: itemY - 8,
          width: 18,
          height: 14,
          strokeColor: item.swatch,
          backgroundColor: '#ffffff',
          strokeWidth: 2,
          roundness: { type: 3, value: 3 },
          seed: 900 + itemY,
        })
      );
    }
    if (item.line) {
      elements.push(
        baseElement({
          type: 'line',
          id: nextId('line'),
          x: legend.x + 16,
          y: itemY,
          width: 30,
          height: 0,
          strokeColor: item.line,
          backgroundColor: 'transparent',
          strokeWidth: 2,
          strokeStyle: item.dashed ? 'dashed' : 'solid',
          seed: 950 + itemY,
          points: [{ x: 0, y: 0 }, { x: 30, y: 0 }],
          lastCommittedPoint: null,
          startBinding: null,
          endBinding: null,
          startArrowhead: null,
          endArrowhead: null,
        })
      );
    }
    if (item.box) {
      elements.push(
        baseElement({
          type: 'rectangle',
          id: nextId('swatch'),
          x: legend.x + 16,
          y: itemY - 8,
          width: 18,
          height: 14,
          strokeColor: item.box,
          backgroundColor: '#ffffff',
          strokeWidth: 2,
          strokeStyle: item.dashed ? 'dashed' : 'solid',
          roundness: { type: 3, value: 3 },
          seed: 970 + itemY,
        })
      );
    }
    if (item.badge) {
      const radius = 11;
      const ellipseId = nextId('badge');
      const textId = nextId('text');
      elements.push(
        baseElement({
          type: 'ellipse',
          id: ellipseId,
          x: legend.x + 25 - radius,
          y: itemY - radius,
          width: radius * 2,
          height: radius * 2,
          strokeColor: COLORS.ink,
          backgroundColor: COLORS.badge,
          strokeWidth: 2,
          roundness: null,
          seed: 990 + itemY,
          boundElements: [{ type: 'text', id: textId }],
        })
      );
      elements.push(
        baseElement({
          type: 'text',
          id: textId,
          x: legend.x + 25 - radius,
          y: itemY - 8,
          width: radius * 2,
          height: 16,
          strokeColor: COLORS.ink,
          backgroundColor: 'transparent',
          strokeWidth: 1,
          text: String(item.badge),
          fontSize: 13,
          textAlign: 'center',
          verticalAlign: 'middle',
          containerId: ellipseId,
          originalText: String(item.badge),
          lineHeight: 1.25,
        })
      );
    }
    elements.push(
      baseElement({
        type: 'text',
        id: nextId('text'),
        x: legend.x + 58,
        y: itemY - 8,
        width: legend.w - 74,
        height: 20,
        strokeColor: COLORS.ink,
        backgroundColor: 'transparent',
        strokeWidth: 1,
        text: item.text,
        fontSize: 14,
        textAlign: 'left',
        verticalAlign: 'middle',
        containerId: null,
        originalText: item.text,
        lineHeight: 1.3,
      })
    );
    itemY += 26;
  }

  return elements;
}

function excalidrawDocument(diagram) {
  const nodes = diagram.nodes || [];
  const elements = [];

  for (const group of diagram.groups || []) {
    elements.push(...groupElements(group));
  }
  for (const node of nodes) {
    elements.push(...nodeElements(node));
  }
  for (const edge of diagram.edges || []) {
    elements.push(...edgeElements(edge, nodes));
    if (edge.badge) {
      elements.push(...badgeElements(edge.badge));
    }
  }
  elements.push(...legendElements(diagram.legend));

  if (diagram.title) {
    const width = diagram.title.text.length * 13;
    elements.push(
      baseElement({
        type: 'text',
        id: nextId('title'),
        x: diagram.title.center ? (diagram.width - width) / 2 : diagram.title.x,
        y: diagram.title.y,
        width,
        height: 34,
        strokeColor: COLORS.ink,
        backgroundColor: 'transparent',
        strokeWidth: 1,
        text: diagram.title.text,
        fontSize: 26,
        textAlign: diagram.title.center ? 'center' : 'left',
        verticalAlign: 'middle',
        containerId: null,
        originalText: diagram.title.text,
        lineHeight: 1.25,
      })
    );
  }

  if (diagram.subtitle) {
    const width = diagram.subtitle.text.length * 8;
    elements.push(
      baseElement({
        type: 'text',
        id: nextId('subtitle'),
        x: diagram.subtitle.center ? (diagram.width - width) / 2 : diagram.subtitle.x,
        y: diagram.subtitle.y,
        width,
        height: 24,
        strokeColor: COLORS.muted,
        backgroundColor: 'transparent',
        strokeWidth: 1,
        text: diagram.subtitle.text,
        fontSize: 16,
        textAlign: diagram.subtitle.center ? 'center' : 'left',
        verticalAlign: 'middle',
        containerId: null,
        originalText: diagram.subtitle.text,
        lineHeight: 1.25,
      })
    );
  }

  return {
    type: 'excalidraw',
    version: 2,
    source: 'https://excalidraw.com',
    elements,
    appState: { gridSize: null, viewBackgroundColor: '#ffffff' },
    files: {},
  };
}

function svgForDiagram(diagram) {
  const gen = rough.generator();
  const parts = [];
  const markerColors = new Map();

  function pathFor(drawable, fallbackStroke, fallbackFill, dash) {
    for (const pathData of gen.toPaths(drawable)) {
      const fill = pathData.fill && pathData.fill !== 'none' ? pathData.fill : fallbackFill || 'none';
      const stroke = pathData.stroke || fallbackStroke;
      parts.push(
        `<path d="${pathData.d}" fill="${fill}" stroke="${stroke}" stroke-width="${pathData.strokeWidth || 2}"${dash ? ' stroke-dasharray="9 7"' : ''}/>`
      );
    }
  }

  function text(x, y, value, size, fill, anchor, weight) {
    parts.push(
      `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}px" fill="${fill}"${anchor ? ` text-anchor="${anchor}"` : ''}${weight ? ` font-weight="${weight}"` : ''}>${escapeXml(value)}</text>`
    );
  }

  const nodes = diagram.nodes || [];

  for (const group of diagram.groups || []) {
    const drawable = gen.rectangle(group.x, group.y, group.w, group.h, {
      stroke: group.color,
      strokeWidth: 2,
      fill: group.fill || '#ffffff',
      fillStyle: 'solid',
      roughness: 1,
      seed: 300 + group.x,
    });
    pathFor(drawable, group.color, group.fill || '#ffffff', true);
    const fontSize = group.labelBold ? 20 : 18;
    text(
      group.labelAlign === 'right' ? group.x + group.w - 14 : group.x + 14,
      group.labelInside ? group.y + 24 : group.y - 8,
      group.label,
      fontSize,
      group.labelBold ? COLORS.ink : group.color,
      group.labelAlign === 'right' ? 'end' : undefined,
      group.labelBold ? 'bold' : undefined
    );
  }

  for (const node of nodes) {
    const drawable = gen.rectangle(node.x, node.y, node.w, node.h, {
      stroke: node.color,
      strokeWidth: 2,
      fill: node.fill || '#ffffff',
      fillStyle: 'solid',
      roughness: 1,
      seed: 1000 + node.x + node.y,
    });
    pathFor(drawable, node.color, node.fill || '#ffffff');

    const lines = node.lines || [node.label];
    const fontSize = node.fontSize || 15;
    const lineHeight = fontSize * 1.3;
    let y = node.y + node.h / 2 - ((lines.length - 1) * lineHeight) / 2 + fontSize * 0.35;
    for (const line of lines) {
      text(node.x + node.w / 2, y, line, fontSize, node.textColor || COLORS.ink, 'middle');
      y += lineHeight;
    }
  }

  for (const edge of diagram.edges || []) {
    const points = edgePoints(edge, nodes);
    const color = edge.failure ? COLORS.failure : edge.color || COLORS.ink;
    if (!markerColors.has(color)) {
      markerColors.set(color, `arrow-${markerColors.size + 1}`);
    }
    const markerId = markerColors.get(color);
    const dash = edge.style === 'dashed';

    const drawable = points.length > 2
      ? gen.linearPath(points.map((point) => [point.x, point.y]), {
          stroke: color,
          strokeWidth: 2,
          roughness: 1,
          seed: 500 + points[0].x + points[0].y,
        })
      : gen.line(points[0].x, points[0].y, points[points.length - 1].x, points[points.length - 1].y, {
          stroke: color,
          strokeWidth: 2,
          roughness: 1,
          seed: 500 + points[0].x + points[0].y,
        });

    for (const pathData of gen.toPaths(drawable)) {
      parts.push(
        `<path d="${pathData.d}" fill="none" stroke="${color}" stroke-width="2"${dash ? ' stroke-dasharray="9 7"' : ''} marker-end="url(#${markerId})"/>`
      );
    }

    if (edge.label) {
      const fontSize = 13;
      const width = edge.label.length * fontSize * 0.56;
      const pos = edge.labelAt || {
        x: (points[0].x + points[points.length - 1].x) / 2,
        y: (points[0].y + points[points.length - 1].y) / 2,
      };
      parts.push(
        `<rect x="${pos.x - width / 2 - 4}" y="${pos.y - 11}" width="${width + 8}" height="21" rx="3" fill="#ffffff"/>`
      );
      text(pos.x, pos.y + 5, edge.label, fontSize, COLORS.muted, 'middle');
    }

    if (edge.badge) {
      const radius = edge.badge.radius || 15;
      const cx = edge.badge.x;
      const cy = edge.badge.y;
      const badge = gen.ellipse(cx, cy, radius * 2, radius * 2, {
        stroke: COLORS.ink,
        strokeWidth: 2,
        fill: COLORS.badge,
        fillStyle: 'solid',
        roughness: 1,
        seed: 700 + cx + cy,
      });
      for (const pathData of gen.toPaths(badge)) {
        parts.push(
          `<path d="${pathData.d}" fill="${COLORS.badge}" stroke="${COLORS.ink}" stroke-width="2"/>`
        );
      }
      text(cx, cy + 5, String(edge.badge.number), 15, COLORS.ink, 'middle');
    }
  }

  if (diagram.legend) {
    const legend = diagram.legend;
    const drawable = gen.rectangle(legend.x, legend.y, legend.w, legend.h, {
      stroke: COLORS.muted,
      strokeWidth: 1,
      fill: '#ffffff',
      fillStyle: 'solid',
      roughness: 1,
      seed: 800 + legend.x,
    });
    pathFor(drawable, COLORS.muted, '#ffffff');

    let y = legend.y + 24;
    for (const item of legend.items) {
      if (item.swatch) {
        const swatch = gen.rectangle(legend.x + 16, y - 8, 18, 14, {
          stroke: item.swatch,
          strokeWidth: 2,
          fill: '#ffffff',
          fillStyle: 'solid',
          roughness: 1,
          seed: 900 + y,
        });
        for (const pathData of gen.toPaths(swatch)) {
          parts.push(
            `<path d="${pathData.d}" fill="#ffffff" stroke="${item.swatch}" stroke-width="2"/>`
          );
        }
      }
      if (item.line) {
        const line = gen.line(legend.x + 16, y, legend.x + 46, y, {
          stroke: item.line,
          strokeWidth: 2,
          roughness: 1,
          seed: 950 + y,
        });
        for (const pathData of gen.toPaths(line)) {
          parts.push(
            `<path d="${pathData.d}" fill="none" stroke="${item.line}" stroke-width="2"${item.dashed ? ' stroke-dasharray="8 6"' : ''}/>`
          );
        }
      }
      if (item.box) {
        const box = gen.rectangle(legend.x + 16, y - 8, 18, 14, {
          stroke: item.box,
          strokeWidth: 2,
          fill: '#ffffff',
          fillStyle: 'solid',
          roughness: 1,
          seed: 970 + y,
        });
        for (const pathData of gen.toPaths(box)) {
          parts.push(
            `<path d="${pathData.d}" fill="#ffffff" stroke="${item.box}" stroke-width="2"${item.dashed ? ' stroke-dasharray="6 4"' : ''}/>`
          );
        }
      }
      if (item.badge) {
        const radius = 11;
        const cx = legend.x + 25;
        const badge = gen.ellipse(cx, y, radius * 2, radius * 2, {
          stroke: COLORS.ink,
          strokeWidth: 2,
          fill: COLORS.badge,
          fillStyle: 'solid',
          roughness: 1,
          seed: 990 + y,
        });
        for (const pathData of gen.toPaths(badge)) {
          parts.push(
            `<path d="${pathData.d}" fill="${COLORS.badge}" stroke="${COLORS.ink}" stroke-width="2"/>`
          );
        }
        text(cx, y + 5, String(item.badge), 13, COLORS.ink, 'middle');
      }
      text(legend.x + 58, y + 5, item.text, 14, COLORS.ink);
      y += 26;
    }
  }

  if (diagram.title) {
    text(
      diagram.title.center ? diagram.width / 2 : diagram.title.x,
      diagram.title.y + 26,
      diagram.title.text,
      26,
      COLORS.ink,
      diagram.title.center ? 'middle' : undefined
    );
  }

  if (diagram.subtitle) {
    text(
      diagram.subtitle.center ? diagram.width / 2 : diagram.subtitle.x,
      diagram.subtitle.y + 18,
      diagram.subtitle.text,
      16,
      COLORS.muted,
      diagram.subtitle.center ? 'middle' : undefined
    );
  }

  const defs = [...markerColors.entries()]
    .map(
      ([color, id]) =>
        `<marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="${color}"/></marker>`
    )
    .join('');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${diagram.width}" height="${diagram.height}" viewBox="0 0 ${diagram.width} ${diagram.height}"><defs>${defs}</defs><rect width="${diagram.width}" height="${diagram.height}" fill="#ffffff"/>${parts.join('')}</svg>`;
}

async function exportDiagram(diagram) {
  idCounter = 0;
  const folder = path.join(OUT, diagram.name);
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(
    path.join(folder, `${diagram.name}.excalidraw`),
    JSON.stringify(excalidrawDocument(diagram), null, 2)
  );
  const svg = svgForDiagram(diagram);
  fs.writeFileSync(path.join(folder, `${diagram.name}.svg`), svg);
  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  fs.writeFileSync(path.join(folder, `${diagram.name}.png`), png);
  fs.writeFileSync(path.join(folder, 'README.md'), diagram.readme);
  console.log('wrote', folder);
}

module.exports = { exportDiagram, COLORS, FONT };

if (require.main === module) {
  const specPath = process.argv[2];
  if (!specPath) {
    console.error('Usage: node diagram-engine.cjs <spec.cjs>');
    process.exit(1);
  }
  const specs = require(path.resolve(specPath));
  const list = Array.isArray(specs) ? specs : [specs];
  (async () => {
    for (const spec of list) {
      await exportDiagram(spec);
    }
  })();
}

