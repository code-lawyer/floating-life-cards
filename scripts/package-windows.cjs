const { notices, desktop } = require('./verify-windows.cjs');
const { packager } = require('@electron/packager');
const fs = require('node:fs');
const path = require('node:path');
const { buildPaths, verifyElectronZip } = require('./release-policy.cjs');

const projectRoot = path.resolve(__dirname, '..');
const internal = process.argv.includes('--internal');
const portable = process.argv.includes('--portable');
const { stageRoot, releaseRoot, appDirectory } = buildPaths(internal, portable);
if (!stageRoot.startsWith(projectRoot + path.sep)) throw new Error('桌面暂存目录越出项目边界');

fs.rmSync(stageRoot, { recursive: true, force: true });
fs.mkdirSync(path.join(stageRoot, 'desktop'), { recursive: true });
fs.cpSync(path.join(projectRoot, 'dist'), path.join(stageRoot, 'dist'), { recursive: true });
for (const file of desktop) {
  fs.copyFileSync(path.join(projectRoot, file), path.join(stageRoot, file));
}
fs.writeFileSync(path.join(stageRoot, 'package.json'), JSON.stringify({
  name: 'floating-life-cards-desktop',
  // Electron's default userData directory follows productName. Keep downloads
  // separate from the installed game, even when the EXE is opened directly.
  productName: portable ? '浮生牌局试玩版' : '浮生牌局',
  version: require(path.join(projectRoot, 'package.json')).version,
  main: 'desktop/main.cjs',
}, null, 2));

const electronVersion = require(path.join(projectRoot, 'node_modules', 'electron', 'package.json')).version;
const electronZipName = `electron-v${electronVersion}-win32-x64.zip`;

function findElectronZipDir() {
  const explicit = process.env.ELECTRON_ZIP_DIR;
  if (explicit && fs.existsSync(path.join(explicit, electronZipName))) return explicit;
  const cacheRoot = process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, 'electron', 'Cache') : null;
  if (!cacheRoot || !fs.existsSync(cacheRoot)) return null;
  if (fs.existsSync(path.join(cacheRoot, electronZipName))) return cacheRoot;
  for (const entry of fs.readdirSync(cacheRoot, { withFileTypes: true })) {
    if (entry.isDirectory() && fs.existsSync(path.join(cacheRoot, entry.name, electronZipName))) {
      return path.join(cacheRoot, entry.name);
    }
  }
  return null;
}

async function packageWindows() {
  if (!releaseRoot.startsWith(projectRoot + path.sep)) throw new Error('桌面发布目录越出项目边界');
  fs.rmSync(releaseRoot, { recursive: true, force: true });
  const electronZipDir = findElectronZipDir();
  try {
    if (electronZipDir) {
      verifyElectronZip(path.join(electronZipDir, electronZipName),
        require(path.join(projectRoot, 'node_modules', 'electron', 'checksums.json')));
      process.stdout.write(`Electron ${electronVersion} 本地缓存 SHA-256 校验通过。\n`);
    }
    await packager({
      dir: stageRoot,
      name: 'FloatingLifeCards',
      executableName: '浮生牌局',
      platform: 'win32',
      arch: 'x64',
      electronVersion,
      ...(electronZipDir ? { electronZipDir } : {}),
      out: releaseRoot,
      overwrite: false,
      prune: false,
      asar: true,
      icon: path.join(projectRoot, 'assets', 'app-icon.ico'),
      appBundleId: 'com.fusheng.cards',
      win32metadata: {
        CompanyName: '浮生牌局制作组',
        FileDescription: '人生故事与选择卡牌游戏',
        ProductName: '浮生牌局',
        InternalName: 'FloatingLifeCards',
      },
    });
  } finally {
    fs.rmSync(stageRoot, { recursive: true, force: true });
  }
  for (const file of notices) {
    fs.copyFileSync(path.join(projectRoot, 'dist', file), path.join(appDirectory, file));
  }
  process.stdout.write(`Windows可执行目录：${appDirectory}\n`);
}

packageWindows().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
