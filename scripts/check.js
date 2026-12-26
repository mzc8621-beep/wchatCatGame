const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const files = [];

function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    if (name === 'node_modules' || name === '.git') continue;
    const full = path.join(dir, name);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) {
      walk(full);
    } else if (full.endsWith('.js')) {
      files.push(full);
    }
  }
}

walk(root);

let failed = false;
for (const file of files) {
  try {
    new Function(fs.readFileSync(file, 'utf8'));
    console.log(`OK  ${path.relative(root, file)}`);
  } catch (error) {
    failed = true;
    console.error(`ERR ${path.relative(root, file)}`);
    console.error(error && error.message ? error.message : error);
  }
}

if (failed) {
  process.exit(1);
}
