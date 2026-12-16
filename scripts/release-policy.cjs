const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { version } = require('../package.json');
const root = path.resolve(__dirname, '..');

function buildPaths(internal, portable = false) {
  if (internal && portable) throw new Error('便携版与内部安装器不得共用输出目录。');
  const base = internal || portable
    ? path.join(root, 'out', portable ? 'windows-portable' : 'windows-internal', version)
    : root;
  const releaseRoot = path.join(base, 'desktop-release');
  return {
    stageRoot: path.join(base, 'desktop-stage'),
    releaseRoot,
    appDirectory: path.join(releaseRoot, 'FloatingLifeCards-win32-x64'),
    outputDirectory: path.join(base, 'windows-installer'),
    setupName: internal ? '浮生牌局-' + version + '-内部验收-未签名-Setup.exe' : '浮生牌局-Setup.exe',
  };
}

function releasePolicy({ internal, portable, dirty, tag, version: targetVersion, thumbprint }) {
  if (portable && internal) throw new Error('发布试玩包不能使用内部构建标记。');
  if (internal) return { channel: 'internal' };
  if (dirty) throw new Error('发布制品只能从无未提交改动的 Git 工作树构建。');
  const expected = 'v' + targetVersion;
  const candidate = tag.startsWith(expected) && /^-rc\.\d+$/.test(tag.slice(expected.length));
  if (portable) {
    if (!candidate) throw new Error('免安装试玩包要求匹配版本的 -rc.N 预发布标签。');
    return { channel: 'portable-preview' };
  }
  if (tag !== expected && !candidate) {
    throw new Error('当前标签与包版本不匹配，需要 ' + expected + ' 或对应的 -rc.N。');
  }
  if (!/^[0-9a-f]{40}$/i.test(thumbprint || '')) throw new Error('请用 FLC_WINDOWS_CERT_SHA1 指定签名证书指纹。');
  return {
    channel: 'release',
    signWithParams: '/sha1 ' + thumbprint + ' /fd SHA256 /tr https://timestamp.digicert.com /td SHA256',
  };
}

function git(...args) {
  return execFileSync('git', ['-c', 'safe.directory=' + root.replaceAll('\\', '/'), ...args], {
    cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true,
  }).trim();
}

function sha256(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').toUpperCase();
}

function sourceInfo(internal, portable = false) {
  const dirty = Boolean(git('status', '--porcelain', '--untracked-files=all'));
  const tag = git('tag', '--points-at', 'HEAD', '--list', 'v' + version, 'v' + version + '-rc.*').split('\n')[0];
  const thumbprint = process.env.FLC_WINDOWS_CERT_SHA1?.trim().toUpperCase();
  const policy = releasePolicy({ internal, portable, version, dirty, tag, thumbprint });
  if (policy.channel === 'release') {
    // 仅使用 Windows 证书存储区。构建脚本和日志不接受证书口令。
    execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
      "$cert = Get-ChildItem -LiteralPath Cert:\\CurrentUser\\My -CodeSigningCert | Where-Object { $_.Thumbprint -eq $env:FLC_WINDOWS_CERT_SHA1 -and $_.HasPrivateKey -and $_.NotAfter -gt (Get-Date) -and $_.NotBefore -le (Get-Date) }; if (!$cert) { throw 'Signing certificate unavailable or expired' }",
    ], { windowsHide: true, env: { ...process.env, FLC_WINDOWS_CERT_SHA1: thumbprint } });
  }
  const digest = crypto.createHash('sha256');
  const files = git('ls-files', '-z', '--cached', '--others', '--exclude-standard').split('\0').filter(Boolean).sort();
  for (const file of files) {
    digest.update(file + '\0' + (fs.existsSync(path.join(root, file)) ? sha256(path.join(root, file)) : 'DELETED') + '\n');
  }
  return { ...policy, commit: git('rev-parse', 'HEAD'), tag, dirty, treeHash: digest.digest('hex').toUpperCase() };
}

function verifySignature(file) {
  execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
    "$s = Get-AuthenticodeSignature -LiteralPath $env:FLC_VERIFY_FILE; if ($s.Status -ne 'Valid' -or $s.SignerCertificate.Thumbprint -ne $env:FLC_WINDOWS_CERT_SHA1 -or !$s.TimeStamperCertificate) { throw 'Untrusted, unexpected or untimestamped Windows signature' }",
  ], { windowsHide: true, env: { ...process.env, FLC_VERIFY_FILE: file, FLC_WINDOWS_CERT_SHA1: process.env.FLC_WINDOWS_CERT_SHA1?.trim() } });
}

function verifyElectronZip(file, checksums) {
  const expected = checksums[path.basename(file)];
  if (!expected || sha256(file) !== expected.toUpperCase()) {
    throw new Error('Electron 缓存文件未通过 SHA-256 校验，请重新获取对应版本。');
  }
}

module.exports = { buildPaths, releasePolicy, sourceInfo, sha256, verifySignature, verifyElectronZip };
