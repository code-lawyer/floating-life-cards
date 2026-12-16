const asar = require('@electron/asar');
const fs = require('node:fs');
const path = require('node:path');
const { version } = require('../package.json');
const { sha256 } = require('./release-policy.cjs');

const root = path.resolve(__dirname, '..');
const notices = ['THIRD-PARTY-NOTICES.txt', 'PRIVACY.md', 'PUBLIC_TEST.md'];
const desktop = ['desktop/main.cjs', 'desktop/preload.cjs', 'desktop/session.cjs'];
const executable = '浮生牌局.exe';

function verifyApp(directory, portable = false) {
  const archive = path.join(directory, 'resources', 'app.asar');
  const read = (file) => asar.extractFile(archive, path.normalize(file));
  const meta = JSON.parse(read('package.json').toString());
  if (meta.version !== version || meta.main !== desktop[0] ||
      meta.productName !== (portable ? '浮生牌局试玩版' : '浮生牌局')) {
    throw new Error('应用版本、入口或存档目录标识不一致。');
  }
  const files = fs.readdirSync(path.join(root, 'dist'), { recursive: true })
    .map((file) => path.join('dist', file)).filter((file) => fs.statSync(path.join(root, file)).isFile());
  const expected = new Set(['package.json', ...files, ...desktop].map((file) => path.normalize(file)));
  for (const entry of asar.listPackage(archive)) {
    const file = entry.slice(1);
    if (!expected.has(file) && !asar.statFile(archive, file).files) throw new Error('意外的应用文件 ' + file);
  }
  for (const file of [...files, ...desktop]) {
    if (!read(file).equals(fs.readFileSync(path.join(root, file)))) throw new Error('应用与本次构建不一致 ' + file);
  }
  for (const file of notices) {
    if (sha256(path.join(directory, file)) !== sha256(path.join(root, 'dist', file))) throw new Error('外置声明不同步 ' + file);
  }
  return { appHash: sha256(archive), exeHash: sha256(path.join(directory, executable)), files: files.length };
}

module.exports = { verifyApp, desktop, executable, notices };
