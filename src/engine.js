// BugTorrent — motor de torrents (WebTorrent) com fila, limites, agendador e persistência.
import WebTorrent from 'webtorrent'
import parseTorrent, { toMagnetURI } from 'parse-torrent'
import fs from 'node:fs'
import path from 'node:path'
import { EventEmitter } from 'node:events'

const CLIENTS = {
  UT: 'µTorrent', UM: 'µTorrent Mac', qB: 'qBittorrent', TR: 'Transmission', DE: 'Deluge',
  lt: 'libtorrent', LT: 'libtorrent', WW: 'WebTorrent', WD: 'WebTorrent Desktop', BT: 'BitTorrent',
  AZ: 'Vuze', BI: 'BiglyBT', TX: 'Tixati', FD: 'Free Download Manager', BC: 'BitComet', KT: 'KTorrent'
}

function peerClient (wire) {
  try {
    const v = wire.peerExtendedHandshake && wire.peerExtendedHandshake.v
    if (v) return typeof v === 'string' ? v : new TextDecoder().decode(v)
    const id = Buffer.from(wire.peerId || '', 'hex').toString('latin1')
    if (id[0] === '-' && id[7] === '-') {
      const name = CLIENTS[id.slice(1, 3)] || id.slice(1, 3)
      return `${name} ${id.slice(3, 7).replace(/^0+/, '').split('').join('.')}`
    }
  } catch {}
  return '—'
}

export const DEFAULTS = {
  downloadPath: '',
  moveCompletedTo: '',
  port: 0,
  maxConns: 80,
  downLimit: 0, // KB/s, 0 = sem limite
  upLimit: 0,
  altDown: 200,
  altUp: 30,
  altEnabled: false,
  schedEnabled: false,
  schedFrom: '08:00',
  schedTo: '18:00',
  schedDays: [1, 2, 3, 4, 5],
  maxActive: 5,
  seedRatio: 0, // 0 = semear para sempre
  dht: true,
  lsd: true,
  pex: true,
  upnp: true,
  notify: true,
  closeToTray: true,
  showAddDialog: true,
  startOnAdd: true,
  theme: 'dark'
}

export class Engine extends EventEmitter {
  constructor (dataDir, defaultDownloads) {
    super()
    this.dataDir = dataDir
    this.torrentDir = path.join(dataDir, 'torrents')
    fs.mkdirSync(this.torrentDir, { recursive: true })
    this.settingsFile = path.join(dataDir, 'settings.json')
    this.stateFile = path.join(dataDir, 'torrents.json')
    this.settings = { ...DEFAULTS, ...readJSON(this.settingsFile, {}) }
    if (!this.settings.downloadPath) this.settings.downloadPath = path.join(defaultDownloads, 'BugTorrent')
    if (!this.settings.port) this.settings.port = 20000 + Math.floor(Math.random() * 40000)
    this.records = readJSON(this.stateFile, [])
    for (const r of this.records) { r.error = null; r.forced = false }
    this.live = new Map() // infoHash -> torrent
    this.lastAlt = null
    this.saveSettings()
    this.createClient()
    this.timer = setInterval(() => this.tick(), 1000)
    this.saveTimer = setInterval(() => this.saveState(), 30000)
    this.schedule()
  }

  // ---------- cliente ----------
  createClient () {
    const s = this.settings
    this.client = new WebTorrent({
      maxConns: s.maxConns,
      dht: s.dht,
      lsd: s.lsd,
      utPex: s.pex,
      natUpnp: s.upnp,
      natPmp: s.upnp,
      utp: false,
      torrentPort: s.port,
      dhtPort: s.port
    })
    this.client.on('error', err => this.emit('toast', 'Erro no motor: ' + (err.message || err)))
    // servidor local (só 127.0.0.1) para assistir enquanto baixa
    this.serverPort = 0
    try {
      this.server = this.client.createServer({ hostname: '127.0.0.1' })
      this.server.listen(0, '127.0.0.1', () => { this.serverPort = this.server.address().port })
    } catch (err) { this.emit('toast', 'Player indisponível: ' + err.message) }
    this.lastAlt = null
    this.applyLimits()
  }

  async restartClient () {
    const running = [...this.live.keys()]
    for (const h of running) this.stopLive(h)
    await new Promise(resolve => this.client.destroy(() => resolve()))
    this.createClient()
    this.schedule()
  }

