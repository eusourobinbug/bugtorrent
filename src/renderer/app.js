// BugTorrent — interface
'use strict'
const $ = s => document.querySelector(s)
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

// ---------- ícones (traço, estilo Lucide) ----------
const I = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  create: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M12 18v-6M9 15h6"/>',
  play: '<path d="m6 4 14 8-14 8z"/>',
  stop: '<rect x="5" y="5" width="14" height="14" rx="2"/>',
  force: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
  trash: '<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
  up: '<path d="m18 15-6-6-6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  turtle: '<path d="M12 4a8 8 0 0 0-8 8v2h16v-2a8 8 0 0 0-8-8z"/><path d="M6 14v3M18 14v3M20 12h2"/>',
  folder: '<path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.7-.9l-.8-1.2A2 2 0 0 0 7.9 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2z"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  tag: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8z"/><circle cx="7" cy="7" r="1.5"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  all: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  dl: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
  ul: '<path d="M12 21V9M7 14l5-5 5 5M5 3h14"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
  pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  seq: '<path d="M4 6h16M4 12h10M4 18h6"/>',
  top: '<path d="M18 11 12 5l-6 6M18 19l-6-6-6 6"/>',
  bottom: '<path d="m6 13 6 6 6-6M6 5l6 6 6-6"/>',
  tv: '<rect x="2" y="4" width="20" height="14" rx="2"/><path d="m10 8 5 3-5 3z"/><path d="M8 21h8"/>',
  ext: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>'
}
const ico = n => `<svg viewBox="0 0 24 24">${I[n]}</svg>`

