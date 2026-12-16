const { app, BrowserWindow, dialog, shell } = require('electron');
const { openSession, attachRecovery } = require('./session.cjs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const isDevelopment = !app.isPackaged;
const feedbackUrl = 'https://github.com/code-lawyer/floating-life-cards/issues/new';
const entry = path.join(__dirname, '..', 'dist', 'index.html');

// Squirrel 会启动应用来处理安装、升级和卸载；这些进程不能进入游戏。
function handleSquirrelEvent() {
  if (process.platform !== 'win32') return false;
  const event = process.argv[1];
  if (event === '--squirrel-obsolete') {
    app.quit();
    return true;
  }
  const operation = event === '--squirrel-install' || event === '--squirrel-updated'
    ? '--createShortcut'
    : event === '--squirrel-uninstall' ? '--removeShortcut' : null;
  if (!operation) return false;

  const { spawn } = require('node:child_process');
  const updaterPath = path.resolve(path.dirname(process.execPath), '..', 'Update.exe');
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    clearTimeout(timeout);
    app.quit();
  };
  // 给安装器预留退出时间；助手缺失、报错或卡住时也不打开窗口。
  const timeout = setTimeout(finish, 10_000);
  try {
    const updater = spawn(updaterPath, [operation, path.basename(process.execPath)], {
      windowsHide: true,
      stdio: 'ignore',
    });
    updater.once('error', finish);
    updater.once('close', finish);
  } catch {
    finish();
  }
  return true;
}

function createMainWindow(session) {
  const window = new BrowserWindow({
    title: '浮生牌局',
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 640,
    backgroundColor: '#f7f8fc',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  const contents = window.webContents;
  attachRecovery(window, entry, session, dialog);
  contents.setWindowOpenHandler(({ url }) => {
    if (url === feedbackUrl) void shell.openExternal(feedbackUrl).catch(() => {});
    return { action: 'deny' };
  });
  // 保留原有 file 存储分区。只为本游戏主框架发出的本机裁判请求标示来源。
  contents.session.webRequest.onBeforeSendHeaders({ urls: ['http://localhost/*', 'http://127.0.0.1/*', 'http://[::1]/*'] }, (details, callback) => {
    if (details.webContentsId !== contents.id || details.frame !== contents.mainFrame ||
      details.frame.url.split('#')[0] !== pathToFileURL(entry).href ||
      details.method !== 'POST' || details.resourceType !== 'xhr' ||
      !/^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?\/judge$/.test(details.url)) {
      callback({});
      return;
    }
    const headers = Object.fromEntries(Object.entries(details.requestHeaders).filter(([key]) => key.toLowerCase() !== 'origin'));
    callback({ requestHeaders: { ...headers, Origin: 'app://floating-life-cards' } });
  });
  window.webContents.on('will-navigate', (event, url) => {
    if (url !== window.webContents.getURL()) event.preventDefault();
  });
  window.once('ready-to-show', () => window.show());
  window.loadFile(entry);

  if (isDevelopment && process.env.FUSHENG_DEVTOOLS === '1') {
    window.webContents.openDevTools({ mode: 'detach' });
  }
}

function runGame() {
  if (!app.requestSingleInstanceLock()) {
    app.quit();
    return;
  }
  app.on('second-instance', () => {
    const window = BrowserWindow.getAllWindows()[0];
    if (!window) return;
    if (window.isMinimized()) window.restore();
    window.show();
    window.focus();
  });
  app.whenReady().then(() => {
    app.setAppUserModelId('com.fusheng.cards');
    const session = openSession(app);
    createMainWindow(session);
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createMainWindow(session);
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}

if (!handleSquirrelEvent()) runGame();