  altActive () {
    const s = this.settings
    if (s.altEnabled) return true
    if (!s.schedEnabled) return false
    const now = new Date()
    if (!s.schedDays.includes(now.getDay())) return false
    const m = now.getHours() * 60 + now.getMinutes()
    const toMin = t => { const [h, mm] = String(t).split(':').map(Number); return (h || 0) * 60 + (mm || 0) }
    const a = toMin(s.schedFrom); const b = toMin(s.schedTo)
    return a <= b ? (m >= a && m < b) : (m >= a || m < b)
  }

  applyLimits () {
    const alt = this.altActive()
    if (alt === this.lastAlt && !this._forceLimits) return
    this._forceLimits = false
    this.lastAlt = alt
    const s = this.settings
    const d = alt ? s.altDown : s.downLimit
    const u = alt ? s.altUp : s.upLimit
    try {
      this.client.throttleDownload(d > 0 ? d * 1024 : -1)
      this.client.throttleUpload(u > 0 ? u * 1024 : -1)
    } catch {}
  }

  // ---------- persistência ----------
  saveSettings () { writeJSON(this.settingsFile, this.settings) }

  saveState () {
    const out = this.records.map(r => {
      const t = this.live.get(r.infoHash)
      const { error, forced, ...rest } = r
      return { ...rest, upBase: r.upBase + (t ? t.uploaded : 0), downBase: r.downBase + (t ? t.downloaded : 0) }
    })
    writeJSON(this.stateFile, out)
  }

  torrentPath (h) { return path.join(this.torrentDir, h + '.torrent') }
  rec (h) { return this.records.find(r => r.infoHash === h) }

