import { app, BrowserWindow, ipcMain, dialog, shell, clipboard, nativeImage } from 'electron';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs/promises';
import Store from 'electron-store';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isDev = process.env.NODE_ENV === 'development';

// Données utilisateur :
//  • en dev    →  %APPDATA%\qualidoc-v2\qualidoc-data.json   (nom du package.json)
//  • en build  →  %APPDATA%\Qualidoc V2\qualidoc-data.json   (productName d'electron-builder)
const store = new Store({
  name: 'qualidoc-data',
  defaults: {
    documents: [],
    settings: {
      company: {
        name: 'EDF - DPNT - DTEAM - UNITEP',
        address: '300 Avenue du Prado - immeuble Prado 13800 MARSEILLE',
        phone: '',
        email: '',
        website: '',
        copyright: 'Copyright EDF - Ce document est la propriété d\'EDF. Toute communication, reproduction, publication, même partielle, est interdite sauf autorisation écrite.',
        legalLine: 'EDF-SA au capital de 1 505 133 838 euros - 552 081 317 R.C.S Paris',
        division: 'DIRECTION DU PARC NUCLEAIRE ET THERMIQUE - DIVISION THERMIQUE EXPERTISE APPUI INDUSTRIEL MULTI-METIERS',
        logo: null,
        logoSecondary: null,
      },
      users: [
        { id: 'u1', firstName: 'CH.', lastName: 'GROHENS', role: 'Rédacteur', entity: 'UNITEP' },
      ],
      products: [
        { id: 'p1', brand: 'Axis', model: 'P3265-LVE', category: 'Caméra IP dôme fixe extérieure', hwVersion: '1.0', firmwares: ['11.10.85'] },
        { id: 'p2', brand: 'Axis', model: 'Q6135-LE', category: 'Caméra IP PTZ extérieure', hwVersion: '1.0', firmwares: ['11.10.85'] },
        { id: 'p3', brand: 'Bosch', model: 'NBE-7702-AL', category: 'Caméra IP fixe Starlight', hwVersion: '1.0', firmwares: ['8.10.0026'] },
        { id: 'p4', brand: 'Bosch', model: 'NDP-7512-Z30', category: 'Caméra IP PTZ', hwVersion: '1.0', firmwares: ['8.10.0026'] },
        { id: 'p5', brand: 'Genetec / Sharp', model: 'SharpV (Gen 3)', category: 'Caméra LPR (lecture de plaque) — AutoVu', hwVersion: 'VG3', firmwares: ['13.7'] },
        { id: 'p6', brand: 'Genetec', model: 'AutoVu', category: 'Module reconnaissance de plaques (ALPR)', hwVersion: 'N/A', firmwares: ['5.11 SR3'] },
        { id: 'p7', brand: 'Genetec', model: 'Synergis Cloud Link', category: "Contrôleur d'accès", hwVersion: '1.0', firmwares: ['3.0'] },
        { id: 'p8', brand: 'Genetec', model: 'Security Center', category: 'Plateforme de supervision', hwVersion: 'N/A', firmwares: ['5.11 SR3'] },
      ],
      templates: [],
      export: {
        defaultPath: '',
        format: 'both',
        dpi: 150,
      },
    },
    snapshots: {},
  },
});

