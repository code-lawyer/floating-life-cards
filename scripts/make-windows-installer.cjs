const { createWindowsInstaller } = require('electron-winstaller');
const { verifyApp, executable, notices } = require('./verify-windows.cjs');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { version } = require('../package.json');
const { buildPaths, sha256, sourceInfo, verifySignature } = require('./release-policy.cjs');

const projectRoot = path.resolve(__dirname, '..');
const internal = process.argv.includes('--internal');
const { appDirectory, outputDirectory, setupName } = buildPaths(internal);
const extras = ['LICENSES.chromium.html', ...notices];

function unpack(file, dir) {
  const sevenZip = path.join(projectRoot, 'node_modules', 'electron-winstaller', 'vendor', '7z.exe');
  execFileSync(sevenZip, ['x', '-y', '-o' + dir, file], { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
}

function verifyPayload(app, setup, work) {
  const embedded = path.join(work, 'embedded');
  unpack(setup, embedded);
  const name = 'floating-life-cards-desktop-' + version + '-full.nupkg';
  const nupkg = path.join(embedded, name);
  if (sha256(nupkg) !== sha256(path.join(path.dirname(setup), name))) throw new Error('内嵌更新包不一致');
  unpack(nupkg, path.join(work, 'payload'));
  const payload = path.join(work, 'payload', 'lib', 'net45');
  const unpackedExe = path.join(payload, executable);
  for (const file of ['LICENSE', ...extras, 'resources/app.asar', ...(internal ? [executable] : [])]) {
    const source = path.join(app, file);
    if (!fs.statSync(source).size || sha256(path.join(payload, file)) !== sha256(source)) {
      throw new Error('安装包文件不一致 ' + file);
    }
  }
  const details = verifyApp(payload);
  if (!internal) {
    verifySignature(setup);
    verifySignature(unpackedExe);
    verifySignature(path.join(embedded, 'Update.exe'));
  }
  // 运行安装器真正包含的程序，并使用一次性用户数据目录。
  execFileSync(process.execPath, [
    path.join(projectRoot, 'node_modules', '@playwright', 'test', 'cli.js'),
    'test', '--config=playwright.desktop.config.ts',
  ], { cwd: projectRoot, stdio: 'inherit', windowsHide: true, env: { ...process.env, FLC_TEST_EXE: unpackedExe } });
  return { ...details, nupkgHash: sha256(nupkg) };
}

async function makeInstaller() {
  const source = sourceInfo(internal);
  if (process.argv.includes('--check')) return;
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'flc-installer-'));
  const staged = path.join(work, 'output');
  try {
    await createWindowsInstaller({
      appDirectory, outputDirectory: staged, setupExe: setupName,
      authors: '浮生牌局制作组', exe: executable,
      description: '人生故事与选择卡牌游戏',
      setupIcon: path.join(projectRoot, 'assets', 'app-icon.ico'),
      additionalFiles: extras.map((src) => ({ src, target: 'lib\\net45\\' + src })),
      signWithParams: source.signWithParams,
      noMsi: true,
    });
    const setup = path.join(staged, setupName);
    const payload = verifyPayload(appDirectory, setup, work);
    const final = sourceInfo(internal);
    if (source.commit !== final.commit || source.treeHash !== final.treeHash || source.tag !== final.tag) {
      throw new Error('打包期间源文件或标签发生变化，已停止交付。');
    }
    const manifest = [
      'product=浮生牌局',
      'version=' + version,
      'distribution=' + source.channel,
      'signature=' + (internal ? 'unsigned' : 'verified-timestamped'),
      'source_tag=' + (source.tag || 'none'),
      'source_commit=' + source.commit,
      'source_tree=' + (source.dirty ? 'modified' : 'clean'),
      'source_files_sha256=' + source.treeHash,
      'artifact=' + setupName,
      'artifact_bytes=' + fs.statSync(setup).size,
      'sha256=' + sha256(setup),
      'nupkg_sha256=' + payload.nupkgHash,
      'executable_sha256=' + payload.exeHash,
      'asar_sha256=' + payload.appHash,
      'verified_dist_files=' + payload.files,
      '',
    ].join('\n');
    fs.writeFileSync(path.join(staged, 'RELEASE-MANIFEST.txt'), manifest, 'utf8');
    fs.mkdirSync(outputDirectory, { recursive: true });
    fs.cpSync(staged, outputDirectory, { recursive: true });
    if (sha256(setup) !== sha256(path.join(outputDirectory, setupName))) throw new Error('交付复制校验失败');
    process.stdout.write(manifest + '输出目录 ' + outputDirectory + '\n');
  } finally {
    const resolved = fs.realpathSync(work);
    if (path.dirname(resolved) === fs.realpathSync(os.tmpdir()) && path.basename(resolved).startsWith('flc-installer-')) {
      fs.rmSync(resolved, { recursive: true, force: true, maxRetries: 4 });
    }
  }
}

makeInstaller().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