// ---------- formatação ----------
const UNITS = ['B', 'KB', 'MB', 'GB', 'TB']
function fmtB (n) {
  if (!n || n < 0) return '0 B'
  let i = 0
  while (n >= 1024 && i < UNITS.length - 1) { n /= 1024; i++ }
  return (i ? n.toFixed(n < 10 ? 2 : n < 100 ? 1 : 0) : n) + ' ' + UNITS[i]
}
const fmtS = n => fmtB(n) + '/s'
function fmtEta (s) {
  if (s < 0) return '∞'
  if (s === 0) return '—'
  s = Math.round(s)
  const d = Math.floor(s / 86400); const h = Math.floor(s % 86400 / 3600); const m = Math.floor(s % 3600 / 60)
  if (d) return `${d}d ${h}h`
  if (h) return `${h}h ${m}m`
  if (m) return `${m}m ${s % 60}s`
  return `${s}s`
}
const fmtDate = t => t ? new Date(t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—'
const pct = p => (Math.floor(p * 1000) / 10).toFixed(1) + '%'

const STATUS = {
  downloading: 'Baixando', seeding: 'Semeando', queued: 'Na fila', stopped: 'Parado', finished: 'Concluído',
  error: 'Erro', metadata: 'Buscando metadados', checking: 'Verificando', stalled: 'Sem pares'
}
const DOT = { downloading: 'var(--blue)', seeding: 'var(--ok)', queued: 'var(--warn)', stalled: 'var(--warn)', error: 'var(--bad)', metadata: 'var(--blue)', checking: 'var(--blue)' }

// ---------- estado ----------
const S = {
  rows: [], global: {}, settings: {}, filter: 'all', label: null, search: '',
  sel: new Set(), anchor: null, sort: JSON.parse(localStorage.sort || '{"key":"order","dir":1}'),
  tab: 'general', details: null, hist: [], widths: JSON.parse(localStorage.widths || '{}')
}

const COLS = [
  { key: 'order', t: '#', w: 46, r: 1, v: r => r.order },
  { key: 'name', t: 'Nome', w: 320, v: r => r.name.toLowerCase(), h: r => `<div class="name-cell"><i class="dot" style="background:${DOT[r.status] || 'var(--muted)'}"></i><span title="${esc(r.name)}">${esc(r.name)}</span>${r.sequential ? '<span class="chip" title="Download sequencial">SEQ</span>' : ''}${r.forced ? '<span class="chip" title="Forçado (ignora fila)">F</span>' : ''}</div>` },
  { key: 'size', t: 'Tamanho', w: 96, r: 1, v: r => r.size, h: r => `<span class="num">${fmtB(r.size)}</span>` },
  { key: 'progress', t: 'Progresso', w: 150, v: r => r.progress, h: r => `<div class="bar ${r.progress >= 1 ? 'done' : (['stopped', 'queued', 'error'].includes(r.status) ? 'stop' : '')}"><i style="width:${(r.progress * 100).toFixed(1)}%"></i><b>${pct(r.progress)}</b></div>` },
  { key: 'status', t: 'Status', w: 130, v: r => r.status, h: r => `<span class="st st-${r.status}" title="${esc(r.error || '')}">${STATUS[r.status]}${r.error ? ': ' + esc(r.error) : ''}</span>` },
  { key: 'seeds', t: 'Seeds', w: 66, r: 1, v: r => r.seeds, h: r => `<span class="num">${r.seeds}</span>` },
  { key: 'peers', t: 'Pares', w: 66, r: 1, v: r => r.peers, h: r => `<span class="num">${r.peers}</span>` },
  { key: 'down', t: 'Download', w: 100, r: 1, v: r => r.down, h: r => `<span class="num sp-down">${r.down ? fmtS(r.down) : ''}</span>` },
  { key: 'up', t: 'Upload', w: 100, r: 1, v: r => r.up, h: r => `<span class="num sp-up">${r.up ? fmtS(r.up) : ''}</span>` },
  { key: 'eta', t: 'Tempo', w: 84, r: 1, v: r => r.eta < 0 ? 1e12 : r.eta, h: r => `<span class="num">${['downloading', 'stalled'].includes(r.status) ? fmtEta(r.eta) : ''}</span>` },
  { key: 'ratio', t: 'Razão', w: 70, r: 1, v: r => r.ratio, h: r => `<span class="num">${r.ratio.toFixed(2)}</span>` },
  { key: 'label', t: 'Etiqueta', w: 100, v: r => r.label, h: r => r.label ? `<span class="chip">${esc(r.label)}</span>` : '' },
  { key: 'addedAt', t: 'Adicionado', w: 130, v: r => r.addedAt, h: r => `<span class="num">${fmtDate(r.addedAt)}</span>` }
]

const FILTERS = [
  ['all', 'Todos', 'all', () => true],
  ['downloading', 'Baixando', 'dl', r => ['downloading', 'stalled', 'metadata', 'checking', 'queued'].includes(r.status) && r.progress < 1],
  ['seeding', 'Semeando', 'ul', r => r.status === 'seeding'],
  ['done', 'Concluídos', 'check', r => r.progress >= 1 || r.status === 'finished'],
  ['active', 'Ativos', 'activity', r => r.down > 0 || r.up > 0],
  ['inactive', 'Inativos', 'pause', r => !(r.down > 0 || r.up > 0)],
  ['queued', 'Na fila', 'clock', r => r.status === 'queued'],
  ['error', 'Com erro', 'alert', r => r.status === 'error']
]

// ---------- toolbar ----------
function renderToolbar () {
  const alt = S.settings.altEnabled
  $('#toolbar').innerHTML = `
    <button class="tb primary" data-act="addFile" title="Adicionar torrent (Ctrl+O)">${ico('plus')}Adicionar torrent</button>
    <button class="tb" data-act="addLink" title="Adicionar por link/magnet (Ctrl+U)">${ico('link')}Link magnet</button>
    <button class="tb" data-act="create" title="Criar novo torrent (Ctrl+N)">${ico('create')}Criar torrent</button>
    <span class="tb-sep"></span>
    <button class="tb icon" data-act="start" data-needsel title="Iniciar">${ico('play')}</button>
    <button class="tb icon" data-act="stop" data-needsel title="Parar">${ico('stop')}</button>
    <button class="tb icon" data-act="force" data-needsel title="Forçar início (ignora a fila)">${ico('force')}</button>
    <button class="tb" data-act="watch" data-needsel title="Assistir enquanto baixa">${ico('tv')}Assistir</button>
    <button class="tb icon danger" data-act="remove" data-needsel title="Remover (Del)">${ico('trash')}</button>
    <span class="tb-sep"></span>
    <button class="tb icon" data-act="up" data-needsel title="Subir na fila">${ico('up')}</button>
    <button class="tb icon" data-act="down" data-needsel title="Descer na fila">${ico('down')}</button>
    <span class="tb-sep"></span>
    <button class="tb ${alt ? 'on' : ''}" data-act="alt" title="Velocidade alternativa (modo tartaruga)">${ico('turtle')}${alt ? 'Tartaruga ligada' : 'Tartaruga'}</button>
    <button class="tb icon" data-open="settings" title="Ajustes (Ctrl+P)">${ico('settings')}</button>`
  syncToolbar()
}
function syncToolbar () {
  const has = S.sel.size > 0
  document.querySelectorAll('#toolbar [data-needsel]').forEach(b => { b.disabled = !has })
}

// ---------- sidebar ----------
function renderSide () {
  const rows = S.rows
  $('#filters').innerHTML = FILTERS.map(([k, t, ic, fn]) =>
    `<li data-filter="${k}" class="${S.filter === k && !S.label ? 'on' : ''}">${ico(ic)}${t}<span class="n">${rows.filter(fn).length}</span></li>`).join('')
  const labels = [...new Set(rows.map(r => r.label).filter(Boolean))].sort()
  $('#labelsHead').hidden = !labels.length
  $('#labels').innerHTML = labels.map(l =>
    `<li data-label="${esc(l)}" class="${S.label === l ? 'on' : ''}">${ico('tag')}${esc(l)}<span class="n">${rows.filter(r => r.label === l).length}</span></li>`).join('')
}

// ---------- tabela ----------
function visibleRows () {
  const f = FILTERS.find(x => x[0] === S.filter)[3]
  const q = S.search.toLowerCase()
  const col = COLS.find(c => c.key === S.sort.key) || COLS[0]
  return S.rows
    .filter(r => (S.label ? r.label === S.label : f(r)) && (!q || r.name.toLowerCase().includes(q)))
    .sort((a, b) => { const x = col.v(a); const y = col.v(b); return (x > y ? 1 : x < y ? -1 : 0) * S.sort.dir })
}
function renderHead () {
  $('#thead').innerHTML = COLS.map(c =>
    `<th data-sort="${c.key}" class="${c.r ? 'r' : ''} ${S.sort.key === c.key ? 'sorted' : ''}" style="width:${S.widths[c.key] || c.w}px">${c.t}${S.sort.key === c.key ? (S.sort.dir > 0 ? ' ▲' : ' ▼') : ''}<span class="resz" data-resize="${c.key}"></span></th>`).join('')
}
function renderTable () {
  const rows = visibleRows()
  S.visible = rows
  $('#tbody').innerHTML = rows.map(r =>
    `<tr data-id="${r.id}" class="${S.sel.has(r.id) ? 'sel' : ''}">${COLS.map(c => `<td class="${c.r ? 'r' : ''}">${c.h ? c.h(r) : `<span class="num">${esc(c.v(r))}</span>`}</td>`).join('')}</tr>`).join('')
  $('#empty').hidden = S.rows.length > 0
}

// ---------- detalhes ----------
function selectedOne () { return S.sel.size === 1 ? [...S.sel][0] : null }
async function refreshDetails () {
  const id = selectedOne()
  if (!id || S.tab === 'speed') { S.details = null; renderDetails(); return }
  try { S.details = await bt.call('details', id) } catch { S.details = null }
  renderDetails()
}
function renderDetails () {
  const body = $('#tabBody')
  if (S.tab === 'speed') return renderSpeed()
  const d = S.details
  if (!d) { body.innerHTML = `<div class="muted-c">${S.sel.size > 1 ? S.sel.size + ' torrents selecionados' : 'Selecione um torrent para ver os detalhes'}</div>`; return }
  const row = S.rows.find(r => r.id === d.id) || {}
  const keepScroll = body.scrollTop
  if (S.tab === 'general') {
    const pieces = d.pieces ? `<div class="pieces" title="Peças baixadas">${d.pieces.map(v => `<i style="background:${v >= 1 ? 'var(--blue)' : v > 0 ? 'color-mix(in srgb,var(--blue) ' + Math.round(v * 100) + '%,transparent)' : 'transparent'}"></i>`).join('')}</div>` : ''
    body.innerHTML = `${pieces}
      <dl class="kv">
        <div><dt>Salvo em</dt><dd title="${esc(d.path)}">${esc(d.path)}</dd></div>
        <div><dt>Status</dt><dd>${STATUS[row.status] || '—'}</dd></div>
        <div><dt>Baixado</dt><dd class="num">${fmtB(row.downloaded)}</dd></div>
        <div><dt>Enviado</dt><dd class="num">${fmtB(row.uploaded)}</dd></div>
        <div><dt>Razão</dt><dd class="num">${(row.ratio || 0).toFixed(3)}</dd></div>
        <div><dt>Tamanho</dt><dd class="num">${fmtB(row.size)}</dd></div>
        <div><dt>Peças</dt><dd class="num">${d.info.pieces ? d.info.pieces + ' × ' + fmtB(d.info.pieceLength) : '—'}</dd></div>
        <div><dt>Hash</dt><dd class="num" title="${d.id}">${d.id}</dd></div>
        <div><dt>Adicionado</dt><dd class="num">${fmtDate(d.addedAt)}</dd></div>
        <div><dt>Concluído</dt><dd class="num">${fmtDate(d.completedAt)}</dd></div>
        <div><dt>Criado em</dt><dd class="num">${fmtDate(d.info.created)}</dd></div>
        <div><dt>Criado por</dt><dd>${esc(d.info.createdBy || '—')}</dd></div>
        <div><dt>Comentário</dt><dd title="${esc(d.info.comment)}">${esc(d.info.comment || '—')}</dd></div>
        <div><dt>Magnet</dt><dd><button class="link-btn" data-copy="${esc(d.magnet)}">Copiar link magnet</button></dd></div>
      </dl>`
  } else if (S.tab === 'files') {
    if (!d.files.length) { body.innerHTML = '<div class="muted-c">Lista de arquivos aparece quando os metadados chegarem.</div>'; return }
    body.innerHTML = `<table class="sub"><thead><tr>
        <th style="width:34px"><input type="checkbox" class="chk" data-allfiles ${d.files.every(f => !f.skipped) ? 'checked' : ''} title="Baixar todos"></th>
        <th>Arquivo</th><th style="width:100px">Tamanho</th><th style="width:150px">Progresso</th><th style="width:110px">Prioridade</th><th style="width:70px"></th></tr></thead>
      <tbody>${d.files.map(f => `<tr class="${f.skipped ? 'skip' : ''}">
        <td><input type="checkbox" class="chk" data-file="${f.i}" ${f.skipped ? '' : 'checked'}></td>
        <td title="${esc(f.path)}">${esc(f.path)}</td>
        <td class="num">${fmtB(f.length)}</td>
        <td><div class="bar ${f.progress >= 1 ? 'done' : ''}"><i style="width:${(f.progress * 100).toFixed(1)}%"></i><b>${pct(f.progress)}</b></div></td>
        <td>${f.skipped ? '<span class="st st-stopped">Não baixar</span>' : '<span class="st st-downloading">Normal</span>'}</td>
        <td>${MEDIA.test(f.path) ? `<button class="link-btn" data-watch="${f.i}">Assistir</button>` : `<button class="link-btn" data-openfile="${esc(f.path)}">Abrir</button>`}</td></tr>`).join('')}</tbody></table>`
  } else if (S.tab === 'peers') {
    body.innerHTML = d.peers.length
      ? `<table class="sub"><thead><tr><th>Endereço</th><th>Cliente</th><th style="width:110px">Tipo</th><th style="width:130px">Progresso</th><th style="width:100px">Download</th><th style="width:100px">Upload</th></tr></thead>
        <tbody>${d.peers.sort((a, b) => b.down - a.down).map(p => `<tr><td class="num">${esc(p.addr)}</td><td>${esc(p.client)}${p.seed ? ' <span class="chip" style="color:var(--ok);background:color-mix(in srgb,var(--ok) 14%,transparent)">SEED</span>' : ''}</td>
          <td>${esc(p.type)}</td><td><div class="bar"><i style="width:${(p.progress * 100).toFixed(1)}%"></i><b>${pct(p.progress)}</b></div></td>
          <td class="num sp-down">${p.down ? fmtS(p.down) : ''}</td><td class="num sp-up">${p.up ? fmtS(p.up) : ''}</td></tr>`).join('')}</tbody></table>`
      : '<div class="muted-c">Nenhum par conectado agora.</div>'
  } else if (S.tab === 'trackers') {
    body.innerHTML = `<table class="sub"><thead><tr><th>Tracker</th></tr></thead><tbody>
      ${d.trackers.map(t => `<tr><td class="num">${esc(t)}</td></tr>`).join('') || '<tr><td>Sem trackers (usa DHT/PEX)</td></tr>'}</tbody></table>
      <div class="inrow" style="margin-top:12px"><label class="field"><span>Adicionar trackers (um por linha ou separados por espaço)</span><input class="input num" id="newTracker" placeholder="udp://tracker.exemplo.org:1337/announce"></label>
      <button class="btn sm" data-addtracker>Adicionar</button></div>`
  }
  body.scrollTop = keepScroll
}

// gráfico de velocidade
function renderSpeed () {
  const body = $('#tabBody')
  if (!body.querySelector('canvas')) {
    body.innerHTML = `<div class="speed-wrap"><div class="legend"><span style="color:var(--ok)">Download</span><span style="color:var(--blue)">Upload</span><span class="num" id="spMax" style="margin-left:auto;color:var(--muted)"></span></div><canvas id="spCanvas"></canvas></div>`
  }
  const cv = $('#spCanvas')
  const dpr = devicePixelRatio || 1
  const w = cv.clientWidth; const h = cv.clientHeight
  if (cv.width !== w * dpr || cv.height !== h * dpr) { cv.width = w * dpr; cv.height = h * dpr }
  const c = cv.getContext('2d')
  c.setTransform(dpr, 0, 0, dpr, 0, 0)
  c.clearRect(0, 0, w, h)
  const cs = getComputedStyle(document.body)
  const N = 300
  const data = S.hist.slice(-N)
  const max = Math.max(10240, ...data.map(p => Math.max(p[0], p[1]))) * 1.15
  $('#spMax').textContent = 'máx ' + fmtS(max / 1.15) + ' · últimos 5 min'
  c.strokeStyle = cs.getPropertyValue('--line'); c.lineWidth = 1
  for (let i = 1; i < 4; i++) { const y = Math.round(h * i / 4) + 0.5; c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke() }
  const line = (idx, color) => {
    c.beginPath()
    data.forEach((p, i) => { const x = w - (data.length - 1 - i) * (w / (N - 1)); const y = h - (p[idx] / max) * h; i ? c.lineTo(x, y) : c.moveTo(x, y) })
    c.strokeStyle = color; c.lineWidth = 2; c.stroke()
    if (data.length) { c.lineTo(w, h); c.lineTo(w - (data.length - 1) * (w / (N - 1)), h); c.closePath(); c.globalAlpha = 0.12; c.fillStyle = color; c.fill(); c.globalAlpha = 1 }
  }
  line(0, cs.getPropertyValue('--ok').trim())
  line(1, cs.getPropertyValue('--blue').trim())
}

// ---------- atualização ----------
let detailTick = 0
function onUpdate (snap) {
  S.rows = snap.rows
  S.global = snap.global
  const ids = new Set(S.rows.map(r => r.id))
  for (const id of [...S.sel]) if (!ids.has(id)) S.sel.delete(id)
  S.hist.push([snap.global.down, snap.global.up]); if (S.hist.length > 600) S.hist.shift()
  renderSide(); renderTable(); syncToolbar()
  const g = snap.global
  $('#gDown').textContent = fmtS(g.down); $('#gUp').textContent = fmtS(g.up)
  $('#sDown').textContent = '↓ ' + fmtS(g.down); $('#sUp').textContent = '↑ ' + fmtS(g.up)
  $('#sDht').textContent = 'DHT: ' + (S.settings.dht ? g.dht + ' nós' : 'desligado')
  $('#sPeers').textContent = 'Pares: ' + g.peers
  $('#sPort').textContent = 'Porta: ' + g.port
  $('#sAlt').hidden = !g.alt
  document.title = (g.down || g.up) ? `↓ ${fmtS(g.down)} ↑ ${fmtS(g.up)} — BugTorrent` : 'BugTorrent'
  if (S.tab === 'speed') renderSpeed()
  else if (++detailTick % 2 === 0) refreshDetails()
}

// ---------- seleção / eventos da tabela ----------
$('#tbody').addEventListener('mousedown', e => {
  const tr = e.target.closest('tr'); if (!tr) return
  const id = tr.dataset.id
  if (e.button === 2 && S.sel.has(id)) return
  if (e.shiftKey && S.anchor) {
    const ids = S.visible.map(r => r.id); const a = ids.indexOf(S.anchor); const b = ids.indexOf(id)
    if (!e.ctrlKey) S.sel.clear()
    ids.slice(Math.min(a, b), Math.max(a, b) + 1).forEach(x => S.sel.add(x))
  } else if (e.ctrlKey) {
    S.sel.has(id) ? S.sel.delete(id) : S.sel.add(id); S.anchor = id
  } else { S.sel = new Set([id]); S.anchor = id }
  renderTable(); syncToolbar(); refreshDetails()
})
$('#tableWrap').addEventListener('mousedown', e => {
  if (!e.target.closest('tr') && !e.target.closest('.empty-card') && e.button === 0 && e.target.closest('tbody, .table-wrap') && !e.target.closest('thead')) {
    S.sel.clear(); renderTable(); syncToolbar(); refreshDetails()
  }
})
$('#tbody').addEventListener('dblclick', e => {
  const tr = e.target.closest('tr'); if (!tr) return
  const r = S.rows.find(x => x.id === tr.dataset.id)
  if (r) bt.call('open:path', joinPath(r.path, r.name)).catch(() => bt.call('open:path', r.path))
})
$('#tbody').addEventListener('contextmenu', e => {
  e.preventDefault()
  if (!S.sel.size) return
  openCtx(e.clientX, e.clientY)
})
$('#thead').addEventListener('click', e => {
  if (e.target.dataset.resize) return
  const th = e.target.closest('th'); if (!th) return
  const k = th.dataset.sort
  S.sort = S.sort.key === k ? { key: k, dir: -S.sort.dir } : { key: k, dir: 1 }
  localStorage.sort = JSON.stringify(S.sort)
  renderHead(); renderTable()
})
$('#thead').addEventListener('mousedown', e => {
  const k = e.target.dataset.resize; if (!k) return
  e.preventDefault()
  const th = e.target.parentElement; const x0 = e.clientX; const w0 = th.offsetWidth
  const move = ev => { th.style.width = Math.max(40, w0 + ev.clientX - x0) + 'px' }
  const up = () => { S.widths[k] = th.offsetWidth; localStorage.widths = JSON.stringify(S.widths); removeEventListener('mousemove', move); removeEventListener('mouseup', up) }
  addEventListener('mousemove', move); addEventListener('mouseup', up)
})
const joinPath = (a, b) => a.replace(/[\\/]+$/, '') + '\\' + b

// ---------- menu de contexto ----------
function openCtx (x, y) {
  const one = selectedOne() ? S.rows.find(r => r.id === selectedOne()) : null
  const m = $('#ctx')
  m.innerHTML = `
    <button data-act="watch">${ico('tv')}Assistir enquanto baixa</button>
    <hr>
    <button data-act="start">${ico('play')}Iniciar</button>
    <button data-act="stop">${ico('stop')}Parar</button>
    <button data-act="force">${ico('force')}Forçar início</button>
    <button data-act="recheck">${ico('refresh')}Forçar verificação</button>
    <hr>
    <button data-act="top">${ico('top')}Topo da fila</button>
    <button data-act="up">${ico('up')}Subir na fila</button>
    <button data-act="down">${ico('down')}Descer na fila</button>
    <button data-act="bottom">${ico('bottom')}Fim da fila</button>
    <hr>
    <button data-act="label">${ico('tag')}Definir etiqueta…</button>
    <button data-act="sequential">${ico('seq')}${one && one.sequential ? 'Desligar' : 'Ligar'} download sequencial</button>
    ${one ? `<button data-act="openFolder">${ico('folder')}Abrir pasta</button><button data-act="copyMagnet">${ico('copy')}Copiar link magnet</button>` : ''}
    <hr>
    <button data-act="remove" class="danger">${ico('trash')}Remover…</button>`
  m.hidden = false
  const r = m.getBoundingClientRect()
  m.style.left = Math.min(x, innerWidth - r.width - 8) + 'px'
  m.style.top = Math.min(y, innerHeight - r.height - 8) + 'px'
}
addEventListener('mousedown', e => { if (!e.target.closest('#ctx')) $('#ctx').hidden = true })
addEventListener('blur', () => { $('#ctx').hidden = true })

// ---------- ações ----------
async function doAct (act) {
  $('#ctx').hidden = true
  const ids = [...S.sel]
  try {
    switch (act) {
      case 'addFile': return addFiles(await bt.call('pick:torrents'))
      case 'addLink': return linkModal()
      case 'create': return createModal()
      case 'alt': S.settings = await bt.call('settings:set', { altEnabled: !S.settings.altEnabled }); renderToolbar(); toast(S.settings.altEnabled ? '🐢 Velocidade alternativa ligada' : 'Velocidade normal'); return
      case 'watch': if (ids.length) playerModal(ids[0]); return
      case 'remove': if (ids.length) removeModal(ids); return
      case 'label': return labelModal(ids)
      case 'openFolder': { const r = S.rows.find(x => x.id === ids[0]); return bt.call('open:folder', joinPath(r.path, r.name)) }
      case 'copyMagnet': { const d = await bt.call('details', ids[0]); await bt.call('copy', d.magnet); return toast('Link magnet copiado') }
      default: if (ids.length) await bt.call('action', ids, act); if (act === 'sequential') toast('Download sequencial alterado (reinicia o torrent)')
    }
  } catch (err) { toast(err.message) }
}
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (a && !a.closest('.modal')) return doAct(a.dataset.act)
  const o = e.target.closest('[data-open]'); if (o) return o.dataset.open === 'settings' ? settingsModal() : aboutModal()
  const f = e.target.closest('[data-filter]'); if (f) { S.filter = f.dataset.filter; S.label = null; renderSide(); renderTable() }
  const l = e.target.closest('[data-label]'); if (l) { S.label = l.dataset.label; renderSide(); renderTable() }
  const t = e.target.closest('[data-tab]'); if (t) { S.tab = t.dataset.tab; document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b === t)); $('#tabBody').innerHTML = ''; refreshDetails() }
  const c = e.target.closest('[data-copy]'); if (c) { bt.call('copy', c.dataset.copy); toast('Copiado') }
  const wf = e.target.closest('[data-watch]'); if (wf && S.details) return playerModal(S.details.id, +wf.dataset.watch)
  const of = e.target.closest('[data-openfile]'); if (of && S.details) bt.call('open:path', joinPath(S.details.path, of.dataset.openfile))
  if (e.target.closest('[data-addtracker]')) {
    const v = $('#newTracker').value.trim(); if (!v) return
    bt.call('action', [S.details.id], 'tracker', v).then(() => { toast('Trackers adicionados'); refreshDetails() })
  }
})
$('#tabBody').addEventListener('change', async e => {
  if (!S.details) return
  if (e.target.dataset.file !== undefined) await bt.call('skip', S.details.id, [+e.target.dataset.file], !e.target.checked)
  if (e.target.hasAttribute('data-allfiles')) await bt.call('skip', S.details.id, S.details.files.map(f => f.i), !e.target.checked)
  refreshDetails()
})
$('#search').addEventListener('input', e => { S.search = e.target.value; renderTable() })

