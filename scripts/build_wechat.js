// Build an isolated upload directory. The source art stays untouched.
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'dist', 'wechat');
const excluded = new Set(['assets/home/start.png', 'assets/level/title.png']);
const sizes = {};
const files = [];
let original = 0;

function collect(file) {
  const src = path.join(root, file);
  if (fs.statSync(src).isDirectory()) {
    for (const child of fs.readdirSync(src)) collect(file + '/' + child);
  } else {
    if (file.startsWith('assets/')) original += fs.statSync(src).size;
    if (!excluded.has(file) && !file.startsWith('assets/cats/walk/')) files.push(file);
  }
}

async function pack(file) {
  const src = path.join(root, file);
  const dest = path.join(out, file);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  let bytes = fs.readFileSync(src);
  if (file.endsWith('.jpg')) {
    const packed = await sharp(bytes).jpeg({ quality: 87, mozjpeg: true }).toBuffer();
    if (packed.length < bytes.length) bytes = packed;
  }
  if (file.endsWith('.png')) {
    const packed = await sharp(bytes).png({ palette: true, colours: 256, effort: 5, dither: 0.65 }).toBuffer();
    if (packed.length < bytes.length) bytes = packed;
  }
  fs.writeFileSync(dest, bytes);
  const group = file.startsWith('assets/') ? file.split('/')[1] : 'main';
  sizes[group] = (sizes[group] || 0) + bytes.length;
}

async function build() {
  const config = require('../game.json');
  for (const name of ['core', 'data', 'utils', 'pages', 'workers', 'openDataContext', 'assets',
    'game.js', 'game.json', 'project.config.json']) collect(name);
  // Only prune obsolete generated files in the dedicated build directory.
  const previous = path.join(root, 'dist', 'wechat-files.json');
  if (fs.existsSync(previous)) {
    for (const name of JSON.parse(fs.readFileSync(previous, 'utf8'))) {
      const dest = path.resolve(out, name);
      if (dest.startsWith(out + path.sep) && !files.includes(name) && fs.existsSync(dest)) fs.unlinkSync(dest);
    }
  }
  for (let i = 0; i < files.length; i += 4) await Promise.all(files.slice(i, i + 4).map(pack));
  fs.writeFileSync(previous, JSON.stringify(files, null, 2));
  const packed = Object.keys(sizes).filter(k => k !== 'main').reduce((n, k) => n + sizes[k], 0);
  console.log(JSON.stringify({ original, packed, sizes }, null, 2));
  for (const bundle of config.subpackages) {
    if (!fs.existsSync(path.join(out, bundle.root, 'game.js'))) throw Error(bundle.root);
  }
  for (const [key, size] of Object.entries(sizes)) {
    if (size >= 4 * 1024 * 1024) throw Error(key + ' exceeds 4 MiB build target');
  }
}
build().catch(err => { console.error(err); process.exitCode = 1; });
