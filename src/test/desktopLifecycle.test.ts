import { EventEmitter } from 'node:events';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import vm from 'node:vm';
import { afterEach, describe, expect, it, vi } from 'vitest';

const source = readFileSync(path.resolve('desktop/main.cjs'), 'utf8');

async function launch(flag?: string, spawnError = false, alreadyRunning = false) {
  const updater = new EventEmitter();
  const spawn = vi.fn(() => {
    if (spawnError) throw new Error('Update.exe unavailable');
    return updater;
  });
  const quit = vi.fn();
  const loadFile = vi.fn();
  const createWindow = vi.fn();
  const onBeforeSendHeaders = vi.fn();
  const mainFrame = { url: pathToFileURL(path.resolve('dist/index.html')).href };
  const setWindowOpenHandler = vi.fn();
  const openExternal = vi.fn().mockResolvedValue(undefined);
  class BrowserWindow {
    constructor() { createWindow(); }
    webContents = { id: 1, mainFrame, session: { webRequest: { onBeforeSendHeaders } }, setWindowOpenHandler, on: vi.fn() };
    once = vi.fn();
    loadFile = loadFile;
  }
  const requestSingleInstanceLock = vi.fn(() => !alreadyRunning);
  const app = { isPackaged: true, requestSingleInstanceLock, whenReady: () => Promise.resolve(), setAppUserModelId: vi.fn(), on: vi.fn(), quit };
  const execPath = path.join(path.resolve('out'), 'app-1.5.0', '浮生牌局.exe');
  vm.runInNewContext(source, {
    require: (id: string) => {
      if (id === 'electron') return { app, BrowserWindow, shell: { openExternal } };
      if (id === './session.cjs') return { openSession: vi.fn(), attachRecovery: vi.fn() };
      if (id === 'node:url') return { pathToFileURL };
      if (id === 'node:path') return path;
      if (id === 'node:child_process') return { spawn };
      throw new Error(`Unexpected module: ${id}`);
    },
    __dirname: path.resolve('desktop'),
    process: { platform: 'win32', argv: [execPath, ...(flag ? [flag] : [])], execPath, env: {} },
    setTimeout, clearTimeout, URL,
  });
  await Promise.resolve();
  return { updater, spawn, quit, loadFile, createWindow, execPath, requestSingleInstanceLock, onBeforeSendHeaders, mainFrame, setWindowOpenHandler, openExternal };
}

afterEach(() => vi.useRealTimers());

describe('Windows 安装生命周期', () => {
  it('仅为游戏主框架发往本地中转的请求标示桌面来源', async () => {
    const { onBeforeSendHeaders, mainFrame } = await launch();
    const intercept = onBeforeSendHeaders.mock.calls[0]!.at(-1);
    const request = { url: 'http://127.0.0.1:8787/judge', method: 'POST', resourceType: 'xhr', webContentsId: 1, frame: mainFrame, requestHeaders: { 'Content-Type': 'application/json' } };
    const callback = vi.fn();
    intercept(request, callback);
    expect(callback).toHaveBeenCalledWith({ requestHeaders: { ...request.requestHeaders, Origin: 'app://floating-life-cards' } });
    for (const change of [{ method: 'GET' }, { frame: { ...mainFrame } }, { webContentsId: 2 }, { url: 'http://localhost:8787/other' }, { url: 'https://other.example/judge' }]) {
      intercept({ ...request, ...change }, callback);
      expect(callback).toHaveBeenLastCalledWith({});
    }
  });

  it('只在外部浏览器打开固定的公开反馈页', async () => {
    const { setWindowOpenHandler, openExternal } = await launch();
    const open = setWindowOpenHandler.mock.calls[0]![0];
    const feedback = 'https://github.com/code-lawyer/floating-life-cards/issues/new';
    for (const url of [feedback + '?body=private', 'https://other.example', 'file:///local', feedback]) {
      expect(open({ url })).toEqual({ action: 'deny' });
    }
    expect(openExternal).toHaveBeenCalledOnce();
    expect(openExternal).toHaveBeenCalledWith(feedback);
  });

  it('重复启动不再打开第二个写入者，安装助手无需争用存档锁', async () => {
    const second = await launch(undefined, false, true);
    expect(second.createWindow).not.toHaveBeenCalled();
    expect(second.quit).toHaveBeenCalledOnce();
    const helper = await launch('--squirrel-install', false, true);
    helper.updater.emit('close');
    expect(helper.requestSingleInstanceLock).not.toHaveBeenCalled();
    expect(helper.spawn).toHaveBeenCalledOnce();
  });

  it.each([
    ['--squirrel-install', '--createShortcut'],
    ['--squirrel-updated', '--createShortcut'],
    ['--squirrel-uninstall', '--removeShortcut'],
  ])('%s 只处理快捷方式，等待完成后退出，不创建游戏窗口', async (flag, operation) => {
    vi.useFakeTimers();
    const result = await launch(flag);
    expect(result.spawn).toHaveBeenCalledWith(
      path.resolve(path.dirname(result.execPath), '..', 'Update.exe'),
      [operation, '浮生牌局.exe'],
      expect.objectContaining({ windowsHide: true, stdio: 'ignore' }),
    );
    expect(result.createWindow).not.toHaveBeenCalled();
    expect(result.quit).not.toHaveBeenCalled();
    result.updater.emit('close', 0);
    expect(result.quit).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('旧版本退场时直接退出', async () => {
    const result = await launch('--squirrel-obsolete');
    expect(result.quit).toHaveBeenCalledOnce();
    expect(result.spawn).not.toHaveBeenCalled();
    expect(result.createWindow).not.toHaveBeenCalled();
  });

  it.each(['throw', 'error', 'timeout'])('更新助手发生 %s 时仍退出安装事件进程', async (failure) => {
    vi.useFakeTimers();
    const result = await launch('--squirrel-install', failure === 'throw');
    if (failure === 'error') result.updater.emit('error', new Error('spawn failed'));
    if (failure === 'timeout') await vi.advanceTimersByTimeAsync(10_000);
    expect(result.quit).toHaveBeenCalledOnce();
    expect(result.createWindow).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each([undefined, '--squirrel-firstrun'])('普通启动与安装后的首次启动正常打开游戏：%s', async (flag) => {
    const result = await launch(flag);
    expect(result.createWindow).toHaveBeenCalledOnce();
    expect(result.loadFile).toHaveBeenCalledWith(path.resolve('dist/index.html'));
    expect(result.spawn).not.toHaveBeenCalled();
    expect(result.quit).not.toHaveBeenCalled();
  });
});