// splitter
$('#splitter').addEventListener('mousedown', e => {
  e.preventDefault()
  const det = $('#detail'); const y0 = e.clientY; const h0 = det.offsetHeight
  const move = ev => { det.style.height = Math.min(innerHeight - 260, Math.max(120, h0 - (ev.clientY - y0))) + 'px' }
  const up = () => { localStorage.detailH = det.style.height; removeEventListener('mousemove', move); removeEventListener('mouseup', up); if (S.tab === 'speed') renderSpeed() }
  addEventListener('mousemove', move); addEventListener('mouseup', up)
})
if (localStorage.detailH) $('#detail').style.height = localStorage.detailH

// atalhos
addEventListener('keydown', e => {
  if (!$('#modalBg').hidden) { if (e.key === 'Escape') closeModal(); return }
  if (e.target.matches('input,textarea')) return
  if (e.ctrlKey && e.key.toLowerCase() === 'o') { e.preventDefault(); doAct('addFile') }
  else if (e.ctrlKey && e.key.toLowerCase() === 'u') { e.preventDefault(); doAct('addLink') }
  else if (e.ctrlKey && e.key.toLowerCase() === 'n') { e.preventDefault(); doAct('create') }
  else if (e.ctrlKey && e.key.toLowerCase() === 'p') { e.preventDefault(); settingsModal() }
  else if (e.ctrlKey && e.key.toLowerCase() === 'a') { e.preventDefault(); S.visible.forEach(r => S.sel.add(r.id)); renderTable(); syncToolbar() }
  else if (e.ctrlKey && e.key.toLowerCase() === 'f') { e.preventDefault(); $('#search').focus() }
  else if (e.key === 'Delete' && S.sel.size) removeModal([...S.sel])
})
// colar magnet
addEventListener('paste', e => {
  if (e.target.matches('input,textarea')) return
  const txt = (e.clipboardData.getData('text') || '').trim()
  if (/^magnet:|^https?:\/\/.+\.torrent|^[a-f0-9]{40}$/i.test(txt)) addSource(txt)
})
// arrastar e soltar
let dragN = 0
addEventListener('dragenter', e => { e.preventDefault(); if (++dragN === 1) $('#drop').hidden = false })
addEventListener('dragleave', () => { if (--dragN <= 0) { dragN = 0; $('#drop').hidden = true } })
addEventListener('dragover', e => e.preventDefault())
addEventListener('drop', e => {
  e.preventDefault(); dragN = 0; $('#drop').hidden = true
  const files = [...e.dataTransfer.files].map(f => bt.pathForFile(f)).filter(p => /\.torrent$/i.test(p))
  if (files.length) addFiles(files)
  else { const t = e.dataTransfer.getData('text'); if (t) addSource(t.trim()) }
})

