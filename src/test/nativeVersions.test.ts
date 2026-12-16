import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import pkg from '../../package.json';

describe('移动版本与本地数据', () => {
  it('Android 与 iOS 的展示版本、构建号和原生依赖和候选一致', () => {
    const android = readFileSync('android/app/build.gradle', 'utf8');
    const ios = readFileSync('ios/App/App.xcodeproj/project.pbxproj', 'utf8');
    const swift = readFileSync('ios/App/CapApp-SPM/Package.swift', 'utf8');
    const { version } = JSON.parse(readFileSync('node_modules/@capacitor/ios/package.json', 'utf8'));
    expect(android).toContain('versionName "' + pkg.version + '"');
    expect(android).toMatch(new RegExp('versionCode ' + pkg.buildNumber + '\\b'));
    expect(ios.match(/MARKETING_VERSION = [^;]+;/g)).toEqual(Array(2).fill('MARKETING_VERSION = ' + pkg.version + ';'));
    expect(ios.match(/CURRENT_PROJECT_VERSION = [^;]+;/g)).toEqual(Array(2).fill('CURRENT_PROJECT_VERSION = ' + pkg.buildNumber + ';'));
    expect(swift).toContain('exact: "' + version + '"');
  });

  it('为 Android 旧系统和新系统显式配置备份边界', () => {
    const manifest = readFileSync('android/app/src/main/AndroidManifest.xml', 'utf8');
    expect(manifest).toContain('android:allowBackup="false"');
    expect(manifest).toContain('android:fullBackupContent="false"');
    expect(manifest).toContain('android:dataExtractionRules="@xml/data_extraction_rules"');
    expect(manifest.indexOf('<uses-permission')).toBeLessThan(manifest.indexOf('<application'));
  });

  it('自适应图标支持单色主题，旧设备不把方形图标声明成圆形', () => {
    const manifest = readFileSync('android/app/src/main/AndroidManifest.xml', 'utf8');
    expect(manifest).not.toContain('android:roundIcon="@mipmap/ic_launcher"');
    const icon = readFileSync('android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml', 'utf8');
    expect(icon).toContain('<monochrome android:drawable="@drawable/ic_launcher_monochrome"');
    expect(readFileSync('android/app/src/main/res/drawable/ic_launcher_monochrome.xml', 'utf8')).toContain('<vector');
  });
});
