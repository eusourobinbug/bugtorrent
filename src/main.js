// BugTorrent — processo principal (Electron)
import { app, BrowserWindow, ipcMain, dialog, shell, Tray, Menu, nativeImage, Notification, clipboard } from 'electron'
import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { Engine } from './engine.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ICON = path.join(__dirname, '..', 'assets', 'icon.png')
const DARK = { color: '#07090f', symbolColor: '#eaf0fa', height: 44 }
const LIGHT = { color: '#eef1f7', symbolColor: '#0a0e18', height: 44 }

let win = null
let tray = null
let engine = null
let quitting = false
const pendingOpen = []

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', (_e, argv) => {
    collectOpen(argv)
    showWindow()
  })
  collectOpen(process.argv)
  app.whenReady().then(boot)
}

function collectOpen (argv) {
  for (const a of argv.slice(1)) {
    if (/^magnet:/i.test(a) || (/\.torrent$/i.test(a) && fs.existsSync(a))) pendingOpen.push(a)
  }
  flushOpen()
}

function flushOpen () {
  if (!win || win.webContents.isLoading()) return
  while (pendingOpen.length) win.webContents.send('open-source', pendingOpen.shift())
}

function boot () {
  Menu.setApplicationMenu(null)
  engine = new Engine(app.getPath('userData'), app.getPath('downloads'))
  engine.on('update', snap => win && !win.isDestroyed() && win.webContents.send('update', snap))
  engine.on('toast', msg => win && !win.isDestroyed() && win.webContents.send('toast', msg))
  engine.on('done', name => {
    if (engine.settings.notify && Notification.isSupported()) {
      new Notification({ title: 'Download concluído', body: name, icon: ICON }).show()
    }
  })
  createWindow()
  createTray()
  registerIpc()
}

function createWindow () {
  win = new BrowserWindow({
    width: 1320,
    height: 820,
    minWidth: 980,
    minHeight: 620,
    backgroundColor: engine.settings.theme === 'light' ? '#eef1f7' : '#07090f',
    icon: ICON,
    title: 'BugTorrent',
    titleBarStyle: 'hidden',
    titleBarOverlay: engine.settings.theme === 'light' ? LIGHT : DARK,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false
    }
  })
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'))
  win.once('ready-to-show', () => win.show())
  win.webContents.on('did-finish-load', flushOpen)
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//.test(url)) shell.openExternal(url)
    return { action: 'deny' }
  })
  win.webContents.on('will-navigate', e => e.preventDefault())
  win.on('close', e => {
    if (!quitting && engine.settings.closeToTray) {
      e.preventDefault()
      win.hide()
    }
  })
}

function showWindow () {
  if (!win) return
  if (win.isMinimized()) win.restore()
  win.show()
  win.focus()
}

function createTray () {
  const img = nativeImage.createFromPath(ICON).resize({ width: 16, height: 16 })
  tray = new Tray(img)
  tray.setToolTip('BugTorrent')
  tray.on('click', showWindow)
  const build = () => Menu.buildFromTemplate([
    { label: 'Abrir BugTorrent', click: showWindow },
    { type: 'separator' },
    { label: 'Velocidade alternativa', type: 'checkbox', checked: engine.settings.altEnabled, click: (i) => { engine.updateSettings({ altEnabled: i.checked }); sendSettings() } },
    { label: 'Iniciar todos', click: () => engine.action(engine.records.map(r => r.infoHash), 'start') },
    { label: 'Parar todos', click: () => engine.action(engine.records.map(r => r.infoHash), 'stop') },
    { type: 'separator' },
    { label: 'Sair', click: quit }
  ])
  tray.setContextMenu(build())
  tray.on('right-click', () => tray.setContextMenu(build()))
}

function sendSettings () { win && win.webContents.send('settings', engine.settings) }

async function quit () {
  quitting = true
  if (tray) tray.destroy()
  await engine.shutdown()
  app.exit(0)
}

app.on('before-quit', e => {
  if (!quitting) { e.preventDefault(); quit() }
})
app.on('window-all-closed', () => {})

function registerIpc () {
  const h = (ch, fn) => ipcMain.handle(ch, async (_e, ...a) => {
    try { return { ok: true, data: await fn(...a) } } catch (err) { return { ok: false, error: err.message || String(err) } }
  })
  h('settings:get', () => engine.settings)
  h('settings:set', patch => {
    const s = engine.updateSettings(patch)
    if (patch.theme) win.setTitleBarOverlay(patch.theme === 'light' ? LIGHT : DARK)
    return s
  })
  h('snapshot', () => engine.snapshot())
  h('inspect', src => engine.inspect(src))
  h('add', (src, opts) => engine.add(src, opts))
  h('action', (ids, act, arg) => engine.action(ids, act, arg))
  h('remove', (ids, del) => engine.remove(ids, del))
  h('details', id => engine.fullDetails(id))
  h('skip', (id, idx, skipped) => engine.setSkipped(id, idx, skipped))
  h('pick:torrents', async () => {
    const r = await dialog.showOpenDialog(win, { title: 'Abrir torrent', properties: ['openFile', 'multiSelections'], filters: [{ name: 'Torrent', extensions: ['torrent'] }] })
    return r.canceled ? [] : r.filePaths
  })
  h('pick:folder', async (def) => {
    const r = await dialog.showOpenDialog(win, { title: 'Escolher pasta', defaultPath: def || undefined, properties: ['openDirectory', 'createDirectory'] })
    return r.canceled ? null : r.filePaths[0]
  })
  h('pick:source', async (kind) => {
    const r = await dialog.showOpenDialog(win, { title: kind === 'folder' ? 'Pasta para o torrent' : 'Arquivo para o torrent', properties: [kind === 'folder' ? 'openDirectory' : 'openFile'] })
    return r.canceled ? null : r.filePaths[0]
  })
  h('create', async (opts) => {
    const res = await engine.createTorrent(opts.input, opts)
    const base = path.basename(opts.input)
    const save = await dialog.showSaveDialog(win, { title: 'Salvar torrent', defaultPath: base + '.torrent', filters: [{ name: 'Torrent', extensions: ['torrent'] }] })
    if (save.canceled) return null
    fs.writeFileSync(save.filePath, res.buf)
    if (opts.seed) {
      try { await engine.add(save.filePath, { path: path.dirname(opts.input) }) } catch {}
    }
    return { file: save.filePath, magnet: res.magnet }
  })
  h('stream', (id, idx) => engine.stream(id, idx))
  h('open:path', p => shell.openPath(p))
  h('open:folder', p => shell.showItemInFolder(p))
  h('copy', text => clipboard.writeText(text))
  h('magnet:associate', () => {
    const ok = process.defaultApp
      ? app.setAsDefaultProtocolClient('magnet', process.execPath, [path.resolve(process.argv[1])])
      : app.setAsDefaultProtocolClient('magnet')
    return ok
  })
  h('magnet:isDefault', () => app.isDefaultProtocolClient('magnet'))
  h('app:version', () => app.getVersion())
}