// ---------- modais ----------
function openModal (html, wide) {
  const m = $('#modal'); m.className = 'modal' + (wide === 'player' ? ' player' : wide ? ' wide' : ''); m.innerHTML = html
  $('#modalBg').hidden = false
  const f = m.querySelector('[autofocus]'); if (f) setTimeout(() => f.focus(), 30)
  return m
}
function closeModal () {
  const v = $('#modal video'); if (v) { v.pause(); v.removeAttribute('src'); v.load() }
  clearInterval(S.playerTimer)
  $('#modalBg').hidden = true; $('#modal').innerHTML = ''; addQueueNext() }
$('#modalBg').addEventListener('mousedown', e => { if (e.target.id === 'modalBg') closeModal() })
const head = t => `<div class="m-head"><h2>${t}</h2><button class="icon-btn" data-close title="Fechar">${ico('x')}</button></div>`
$('#modal').addEventListener('click', e => { if (e.target.closest('[data-close]')) closeModal() })

function brandHTML () {
  const U = 'eusourobinbug'
  const SOC_MAIN = [['YouTube', 'YT', '#ff0033', 'https://www.youtube.com/@' + U], ['Instagram', 'IG', '#d62976', 'https://www.instagram.com/' + U], ['TikTok', 'TT', '#111111', 'https://www.tiktok.com/@' + U], ['Facebook', 'FB', '#1877f2', 'https://www.facebook.com/profile.php?id=61597163637330'], ['Kwai', 'KW', '#ff7a00', 'https://www.kwai.com/@' + U], ['X', 'X', '#000000', 'https://x.com/' + U]]
  const SOC_FORUM = [['Reddit', 'RD', '#ff4500', 'https://www.reddit.com/user/' + U], ['GitHub', 'GH', '#24292f', 'https://github.com/' + U], ['TabNews', 'TN', '#0e7a4a', 'https://www.tabnews.com.br/' + U]]
  const soc = l => l.map(([n, a, c, u]) => `<a class="soc" href="${u}" target="_blank" rel="noopener" aria-label="${n} @${U}"><i style="background:${c}">${a}</i><span>${n}</span></a>`).join('')
  const node = $('#brandTpl').content.cloneNode(true)
  node.querySelector('.soc-main').innerHTML = soc(SOC_MAIN)
  node.querySelector('.soc-forum').innerHTML = soc(SOC_FORUM)
  const div = document.createElement('div'); div.appendChild(node); return div.innerHTML
}

