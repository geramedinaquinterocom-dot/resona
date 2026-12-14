'use strict';
/* Resona — reproductor de música libre. Catálogo: Audius (API pública y gratuita). Sin anuncios. */
const API = 'https://api.audius.co/v1';
const APP = 'Resona';
const GENRES = ['Todo', 'Electronic', 'Hip-Hop/Rap', 'Pop', 'Rock', 'Latin', 'Lo-Fi', 'Ambient', 'Jazz', 'R&B/Soul'];

const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const audio = $('#audio');

/* ---------- Estado persistente ---------- */
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('resona.' + k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem('resona.' + k, JSON.stringify(v)); } catch {} };
const S = {
  liked: load('liked', []),
  lists: load('lists', {}),
  key: load('key', ''),
  queue: [], idx: -1, shuffle: false, repeat: 0, // 0 no, 1 lista, 2 pista
  view: 'home', genre: 'Todo', q: '', listOpen: null, libTab: 'liked'
};

/* ---------- Datos (Audius) ---------- */
function url(path, params = {}) {
  const u = new URL(API + path);
  u.searchParams.set('app_name', APP);
  if (S.key) u.searchParams.set('api_key', S.key);
  for (const [k, v] of Object.entries(params)) if (v) u.searchParams.set(k, v);
  return u.toString();
}
const norm = t => ({
  id: t.id, title: t.title, artist: t.user?.name || 'Artista',
  art: t.artwork?.['480x480'] || t.artwork?.['150x150'] || '', dur: t.duration || 0
});
async function getTracks(path, params) {
  const r = await fetch(url(path, params));
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const j = await r.json();
  return (j.data || []).filter(t => t.is_streamable !== false).map(norm);
}
const streamUrl = id => url(`/tracks/${id}/stream`);
const trending = g => getTracks('/tracks/trending', { time: 'week', limit: 40, genre: g === 'Todo' ? '' : g });
const search = q => getTracks('/tracks/search', { query: q, limit: 40 });

/* ---------- Utilidades UI ---------- */
const fmt = s => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2000); }
const isLiked = id => S.liked.some(t => t.id === id);
const PLAY = '▶', PAUSE = '⏸';
const ph = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#222536"/><path d="M3 5v0M4.5 3.5v3M6 2.5v5M7.5 4v2" stroke="#A3A7B7" stroke-width=".6" stroke-linecap="round"/></svg>');

function rows(tracks, ctx) {
  if (!tracks.length) return '';
  const cur = S.queue[S.idx]?.id;
  return '<ul class="list">' + tracks.map((t, i) => `
    <li class="row ${t.id === cur ? 'cur' : ''}">
      <button class="play" data-play="${i}" data-ctx="${ctx}" aria-label="Reproducir ${esc(t.title)}">
        <img src="${esc(t.art) || ph}" alt="" loading="lazy" onerror="this.src='${ph}'">
        <span class="txt"><b>${esc(t.title)}</b><small>${esc(t.artist)}${t.dur ? ' · ' + fmt(t.dur) : ''}</small></span>
      </button>
      <button class="icon" data-menu="${i}" data-ctx="${ctx}" aria-label="Más opciones">⋯</button>
    </li>`).join('') + '</ul>';
}
const skel = () => '<div class="skel"></div>'.repeat(7);

/* Las listas visibles se guardan por contexto para resolver los toques */
const ctxTracks = {};

/* ---------- Vistas ---------- */
const view = $('#view');

async function renderHome() {
  view.innerHTML = `<h2 class="sec">Tendencias de la semana</h2>
    <div class="chips" role="tablist">${GENRES.map(g => `<button class="chip ${g === S.genre ? 'on' : ''}" data-genre="${esc(g)}">${esc(g)}</button>`).join('')}</div>
    <div id="out">${skel()}</div>`;
  const out = $('#out');
  try {
    const t = await trending(S.genre);
    ctxTracks.home = t;
    out.innerHTML = t.length ? rows(t, 'home') : '<p class="empty">No hay canciones en este género por ahora.</p>';
  } catch (e) { out.innerHTML = errBox(renderHome); }
}

function errBox() {
  return `<div class="err"><p>No pude conectar con el catálogo. Revisa tu conexión a internet.</p><button class="btn" data-retry>Reintentar</button></div>`;
}

