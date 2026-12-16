const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

function createOfflineHtml(dist) {
  const read = (file) => fs.readFileSync(path.join(dist, file), 'utf8').replaceAll('\r\n', '\n');
  const image = (file) => 'data:image/webp;base64,' + fs.readFileSync(path.join(dist, file)).toString('base64');
  const template = read('index.html');
  const script = /<script type="module" crossorigin src="\.\/(assets\/[\w-]+\.js)"><\/script>/;
  const style = /<link rel="stylesheet" crossorigin href="\.\/(assets\/[\w-]+\.css)">/;
  const js = template.match(script)?.[1];
  const css = template.match(style)?.[1];
  if (!js || !css || !template.includes("script-src 'self'") || !template.includes('href="./app-icon.webp"') ||
      fs.readdirSync(path.join(dist, 'assets')).length !== 2) {
    throw new Error('网页构建入口已变化，请检查离线打包规则。');
  }
  const code = read(js);
  const styles = read(css);
  // Do not silently corrupt JavaScript strings, accept external chunks or relax the script policy.
  if (/<\/script|<!--|\bimport\s*\(/i.test(code) || /<\/style|url\(|@import/i.test(styles)) {
    throw new Error('网页包含无法安全内嵌的代码或样式。');
  }
  const hash = crypto.createHash('sha256').update(code).digest('base64');
  const art = {};
  for (const name of fs.readdirSync(path.join(dist, 'art')).sort()) {
    if (!/^[a-z0-9-]+\.webp$/.test(name)) throw new Error('未知插画文件 ' + name);
    art['./art/' + name] = image('art/' + name);
  }
  if (!art['./art/title-key-art-v1.webp']) throw new Error('缺少标题插画。');
  const html = template
    .replace("script-src 'self'", "script-src 'sha256-" + hash + "'")
    .replace('href="./app-icon.webp"', () => 'href="' + image('app-icon.webp') + '"')
    .replace(style, () => '<style>' + styles + '</style>')
    .replace(script, () => '<script id="embedded-art" type="application/json">' + JSON.stringify(art) +
      '</script>\n    <script type="module">' + code + '</script>');
  return html;
}

if (require.main === module) {
  const root = path.resolve(__dirname, '..');
  const output = path.join(root, 'out', 'offline', '浮生牌局.html');
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, createOfflineHtml(path.join(root, 'dist')));
  console.log(output);
}

module.exports = { createOfflineHtml };
