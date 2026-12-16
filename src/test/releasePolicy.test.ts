import { createRequire } from 'node:module';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import pkg from '../../package.json';

const require = createRequire(path.resolve('package.json'));
const { buildPaths, releasePolicy, sha256, verifyElectronZip } = require('./scripts/release-policy.cjs');
const valid = { version: pkg.version, tag: 'v' + pkg.version, dirty: false, thumbprint: 'AB'.repeat(20) };

describe('制品渠道与来源检查', () => {
  it('公开版拒绝未提交、错误版本及无效的签名身份', () => {
    for (const change of [{ dirty: true }, { tag: '' }, { tag: 'v1.0.0' }, { thumbprint: '' }, { thumbprint: 'bad' }]) {
      expect(() => releasePolicy({ ...valid, ...change })).toThrow();
    }
    expect(releasePolicy(valid).signWithParams).toContain('/fd SHA256');
    expect(releasePolicy({ ...valid, tag: valid.tag + '-rc.1' }).signWithParams).toContain('/td SHA256');
  });

  it('免安装试玩包仅接受干净的同版本 RC 标签，不能替代安装器签名', () => {
    const rc = { ...valid, tag: valid.tag + '-rc.1', thumbprint: '', portable: true };
    expect(releasePolicy(rc).channel).toBe('portable-preview');
    expect(() => releasePolicy({ ...rc, portable: false })).toThrow(/签名/);
    for (const change of [{ dirty: true }, { tag: valid.tag }, { tag: 'v1.0.0-rc.1' }, { internal: true }]) {
      expect(() => releasePolicy({ ...rc, ...change })).toThrow();
    }
    const preview = buildPaths(false, true);
    expect(preview.appDirectory).not.toBe(buildPaths(false).appDirectory);
    expect(preview.appDirectory).not.toBe(buildPaths(true).appDirectory);
  });

  it('缓存必须同时命中 Electron 的文件名和校验值', () => {
    const file = path.resolve('package.json');
    expect(() => verifyElectronZip(file, {})).toThrow(/SHA-256/);
    expect(() => verifyElectronZip(file, { 'package.json': '0'.repeat(64) })).toThrow(/SHA-256/);
    expect(() => verifyElectronZip(file, { 'package.json': sha256(file).toLowerCase() })).not.toThrow();
  });

  it('内部验收包不签名，不写入公开桌面或安装器目录', () => {
    const result = releasePolicy({ ...valid, dirty: true, internal: true });
    expect(result.signWithParams).toBeUndefined();
    expect(result.channel).toBe('internal');
    const internal = buildPaths(true);
    const release = buildPaths(false);
    expect(path.relative(process.cwd(), internal.outputDirectory).split(path.sep)[0]).toBe('out');
    expect(internal.appDirectory).not.toBe(release.appDirectory);
    expect(internal.outputDirectory).not.toBe(release.outputDirectory);
    expect(internal.setupName).not.toEqual(release.setupName);
  });
});