function renderSearch() {
  view.innerHTML = `<h2 class="sec">Buscar</h2>
    <input class="search" id="q" type="search" placeholder="Canciones o artistas" value="${esc(S.q)}" aria-label="Buscar" enterkeyhint="search">
    <div id="out">${S.q ? skel() : '<p class="empty">Escribe el nombre de una canción o un artista.</p>'}</div>`;
  const q = $('#q'); let timer;
  const run = async () => {
    S.q = q.value.trim(); const out = $('#out');
    if (!S.q) { out.innerHTML = '<p class="empty">Escribe el nombre de una canción o un artista.</p>'; return; }
    out.innerHTML = skel();
    try {
      const t = await search(S.q); if (q.value.trim() !== S.q) return;
      ctxTracks.search = t;
      out.innerHTML = t.length ? rows(t, 'search') : `<p class="empty">Sin resultados para “${esc(S.q)}”.</p>`;
    } catch { out.innerHTML = errBox(); }
  };
  q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 400); });
  if (S.q) run();
}

function renderLibrary() {
  if (S.listOpen) return renderList();
  const names = Object.keys(S.lists);
  view.innerHTML = `<h2 class="sec">Tu biblioteca</h2>
    <div class="chips"><button class="chip ${S.libTab === 'liked' ? 'on' : ''}" data-lib="liked">Favoritas</button>
    <button class="chip ${S.libTab === 'lists' ? 'on' : ''}" data-lib="lists">Listas</button></div>
    <div id="out"></div>`;
  const out = $('#out');
  if (S.libTab === 'liked') {
    ctxTracks.liked = S.liked;
    out.innerHTML = S.liked.length
      ? `<p><button class="btn" data-playall="liked">Reproducir todo</button></p>` + rows(S.liked, 'liked')
      : '<p class="empty">Aún no tienes favoritas. Toca ♡ en el reproductor para guardarlas.</p>';
  } else {
    out.innerHTML = `<p><button class="btn" data-newlist>Nueva lista</button></p>` +
      (names.length ? '<ul class="list">' + names.map(n => `<li class="row"><button class="play" data-open="${esc(n)}"><span class="txt"><b>${esc(n)}</b><small>${S.lists[n].length} canciones</small></span></button><button class="icon" data-dellist="${esc(n)}" aria-label="Borrar lista ${esc(n)}">🗑</button></li>`).join('') + '</ul>'
        : '<p class="empty">Crea tu primera lista para ordenar tu música.</p>');
  }
}
function renderList() {
  const n = S.listOpen, t = S.lists[n] || [];
  ctxTracks.list = t;
  view.innerHTML = `<p><button class="chip" data-back>← Biblioteca</button></p><h2 class="sec">${esc(n)}</h2>
    ${t.length ? `<p><button class="btn" data-playall="list">Reproducir todo</button></p>` + rows(t, 'list') : '<p class="empty">Esta lista está vacía. Usa ⋯ en cualquier canción para añadirla.</p>'}`;
}

function renderSettings() {
  view.innerHTML = `<h2 class="sec">Ajustes</h2>
    <label class="field">Clave de API de Audius (opcional)
      <input id="key" type="text" autocomplete="off" value="${esc(S.key)}" placeholder="Pega tu clave para más cuota">
    </label>
    <p><button class="btn" id="saveKey">Guardar</button></p>
    <p><small>La música viene de Audius, un catálogo abierto y gratuito. Esta app no muestra anuncios ni pide cuenta.</small></p>
    <p><button class="btn alt" id="wipe">Borrar favoritas y listas</button></p>`;
  $('#saveKey').onclick = () => { S.key = $('#key').value.trim(); save('key', S.key); toast('Guardado'); };
  $('#wipe').onclick = () => { if (confirm('¿Borrar todas tus favoritas y listas?')) { S.liked = []; S.lists = {}; save('liked', []); save('lists', {}); toast('Datos borrados'); } };
}

function go(v) {
  S.view = v; S.listOpen = null;
  document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.go === v));
  ({ home: renderHome, search: renderSearch, library: renderLibrary, settings: renderSettings })[v]();
  view.focus({ preventScroll: true }); window.scrollTo(0, 0);
}