// fila de arquivos a adicionar (um diálogo por vez)
const addQueue = []
let adding = false
function addFiles (paths) { addQueue.push(...paths); if (!adding) addQueueNext() }
function addSource (src) { addQueue.push(src); if (!adding) addQueueNext() }
async function addQueueNext () {
  if (!$('#modalBg').hidden) return
  const src = addQueue.shift()
  if (!src) { adding = false; return }
  adding = true
  if (!S.settings.showAddDialog) {
    try { await bt.call('add', src, { start: S.settings.startOnAdd }) } catch (err) { toast(err.message) }
    return addQueueNext()
  }
  let info
  try { info = await bt.call('inspect', src) } catch (err) { toast('Torrent inválido: ' + err.message); return addQueueNext() }
  if (info.exists) { try { await bt.call('add', src, {}) } catch (err) { toast(err.message) } return addQueueNext() }
  addModal(src, info)
}

function addModal (src, info) {
  const m = openModal(`${head('Adicionar torrent')}
    <div class="m-body">
      <div class="card hero"><div class="label">Torrent</div><h3 style="margin:4px 0 2px;word-break:break-all">${esc(info.name)}</h3>
        <div class="badges" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px">
          ${info.length ? `<span class="badge b-blue num">${fmtB(info.length)}</span>` : ''}
          ${info.files ? `<span class="badge b-blue">${info.files.length} arquivo(s)</span>` : '<span class="badge b-red dot">Magnet: lista de arquivos depois</span>'}
          <span class="badge b-ok num" title="Info hash">${info.infoHash.slice(0, 12)}…</span>
        </div></div>
      <div class="inrow"><label class="field"><span>Salvar em</span><input class="input" id="aPath" value="${esc(S.settings.downloadPath)}"></label><button class="btn" id="aPick">${ico('folder')}</button></div>
      ${info.files ? `<div class="field"><span style="display:flex;justify-content:space-between">Arquivos <span><button class="link-btn" id="aAll">Todos</button><button class="link-btn" id="aNone">Nenhum</button></span></span>
        <div class="filelist">${info.files.map((f, i) => `<label><input type="checkbox" class="chk" data-i="${i}" checked><span title="${esc(f.path)}">${esc(f.path)}</span><em>${fmtB(f.length)}</em></label>`).join('')}</div>
        <p class="hint num" id="aSel"></p></div>` : ''}
      <div class="grid2">
        <label class="field"><span>Etiqueta (opcional)</span><input class="input" id="aLabel" placeholder="Filmes, Jogos, Linux…" list="labelList"></label>
        <div>
          <label class="switch">Iniciar agora<input type="checkbox" id="aStart" ${S.settings.startOnAdd ? 'checked' : ''}></label>
          <label class="switch"><span>Download sequencial<small>bom para assistir enquanto baixa</small></span><input type="checkbox" id="aSeq"></label>
        </div>
      </div>
      <datalist id="labelList">${[...new Set(S.rows.map(r => r.label).filter(Boolean))].map(l => `<option value="${esc(l)}">`).join('')}</datalist>
    </div>
    <div class="m-foot"><button class="btn" data-close>Cancelar</button><button class="btn primary" id="aOk">Adicionar</button></div>`)
  const upd = () => {
    if (!info.files) return
    const boxes = [...m.querySelectorAll('[data-i]')]
    const sz = boxes.filter(b => b.checked).reduce((a, b) => a + info.files[+b.dataset.i].length, 0)
    m.querySelector('#aSel').textContent = `Selecionado: ${fmtB(sz)} de ${fmtB(info.length)}`
  }
  upd()
  m.addEventListener('change', upd)
  m.querySelector('#aPick').onclick = async () => { const p = await bt.call('pick:folder', m.querySelector('#aPath').value); if (p) m.querySelector('#aPath').value = p }
  if (info.files) {
    m.querySelector('#aAll').onclick = () => { m.querySelectorAll('[data-i]').forEach(b => { b.checked = true }); upd() }
    m.querySelector('#aNone').onclick = () => { m.querySelectorAll('[data-i]').forEach(b => { b.checked = false }); upd() }
  }
  m.querySelector('#aOk').onclick = async () => {
    const skipped = [...m.querySelectorAll('[data-i]')].filter(b => !b.checked).map(b => +b.dataset.i)
    if (info.files && skipped.length === info.files.length) return toast('Selecione pelo menos um arquivo')
    try {
      await bt.call('add', src, { path: m.querySelector('#aPath').value.trim(), skipped, label: m.querySelector('#aLabel').value, start: m.querySelector('#aStart').checked, sequential: m.querySelector('#aSeq').checked })
      closeModal()
    } catch (err) { toast(err.message) }
  }
}

