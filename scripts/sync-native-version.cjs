const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const { version, buildNumber } = require(path.join(root, 'package.json'));
if (!/^\d+\.\d+\.\d+$/.test(version) || !Number.isSafeInteger(buildNumber) || buildNumber < 1 || buildNumber > 2100000000) {
  throw new Error('移动端需要三段数字的 version 和有效的正整数 buildNumber');
}
const targets = [
  {
    path: path.join(root, 'android', 'app', 'build.gradle'),
    pattern: /versionCode \d+/,
    replacement: `versionCode ${buildNumber}`,
  },
  {
    path: path.join(root, 'android', 'app', 'build.gradle'),
    pattern: /versionName "[^"]+"/,
    replacement: `versionName "${version}"`,
  },
  {
    path: path.join(root, 'ios', 'App', 'App.xcodeproj', 'project.pbxproj'),
    pattern: /CURRENT_PROJECT_VERSION = [^;]+;/g,
    replacement: `CURRENT_PROJECT_VERSION = ${buildNumber};`,
  },
  {
    path: path.join(root, 'ios', 'App', 'App.xcodeproj', 'project.pbxproj'),
    pattern: /MARKETING_VERSION = [^;]+;/g,
    replacement: `MARKETING_VERSION = ${version};`,
  },
];

for (const target of targets) {
  const source = fs.readFileSync(target.path, 'utf8');
  const updated = source.replace(target.pattern, target.replacement);
  if (updated === source && !source.includes(target.replacement)) {
    throw new Error(`无法在 ${target.path} 中同步版本 ${version}`);
  }
  if (source !== updated) fs.writeFileSync(target.path, updated);
}

process.stdout.write(`Native version synchronized to ${version} (${buildNumber}).\n`);
