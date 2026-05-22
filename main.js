const { app, BrowserWindow, Tray, Menu, Notification, ipcMain, nativeImage, screen } = require('electron');
const path = require('path');

let win = null;
let tray = null;
let isQuitting = false;

function createTrayIcon() {
  const size = 16;
  const buf = Buffer.alloc(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const x = i % size;
    const y = Math.floor(i / size);
    const cx = 7.5, cy = 7.5;
    const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
    if (dist <= 7) {
      buf[i * 4] = 231;
      buf[i * 4 + 1] = 76;
      buf[i * 4 + 2] = 60;
      buf[i * 4 + 3] = 255;
    }
  }
  return nativeImage.createFromBuffer(buf, { width: size, height: size });
}

function createWindow() {
  const { width: screenW } = screen.getPrimaryDisplay().workAreaSize;
  win = new BrowserWindow({
    width: 380,
    height: 540,
    x: Math.round((screenW - 380) / 2),
    y: 80,
    resizable: false,
    frame: false,
    backgroundColor: '#d2e9bd',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  win.loadFile('renderer/index.html');

  win.on('close', (e) => {
    if (!isQuitting && tray) {
      e.preventDefault();
      win.hide();
    }
  });
}

function createTray() {
  tray = new Tray(createTrayIcon());
  tray.setToolTip('番茄时钟');

  const menu = Menu.buildFromTemplate([
    { label: '显示', click: () => { win.show(); win.focus(); } },
    { type: 'separator' },
    { label: '退出', click: () => { isQuitting = true; app.quit(); } }
  ]);
  tray.setContextMenu(menu);

  tray.on('click', () => {
    if (win.isVisible()) { win.hide(); }
    else { win.show(); win.focus(); }
  });
}

ipcMain.on('send-notification', (_, { title, body }) => {
  if (Notification.isSupported()) {
    new Notification({ title, body, icon: createTrayIcon() }).show();
  }
});

ipcMain.on('update-tray', (_, text) => {
  if (tray) tray.setToolTip(text);
});

ipcMain.on('set-always-on-top', (_, flag) => {
  if (win) win.setAlwaysOnTop(flag);
});

ipcMain.on('window-minimize', () => {
  if (win) win.minimize();
});

ipcMain.on('window-close', () => {
  isQuitting = true;
  app.quit();
});

app.whenReady().then(() => {
  createWindow();
  createTray();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', () => { isQuitting = true; });
app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
