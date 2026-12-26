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

async function verify() {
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
