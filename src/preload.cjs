const { contextBridge, ipcRenderer, webUtils } = require('electron')

const call = async (ch, ...a) => {
  const r = await ipcRenderer.invoke(ch, ...a)
  if (!r.ok) throw new Error(r.error)
  return r.data
}

contextBridge.exposeInMainWorld('bt', {
  call,
  on: (ch, fn) => {
    if (!['update', 'toast', 'settings', 'open-source'].includes(ch)) return
    ipcRenderer.on(ch, (_e, data) => fn(data))
  },
  pathForFile: (file) => webUtils.getPathForFile(file)
})