let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1480,
    height: 920,
    minWidth: 1200,
    minHeight: 720,
    backgroundColor: '#F4F6F8',
    title: 'Qualidoc V2 — UNITEP',
    icon: path.join(__dirname, '../../icone/favicon.ico'),
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
    autoHideMenuBar: true,
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    mainWindow.loadFile(path.join(__dirname, '../../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

async function preloadLogos() {
  const settings = store.get('settings') || {};
  const company = settings.company || {};
  const iconeDir = path.join(__dirname, '../../icone');
  const tryLoad = async (file) => {
    try {
      const buf = await fs.readFile(path.join(iconeDir, file));
      const ext = path.extname(file).slice(1).toLowerCase();
      const mime = ext === 'jpg' ? 'jpeg' : ext === 'svg' ? 'svg+xml' : ext;
      return `data:image/${mime};base64,${buf.toString('base64')}`;
    } catch { return null; }
  };
  let changed = false;
  if (!company.logo) {
    const edf = await tryLoad('LogoEDF-1.png');
    if (edf) { company.logo = edf; changed = true; }
  }
  if (!company.logoSecondary) {
    const uni = await tryLoad('logoUnitep.png');
    if (uni) { company.logoSecondary = uni; changed = true; }
  }
  if (changed) {
    store.set('settings', { ...settings, company });
  }
}

app.whenReady().then(async () => {
  await preloadLogos();
  // Force la création physique du fichier qualidoc-data.json au tout
  // premier démarrage (electron-store n'écrit qu'au premier set()).
  if (!store.get('__initializedAt')) {
    store.set('__initializedAt', new Date().toISOString());
  }
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

ipcMain.handle('store:get', (_e, key) => {
  return store.get(key);
});

ipcMain.handle('store:set', (_e, key, value) => {
  store.set(key, value);
  return true;
});

ipcMain.handle('store:delete', (_e, key) => {
  store.delete(key);
  return true;
});

ipcMain.handle('dialog:openImage', async () => {
  const res = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'] }],
  });
  if (res.canceled || res.filePaths.length === 0) return null;
  const filePath = res.filePaths[0];
  const buffer = await fs.readFile(filePath);
  const ext = path.extname(filePath).slice(1).toLowerCase();
  const mime = ext === 'jpg' ? 'jpeg' : ext;
  return `data:image/${mime};base64,${buffer.toString('base64')}`;
});

ipcMain.handle('dialog:saveFile', async (_e, { defaultPath, filters }) => {
  const res = await dialog.showSaveDialog(mainWindow, {
    defaultPath,
    filters,
  });
  if (res.canceled) return null;
  return res.filePath;
});

ipcMain.handle('dialog:openFile', async (_e, { filters } = {}) => {
  const res = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: filters || [{ name: 'Tous fichiers', extensions: ['*'] }],
  });
  if (res.canceled || res.filePaths.length === 0) return null;
  const filePath = res.filePaths[0];
  try {
    const content = await fs.readFile(filePath, 'utf-8');
    return { filePath, content };
  } catch (err) {
    return { filePath, error: err.message };
  }
});

ipcMain.handle('file:saveText', async (_e, { filePath, content }) => {
  try {
    await fs.writeFile(filePath, content, 'utf-8');
    return { success: true, filePath };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('clipboard:readImage', () => {
  const img = clipboard.readImage();
  if (img.isEmpty()) return null;
  return img.toDataURL();
});

ipcMain.handle('file:saveBuffer', async (_e, { filePath, buffer }) => {
  try {
    await fs.writeFile(filePath, Buffer.from(buffer));
    return { success: true, filePath };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('shell:openPath', async (_e, p) => {
  return shell.openPath(p);
});

ipcMain.handle('shell:showItemInFolder', (_e, p) => {
  shell.showItemInFolder(p);
});

ipcMain.handle('export:pdf', async (_e, { html, filePath, options = {} }) => {
  try {
    const puppeteer = (await import('puppeteer')).default;
    const browser = await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0' });
    await page.emulateMediaType('print');
    await page.pdf({
      path: filePath,
      format: 'A4',
      printBackground: true,
      margin: {
        top: options.marginTop || '28mm',
        bottom: options.marginBottom || '22mm',
        left: options.marginLeft || '20mm',
        right: options.marginRight || '20mm',
      },
      displayHeaderFooter: false,
      preferCSSPageSize: true,
    });
    await browser.close();
    return { success: true, filePath };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('image:optimize', async (_e, { dataUrl, maxWidth = 1600, quality = 85 }) => {
  try {
    const sharp = (await import('sharp')).default;
    const base64 = dataUrl.split(',')[1];
    const buffer = Buffer.from(base64, 'base64');
    const optimized = await sharp(buffer)
      .resize({ width: maxWidth, withoutEnlargement: true })
      .jpeg({ quality })
      .toBuffer();
    return `data:image/jpeg;base64,${optimized.toString('base64')}`;
  } catch (err) {
    return dataUrl;
  }
});

ipcMain.handle('app:getVersion', () => app.getVersion());
