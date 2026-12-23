const { app, BrowserWindow } = require('electron');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
// Let Electron render above the default 60 FPS compositor limit when the display supports it.
app.commandLine.appendSwitch('disable-frame-rate-limit');
app.commandLine.appendSwitch('disable-gpu-vsync');

const mime = {
  '.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8',
  '.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg',
  '.mp4':'video/mp4','.webp':'image/webp','.svg':'image/svg+xml','.bin':'application/octet-stream'
};
let server;
function startServer(root) {
  return new Promise((resolve, reject) => {
    server = http.createServer((req, res) => {
      let pathname;
      try { pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname); }
      catch { res.writeHead(400); return res.end('Bad request'); }
      const target = path.resolve(root, '.' + pathname);
      if (!target.startsWith(root + path.sep) && target !== path.join(root, 'index.html')) {
        res.writeHead(403); return res.end('Forbidden');
      }
      fs.stat(target, (err, st) => {
        if (err || !st.isFile()) { res.writeHead(404); return res.end('Not found'); }
        res.writeHead(200, {'Content-Type': mime[path.extname(target).toLowerCase()] || 'application/octet-stream',
          'Access-Control-Allow-Origin':'*','Cache-Control':'no-store'});
        fs.createReadStream(target).pipe(res);
      });
    });
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server.address().port));
  });
}
async function createWindow() {
  const root = app.isPackaged ? app.getAppPath() : path.resolve(__dirname, '..');
  const port = await startServer(root);
  const win = new BrowserWindow({
    width: 1366, height: 768, minWidth: 960, minHeight: 600,
    backgroundColor: '#05090d', autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  win.loadURL('http://127.0.0.1:' + port + '/index.html?desktop=1');
  win.on('closed', () => { if (server) server.close(); });
}
app.whenReady().then(createWindow);
app.on('window-all-closed', () => { if (server) server.close(); if (process.platform !== 'darwin') app.quit(); });
