import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';

function notices() {
  const read = (file: string) => readFileSync(file, 'utf8').replaceAll('\r\n', '\n').trimEnd();
  const lock = JSON.parse(read('package-lock.json'));
  const packages = Object.keys(lock.packages).filter((dir) => dir && !lock.packages[dir].dev);
  packages.push('node_modules/electron-winstaller');
  const entries = packages.map((dir) => {
    const { name, version } = JSON.parse(read(dir + '/package.json'));
    if (version !== lock.packages[dir].version) throw new Error('请按锁文件安装依赖 ' + name);
    const license = read(dir + (name === 'tslib' ? '/LICENSE.txt' : '/LICENSE'));
    if (!license.includes('Copyright')) throw new Error('第三方声明不完整 ' + name);
    return name + ' ' + version + '\n\n' + license;
  });
  entries.push('Squirrel.Windows 2.0.1\nhttps://github.com/Squirrel/Squirrel.Windows/blob/2.0.1/COPYING\n\n' +
    read('licenses/Squirrel.Windows-2.0.1.txt'));
  return '《浮生牌局》第三方软件声明\n各平台按实际交付组件适用。Windows 安装目录另附 Electron 的 LICENSE 和 LICENSES.chromium.html。\n\n' +
    entries.join('\n\n----------------------------------------\n\n') + '\n';
}

const thirdPartyNotices = notices();

export default defineConfig({
  base: './',
  define: { FLC_THIRD_PARTY_NOTICES: JSON.stringify(thirdPartyNotices) },
  plugins: [react(), {
    name: 'distribution-notices',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'THIRD-PARTY-NOTICES.txt', source: thirdPartyNotices });
      this.emitFile({ type: 'asset', fileName: 'PRIVACY.md', source: readFileSync('PRIVACY.md', 'utf8') });
      this.emitFile({
        type: 'asset', fileName: 'PUBLIC_TEST.md',
        source: readFileSync('docs/PUBLIC_TEST.md', 'utf8').split('## 同一版本的验收顺序')[0]!
          .replace('../PRIVACY.md', './PRIVACY.md').replace('与[端点接入](./LLM_JUDGE.md)', ''),
      });
    },
  }],
  server: {
    watch: {
      // Windows 打包会写入被占用的运行时 DLL；生成目录不参与前端热更新。
      ignored: ['**/out/**', '**/test-results/**', '**/playwright-report/**',
        '**/desktop-stage/**', '**/desktop-release/**', '**/windows-installer/**'],
    },
  },
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    pool: 'threads',
    maxWorkers: 1,
    fileParallelism: false,
  },
});
