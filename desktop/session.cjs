const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

// Keep only the current session and the most recent abnormal termination.
// A missing clean exit tells us nothing about what terminated the process.
function openSession(app) {
  const file = path.join(app.getPath('userData'), 'desktop-session.json');
  const now = () => new Date().toISOString();
  let previous = null;
  try {
    previous = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch { /* First run, or diagnostics are unavailable. */ }
  let interrupted = previous?.closed === false;
  const state = {
    version: app.getVersion(), started: now(), closed: false,
    lastProblem: interrupted ? { kind: 'unclean-exit', detected: now() } : previous?.lastProblem ?? null,
  };
  function persist() {
    try {
      fs.writeFileSync(file + '.tmp', JSON.stringify(state), { flush: true });
      fs.renameSync(file + '.tmp', file);
    } catch { /* Diagnostics must never block the game. */ }
  }
  function record(kind, details) {
    if (kind === 'renderer') interrupted = true;
    state.lastProblem = { kind, reason: details.reason, exitCode: details.exitCode, detected: now() };
    persist();
  }
  persist();
  app.on('child-process-gone', (_event, details) => {
    if (details.reason !== 'clean-exit') record(details.type, details);
  });
  app.on('quit', (_event, exitCode) => {
    state.closed = true;
    state.ended = now();
    state.exitCode = exitCode;
    persist();
  });
  return { interrupted: () => interrupted, record };
}

function attachRecovery(window, entry, session, dialog) {
  const contents = window.webContents;
  const url = pathToFileURL(entry).href;
  const fromGame = (event) => event.senderFrame === contents.mainFrame &&
    event.senderFrame?.url.split('#')[0] === url;
  contents.ipc.on('story:flush', (event) => {
    if (fromGame(event)) contents.session.flushStorageData();
  });
  contents.ipc.handle('story:interrupted', (event) => fromGame(event) && session.interrupted());
  contents.on('will-prevent-unload', (event) => {
    const choice = dialog.showMessageBoxSync(window, {
      type: 'warning', title: '还有进度未保存',
      message: '离开会丢失本页未保存的进度。建议先下载存档或重试保存。',
      buttons: ['留在游戏', '放弃未保存进度并离开'], defaultId: 0, cancelId: 0,
    });
    if (choice === 1) event.preventDefault();
  });
  let recovered = false;
  contents.on('render-process-gone', (_event, details) => {
    if (window.isDestroyed() || details.reason === 'clean-exit') return;
    session.record('renderer', details);
    // Recover to the title once. Repeated crashes must not create a reload loop.
    if (recovered && dialog.showMessageBoxSync(window, {
      type: 'error', title: '浮生牌局', message: '游戏画面再次中断。要重新打开标题页吗？',
      buttons: ['重新打开', '退出'], defaultId: 0, cancelId: 1,
    }) !== 0) {
      window.destroy();
      return;
    }
    recovered = true;
    void window.loadFile(entry);
  });
}

module.exports = { openSession, attachRecovery };
