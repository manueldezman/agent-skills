const fs = require('fs');
const path = require('path');

const root = path.resolve(process.argv[2] || path.dirname(__dirname));
const folders = fs.readdirSync(root).filter((name) => {
  const full = path.join(root, name);
  return (
    fs.statSync(full).isDirectory() &&
    !name.startsWith('_') &&
    name !== 'reference images' &&
    !fs.existsSync(path.join(full, 'stick.js'))
  );
});

let failures = 0;

for (const folder of folders) {
  const file = path.join(root, folder, `${folder}.excalidraw`);
  if (!fs.existsSync(file)) {
    console.log(`MISSING ${file}`);
    failures += 1;
    continue;
  }
  const doc = JSON.parse(fs.readFileSync(file, 'utf8'));
  const problems = [];
  if (doc.type !== 'excalidraw') problems.push('type is not excalidraw');
  const ids = new Set();
  for (const element of doc.elements) {
    if (!element.id) problems.push(`element without id: ${element.type}`);
    if (ids.has(element.id)) problems.push(`duplicate id ${element.id}`);
    ids.add(element.id);
    for (const key of ['x', 'y', 'width', 'height']) {
      if (typeof element[key] !== 'number' || Number.isNaN(element[key])) {
        problems.push(`${element.type} ${element.id} has bad ${key}`);
      }
    }
    if (element.type === 'arrow' && !Array.isArray(element.points)) {
      problems.push(`arrow ${element.id} has no points`);
    }
    if (element.type === 'text' && typeof element.text !== 'string') {
      problems.push(`text ${element.id} has no text`);
    }
  }
  for (const element of doc.elements) {
    if (element.type === 'text' && element.containerId) {
      const container = doc.elements.find((candidate) => candidate.id === element.containerId);
      if (!container) {
        problems.push(`text ${element.id} points at missing container ${element.containerId}`);
      } else if (!(container.boundElements || []).some((bound) => bound.id === element.id)) {
        problems.push(`text ${element.id} is not listed in the boundElements of ${container.id}`);
      }
    }
  }
  const types = doc.elements.reduce((acc, element) => {
    acc[element.type] = (acc[element.type] || 0) + 1;
    return acc;
  }, {});
  console.log(`${folder}: ${problems.length ? 'FAIL' : 'ok'}  ${JSON.stringify(types)}`);
  for (const problem of problems) {
    console.log(`  ${problem}`);
    failures += 1;
  }
}

console.log(failures ? `\n${failures} problems` : '\nAll Excalidraw files valid');
process.exit(failures ? 1 : 0);