function linkModal () {
  const m = openModal(`${head('Adicionar por link')}
    <div class="m-body">
      <label class="field"><span>Links magnet, URLs de .torrent ou info hash (um por linha)</span>
        <textarea class="input" id="lnk" autofocus placeholder="magnet:?xt=urn:btih:…"></textarea></label>
      <p class="hint">Dica: em qualquer lugar do app, é só apertar Ctrl+V com um link magnet copiado.</p>
    </div>
    <div class="m-foot"><button class="btn" data-close>Cancelar</button><button class="btn primary" id="lOk">Adicionar</button></div>`)
  m.querySelector('#lOk').onclick = () => {
    const list = m.querySelector('#lnk').value.split(/\s+/).filter(Boolean)
    if (!list.length) return
    $('#modalBg').hidden = true; $('#modal').innerHTML = ''
    addFiles(list)
  }
}

function labelModal (ids) {
  const cur = ids.length === 1 ? (S.rows.find(r => r.id === ids[0]) || {}).label || '' : ''
  const labels = [...new Set(S.rows.map(r => r.label).filter(Boolean))]
  const m = openModal(`${head('Etiqueta')}
    <div class="m-body"><label class="field"><span>Nome da etiqueta (vazio = sem etiqueta)</span><input class="input" id="lb" value="${esc(cur)}" autofocus></label>
      ${labels.length ? `<div style="display:flex;gap:6px;flex-wrap:wrap">${labels.map(l => `<button class="btn sm" data-pick="${esc(l)}">${esc(l)}</button>`).join('')}</div>` : ''}
    </div>
    <div class="m-foot"><button class="btn" data-close>Cancelar</button><button class="btn primary" id="lbOk">Salvar</button></div>`)
  m.querySelectorAll('[data-pick]').forEach(b => { b.onclick = () => { m.querySelector('#lb').value = b.dataset.pick } })
  const save = async () => { await bt.call('action', ids, 'label', m.querySelector('#lb').value); closeModal() }
  m.querySelector('#lbOk').onclick = save
  m.querySelector('#lb').onkeydown = e => { if (e.key === 'Enter') save() }
}

function removeModal (ids) {
  const names = ids.map(id => (S.rows.find(r => r.id === id) || {}).name).filter(Boolean)
  const m = openModal(`${head(ids.length > 1 ? `Remover ${ids.length} torrents` : 'Remover torrent')}
    <div class="m-body">
      <div class="card" style="max-height:160px;overflow:auto;font-size:13px">${names.map(n => `<div>• ${esc(n)}</div>`).join('')}</div>
      <p class="hint">“Remover” tira da lista e mantém os arquivos baixados. “Remover e apagar arquivos” apaga do disco — toque duas vezes para confirmar.</p>
    </div>
    <div class="m-foot"><button class="btn danger left" id="rDel">Remover e apagar arquivos</button><button class="btn" data-close>Cancelar</button><button class="btn primary" id="rOk">Remover</button></div>`)
  m.querySelector('#rOk').onclick = async () => { await bt.call('remove', ids, false); S.sel.clear(); closeModal() }
  const del = m.querySelector('#rDel')
  del.onclick = async () => {
    if (!del.classList.contains('armed')) { del.classList.add('armed'); del.textContent = 'Toque de novo para apagar'; setTimeout(() => { del.classList.remove('armed'); del.textContent = 'Remover e apagar arquivos' }, 3000); return }
    await bt.call('remove', ids, true); S.sel.clear(); closeModal(); toast('Removido e apagado')
  }
}

function createModal () {
  const m = openModal(`${head('Criar novo torrent')}
    <div class="m-body">
      <div class="inrow"><label class="field"><span>Origem (arquivo ou pasta)</span><input class="input" id="cIn" placeholder="Escolha um arquivo ou uma pasta"></label>
        <button class="btn" id="cFile">Arquivo</button><button class="btn" id="cDir">Pasta</button></div>
      <label class="field"><span>Trackers (um por linha, opcional)</span><textarea class="input" id="cTr" placeholder="udp://tracker.exemplo.org:1337/announce"></textarea></label>
      <label class="field"><span>Comentário (opcional)</span><input class="input" id="cCm"></label>
      <div class="grid2">
        <label class="switch"><span>Torrent privado<small>desliga DHT e PEX para ele</small></span><input type="checkbox" id="cPriv"></label>
        <label class="switch"><span>Começar a semear<small>adiciona à lista depois de criar</small></span><input type="checkbox" id="cSeed" checked></label>
      </div>
      <p class="hint" id="cMsg"></p>
    </div>
    <div class="m-foot"><button class="btn" data-close>Cancelar</button><button class="btn primary" id="cOk">Criar e salvar…</button></div>`)
  const pick = async kind => { const p = await bt.call('pick:source', kind); if (p) m.querySelector('#cIn').value = p }
  m.querySelector('#cFile').onclick = () => pick('file')
  m.querySelector('#cDir').onclick = () => pick('folder')
  m.querySelector('#cOk').onclick = async () => {
    const input = m.querySelector('#cIn').value.trim()
    if (!input) return toast('Escolha um arquivo ou pasta')
    const ok = m.querySelector('#cOk'); ok.disabled = true; m.querySelector('#cMsg').textContent = 'Calculando hashes… (arquivos grandes demoram)'
    try {
      const r = await bt.call('create', { input, trackers: m.querySelector('#cTr').value, comment: m.querySelector('#cCm').value, private: m.querySelector('#cPriv').checked, seed: m.querySelector('#cSeed').checked })
      if (r) { closeModal(); toast('Torrent criado: ' + r.file) } else { ok.disabled = false; m.querySelector('#cMsg').textContent = '' }
    } catch (err) { ok.disabled = false; m.querySelector('#cMsg').textContent = 'Erro: ' + err.message }
  }
}

