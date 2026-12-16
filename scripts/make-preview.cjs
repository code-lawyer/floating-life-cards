const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { buildPaths, sha256, sourceInfo } = require('./release-policy.cjs');
const { createOfflineHtml } = require('./make-offline.cjs');
const { verifyApp } = require('./verify-windows.cjs');

const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');
const { appDirectory } = buildPaths(false, true);
const source = sourceInfo(false, true);
if (process.platform !== 'win32' || !process.env.npm_execpath) throw new Error('请从 Windows 使用 npm run release:preview。');
const version = source.tag.slice(1);
const prefix = 'FloatingLifeCards-' + version;
const env = { ...process.env, VITE_FLC_PREVIEW_VERSION: version };

function run(...args) {
  execFileSync(process.execPath, args, { cwd: root, env, windowsHide: true, stdio: 'inherit' });
}

// Create a new directory for each run. A failed build can never replace a previous download.
function zip(dir, file, extracted) {
  execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', [
    "$ErrorActionPreference='Stop'",
    'Add-Type -AssemblyName System.IO.Compression.FileSystem',
    '[IO.Compression.ZipFile]::CreateFromDirectory($env:FLC_FROM,$env:FLC_ZIP,[IO.Compression.CompressionLevel]::Optimal,$false,[Text.Encoding]::UTF8)',
    '[IO.Compression.ZipFile]::ExtractToDirectory($env:FLC_ZIP,$env:FLC_TO)',
  ].join(';')], {
    windowsHide: true, stdio: 'inherit', env: { ...env, FLC_FROM: dir, FLC_ZIP: file, FLC_TO: extracted },
  });
  const list = (base) => fs.readdirSync(base, { recursive: true })
    .filter((name) => fs.statSync(path.join(base, name)).isFile()).sort();
  const original = list(dir);
  if (JSON.stringify(original) !== JSON.stringify(list(extracted))) throw new Error('解压后的文件名不一致。');
  for (const name of original) {
    if (sha256(path.join(dir, name)) !== sha256(path.join(extracted, name))) throw new Error('解压比对失败 ' + name);
  }
}

run(process.env.npm_execpath, 'run', 'build');
run('scripts/package-windows.cjs', '--portable');
const output = path.join(root, 'out', 'preview');
fs.mkdirSync(output, { recursive: true });
const work = fs.mkdtempSync(path.join(output, source.tag + '-'));
const assets = path.join(work, 'assets');
fs.mkdirSync(assets);
const windows = path.join(assets, prefix + '-Windows-x64.zip');
const offline = path.join(assets, prefix + '-Offline.html');
const web = path.join(assets, prefix + '-Web.zip');
const extracted = path.join(work, 'windows');
const unpackedWeb = path.join(work, 'web');
const instructions = [
  '《浮生牌局》' + version + ' · Windows x64 免安装试玩版',
  '请先把整个 ZIP 解压到新文件夹，再双击“浮生牌局.exe”。无需管理员权限。',
  '这是未签名的测试程序。请先核对 GitHub 发布页的 SHA-256。如系统拦截，可用同版离线 HTML 试玩。',
  '进度独立保存在 %APPDATA%\\浮生牌局试玩版。删除解压目录不会清除进度。',
  '需要迁移时，从旧版导出 v9 存档，在“帮助与反馈”中选择文件，核对并确认导入。',
  '反馈请注明版本、画面与上一步操作。请勿公开存档、私人信息或密钥。',
  '详见 PUBLIC_TEST.md 和 PRIVACY.md。',
];
fs.writeFileSync(path.join(appDirectory, '试玩说明.txt'), '\uFEFF' + instructions.join('\r\n') + '\r\n');
zip(dist, web, unpackedWeb);
fs.writeFileSync(offline, createOfflineHtml(unpackedWeb));
run('scripts/smoke-offline.mjs', offline, version);
zip(appDirectory, windows, extracted);
const app = verifyApp(extracted, true);
env.FLC_TEST_EXE = path.join(extracted, '浮生牌局.exe');
run('node_modules/@playwright/test/cli.js', 'test', '--config=playwright.desktop.config.ts', '--output=' + path.join(work, 'tests'));

const final = sourceInfo(false, true);
if (source.commit !== final.commit || source.treeHash !== final.treeHash || source.tag !== final.tag) {
  throw new Error('打包期间源文件或标签发生变化，已停止交付。');
}
const payloads = [windows, offline, web];
const manifest = path.join(assets, 'RELEASE-MANIFEST.txt');
const lines = [
  'product=浮生牌局', 'version=' + version, 'distribution=portable-preview', 'signature=unsigned',
  'source_tag=' + source.tag, 'source_commit=' + source.commit, 'source_tree=clean',
  'source_files_sha256=' + source.treeHash, 'node=' + process.version,
  'electron=' + require('../node_modules/electron/package.json').version,
  'executable_sha256=' + app.exeHash, 'asar_sha256=' + app.appHash, 'web_files=' + app.files,
  ...payloads.map((file) => path.basename(file) + ' bytes=' + fs.statSync(file).size + ' sha256=' + sha256(file)),
];
fs.writeFileSync(manifest, lines.join('\n') + '\n');
fs.writeFileSync(path.join(assets, 'SHA256SUMS.txt'), [...payloads, manifest]
  .map((file) => sha256(file).toLowerCase() + '  ' + path.basename(file) + '\n').join(''));
console.log('下载测试制品已核验 ' + assets);
