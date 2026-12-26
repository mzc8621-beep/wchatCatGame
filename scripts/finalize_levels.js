const fs = require('fs');
const path = require('path');
const LEVELS = require('../data/levels');
const { solveLevel, catDistances } = require('../core/level-solve');

function clone(level) {
  return JSON.parse(JSON.stringify(level));
}

function pair(item) {
  return `[${item[0]}, ${item[1]}]`;
}

function formatLevel(level) {
  const lines = ['  {'];
  const keys = Object.keys(level);
  keys.forEach((name, index) => {
    const value = level[name];
    const comma = index === keys.length - 1 ? '' : ',';
    if (name === 'walls' || name === 'exits') {
      lines.push(`    ${name}: [${value.map(pair).join(', ')}]${comma}`);
    } else if (name === 'cats') {
      const cats = value.map((cat) => `{ type: '${cat.type}', pos: ${pair(cat.pos)} }`).join(', ');
      lines.push(`    cats: [${cats}]${comma}`);
    } else if (name === 'fish') {
      lines.push(`    fish: ${pair(value)}${comma}`);
    } else if (name === 'elevators') {
      const text = value.map((pairItem) => `[${pair(pairItem[0])}, ${pair(pairItem[1])}]`).join(', ');
      lines.push(`    elevators: [${text}]${comma}`);
    } else if (name === 'movers' || name === 'items') {
      lines.push(`    ${name}: ${JSON.stringify(value)}${comma}`);
    } else if (typeof value === 'string') {
      lines.push(`    ${name}: ${JSON.stringify(value)}${comma}`);
    } else {
      lines.push(`    ${name}: ${JSON.stringify(value)}${comma}`);
    }
  });
  lines.push('  }');
  return lines.join('\n');
}

function boost(level) {
  const next = clone(level);
  let result = solveLevel(next);
  let guard = 0;
  const cap = Math.max(next.obstacles || 6, (next.cats || []).length * 3 + 4);
  while (result.status === 'won' && result.leftover < 2 && next.obstacles < cap && guard < 4) {
    next.obstacles += 1;
    result = solveLevel(next);
    guard += 1;
  }
  if (result.status === 'won') {
    next.star3 = Math.max(2, result.leftover || 2);
    next.star2 = Math.max(1, next.star3 - 1);
  }
  return { level: next, result };
}

const boosted = LEVELS.map((level) => {
  const out = boost(level);
  const minD = Math.min(...catDistances(out.level).map((item) => item.dist));
  console.log(`L${level.id} ${out.result.status} left=${out.result.leftover} obs=${out.level.obstacles} minD=${minD}`);
  return out.level;
});

const chapter1 = boosted.filter((level) => !level.chapter);
const chapter2 = boosted.filter((level) => level.chapter === 2);
const failed = boosted.filter((level) => solveLevel(level).status !== 'won').map((level) => level.id);
console.log('failed', failed);

fs.writeFileSync(
  path.join(__dirname, '..', 'data', 'levels.js'),
  `const LEVELS = [\n${chapter1.map(formatLevel).join(',\n')}\n];\n\nconst CHAPTER2 = require('./chapter2');\n\nmodule.exports = LEVELS.concat(CHAPTER2);\n`
);
fs.writeFileSync(
  path.join(__dirname, '..', 'data', 'chapter2.js'),
  `const CHAPTER2 = [\n${chapter2.map(formatLevel).join(',\n')}\n];\n\nmodule.exports = CHAPTER2;\n`
);