async function settingsModal (section = 'general') {
  const s = { ...S.settings }
  const isDefault = await bt.call('magnet:isDefault').catch(() => false)
  const sw = (k, t, sub) => `<label class="switch"><span>${t}${sub ? `<small>${sub}</small>` : ''}</span><input type="checkbox" data-k="${k}" ${s[k] ? 'checked' : ''}></label>`
  const num = (k, t, sub) => `<label class="field"><span>${t}</span><input class="input num" type="number" min="0" data-k="${k}" data-num value="${s[k]}">${sub ? `<p class="hint">${sub}</p>` : ''}</label>`
  const DAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
  const PANES = {
    general: ['Geral', `
      <div class="card"><h3>Aparência</h3><div class="seg" id="themeSeg"><button data-theme="dark" class="${s.theme !== 'light' ? 'on' : ''}">Escuro</button><button data-theme="light" class="${s.theme === 'light' ? 'on' : ''}">Modo Sol</button></div></div>
      <div class="card">${sw('closeToTray', 'Fechar para a bandeja', 'o X esconde a janela e continua baixando')}${sw('notify', 'Avisar quando um download terminar')}${sw('showAddDialog', 'Mostrar janela ao adicionar torrent')}${sw('startOnAdd', 'Iniciar torrents automaticamente')}</div>
      <div class="card"><h3>Links magnet</h3><p class="hint" style="margin-bottom:10px">Faça o BugTorrent abrir quando você clicar em um link magnet no navegador.</p>
        ${isDefault ? '<span class="badge b-ok dot">BugTorrent já é o padrão</span>' : '<button class="btn sm primary" id="assoc">Tornar BugTorrent o padrão para magnet</button>'}</div>`],
    downloads: ['Downloads', `
      <div class="inrow"><label class="field"><span>Pasta padrão de downloads</span><input class="input" data-k="downloadPath" value="${esc(s.downloadPath)}"></label><button class="btn" data-pickk="downloadPath">${ico('folder')}</button></div>
      <div class="inrow"><label class="field"><span>Mover downloads concluídos para (vazio = não mover)</span><input class="input" data-k="moveCompletedTo" value="${esc(s.moveCompletedTo)}"></label><button class="btn" data-pickk="moveCompletedTo">${ico('folder')}</button></div>
      <div class="grid2">${num('maxActive', 'Downloads ativos ao mesmo tempo', '0 = sem limite. Os outros ficam na fila.')}${num('seedRatio', 'Parar de semear na razão', '0 = semear para sempre. Ex.: 1.5')}</div>`],
    speed: ['Velocidade', `
      <div class="card hero"><h3>Limite normal</h3><div class="grid2">${num('downLimit', 'Download máx. (KB/s)', '0 = ilimitado')}${num('upLimit', 'Upload máx. (KB/s)', '0 = ilimitado')}</div></div>
      <div class="card"><h3>🐢 Velocidade alternativa</h3><div class="grid2">${num('altDown', 'Download (KB/s)')}${num('altUp', 'Upload (KB/s)')}</div>${sw('altEnabled', 'Ligar agora')}</div>`],
    sched: ['Agendador', `
      <div class="card">${sw('schedEnabled', 'Usar velocidade alternativa automaticamente', 'nos dias e horários abaixo (ex.: no horário de trabalho)')}
        <div class="grid2" style="margin-top:8px"><label class="field"><span>Das</span><input class="input num" type="time" data-k="schedFrom" value="${s.schedFrom}"></label><label class="field"><span>Até</span><input class="input num" type="time" data-k="schedTo" value="${s.schedTo}"></label></div>
        <div class="field" style="margin-top:12px"><span>Dias</span><div class="days" id="days">${DAYS.map((d, i) => `<button data-day="${i}" class="${s.schedDays.includes(i) ? 'on' : ''}">${d}</button>`).join('')}</div></div></div>`],
    net: ['Conexão', `
      <div class="grid2">${num('port', 'Porta de entrada', 'Use entre 1025 e 65535')}${num('maxConns', 'Máx. conexões por torrent')}</div>
      <div class="card">${sw('upnp', 'UPnP / NAT-PMP', 'abre a porta no roteador automaticamente')}${sw('dht', 'Rede DHT', 'acha pares sem tracker (necessário para magnet)')}${sw('pex', 'Troca de pares (PEX)')}${sw('lsd', 'Descoberta local (LSD)', 'acha pares na sua rede')}</div>
      <p class="hint">Mudanças de conexão reiniciam o motor (os torrents voltam sozinhos).</p>`],
    about: ['Sobre', `<div class="card hero"><h3>BugTorrent</h3><p class="hint">Cliente torrent 100% gratuito, sem anúncios, sem versão “Pro”. Feito por Robin Bug.</p></div>${brandHTML()}`]
  }
  const m = openModal(`${head('Ajustes')}
    <div class="set-layout"><nav class="set-nav">${Object.entries(PANES).map(([k, [t]]) => `<button data-sec="${k}" class="${k === section ? 'on' : ''}">${t}</button>`).join('')}</nav>
      <div class="set-pane" id="setPane"></div></div>
    <div class="m-foot"><button class="btn" data-close>Cancelar</button><button class="btn primary" id="sOk">Salvar</button></div>`, true)
  m.style.height = 'min(640px, calc(100vh - 60px))'
  const pane = m.querySelector('#setPane')
  const collect = () => {
    pane.querySelectorAll('[data-k]').forEach(el => { s[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.dataset.num !== undefined ? Math.max(0, parseFloat(el.value) || 0) : el.value })
  }
  const show = k => {
    collect()
    m.querySelectorAll('[data-sec]').forEach(b => b.classList.toggle('on', b.dataset.sec === k))
    pane.innerHTML = PANES[k][1].replace(/data-k="(\w+)"( type="checkbox")?/g, (x) => x)
    // re-render com valores atuais de s
    pane.querySelectorAll('[data-k]').forEach(el => { const v = s[el.dataset.k]; if (el.type === 'checkbox') el.checked = !!v; else el.value = v })
    pane.scrollTop = 0
  }
  show(section)
  m.querySelector('.set-nav').onclick = e => { const b = e.target.closest('[data-sec]'); if (b) show(b.dataset.sec) }
  pane.addEventListener('click', async e => {
    const th = e.target.closest('[data-theme]')
    if (th) { s.theme = th.dataset.theme; pane.querySelectorAll('[data-theme]').forEach(b => b.classList.toggle('on', b === th)); applyTheme(s.theme) }
    const d = e.target.closest('[data-day]')
    if (d) { const i = +d.dataset.day; s.schedDays = s.schedDays.includes(i) ? s.schedDays.filter(x => x !== i) : [...s.schedDays, i]; d.classList.toggle('on') }
    const pk = e.target.closest('[data-pickk]')
    if (pk) { const p = await bt.call('pick:folder', s[pk.dataset.pickk]); if (p) pane.querySelector(`[data-k="${pk.dataset.pickk}"]`).value = p }
    if (e.target.id === 'assoc') { const ok = await bt.call('magnet:associate'); toast(ok ? 'Pronto! Links magnet abrem no BugTorrent' : 'O Windows pediu confirmação — escolha BugTorrent nos Apps padrão'); }
  })
  m.querySelector('#sOk').onclick = async () => {
    collect()
    if (s.port && (s.port < 1025 || s.port > 65535)) return toast('Porta inválida (1025–65535)')
    try { S.settings = await bt.call('settings:set', s); renderToolbar(); closeModal(); toast('Ajustes salvos') } catch (err) { toast(err.message) }
  }
  m.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => applyTheme(S.settings.theme)))
}