  // ---------- adicionar ----------
  async loadSource (source) {
    if (/^magnet:/i.test(source)) return { magnet: source, buf: null }
    if (/^https?:\/\//i.test(source)) {
      // URL de .torrent colada pelo usuário: só HTTPS público, com limite de
      // tamanho e tempo. Nada de endereços locais/privados (evita usar o
      // BugTorrent para sondar a rede de casa) e nada de baixar outra coisa.
      let u
      try { u = new URL(source.trim()) } catch { throw new Error('URL inválida.') }
      if (u.protocol !== 'https:') throw new Error('Por segurança, a URL do .torrent precisa ser HTTPS. Baixe o arquivo no navegador e abra ele aqui, se precisar.')
      const host = u.hostname.toLowerCase()
      const privado = host === 'localhost' || host.endsWith('.local') || host === '::1' ||
        /^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(host) ||
        /^172\.(1[6-9]|2\d|3[01])\./.test(host) || /^\[?f[cd]/i.test(host) || /^\[?fe80/i.test(host)
      if (privado) throw new Error('URL de rede local não é aceita. Abra o arquivo .torrent direto do computador.')
      const res = await fetch(u, { redirect: 'follow', signal: AbortSignal.timeout(20000) })
      if (!res.ok) throw new Error('Não consegui baixar o .torrent (HTTP ' + res.status + ')')
      if (new URL(res.url).protocol !== 'https:') throw new Error('A URL redirecionou para fora do HTTPS. Baixe o .torrent no navegador e abra o arquivo aqui.')
      const MAX = 10 * 1024 * 1024 // .torrent legítimo é bem menor que isso
      if (Number(res.headers.get('content-length') || 0) > MAX) throw new Error('Arquivo .torrent grande demais (limite de 10 MB).')
      const buf = Buffer.from(await res.arrayBuffer())
      if (buf.length > MAX) throw new Error('Arquivo .torrent grande demais (limite de 10 MB).')
      return { buf }
    }
    if (/^[a-f0-9]{40}$/i.test(source.trim())) return { magnet: 'magnet:?xt=urn:btih:' + source.trim() }
    return { buf: fs.readFileSync(source) }
  }

  async inspect (source) {
    const { magnet, buf } = await this.loadSource(source)
    const p = await parseTorrent(buf || magnet)
    return {
      infoHash: p.infoHash,
      name: p.name || p.infoHash,
      length: p.length || 0,
      files: p.files ? p.files.map(f => ({ path: f.path, length: f.length })) : null,
      exists: !!this.rec(p.infoHash)
    }
  }

  async add (source, opts = {}) {
    const { magnet, buf } = await this.loadSource(source)
    const p = await parseTorrent(buf || magnet)
    const existing = this.rec(p.infoHash)
    if (existing) {
      // magnet/torrent repetido: só acrescenta trackers novos
      const tr = (p.announce || []).filter(u => !existing.extraTrackers.includes(u))
      existing.extraTrackers.push(...tr)
      this.saveState()
      throw new Error('Esse torrent já está na lista' + (tr.length ? ' (trackers novos adicionados)' : ''))
    }
    if (buf) fs.writeFileSync(this.torrentPath(p.infoHash), buf)
    const rec = {
      infoHash: p.infoHash,
      name: p.name || p.infoHash,
      length: p.length || 0,
      magnet: magnet || toMagnetURI(p),
      hasFile: !!buf,
      path: opts.path || this.settings.downloadPath,
      status: opts.start === false ? 'stopped' : 'started',
      label: opts.label || '',
      skipped: opts.skipped || [],
      sequential: !!opts.sequential,
      extraTrackers: [],
      addedAt: Date.now(),
      completedAt: null,
      upBase: 0,
      downBase: 0,
      order: this.records.reduce((m, r) => Math.max(m, r.order), 0) + 1,
      error: null,
      forced: false
    }
    fs.mkdirSync(rec.path, { recursive: true })
    this.records.push(rec)
    this.saveState()
    this.schedule()
    this.emit('toast', 'Adicionado: ' + rec.name)
    return rec.infoHash
  }

  // ---------- vida do torrent ----------
  startLive (rec) {
    if (this.live.has(rec.infoHash)) return
    const id = rec.hasFile && fs.existsSync(this.torrentPath(rec.infoHash))
      ? fs.readFileSync(this.torrentPath(rec.infoHash))
      : rec.magnet
    rec.error = null
    let t
    try {
      t = this.client.add(id, {
        path: rec.path,
        announce: rec.extraTrackers,
        strategy: rec.sequential ? 'sequential' : 'rarest'
      })
    } catch (err) { rec.error = err.message; return }
    this.live.set(rec.infoHash, t)
    t.on('metadata', () => {
      rec.name = t.name
      rec.length = t.length
      if (!rec.hasFile && t.torrentFile) {
        try { fs.writeFileSync(this.torrentPath(rec.infoHash), t.torrentFile); rec.hasFile = true } catch {}
      }
      this.saveState()
    })
    t.on('ready', () => this.applySelection(rec, t))
    t.on('done', () => this.onDone(rec, t))
    t.on('error', err => { rec.error = err.message || String(err); this.live.delete(rec.infoHash) })
  }

  stopLive (h) {
    const t = this.live.get(h)
    if (!t) return
    const rec = this.rec(h)
    if (rec) { rec.upBase += t.uploaded; rec.downBase += t.downloaded }
    this.live.delete(h)
    try { t.destroy({ destroyStore: false }) } catch {}
  }

  applySelection (rec, t) {
    if (!t.ready) return
    const skip = new Set(rec.skipped)
    try {
      if (skip.size) t.deselect(0, t.pieces.length - 1, false)
      t.files.forEach((f, i) => (skip.has(i) ? f.deselect() : f.select()))
    } catch {}
  }

  async onDone (rec, t) {
    if (!this.live.has(rec.infoHash)) return
    const first = !rec.completedAt
    rec.completedAt = rec.completedAt || Date.now()
    if (first) this.emit('done', rec.name)
    this.saveState()
    const target = this.settings.moveCompletedTo
    if (first && target && path.resolve(target) !== path.resolve(rec.path)) {
      try {
        this.stopLive(rec.infoHash)
        await moveItem(path.join(rec.path, rec.name), path.join(target, rec.name))
        rec.path = target
      } catch (err) { rec.error = 'Falha ao mover: ' + err.message }
      this.saveState()
    }
    this.schedule()
  }

  ratio (rec, t) {
    const up = rec.upBase + (t ? t.uploaded : 0)
    const down = rec.downBase + (t ? t.downloaded : 0)
    return up / Math.max(down, rec.length || 1)
  }

  // fila: decide quem roda
  schedule () {
    const s = this.settings
    const sorted = [...this.records].sort((a, b) => a.order - b.order)
    let activeDl = 0
    for (const r of sorted) {
      let shouldRun = false
      if (r.status === 'started') {
        if (r.completedAt) {
          const t = this.live.get(r.infoHash)
          shouldRun = r.forced || !(s.seedRatio > 0 && this.ratio(r, t) >= s.seedRatio)
          if (!shouldRun) { r.status = 'stopped' }
        } else if (r.forced || !s.maxActive || activeDl < s.maxActive) {
          shouldRun = true
          if (!r.forced) activeDl++
        }
      }
      if (shouldRun && !this.live.has(r.infoHash) && !r.error) this.startLive(r)
      if (!shouldRun && this.live.has(r.infoHash)) this.stopLive(r.infoHash)
    }
  }

  tick () {
    this.applyLimits()
    // regra de razão para semeadores
    if (this.settings.seedRatio > 0) {
      for (const r of this.records) {
        const t = this.live.get(r.infoHash)
        if (t && r.completedAt && !r.forced && this.ratio(r, t) >= this.settings.seedRatio) { this.schedule(); break }
      }
    }
    this.emit('update', this.snapshot())
  }

  // ---------- leitura ----------
  row (r) {
    const t = this.live.get(r.infoHash)
    let status = r.status === 'started' ? 'queued' : (r.completedAt ? 'finished' : 'stopped')
    let progress = r.completedAt ? 1 : 0
    let size = r.length
    let down = 0; let up = 0; let seeds = 0; let peers = 0; let eta = Infinity
    if (r.error) status = 'error'
    if (t) {
      if (!t.ready) status = t.files && t.files.length ? 'checking' : 'metadata'
      else {
        const skip = new Set(r.skipped)
        const sel = t.files.filter((_, i) => !skip.has(i))
        size = sel.reduce((a, f) => a + f.length, 0)
        const got = sel.reduce((a, f) => a + f.downloaded, 0)
        progress = size ? got / size : 1
        const complete = progress >= 1 || t.done
        status = complete ? 'seeding' : 'downloading'
        down = t.downloadSpeed
        up = t.uploadSpeed
        eta = complete ? 0 : (down > 0 ? (size - got) / down : Infinity)
        if (!complete && down < 1024 && t.numPeers === 0) status = 'stalled'
      }
      for (const w of t.wires) { if (w.isSeeder) seeds++; else peers++ }
    }
    return {
      id: r.infoHash, name: r.name, size, progress, status, down, up, seeds, peers,
      eta: Number.isFinite(eta) ? eta : -1,
      ratio: this.ratio(r, t),
      uploaded: r.upBase + (t ? t.uploaded : 0),
      downloaded: r.downBase + (t ? t.downloaded : 0),
      addedAt: r.addedAt, completedAt: r.completedAt, label: r.label, path: r.path,
      order: r.order, error: r.error, sequential: r.sequential, forced: r.forced
    }
  }

  snapshot () {
    let dht = 0
    try { dht = this.client.dht ? this.client.dht.nodes.count() : 0 } catch {}
    return {
      rows: this.records.map(r => this.row(r)),
      global: {
        down: this.client.downloadSpeed, up: this.client.uploadSpeed,
        dht, port: this.settings.port, alt: this.altActive(), peers: [...this.live.values()].reduce((a, t) => a + t.numPeers, 0)
      }
    }
  }

  details (h) {
    const r = this.rec(h)
    if (!r) return null
    const t = this.live.get(h)
    const out = {
      id: h, name: r.name, path: r.path, magnet: r.magnet, addedAt: r.addedAt, completedAt: r.completedAt,
      label: r.label, sequential: r.sequential, files: [], peers: [], trackers: [], pieces: null, info: {}
    }
    let parsed = null
    if (t && t.ready) {
      const skip = new Set(r.skipped)
      out.files = t.files.map((f, i) => ({ i, path: f.path, length: f.length, downloaded: f.downloaded, progress: f.progress, skipped: skip.has(i) }))
      out.info = { pieces: t.pieces.length, pieceLength: t.pieceLength, comment: t.comment || '', created: t.created ? +new Date(t.created) : null, createdBy: t.createdBy || '' }
      out.trackers = [...new Set(t.announce || [])]
      out.peers = t.wires.map(w => {
        let have = 0
        const n = t.pieces.length
        try { for (let i = 0; i < n; i++) if (w.peerPieces.get(i)) have++ } catch {}
        return {
          addr: (w.remoteAddress || '?') + ':' + (w.remotePort || ''),
          client: peerClient(w), type: w.type || '', progress: n ? have / n : 0,
          down: w.downloadSpeed(), up: w.uploadSpeed(), seed: !!w.isSeeder
        }
      })
      // mapa de peças reduzido a 300 células
      const n = t.pieces.length; const cells = Math.min(300, n); const map = []
      for (let c = 0; c < cells; c++) {
        const a = Math.floor(c * n / cells); const b = Math.max(a + 1, Math.floor((c + 1) * n / cells))
        let got = 0
        for (let i = a; i < b; i++) if (t.bitfield.get(i)) got++
        map.push(got / (b - a))
      }
      out.pieces = map
    } else if (r.hasFile && fs.existsSync(this.torrentPath(h))) {
      // parado: lê info do .torrent salvo (síncrono não é possível no parse-torrent v11)
      parsed = this.torrentPath(h)
    }
    out.trackers = [...new Set([...out.trackers, ...r.extraTrackers])]
    return { out, parsed }
  }

  async fullDetails (h) {
    const d = this.details(h)
    if (!d) return null
    if (d.parsed) {
      try {
        const p = await parseTorrent(fs.readFileSync(d.parsed))
        const skip = new Set(this.rec(h).skipped)
        d.out.files = p.files.map((f, i) => ({ i, path: f.path, length: f.length, downloaded: 0, progress: this.rec(h).completedAt ? 1 : 0, skipped: skip.has(i) }))
        d.out.info = { pieces: p.pieces.length, pieceLength: p.pieceLength, comment: p.comment || '', created: p.created ? +new Date(p.created) : null, createdBy: p.createdBy || '' }
        d.out.trackers = [...new Set([...(p.announce || []), ...d.out.trackers])]
      } catch {}
    }
    return d.out
  }

  // ---------- assistir enquanto baixa ----------
  async stream (h, index) {
    const r = this.rec(h)
    if (!r) throw new Error('Torrent não encontrado')
    if (!this.live.has(h)) { r.status = 'started'; r.forced = true; r.error = null; this.startLive(r); this.saveState() }
    const t = this.live.get(h)
    if (!t) throw new Error(r.error || 'Não consegui iniciar o torrent')
    if (!t.ready) {
      await new Promise((resolve, reject) => {
        const to = setTimeout(() => reject(new Error('Ainda buscando os metadados — tente de novo em instantes')), 45000)
        t.once('ready', () => { clearTimeout(to); resolve() })
      })
    }
    if (!this.serverPort) throw new Error('Servidor do player não está pronto')
    const files = t.files.map((f, i) => ({ i, path: f.path, length: f.length, kind: mediaKind(f.name) }))
    const media = files.filter(f => f.kind === 'video' || f.kind === 'audio')
    if (!media.length) throw new Error('Esse torrent não tem vídeo nem áudio')
    if (index == null || !media.some(f => f.i === index)) {
      index = (media.filter(f => f.kind === 'video').sort((a, b) => b.length - a.length)[0] || media[0]).i
    }
    if (r.skipped.includes(index)) this.setSkipped(h, [index], false)
    const base = 'http://127.0.0.1:' + this.serverPort
    const url = f => base + t.files[f.i].streamURL
    return {
      index,
      name: t.files[index].name,
      url: url({ i: index }),
      diskPath: path.join(r.path, t.files[index].path),
      files: media.map(f => ({ ...f, url: url(f) })),
      subs: files.filter(f => f.kind === 'sub').map(f => ({ i: f.i, path: f.path, url: url(f) }))
    }
  }

  // ---------- ações ----------
  action (ids, act, arg) {
    const sorted = [...this.records].sort((a, b) => a.order - b.order)
    for (const h of ids) {
      const r = this.rec(h)
      if (!r) continue
      switch (act) {
        case 'start': r.status = 'started'; r.forced = false; r.error = null; break
        case 'force': r.status = 'started'; r.forced = true; r.error = null; break
        case 'stop': r.status = 'stopped'; r.forced = false; this.stopLive(h); break
        case 'recheck': this.stopLive(h); r.error = null; break
        case 'label': r.label = String(arg || '').trim(); break
        case 'sequential': r.sequential = !r.sequential; this.stopLive(h); break
        case 'up': case 'down': {
          const i = sorted.indexOf(r); const j = act === 'up' ? i - 1 : i + 1
          if (j >= 0 && j < sorted.length) { const o = sorted[j].order; sorted[j].order = r.order; r.order = o; sorted.sort((a, b) => a.order - b.order) }
          break
        }
        case 'top': r.order = Math.min(...this.records.map(x => x.order)) - 1; break
        case 'bottom': r.order = Math.max(...this.records.map(x => x.order)) + 1; break
        case 'tracker': {
          const urls = String(arg || '').split(/\s+/).filter(u => /^(udp|https?|wss?):\/\//i.test(u))
          r.extraTrackers = [...new Set([...r.extraTrackers, ...urls])]
          if (this.live.has(h)) this.stopLive(h)
          break
        }
      }
    }
    this.saveState()
    this.schedule()
  }

  setSkipped (h, indices, skipped) {
    const r = this.rec(h)
    if (!r) return
    const set = new Set(r.skipped)
    for (const i of indices) skipped ? set.add(i) : set.delete(i)
    r.skipped = [...set].sort((a, b) => a - b)
    if (!skipped) r.completedAt = null
    const t = this.live.get(h)
    if (t) this.applySelection(r, t)
    this.saveState()
  }

  async remove (ids, deleteData) {
    for (const h of ids) {
      const r = this.rec(h)
      if (!r) continue
      this.stopLive(h)
      this.records = this.records.filter(x => x !== r)
      try { fs.rmSync(this.torrentPath(h), { force: true }) } catch {}
      if (deleteData && r.name) {
        const base = path.resolve(r.path)
        const target = path.resolve(base, r.name)
        if (target.startsWith(base + path.sep)) {
          await new Promise(res => setTimeout(res, 300)) // deixa os arquivos fecharem
          try { fs.rmSync(target, { recursive: true, force: true }) } catch (err) { this.emit('toast', 'Não consegui apagar: ' + err.message) }
        }
      }
    }
    this.saveState()
    this.schedule()
  }

  updateSettings (patch) {
    const before = this.settings
    this.settings = { ...before, ...patch }
    this.saveSettings()
    this._forceLimits = true
    this.applyLimits()
    const needRestart = ['port', 'maxConns', 'dht', 'lsd', 'pex', 'upnp'].some(k => patch[k] !== undefined && patch[k] !== before[k])
    if (needRestart) this.restartClient()
    else this.schedule()
    return this.settings
  }

  createTorrent (input, opts) {
    return new Promise((resolve, reject) => {
      try {
        const announce = (opts.trackers || '').split(/\s+/).filter(Boolean)
        this.client.seed(input, {
          name: opts.name || undefined,
          comment: opts.comment || undefined,
          private: !!opts.private,
          announceList: announce.length ? announce.map(u => [u]) : undefined,
          createdBy: 'BugTorrent 1.0 — por Robin Bug'
        }, t => {
          const buf = t.torrentFile
          const infoHash = t.infoHash
          try { t.destroy({ destroyStore: false }) } catch {}
          resolve({ buf, infoHash, magnet: t.magnetURI })
        })
      } catch (err) { reject(err) }
    })
  }

  async shutdown () {
    clearInterval(this.timer); clearInterval(this.saveTimer)
    this.saveState()
    await new Promise(resolve => { try { this.client.destroy(() => resolve()) } catch { resolve() } setTimeout(resolve, 3000) })
  }
}

const VIDEO = /\.(mp4|m4v|webm|mkv|mov|ogv|avi|ts|m2ts|wmv|flv|mpg|mpeg|3gp)$/i
const AUDIO = /\.(mp3|m4a|aac|flac|wav|ogg|oga|opus)$/i
const SUBS = /\.(srt|vtt)$/i
function mediaKind (name) { return VIDEO.test(name) ? 'video' : AUDIO.test(name) ? 'audio' : SUBS.test(name) ? 'sub' : null }

async function moveItem (from, to) {
  fs.mkdirSync(path.dirname(to), { recursive: true })
  try { fs.renameSync(from, to) } catch (err) {
    if (err.code !== 'EXDEV') throw err
    await fs.promises.cp(from, to, { recursive: true })
    await fs.promises.rm(from, { recursive: true, force: true })
  }
}

function readJSON (f, fb) { try { return JSON.parse(fs.readFileSync(f, 'utf8')) } catch { return fb } }
function writeJSON (f, data) {
  const tmp = f + '.tmp'
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2))
  fs.renameSync(tmp, f)
}