/* ---------- Reproductor ---------- */
function playQueue(list, i) { S.queue = list.slice(); S.idx = i; playCurrent(); }
function playCurrent() {
  const t = S.queue[S.idx]; if (!t) return;
  audio.src = streamUrl(t.id);
  audio.play().catch(() => toast('No se pudo reproducir. Toca play otra vez.'));
  syncUI();
  if ('mediaSession' in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: t.artist, artwork: t.art ? [{ src: t.art, sizes: '480x480' }] : [] });
  }
}
function next(auto) {
  if (!S.queue.length) return;
  if (auto && S.repeat === 2) { audio.currentTime = 0; audio.play(); return; }
  let i;
  if (S.shuffle && S.queue.length > 1) { do { i = Math.floor(Math.random() * S.queue.length); } while (i === S.idx); }
  else { i = S.idx + 1; if (i >= S.queue.length) { if (S.repeat === 1 || !auto) i = 0; else { audio.pause(); syncUI(); return; } } }
  S.idx = i; playCurrent();
}
function prev() {
  if (audio.currentTime > 3 || S.idx <= 0) { audio.currentTime = 0; return; }
  S.idx--; playCurrent();
}
function toggle() { if (!audio.src) return; audio.paused ? audio.play() : audio.pause(); }

function syncUI() {
  const t = S.queue[S.idx]; const has = !!t;
  $('#mini').hidden = !has; if (!has) return;
  $('#miniArt').src = t.art || ph; $('#miniTitle').textContent = t.title; $('#miniArtist').textContent = t.artist;
  $('#fullArt').src = t.art || ph; $('#fullTitle').textContent = t.title; $('#fullArtist').textContent = t.artist;
  const L = $('#fullLike'); L.textContent = isLiked(t.id) ? '♥' : '♡'; L.classList.toggle('on', isLiked(t.id));
  $('#btnShuffle').classList.toggle('on', S.shuffle);
  const R = $('#btnRepeat'); R.classList.toggle('on', S.repeat > 0); R.textContent = S.repeat === 2 ? '⟲¹' : '⟲';
  playIcons();
  if (!$('#queuePanel').hidden) renderQueue();
  document.querySelectorAll('.row').forEach(r => r.classList.remove('cur'));
}
function playIcons() { const p = audio.paused; $('#miniPlay').textContent = p ? PLAY : PAUSE; $('#btnPlay').textContent = p ? PLAY : PAUSE; }
function renderQueue() {
  const q = $('#queuePanel');
  q.innerHTML = '<h3>Cola</h3><ul class="list">' + S.queue.map((t, i) => `<li class="row ${i === S.idx ? 'cur' : ''}"><button class="play" data-qplay="${i}"><img src="${esc(t.art) || ph}" alt="" onerror="this.src='${ph}'"><span class="txt"><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></span></button>${i !== S.idx ? `<button class="icon" data-qdel="${i}" aria-label="Quitar de la cola">✕</button>` : ''}</li>`).join('') + '</ul>';
}

audio.addEventListener('play', playIcons); audio.addEventListener('pause', playIcons);
audio.addEventListener('ended', () => next(true));
audio.addEventListener('error', () => { if (audio.src) { toast('Esta canción no está disponible. Saltando…'); setTimeout(() => next(true), 800); } });
audio.addEventListener('timeupdate', () => {
  const d = audio.duration || S.queue[S.idx]?.dur || 0, c = audio.currentTime;
  $('#miniProg').style.width = d ? (c / d * 100) + '%' : '0';
  const sk = $('#seek'); if (!sk.dataset.drag) sk.value = d ? c / d * 1000 : 0;
  $('#tCur').textContent = fmt(c); $('#tDur').textContent = fmt(d);
});
const sk = $('#seek');
sk.addEventListener('input', () => { sk.dataset.drag = 1; });
sk.addEventListener('change', () => { const d = audio.duration || 0; if (d) audio.currentTime = sk.value / 1000 * d; delete sk.dataset.drag; });

if ('mediaSession' in navigator) {
  const ms = navigator.mediaSession;
  ms.setActionHandler('play', () => audio.play()); ms.setActionHandler('pause', () => audio.pause());
  ms.setActionHandler('previoustrack', prev); ms.setActionHandler('nexttrack', () => next(false));
}

