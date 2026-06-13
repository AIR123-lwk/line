const fs = require('fs');
const path = require('path');
const root = process.cwd();
let html = fs.readFileSync(path.join(root, 'outputs', 'index.html'), 'utf8');
const replacements = [
  ['assets/festival-river-bg.png', 'image/png'],
  ['assets/tug-of-war-kids-detail.png', 'image/png']
];
for (const [rel, mime] of replacements) {
  const b64 = fs.readFileSync(path.join(root, 'outputs', rel)).toString('base64');
  html = html.split(rel).join(`data:${mime};base64,${b64}`);
}
fs.writeFileSync(path.join(root, 'outputs', 'github-index.html'), html, 'utf8');
console.log(JSON.stringify({ bytes: Buffer.byteLength(html), file: 'outputs/github-index.html' }));
