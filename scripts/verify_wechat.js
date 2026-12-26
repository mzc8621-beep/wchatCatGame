const fs = require('fs');
const path = require('path');
const assert = require('assert');
const sharp = require('sharp');
const root = path.resolve(__dirname, '..');
const output = path.join(root, 'dist', 'wechat');
const manifest = require('../dist/wechat-files.json');
const declared = new Set();

function collectPaths(value) {
  if (typeof value === 'string' && value.startsWith('assets/')) declared.add(value);
  else if (value && typeof value === 'object') Object.values(value).forEach(collectPaths);
}

function checkProject() {
  const listed = new Set(manifest);
  const project = JSON.parse(fs.readFileSync(path.join(output, 'project.config.json'), 'utf8'));
  const game = JSON.parse(fs.readFileSync(path.join(output, 'game.json'), 'utf8'));
  assert.strictEqual(project.compileType, 'game');
  assert(!project.miniprogramRoot || ['./', '.'].includes(project.miniprogramRoot));
  const roots = new Set();
  const names = new Set();
  const entries = ['game.js', game.openDataContext + '/index.js'];
  assert.strictEqual(game.workers, 'workers', 'Missing worker directory');
  entries.push(game.workers + '/index.js');
  for (const { name, root } of game.subpackages) {
    assert(name && !names.has(name), 'Duplicate or empty package name: ' + name);
    assert(/^assets\/[a-z0-9_-]+\/$/.test(root) && !roots.has(root), 'Invalid package root: ' + root);
    names.add(name);
    roots.add(root);
    entries.push(root + 'game.js');
  }
  for (const entry of entries) {
    assert(listed.has(entry) && fs.statSync(path.join(output, entry)).size > 0, 'Missing entry: ' + entry);
  }
  assert(!listed.has('project.private.config.json') && !listed.has('app.json'));
  assert.strictEqual(new Set(manifest.map(file => file.toLowerCase())).size, manifest.length,
    'File names collide on Windows');
  console.log('Game project:', project.libVersion, names.size, 'subpackages');
}

async function verify() {
  checkProject();
  let decoded = 0;
  for (const file of manifest) {
    const packed = path.join(output, file);
    const source = path.join(root, file);
    if (/\.(png|jpg)$/.test(file)) {
      const meta = await sharp(source).metadata();
      const image = await sharp(packed).raw().toBuffer({ resolveWithObject: true });
      assert.strictEqual(image.info.width, meta.width, file);
      assert.strictEqual(image.info.height, meta.height, file);
      decoded += 1;
    } else {
      assert(fs.readFileSync(source).equals(fs.readFileSync(packed)), file);
    }
    if (/^data\/.+\.js$/.test(file)) collectPaths(require(packed));
    if (/^(core|pages|data)\/.+\.js$/.test(file)) {
      const code = fs.readFileSync(packed, 'utf8');
      for (const match of code.matchAll(/['"](assets\/[^'"\n]+\.(?:mp3|png|jpg))['"]/g)) {
        declared.add(match[1]);
      }
    }
  }
  for (const file of declared) assert(fs.existsSync(path.join(output, file)), file);
  assert.strictEqual(require('../dist/wechat/data/levels').length, 90);
  console.log('Verified build:', manifest.length, 'files,', decoded, 'decoded images,', declared.size, 'asset paths');
}

verify().catch(error => { console.error(error); process.exitCode = 1; });