/* ---------- Menús y acciones ---------- */
function toggleLike(t) {
  if (isLiked(t.id)) { S.liked = S.liked.filter(x => x.id !== t.id); toast('Quitada de favoritas'); }
  else { S.liked.unshift(t); toast('Añadida a favoritas'); }
  save('liked', S.liked); syncUI();
}
function openSheet(html) { const s = $('#sheet'); s.innerHTML = `<div>${html}</div>`; s.hidden = false; }
function closeSheet() { $('#sheet').hidden = true; }
function trackMenu(t) {
  const names = Object.keys(S.lists);
  openSheet(`<b>${esc(t.title)}</b><small> · ${esc(t.artist)}</small>
    <button class="opt" data-act="queue">Añadir a la cola</button>
    <button class="opt" data-act="like">${isLiked(t.id) ? 'Quitar de favoritas' : 'Añadir a favoritas'}</button>
    ${names.map(n => `<button class="opt" data-act="addto" data-n="${esc(n)}">Añadir a “${esc(n)}”</button>`).join('')}
    <button class="opt" data-act="newlist">Añadir a una lista nueva…</button>`);
  $('#sheet').onclick = e => {
    const b = e.target.closest('[data-act]'); if (!b) { if (e.target.id === 'sheet') closeSheet(); return; }
    const a = b.dataset.act;
    if (a === 'queue') { S.queue.push(t); if (S.idx < 0) { S.idx = 0; playCurrent(); } toast('Añadida a la cola'); }
    if (a === 'like') toggleLike(t);
    if (a === 'addto') addToList(b.dataset.n, t);
    if (a === 'newlist') { const n = (prompt('Nombre de la lista') || '').trim(); if (n) { S.lists[n] ??= []; addToList(n, t); } }
    closeSheet();
  };
}
function addToList(n, t) {
  const l = S.lists[n] ??= [];
  if (l.some(x => x.id === t.id)) return toast('Ya estaba en la lista');
  l.push(t); save('lists', S.lists); toast(`Añadida a “${n}”`);
}

/* ---------- Eventos globales ---------- */
document.addEventListener('click', e => {
  const c = e.target.closest('button'); if (!c) return;
  const d = c.dataset;
  if (d.go) return go(d.go);
  if (d.genre) { S.genre = d.genre; return renderHome(); }
  if (d.play != null) return playQueue(ctxTracks[d.ctx], +d.play);
  if (d.menu != null) return trackMenu(ctxTracks[d.ctx][+d.menu]);
  if (d.retry != null) return go(S.view);
  if (d.lib) { S.libTab = d.lib; return renderLibrary(); }
  if (d.playall) return playQueue(ctxTracks[d.playall], 0);
  if (d.newlist != null) { const n = (prompt('Nombre de la lista') || '').trim(); if (n) { S.lists[n] ??= []; save('lists', S.lists); renderLibrary(); } return; }
  if (d.open) { S.listOpen = d.open; return renderLibrary(); }
  if (d.back != null) { S.listOpen = null; return renderLibrary(); }
  if (d.dellist) { if (confirm(`¿Borrar la lista “${d.dellist}”?`)) { delete S.lists[d.dellist]; save('lists', S.lists); renderLibrary(); } return; }
  if (d.qplay) { S.idx = +d.qplay; return playCurrent(); }
  if (d.qdel) { const i = +d.qdel; S.queue.splice(i, 1); if (i < S.idx) S.idx--; return renderQueue(); }
});
$('#miniPlay').onclick = toggle; $('#btnPlay').onclick = toggle;
$('#btnNext').onclick = () => next(false); $('#btnPrev').onclick = prev;
$('#btnShuffle').onclick = () => { S.shuffle = !S.shuffle; syncUI(); };
$('#btnRepeat').onclick = () => { S.repeat = (S.repeat + 1) % 3; syncUI(); };
$('#fullLike').onclick = () => { const t = S.queue[S.idx]; if (t) toggleLike(t); };
$('#miniOpen').onclick = () => { $('#full').hidden = false; };
$('#fullClose').onclick = () => { $('#full').hidden = true; };
$('#fullQueue').onclick = () => { const q = $('#queuePanel'); q.hidden = !q.hidden; if (!q.hidden) renderQueue(); };
document.addEventListener('keydown', e => {
  if (e.target.matches('input')) return;
  if (e.code === 'Space') { e.preventDefault(); toggle(); }
  if (e.key === 'Escape') { closeSheet(); $('#full').hidden = true; }
});

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
go('home');