function aboutModal () {
  openModal(`${head('Sobre o BugTorrent')}
    <div class="m-body">
      <div class="card hero">
        <div class="label">Versão 1.0</div>
        <h3 style="font-size:22px;margin-top:4px">Bug<span style="color:var(--red)">Torrent</span></h3>
        <p class="hint">Cliente torrent 100% gratuito: sem anúncios, sem “Pro”, sem pegadinha. Magnet, DHT, PEX, UPnP, fila, agendador de velocidade, download sequencial e criação de torrents.</p>
      </div>
      ${brandHTML()}
    </div>`)
}

// ---------- player: assistir enquanto baixa ----------
const MEDIA = /\.(mp4|m4v|webm|mkv|mov|ogv|avi|ts|m2ts|wmv|flv|mpg|mpeg|3gp|mp3|m4a|aac|flac|wav|ogg|oga|opus)$/i
async function playerModal (id, index) {
  const row = S.rows.find(r => r.id === id)
  const m = openModal(`${head('Assistir: ' + esc(row ? row.name : ''))}
    <div class="m-body player-body"><div class="player-wait"><div class="spinner"></div><p>Preparando o vídeo… (se for magnet, primeiro busca os metadados)</p></div></div>`, 'player')
  let info
  try { info = await bt.call('stream', id, index ?? null) } catch (err) {
    m.querySelector('.player-body').innerHTML = `<div class="player-wait"><p>${esc(err.message)}</p></div>`; return
  }
  if (!m.isConnected || $('#modal') !== m || !m.querySelector('.player-body')) return
  const subsOpts = info.subs.map(su => `<option value="${esc(su.url)}">${esc(su.path)}</option>`).join('')
  m.querySelector('.m-head h2').textContent = 'Assistir: ' + info.name
  m.querySelector('.player-body').outerHTML = `
    <div class="m-body player-body">
      <video id="pv" controls autoplay preload="auto" src="${esc(info.url)}"></video>
      <div class="player-err" id="pErr" hidden></div>
      <div class="player-bar">
        ${info.files.length > 1 ? `<label class="field"><span>Arquivo</span><select class="input" id="pFile">${info.files.map(f => `<option value="${f.i}" ${f.i === info.index ? 'selected' : ''}>${esc(f.path)} — ${fmtB(f.length)}</option>`).join('')}</select></label>` : ''}
        <label class="field"><span>Legenda</span><select class="input" id="pSub"><option value="">Sem legenda</option>${subsOpts}<option value="__local">Abrir arquivo .srt/.vtt do PC…</option></select></label>
        <div class="player-stat num" id="pStat">—</div>
        <button class="btn sm" id="pExt" title="Abre no VLC ou no player padrão do Windows">${ico('ext')} Player externo</button>
      </div>
      <p class="hint">Dica: o BugTorrent baixa primeiro a parte que você está assistindo. Pular para a frente faz ele priorizar o novo trecho. Para assistir do começo ao fim sem travar, ligue “download sequencial” no torrent (botão direito).</p>
      <input type="file" id="pLocal" accept=".srt,.vtt" hidden>
    </div>`
  const v = m.querySelector('#pv')
  v.onerror = () => {
    const e = m.querySelector('#pErr'); e.hidden = false
    e.innerHTML = `Este formato não toca no player embutido (ex.: AVI, ou MKV com vídeo H.265 / áudio AC3·DTS). Use <b>Player externo</b> (o VLC toca enquanto baixa).`
  }
  m.querySelector('#pExt').onclick = () => bt.call('open:path', info.diskPath).then(r => r && toast('Ainda não existe no disco — espere baixar um pouco'))
  const pf = m.querySelector('#pFile'); if (pf) pf.onchange = () => { closeModal(); playerModal(id, +pf.value) }
  const ps = m.querySelector('#pSub')
  ps.onchange = async () => {
    v.querySelectorAll('track').forEach(t => t.remove())
    if (ps.value === '__local') { m.querySelector('#pLocal').click(); return }
    if (ps.value) { try { addTrack(v, await (await fetch(ps.value)).arrayBuffer()) } catch { toast('Não consegui carregar a legenda') } }
  }
  m.querySelector('#pLocal').onchange = async e => { const f = e.target.files[0]; if (f) addTrack(v, await f.arrayBuffer()); ps.value = '' }
  const fileLen = (info.files.find(f => f.i === info.index) || {}).length || 0
  const stat = async () => {
    try {
      const d = await bt.call('details', id); const f = d.files.find(x => x.i === info.index); const r = S.rows.find(x => x.id === id) || {}
      if (f) m.querySelector('#pStat').textContent = `${pct(f.progress)} de ${fmtB(fileLen)} · ↓ ${fmtS(r.down || 0)} · ${r.peers + r.seeds || 0} pares`
    } catch {}
  }
  stat(); S.playerTimer = setInterval(stat, 2000)
}
function addTrack (v, buf) {
  let txt
  try { txt = new TextDecoder('utf-8', { fatal: true }).decode(buf) } catch { txt = new TextDecoder('windows-1252').decode(buf) }
  txt = txt.replace(/\r/g, '').replace(/^\uFEFF/, '')
  if (!/^WEBVTT/.test(txt)) txt = 'WEBVTT\n\n' + txt.replace(/(\d+:\d+:\d+),(\d+)/g, '$1.$2')
  const tr = document.createElement('track')
  tr.kind = 'subtitles'; tr.label = 'Legenda'; tr.srclang = 'pt'; tr.default = true
  tr.src = URL.createObjectURL(new Blob([txt], { type: 'text/vtt' }))
  v.appendChild(tr)
  tr.track.mode = 'showing'
}

function applyTheme (t) { document.documentElement.classList.toggle('light', t === 'light') }

let toastT
function toast (msg) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false
  clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true }, 3200)
}

// ---------- início ----------
;(async () => {
  S.settings = await bt.call('settings:get')
  applyTheme(S.settings.theme)
  renderToolbar(); renderHead(); renderSide(); renderTable(); renderDetails()
  onUpdate(await bt.call('snapshot'))
  bt.on('update', onUpdate)
  bt.on('toast', toast)
  bt.on('settings', s => { S.settings = s; renderToolbar() })
  bt.on('open-source', src => addSource(src))
})()
