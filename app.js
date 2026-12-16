'use strict';
/* =========================================================================
   Sintonia — o "Spotify" privado do Miguel e dos amigos
   Partes: utilitários · base de dados · catálogo · perfil · leitor · visual
           · letras · salas · quiz · wrapped · ecrãs · ações · arranque
   ========================================================================= */

const CFG = window.SINTONIA_CONFIG || {};
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const IS_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const fmt = s => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const slug = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
function rng(seed) { let a = hash(seed); return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const baralhar = (arr, r = Math.random) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ls = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem espaço */ } },
};
const hoje = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const minutos = s => Math.round((s || 0) / 60);
const pl = n => `${n} ${n === 1 ? 'música' : 'músicas'}`;
const numPT = n => Number(n || 0).toLocaleString('pt-PT');

function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast'; t.textContent = msg;
  $('#toasts').append(t);
  setTimeout(() => t.classList.add('sai'), 2600);
  setTimeout(() => t.remove(), 3100);
}

/* ---------- ícones ---------- */
const PATHS = {
  play: ['M8 5.5v13l10.5-6.5z', 1], pausa: ['M7 5h3.5v14H7zM13.5 5H17v14h-3.5z', 1],
  seg: ['M6 6l9 6-9 6zM16 6h2.2v12H16z', 1], ant: ['M18 6l-9 6 9 6zM5.8 6H8v12H5.8z', 1],
  alea: ['M3 7h3.5c2 0 3.2 1 4.3 2.6l2.4 4.8C14.3 16 15.5 17 17.5 17H21M3 17h3.5c1.4 0 2.4-.5 3.2-1.4M14.3 8.4C15 7.5 16 7 17.5 7H21M18 4l3 3-3 3M18 14l3 3-3 3'],
  rep: ['M4 11V9a2 2 0 0 1 2-2h13M16 4l3 3-3 3M20 13v2a2 2 0 0 1-2 2H5M8 20l-3-3 3-3'],
  cor: ['M12 20s-7-4.4-9.2-9C1.4 8 3.3 4.5 6.8 4.5c2 0 3.4 1.1 4.2 2.4.8-1.3 2.2-2.4 4.2-2.4 3.5 0 5.4 3.5 4 6.5C19 15.6 12 20 12 20z'],
  corf: ['M12 20s-7-4.4-9.2-9C1.4 8 3.3 4.5 6.8 4.5c2 0 3.4 1.1 4.2 2.4.8-1.3 2.2-2.4 4.2-2.4 3.5 0 5.4 3.5 4 6.5C19 15.6 12 20 12 20z', 1],
  casa: ['M4 10.5L12 4l8 6.5V20h-5.5v-5.5h-5V20H4z'],
  lupa: ['M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5L20 20'],
  bib: ['M5 4v16M10 4v16M15 4.5l4 15'],
  amigos: ['M12 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM5.5 20c.6-3.5 3.3-5.5 6.5-5.5s5.9 2 6.5 5.5'],
  sala: ['M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.6-3.5 3.3-5.5 6.5-5.5s5.9 2 6.5 5.5M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.8c2 .7 3.2 2.5 3.5 5.2'],
  jogo: ['M7 9v4M5 11h4M15.5 10h.01M18 12h.01M6.5 6h11A4.5 4.5 0 0 1 22 10.5v1A5.5 5.5 0 0 1 12.7 16H11.3A5.5 5.5 0 0 1 2 11.5v-1A4.5 4.5 0 0 1 6.5 6z'],
  baixo: ['M6 9l6 6 6-6'], mais: ['M12 5v14M5 12h14'], fechar: ['M6 6l12 12M18 6L6 18'],
  pontos: ['M5 12h.01M12 12h.01M19 12h.01'],
  letra: ['M4 6h16M4 11h10M4 16h13'], fila: ['M4 6h12M4 11h12M4 16h7M16.5 14v6l4.5-3z'],
  enviar: ['M4 12l16-8-6 16-2.5-6.5z'], partilhar: ['M12 4v11M8 8l4-4 4 4M5 14v5h14v-5'],
  vol: ['M4 9.5h3.5L12 6v12l-4.5-3.5H4zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11'],
  disco: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z'],
  lapis: ['M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4'], sair: ['M14 4h5v16h-5M10 8l-4 4 4 4M6 12h11'],
  estrela: ['M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.8z'],
  radio: ['M4 9h16v11H4zM7 9l9-5M8 14.5a1.5 1.5 0 1 0 0 .01M13 13h4M13 16h4'],
  lixo: ['M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13'],
  pedido: ['M9 18V6l10-2v12M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM19 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z'],
  visto: ['M5 12.5l4.5 4.5L19 7.5'],
  brilho: ['M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z'],
  fones: ['M4 15v-3a8 8 0 0 1 16 0v3M4 14h3v6H5.5A1.5 1.5 0 0 1 4 18.5zM20 14h-3v6h1.5a1.5 1.5 0 0 0 1.5-1.5z'],
  alvo: ['M20 12a8 8 0 1 1-8-8M16 12a4 4 0 1 1-4-4M12 12l7-7M15 4.5V9h4.5'],
  gota: ['M12 3.5c3.5 4.2 6 7.2 6 10.3a6 6 0 0 1-12 0c0-3.1 2.5-6.1 6-10.3z'],
  lua: ['M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z'],
  sol: ['M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6'],
  raio: ['M13 3L5 13.5h5.5L9.5 21 19 10h-6z'],
  hoje: ['M4 7h16v13H4zM4 11h16M8 4v4M16 4v4'],
  mudo: ['M4 9.5h3.5L12 6v12l-4.5-3.5H4zM16 9.5l5 5M21 9.5l-5 5'],
};
const ic = (n, cls = '') => { const [d, f] = PATHS[n] || PATHS.pontos; return `<svg class="ic ${f ? 'f' : ''} ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`; };

/* =========================================================================
   BASE DE DADOS — Firestore (REST) ou, sem ligação, só neste aparelho
   ========================================================================= */
const DB = (() => {
  const fsc = CFG.firestore || {};
  const BASE = fsc.base || (fsc.projeto ? `https://firestore.googleapis.com/v1/projects/${fsc.projeto}/databases/(default)/documents` : '');
  const PRE = CFG.prefixo || 'sintonia_';
  let modo = BASE ? 'nuvem' : 'local';
  let amostras = [], offset = 0;
  const url = (p, q = '') => `${BASE}/${PRE}${p}?${[fsc.chave ? 'key=' + fsc.chave : '', q].filter(Boolean).join('&')}`;
  const enc = o => ({ fields: { json: { stringValue: JSON.stringify(o) }, ts: { integerValue: String(Math.round(o.ts || Date.now())) } } });
  const dec = d => { try { const o = JSON.parse(d.fields.json.stringValue); o._id = decodeURIComponent(d.name.split('/').pop()); return o; } catch { return null; } };
  const tempo = s => Date.parse(String(s).replace(/(\.\d{3})\d+/, '$1'));
  async function pedir(metodo, u, corpo) {
    const t0 = performance.now(), w0 = Date.now();
    const txt = corpo ? JSON.stringify(corpo) : undefined;
    const r = await fetch(u, { method: metodo, headers: corpo ? { 'Content-Type': 'application/json' } : undefined, body: txt, cache: 'no-store', keepalive: !!txt && txt.length < 60000 });
    if (r.status === 404) return null;
    if (!r.ok) { const e = new Error('HTTP ' + r.status); e.status = r.status; throw e; }
    const j = await r.json();
    if (metodo !== 'GET' && j && j.updateTime) {
      const rtt = performance.now() - t0;
      const s = tempo(j.updateTime);
      if (!isNaN(s)) {
        amostras = [...amostras, { rtt, off: s - (w0 + rtt / 2) }].slice(-8);
        offset = amostras.reduce((a, b) => (b.rtt < a.rtt ? b : a)).off;
      }
    }
    return j;
  }
  const LK = 'sintonia_dados_locais';
  const local = {
    async get(col, id) { const o = ls.get(LK, {})[col]?.[id]; return o ? { ...o, _id: id } : null; },
    async set(col, id, o) { const d = ls.get(LK, {}); (d[col] ||= {})[id] = { ...o, _id: undefined }; ls.set(LK, d); return o; },
    async add(col, o) { const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7); await local.set(col, id, o); return id; },
    async novos(col, ts) { return (await local.list(col, { limite: 200 })).filter(o => (o.ts || 0) > ts).sort((a, b) => a.ts - b.ts); },
    async list(col, { limite = 50 } = {}) { return Object.entries(ls.get(LK, {})[col] || {}).map(([id, o]) => ({ ...o, _id: id })).sort((a, b) => (b.ts || 0) - (a.ts || 0)).slice(0, limite); },
  };
  const nuvem = {
    async get(col, id) { const j = await pedir('GET', url(`${col}/${encodeURIComponent(id)}`)); return j ? dec(j) : null; },
    async set(col, id, o) { const c = { ...o }; delete c._id; await pedir('PATCH', url(`${col}/${encodeURIComponent(id)}`), enc(c)); return o; },
    async add(col, o) { const j = await pedir('POST', url(col), enc(o)); return decodeURIComponent(j.name.split('/').pop()); },
    // Só as mensagens mais recentes que `ts` (o Firestore cobra por cada documento lido, por isso nunca se relê a conversa toda).
    async novos(col, ts) {
      const seg = col.split('/'), id = seg.pop();
      const pai = seg.length ? `${BASE}/${PRE}${seg.join('/')}` : BASE;
      const j = await pedir('POST', `${pai}:runQuery${fsc.chave ? '?key=' + fsc.chave : ''}`, { structuredQuery: { from: [{ collectionId: id }], where: { fieldFilter: { field: { fieldPath: 'ts' }, op: 'GREATER_THAN', value: { integerValue: String(Math.round(ts)) } } }, orderBy: [{ field: { fieldPath: 'ts' }, direction: 'ASCENDING' }], limit: 60 } });
      return (Array.isArray(j) ? j : []).filter(x => x.document).map(x => dec(x.document)).filter(Boolean);
    },
    async list(col, { limite = 50 } = {}) {
      const j = await pedir('GET', url(col, `pageSize=${limite}&orderBy=${encodeURIComponent('ts desc')}`));
      return ((j && j.documents) || []).map(dec).filter(Boolean);
    },
  };
  const api = {
    get modo() { return modo; },
    agora: () => Date.now() + (modo === 'nuvem' ? offset : 0),
    async iniciar() {
      if (modo !== 'nuvem') return;
      try { await pedir('PATCH', url('sistema/ping'), enc({ ts: Date.now() })); }
      catch (e) { console.warn('Sem acesso ao Firestore, a guardar só neste aparelho.', e); modo = 'local'; }
    },
  };
  for (const k of ['get', 'set', 'add', 'list', 'novos']) api[k] = (...a) => (modo === 'nuvem' ? nuvem : local)[k](...a);
  return api;
})();

/* =========================================================================
   CATÁLOGO
   ========================================================================= */
let MUS = [], POR_ID = {}, ARTISTAS = {}, ALBUNS = {};
const separarArtistas = a => String(a || '').split(/\s*(?:&|,|\bfeat\.?|\bft\.?|\bx\b|\se\s)\s*/i).map(s => s.trim()).filter(Boolean);
/* Um álbum só aparece quando TODAS as faixas estão cá: cada MP3 diz "faixa n de N" nas etiquetas,
   e só se contam os álbuns em que existem as faixas 1 a N (em cada disco). */
function montarAlbuns() {
  for (const k of Object.keys(ALBUNS)) delete ALBUNS[k];
  const grupos = {};
  for (const m of MUS) if (m.ak) (grupos[m.ak] ||= []).push(m);
  for (const [k, ms] of Object.entries(grupos)) {
    const discos = {};
    for (const m of ms) (discos[m.dk || 1] ||= []).push(m);
    const completo = Object.values(discos).every(d => {
      const de = d[0].de; if (!de || de < 2) return false;
      const ns = new Set(d.map(x => x.n));
      for (let i = 1; i <= de; i++) if (!ns.has(i)) return false;
      return true;
    });
    if (completo) ALBUNS[k] = [...ms].sort((a, b) => (a.dk || 1) - (b.dk || 1) || a.n - b.n).map(x => x.id);
  }
}
async function carregarCatalogo() {
  const r = await fetch('musicas.json', { cache: 'no-cache' });
  MUS = await r.json();
  for (const m of MUS) {
    POR_ID[m.id] = m;
    m.artistas = separarArtistas(m.a);
    if (!m.artistas.length) m.artistas = [m.a];
    m.chave = norm(`${m.t} ${m.a} ${m.al}`);
    m.ak = m.al ? `${m.aa || m.artistas[0]}|${m.al}` : null;
    for (const a of m.artistas) (ARTISTAS[a] ||= []).push(m.id);
  }
  montarAlbuns();
}
const CAPAS_GER = {};
/* Músicas num armazém externo (outro repositório) têm endereço completo: precisam de crossorigin para o analisador do som funcionar */
function fonteAudio(m) { if (/^https?:/.test(m.f)) audio.crossOrigin = 'anonymous'; else audio.removeAttribute('crossorigin'); audio.src = m.f; }
function capa(m) {
  if (!m) return '';
  if (m.c) return m.c;
  if (CAPAS_GER[m.id]) return CAPAS_GER[m.id];
  const h = hash(m.a + m.t), h1 = 8 + h % 40, h2 = (h1 + 330 + (h >> 8) % 50) % 360;
  const ini = esc((m.t.match(/[\p{L}\p{N}]/u) || ['♪'])[0].toUpperCase());
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 300 300'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='hsl(${h1},60%,44%)'/><stop offset='1' stop-color='hsl(${h2},50%,14%)'/></linearGradient></defs><rect width='300' height='300' fill='url(#g)'/><circle cx='${190 + h % 70}' cy='${80 + (h >> 4) % 70}' r='${60 + (h >> 6) % 50}' fill='rgba(255,236,210,.09)'/><text x='26' y='266' font-family='Georgia,serif' font-size='130' fill='rgba(250,234,212,.9)'>${ini}</text><text x='30' y='48' font-family='Arial,sans-serif' font-size='${m.a.length > 13 ? 13 : 18}' letter-spacing='${m.a.length > 13 ? 1 : 2}' fill='rgba(250,234,212,.6)'>${esc(m.a.slice(0, 22).toUpperCase())}</text></svg>`;
  return (CAPAS_GER[m.id] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
}
function capaArtista(a) { const ids = ARTISTAS[a] || []; const m = ids.map(id => POR_ID[id]).find(x => x.c) || POR_ID[ids[0]]; return capa(m); }
const CORES = {};
function corDe(m) {
  return new Promise(res => {
    if (!m) return res([200, 120, 60]);
    if (CORES[m.id]) return res(CORES[m.id]);
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement('canvas'); c.width = c.height = 24;
        const x = c.getContext('2d'); x.drawImage(img, 0, 0, 24, 24);
        const d = x.getImageData(0, 0, 24, 24).data;
        let r = 0, g = 0, b = 0, w = 0;
        for (let i = 0; i < d.length; i += 4) {
          const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]), l = mx / 255;
          const wt = ((mx - mn) / 255 + .04) * (l > .18 && l < .96 ? 1 : .15);
          r += d[i] * wt; g += d[i + 1] * wt; b += d[i + 2] * wt; w += wt;
        }
        let cor = [r / w, g / w, b / w];
        const mx = Math.max(...cor); if (mx < 120) cor = cor.map(v => v * 120 / mx);
        res(CORES[m.id] = cor.map(v => Math.round(Math.min(235, v))));
      } catch { res([200, 120, 60]); }
    };
    img.onerror = () => res([200, 120, 60]);
    img.src = capa(m);
  });
}
let COR = [232, 131, 58];
const aplicarCor = c => { COR = c; document.documentElement.style.setProperty('--cor', c.join(' ')); };
// fundo vivo: a capa da música que toca, muito desfocada, com troca suave entre duas camadas
let ambN = 0;
function aplicarAmbiente(m) {
  const cam = $$('#ambiente i'); if (!m || cam.length < 2) return;
  ambN = 1 - ambN;
  cam[ambN].style.backgroundImage = `url("${capa(m).replace(/"/g, '%22')}")`;
  cam[ambN].classList.add('on'); cam[1 - ambN].classList.remove('on');
}

/* =========================================================================
   PERFIL
   ========================================================================= */
let EU = null, PERFIS = [];
const EMOJIS = ['🎧', '🎸', '🥁', '🎷', '🎺', '🎹', '🪩', '🌴', '🌙', '☀️', '🔥', '🌊', '🦜', '🐆', '🍉', '⚽', '🍷', '✨'];
const CORES_AV = ['#e8833a', '#c9563c', '#d4a24c', '#8fae6b', '#5e9c8f', '#6b8fc2', '#9a74b8', '#c26b8f', '#b08968', '#e0b994'];
/* Reposição das estatísticas (pedido do Miguel, 15/12/2026): cada perfil, ao ser aberto pela primeira vez depois desta data, fica com
   ouvidas, tempo, recentes, artistas ouvidos e pontos do quiz a zero. Gostos e playlists NÃO se mexem. Para repor outra vez, mudar a data. */
const STATS_RESET = '2026-12-15';
function normPerfil(p) {
  p.likes ||= []; p.playlists ||= []; p.plays ||= {}; p.seg ||= 0; p.recentes ||= []; p.artSeg ||= {};
  p.bingo ||= { v: 0, j: 0 }; p.trunfo ||= { v: 0, j: 0 }; p.quiz ||= {}; p.quiz.melhor ||= 0; p.quiz.jogos ||= 0; p.quiz.dias ||= {};
  if (p.statsReset !== STATS_RESET) { p.plays = {}; p.seg = 0; p.recentes = []; p.artSeg = {}; p.quiz = { melhor: 0, jogos: 0, dias: {} }; p.statsReset = STATS_RESET; }
  return p;
}
async function carregarPerfis() {
  try { PERFIS = (await DB.list('perfis', { limite: 100 })).map(normPerfil); } catch (e) { console.warn(e); }
  const i = EU ? PERFIS.findIndex(p => p._id === EU._id) : -1;
  if (i >= 0) PERFIS[i] = EU;
  montarPlaylists();
  return PERFIS;
}
let guardarT = null;
function guardarEu(ja) {
  if (!EU) return;
  EU.ts = DB.agora();
  clearTimeout(guardarT);
  const f = () => DB.set('perfis', EU._id, EU).catch(e => console.warn('perfil', e));
  if (ja) return f();
  guardarT = setTimeout(f, 2500);
}
const avatar = (p, cls = '') => {
  const m = p?.capaId && typeof POR_ID !== 'undefined' ? POR_ID[p.capaId] : null;
  const ini = esc((p?.nome || '?').trim().charAt(0).toUpperCase());
  return `<span class="av ${cls}" style="--c:${esc(p?.cor || '#3a2d23')}">${m ? `<img src="${esc(capa(m))}" alt="" loading="lazy">` : ini}</span>`;
};
const perfilDe = uid => (EU && EU._id === uid ? EU : PERFIS.find(p => p._id === uid));
const gostei = id => !!EU && EU.likes.includes(id);
function alternarGosto(id) {
  if (!EU || !id) return;
  const ja = gostei(id);
  EU.likes = ja ? EU.likes.filter(x => x !== id) : [id, ...EU.likes];
  guardarEu();
  toast(ja ? 'Removida das tuas músicas.' : 'Guardada nas músicas de que gostas.');
  atualizarCoracoes();
  if (!ja) $$(`[data-a=gosto][data-id="${id}"] .ic`).forEach(e => e.classList.add('pop'));
}

/* =========================================================================
   LEITOR
   ========================================================================= */
const audio = $('#audio');
const PL = { fila: [], idx: -1, aleatorio: false, repetir: 'nao', fonte: '' };
let carregadoId = null;
const atual = () => POR_ID[PL.fila[PL.idx]];
const podeControlar = () => !SALA.code || SALA.anf;
const LISTAS = {}; let nLista = 0;
function regLista(ids, fonte) { const k = 'l' + (++nLista); LISTAS[k] = { ids, fonte }; if (nLista > 400) delete LISTAS['l' + (nLista - 400)]; return k; }

function tocarLista(ids, i = 0, fonte = '') {
  ids = ids.filter(id => POR_ID[id]);
  if (!ids.length) return;
  if (QZ.ativo) quizParar();
  if (BG.ativo) bgParar();
  if (SALA.code && !SALA.anf) { pedirNaSala(ids[i]); return; }
  PL.fonte = fonte;
  if (PL.aleatorio) { const p = ids[i]; PL.fila = [p, ...baralhar(ids.filter((_, k) => k !== i))]; PL.idx = 0; }
  else { PL.fila = [...ids]; PL.idx = i; }
  carregar(atual(), 0, true);
}
function carregar(m, pos = 0, tocar = true) {
  if (!m) return;
  const nova = carregadoId !== m.id;
  if (nova) {
    fonteAudio(m); carregadoId = m.id;
    ouvidoSeg = 0; contado = false; ultT = null;
    corDe(m).then(c => { if (carregadoId === m.id) aplicarCor(c); });
    paletaDe(m).then(p => { if (carregadoId === m.id) paletaAplicar(p); });
    aplicarAmbiente(m);
    calcularEnv(m);
    carregarLetra(m);
    sessaoMedia(m);
  }
  const por = () => { try { if (Math.abs(audio.currentTime - pos) > .4) audio.currentTime = pos; } catch { /* ainda não */ } };
  if (audio.readyState >= 1) por(); else audio.addEventListener('loadedmetadata', por, { once: true });
  if (tocar) tocarAudio(); else if (!audio.paused) audio.pause();
  desenharBarra(); desenharNP(); marcarLinhaAtiva();
  if (nova) marcarAgora();
}
async function tocarAudio() {
  ligarAnalisador();
  try {
    if (actx && actx.state === 'suspended') await actx.resume();
    await audio.play();
    if (SALA.code) SALA.bloqueado = false;
  } catch (e) {
    if (e.name === 'NotAllowedError' && SALA.code && !SALA.anf) { SALA.bloqueado = true; mostrarDesbloqueio(); }
  }
}
function alternarPlay() {
  if (!atual()) { const ids = baralhar(MUS.map(m => m.id)); tocarLista(ids, 0, 'Aleatório'); return; }
  if (!podeControlar()) return avisoSala();
  if (audio.paused) tocarAudio(); else audio.pause();
}
function radio(base, n = 6) {
  const usados = new Set(PL.fila);
  const arts = base ? base.artistas : [];
  const mesmo = baralhar(arts.flatMap(a => ARTISTAS[a] || [])).filter(id => !usados.has(id));
  const gostos = baralhar(EU ? EU.likes : []).filter(id => !usados.has(id) && POR_ID[id]);
  const resto = baralhar(MUS.map(m => m.id)).filter(id => !usados.has(id));
  return [...new Set([...mesmo.slice(0, 2), ...gostos.slice(0, 2), ...resto])].slice(0, n);
}
function seguinte(auto = false) {
  if (!PL.fila.length) return;
  if (!podeControlar()) return avisoSala();
  if (auto && PL.repetir === 'uma') { audio.currentTime = 0; tocarAudio(); return; }
  if (PL.idx < PL.fila.length - 1) PL.idx++;
  else if (PL.repetir === 'todas') PL.idx = 0;
  else { PL.fila.push(...radio(atual())); PL.idx++; if (!PL.fonte.startsWith('Rádio')) PL.fonte = 'Rádio · a continuar'; }
  if (SALA.code && PL.idx > 30) { PL.fila = PL.fila.slice(PL.idx - 20); PL.idx = 20; }
  carregar(atual(), 0, true);
  salaPublicar();
}
function anterior() {
  if (!podeControlar()) return avisoSala();
  if (audio.currentTime > 4 || PL.idx <= 0) { audio.currentTime = 0; salaPublicar(); return; }
  PL.idx--; carregar(atual(), 0, true); salaPublicar();
}
function tocarASeguir(id) {
  if (SALA.code && !SALA.anf) return pedirNaSala(id);
  if (!atual()) return tocarLista([id], 0, 'Fila');
  PL.fila.splice(PL.idx + 1, 0, id); toast('Vai tocar a seguir.'); salaPublicar(); desenharNP();
}
function adicionarFila(id) {
  if (SALA.code && !SALA.anf) return pedirNaSala(id);
  if (!atual()) return tocarLista([id], 0, 'Fila');
  PL.fila.push(id); toast('Adicionada à fila.'); salaPublicar(); desenharNP();
}
function procurar(seg) {
  if (!podeControlar()) return avisoSala();
  if (isFinite(seg)) { audio.currentTime = Math.max(0, seg); salaPublicar(); }
}

/* contagem de audições e minutos */
let ouvidoSeg = 0, contado = false, ultT = null;
audio.addEventListener('timeupdate', () => {
  const t = audio.currentTime;
  if (ultT != null && !audio.paused && !QZ.ativo && EU) {
    const dt = t - ultT;
    if (dt > 0 && dt < 1.6) {
      ouvidoSeg += dt; EU.seg += dt;
      const m = atual();
      if (m) {
        EU.artSeg[m.artistas[0]] = (EU.artSeg[m.artistas[0]] || 0) + dt;
        if (!contado && ouvidoSeg >= Math.min(30, (m.d || 60) * .5)) { contado = true; contarPlay(m); }
      }
    }
  }
  ultT = t;
  atualizarProgresso();
});
function contarPlay(m) {
  EU.plays[m.id] = (EU.plays[m.id] || 0) + 1;
  EU.recentes = [m.id, ...EU.recentes.filter(x => x !== m.id)].slice(0, 24);
  guardarEu();
}
function marcarAgora() {
  if (!EU || QZ.ativo) return;
  const m = atual();
  EU.agora = m ? { id: m.id, ts: DB.agora(), tocando: !audio.paused, pos: Math.round((audio.currentTime || 0) * 10) / 10, sala: SALA.code || null } : null;
  guardarEu(true); // logo, para o painel "A ouvir" dos outros mostrar quase em tempo real
}
let seekAgoraT = null;
audio.addEventListener('seeked', () => { clearTimeout(seekAgoraT); seekAgoraT = setTimeout(marcarAgora, 800); });
setInterval(() => { if (!audio.paused && !QZ.ativo) marcarAgora(); }, 90000);

audio.addEventListener('play', () => { document.body.classList.add('tocando'); fundoIniciar(); desenharBarra(); desenharNP(); marcarAgora(); });
audio.addEventListener('pause', () => { document.body.classList.remove('tocando'); desenharBarra(); desenharNP(); marcarAgora(); if (SALA.anf) salaPublicar(); });
audio.addEventListener('playing', () => { if (SALA.anf) salaPublicar(); });
audio.addEventListener('seeked', () => { if (SALA.anf && !audio.paused) salaPublicar(); });
audio.addEventListener('ended', () => { if (QZ.ativo || SINC.ativo) return; if (podeControlar()) seguinte(true); });
audio.addEventListener('loadedmetadata', atualizarProgresso);
audio.addEventListener('error', () => { if (audio.src && !QZ.ativo) toast('Não consegui abrir este ficheiro de música.'); });

function sessaoMedia(m) {
  if (!('mediaSession' in navigator)) return;
  try {
    const src = new URL(capa(m), location.href).href;
    navigator.mediaSession.metadata = new MediaMetadata({ title: m.t, artist: m.a, album: m.al || 'Sintonia', artwork: m.c ? [{ src, sizes: '512x512' }] : [] });
    const h = { play: () => alternarPlay(), pause: () => alternarPlay(), nexttrack: () => seguinte(), previoustrack: () => anterior(), seekto: d => procurar(d.seekTime) };
    for (const [k, f] of Object.entries(h)) { try { navigator.mediaSession.setActionHandler(k, f); } catch { /* não suportado */ } }
  } catch { /* ignorar */ }
}

/* =========================================================================
   FUNDO QUE DANÇA COM A MÚSICA
   Lê graves, médios e agudos da música que está mesmo a tocar (analisador de áudio) e mexe as luzes do fundo ao ritmo.
   Não faz pedidos à rede. No iPhone (onde o analisador não pode ser ligado) calcula-se uma vez por música um "mapa" das batidas
   a partir do ficheiro e segue-se o tempo da música. Pára sozinho em pausa, com o separador escondido ou com "reduzir movimento".
   ========================================================================= */
let anFundo = null, fFundo = null, ENV = null, fundoRAF = null, fundoT = 0;
const REDUZ = matchMedia('(prefers-reduced-motion: reduce)');
/* telemóvel / ecrã tátil: modo leve (sem fundo a dançar, sem desfoques pesados) para ficar sempre suave */
const LEVE = matchMedia('(max-width: 820px), (pointer: coarse)').matches;
if (LEVE) document.documentElement.classList.add('leve');
const AMB = { g: 0, m: 0, a: 0, b: 0, pg: .05, pm: .05, pa: .05, ug: 0, um: 0, ua: 0, dg: .01, dm: .01, da: .01, mediaG: 0, ultB: 0 };
function fundoLoop(t) {
  fundoRAF = null;
  const amb = $('#ambiente'); if (!amb || REDUZ.matches || document.hidden) return;
  const dt = Math.min(.05, Math.max(.001, ((t || performance.now()) - (fundoT || t - 16)) / 1000)); fundoT = t || performance.now();
  const toca = !audio.paused;
  let g = 0, m = 0, a = 0;
  if (toca) {
    if (anFundo) {
      anFundo.getByteFrequencyData(fFundo);
      const med = (i0, i1) => { let z = 0; for (let i = i0; i < i1; i++) z += fFundo[i]; return z / ((i1 - i0) * 255); };
      g = med(1, 7); m = med(7, 47); a = med(47, 230);
    } else if (ENV) {
      const i = Math.min(Math.floor(audio.currentTime * 50), ENV.length / 3 - 1) * 3;
      if (i >= 0) { g = ENV[i]; m = ENV[i + 1]; a = ENV[i + 2]; }
    } else { const s = performance.now() / 1000; g = .25 + .2 * Math.sin(s * 2.4); m = .2 + .1 * Math.sin(s * 1.3); a = .15 + .1 * Math.sin(s * 3.1); }
  }
  // cada faixa é medida contra o seu próprio nível recente: o que mexe é o que sobe acima da média (batidas, ataques), não o volume parado
  const norm1 = (k, x) => {
    AMB['p' + k] = Math.max(AMB['p' + k] * (1 - dt * .15), x, .04);          // máximo recente (a descer devagar)
    AMB['u' + k] += (x - AMB['u' + k]) * Math.min(1, dt * 3);                  // média recente (≈0,3 s)
    const dev = Math.max(0, x - AMB['u' + k]);
    AMB['d' + k] = Math.max(AMB['d' + k] * (1 - dt * .3), dev, .006);        // maior salto recente
    return Math.min(1, .8 * Math.pow(dev / AMB['d' + k], .8) + .2 * Math.pow(x / AMB['p' + k], 3));
  };
  const ng = norm1('g', g), nm = norm1('m', m), na = norm1('a', a);
  const suave = (v, x) => v + (x - v) * (x > v ? .65 : Math.min(1, dt * 6)); // sobe depressa, desce devagar
  AMB.g = suave(AMB.g, ng); AMB.m = suave(AMB.m, nm); AMB.a = suave(AMB.a, na);
  // batida: o grave salta acima da média recente
  AMB.mediaG += (g - AMB.mediaG) * Math.min(1, dt * 2.5);
  let bate = false;
  if (toca && g > AMB.mediaG * 1.3 + .05 && g > AMB.pg * .45 && t - AMB.ultB > 230) { AMB.b = 1; AMB.ultB = t; bate = true; }
  AMB.b = Math.max(0, AMB.b - dt * 5);
  const st = amb.style;
  /* movimento líquido: os valores passam por um filtro (sobem e descem devagar, como um fluido) antes de irem para o CSS */
  const k = 1 - Math.exp(-dt * 1.8);
  for (const c of ['g', 'm', 'a', 'b']) AMB['s' + c] = (AMB['s' + c] || 0) + (AMB[c] - (AMB['s' + c] || 0)) * k;
  st.setProperty('--g', AMB.sg.toFixed(3)); st.setProperty('--m', AMB.sm.toFixed(3)); st.setProperty('--a', AMB.sa.toFixed(3)); st.setProperty('--b', AMB.sb.toFixed(3));
  fundoDesenhar(dt, toca, bate, t);
  if (toca || AMB.sg + AMB.sm + AMB.sa + AMB.sb > .01 || AMB.g + AMB.m + AMB.a + AMB.b > .01) fundoRAF = requestAnimationFrame(fundoLoop);
}

/* ---- camada de desenho do fundo: um brilho que respira com os graves e uma onda suave a cada batida ---- */
/* Fundo líquido (ecrã inteiro): um campo que se deforma devagar, pintado com as cores da capa, cada uma com a sua
   proporção (uma capa 60 % laranja e 40 % azul dá um fundo 60 % laranja e 40 % azul). Desenhado numa imagem pequena
   (160×90) que o CSS estica e desfoca. Os graves/batidas só aumentam a ondulação e a velocidade, suavemente. */
const LQ = { cv: null, x: null, W: 160, H: 90, img: null, t: Math.random() * 100, imp: 0, cur: null, alvo: null, lut: new Uint8ClampedArray(256 * 3) };
const PALETAS = {};
const PAL_BASE = () => { const [r, g, b] = COR; return [{ c: [r, g, b], p: .55 }, { c: [r * .45, g * .4, b * .5], p: .3 }, { c: [Math.min(255, r + 70), Math.min(255, g + 55), Math.min(255, b + 50)], p: .15 }]; };
function paletaDe(m) { // cores dominantes da capa (k-médias) e quanto ocupa cada uma
  return new Promise(res => {
    if (!m) return res(null);
    if (PALETAS[m.id]) return res(PALETAS[m.id]);
    const img = new Image();
    img.onload = () => {
      try {
        const N = 32, c = document.createElement('canvas'); c.width = c.height = N;
        const x = c.getContext('2d'); x.drawImage(img, 0, 0, N, N);
        const d = x.getImageData(0, 0, N, N).data, px = [];
        for (let i = 0; i < d.length; i += 4) px.push([d[i], d[i + 1], d[i + 2]]);
        let cs = [0, .2, .4, .6, .8].map(f => px[Math.floor(f * (px.length - 1))].slice()), cont = [];
        for (let it = 0; it < 8; it++) {
          const soma = cs.map(() => [0, 0, 0, 0]);
          for (const p of px) { let k = 0, dm = 1e9; cs.forEach((q, j) => { const dd = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2; if (dd < dm) { dm = dd; k = j; } }); const s = soma[k]; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++; }
          cs = cs.map((q, j) => soma[j][3] ? [soma[j][0] / soma[j][3], soma[j][1] / soma[j][3], soma[j][2] / soma[j][3]] : q); cont = soma.map(s => s[3]);
        }
        let pal = cs.map((q, j) => ({ c: q, p: cont[j] / px.length })).filter(o => o.p > .03);
        // junta cores quase iguais
        for (let i = 0; i < pal.length; i++) for (let j = pal.length - 1; j > i; j--) {
          const a = pal[i].c, b = pal[j].c; if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 38) { const t = pal[i].p + pal[j].p; pal[i].c = a.map((v, k) => (v * pal[i].p + b[k] * pal[j].p) / t); pal[i].p = t; pal.splice(j, 1); }
        }
        const tot = pal.reduce((s, o) => s + o.p, 0);
        pal = pal.map(o => ({ c: o.c.map(v => Math.round(v)), p: o.p / tot })).sort((a, b) => b.p - a.p);
        res(PALETAS[m.id] = pal);
      } catch { res(null); }
    };
    img.onerror = () => res(null);
    img.src = capa(m);
  });
}
function paletaAplicar(pal) {
  LQ.alvo = pal || PAL_BASE();
  if (!LQ.cur || !fundoRAF) { LQ.cur = LQ.alvo.map(o => ({ c: o.c.slice(), p: o.p })); if (LQ.cv && !fundoRAF) fundoDesenhar(0, false, false); }
}
function lqNovo(cv) { cv.width = LQ.W; cv.height = LQ.H; const x = cv.getContext('2d'); return { cv, x, W: LQ.W, H: LQ.H, img: x.createImageData(LQ.W, LQ.H), t: Math.random() * 100, imp: 0, cur: null, alvo: null, lut: new Uint8ClampedArray(768) }; }
function lqPaleta(dt, S = LQ) { // aproxima devagar a paleta atual da nova (troca de música sem saltos) e monta a tabela de cores
  const al = S.alvo || PAL_BASE(); let cur = S.cur || (S.cur = al.map(o => ({ c: o.c.slice(), p: o.p })));
  while (cur.length < al.length) cur.push({ c: al[cur.length].c.slice(), p: 0 });
  const k = 1 - Math.exp(-dt * 1.1);
  cur.forEach((o, i) => { const t = al[i] || { c: o.c, p: 0 }; o.p += (t.p - o.p) * k; for (let j = 0; j < 3; j++) o.c[j] += (t.c[j] - o.c[j]) * k; });
  const act = cur.filter(o => o.p > .004), tot = act.reduce((s, o) => s + o.p, 0) || 1, cen = []; let ac = 0;
  act.forEach(o => { const w = o.p / tot; cen.push(ac + w / 2); ac += w; });
  const L = S.lut;
  for (let i = 0; i < 256; i++) {
    const u = (i + .5) / 256; let j = 0; while (j < act.length - 1 && u > cen[j + 1]) j++;
    let r, g, b;
    if (u <= cen[0] || act.length === 1) [r, g, b] = act[0].c;
    else if (u >= cen[act.length - 1]) [r, g, b] = act[act.length - 1].c;
    else { let t = (u - cen[j]) / (cen[j + 1] - cen[j]); t = t * t * (3 - 2 * t); const A = act[j].c, B = act[j + 1].c; r = A[0] + (B[0] - A[0]) * t; g = A[1] + (B[1] - A[1]) * t; b = A[2] + (B[2] - A[2]) * t; }
    const gr = (r + g + b) / 3; r = gr + (r - gr) * 1.3; g = gr + (g - gr) * 1.3; b = gr + (b - gr) * 1.3; r = Math.max(0, r); g = Math.max(0, g); b = Math.max(0, b); // cores um pouco mais vivas
    const mx = Math.max(r, g, b), f = mx > 190 ? 190 / mx : 1; // não deixa o fundo ficar claro demais (o texto tem de se ler)
    L[i * 3] = r * f; L[i * 3 + 1] = g * f; L[i * 3 + 2] = b * f;
  }
}
function fundoDesenhar(dt, toca, bate) {
  const amb = $('#ambiente'); if (!amb) return;
  if (!LQ.cv) {
    LQ.cv = amb.querySelector('canvas'); if (!LQ.cv) return;
    LQ.cv.width = LQ.W; LQ.cv.height = LQ.H; LQ.x = LQ.cv.getContext('2d'); LQ.img = LQ.x.createImageData(LQ.W, LQ.H);
  }
  const g = AMB.sg || 0, m = AMB.sm || 0, en = g * .6 + m * .3 + (AMB.sa || 0) * .1, dd = Math.min(dt, .05);
  lqPintar(LQ, dd, en, g, bate);
}
function lqPintar(S, dd, en, g, bate) {
  if (bate) S.imp = Math.min(1, S.imp + .3);
  S.imp *= Math.exp(-dd * 1.1);
  S.t += dd * (.22 + en * .55 + S.imp * .3);
  lqPaleta(dd, S);
  const W = S.W, H = S.H, asp = W / H, t = S.t, amp = .32 + g * .07 + S.imp * .06, d = S.img.data, L = S.lut;
  if (!S.sig) { S.sig = new Uint8Array(1024); for (let i = 0; i < 1024; i++) S.sig[i] = Math.min(255, 256 / (1 + Math.exp(-1.39 * ((i / 1023) * 8 - 4)))); S.lx = new Float32Array(H); S.ly = new Float32Array(W); }
  const LX = S.lx, LY = S.ly; // partes que só dependem da linha ou da coluna: calculadas uma vez
  for (let py = 0; py < H; py++) { const y = py / H; LX[py] = amp * Math.sin(y * 2.3 + t * .31 + 1.3) + amp * .45 * Math.sin(y * 4.6 - t * .23); }
  for (let px = 0; px < W; px++) { const x = px / W * asp; LY[px] = x + amp * Math.sin(x * 1.9 - t * .27 + .6) + amp * .45 * Math.sin(x * 4.2 + t * .19); }
  const SG = S.sig, t1 = t * .2, t2 = t * .17, t3 = t * .13;
  for (let py = 0, p = 0; py < H; py++) {
    const y = py / H;
    for (let px = 0; px < W; px++, p += 4) {
      const wx = px / W * asp + LX[py], wy = y + LY[px] - px / W * asp;
      const s = Math.sin(wx * 2.7 + wy * 1.8 + t1) + Math.sin(wy * 3.2 - wx * 1.4 - t2) + Math.sin((wx + wy) * 1.9 + t3);
      let i = ((s + 4) * 127.875) | 0; i = SG[i < 0 ? 0 : i > 1023 ? 1023 : i] * 3; // converte para 0..1 repartido por igual: as proporções das cores ficam fiéis
      d[p] = L[i]; d[p + 1] = L[i + 1]; d[p + 2] = L[i + 2]; d[p + 3] = 255;
    }
  }
  S.x.putImageData(S.img, 0, 0);
}
const fundoIniciar = () => { if (!fundoRAF && !REDUZ.matches && !document.hidden) { fundoT = 0; fundoRAF = requestAnimationFrame(fundoLoop); } };
document.addEventListener('visibilitychange', fundoIniciar);
async function calcularEnv(m) {
  ENV = null;
  if (!IS_IOS || REDUZ.matches || LEVE) return;
  try {
    const buf = await (await fetch(m.f)).arrayBuffer();
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    const d = await ac.decodeAudioData(buf); try { ac.close(); } catch { /* */ }
    if (carregadoId !== m.id) return;
    const x = d.getChannelData(0), sr = d.sampleRate, N = Math.floor(d.duration * 50), hop = Math.floor(sr / 50), out = new Float32Array(N * 3);
    const k1 = 1 - Math.exp(-2 * Math.PI * 200 / sr), k2 = 1 - Math.exp(-2 * Math.PI * 2000 / sr); let l1 = 0, l2 = 0;
    for (let i = 0; i < N; i++) {
      let eg = 0, em = 0, ea = 0;
      for (let j = 0, p = i * hop; j < hop; j++, p++) { const v = x[p]; l1 += (v - l1) * k1; l2 += (v - l2) * k2; const mm = l2 - l1, aa = v - l2; eg += l1 * l1; em += mm * mm; ea += aa * aa; }
      out[i * 3] = Math.sqrt(eg / hop); out[i * 3 + 1] = Math.sqrt(em / hop); out[i * 3 + 2] = Math.sqrt(ea / hop);
    }
    ENV = out;
  } catch (e) { console.warn('mapa de batidas', e); ENV = null; }
}

/* =========================================================================
   VISUALIZADOR
   ========================================================================= */
let actx = null, analisador = null, freq = null, falso = new Float32Array(96);
function ligarAnalisador() {
  if (IS_IOS || actx) return; // no iPhone a música desaparece se passar pelo Web Audio
  try {
    actx = new (window.AudioContext || window.webkitAudioContext)();
    const src = actx.createMediaElementSource(audio);
    analisador = actx.createAnalyser(); analisador.fftSize = 256; analisador.smoothingTimeConstant = .82;
    src.connect(analisador); analisador.connect(actx.destination);
    freq = new Uint8Array(analisador.frequencyBinCount);
    anFundo = actx.createAnalyser(); anFundo.fftSize = 1024; anFundo.smoothingTimeConstant = .3; // mais fino nos graves (≈43 Hz por faixa) e mais rápido, para apanhar as batidas
    src.connect(anFundo); fFundo = new Uint8Array(anFundo.frequencyBinCount);
  } catch (e) { console.warn('visualizador', e); analisador = null; }
}
function espectro() {
  const n = 96, out = new Float32Array(n);
  if (analisador && !audio.paused) {
    analisador.getByteFrequencyData(freq);
    for (let i = 0; i < n; i++) out[i] = freq[Math.floor(i * freq.length * .78 / n)] / 255;
    return out;
  }
  const t = performance.now() / 1000, on = !audio.paused;
  for (let i = 0; i < n; i++) {
    const alvo = on ? Math.max(0, (Math.sin(t * 2.1 + i * .37) * .5 + .5) * (Math.sin(t * 5.3 + i * 1.7) * .3 + .7) * (1 - i / n * .75) * (.55 + .45 * Math.abs(Math.sin(t * 1.9)))) : 0;
    falso[i] += (alvo - falso[i]) * .12; out[i] = falso[i];
  }
  return out;
}
let vizModo = ls.get('sintonia_viz', 'orbita'), vizRAF = null;
function vizLoop() {
  vizRAF = null;
  if (!$('#np').classList.contains('aberto')) return;
  const cv = $('#viz'); if (!cv) return;
  const dpr = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight;
  if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
  const e = espectro(), [r, g, b] = (getComputedStyle(document.documentElement).getPropertyValue('--cor').trim().split(/\s+/).map(Number));
  const graves = (e[1] + e[2] + e[3] + e[4]) / 4;
  const capaEl = $('.np-capa');
  if (capaEl) capaEl.style.transform = `scale(${1 + graves * .045})`;
  const cor = a => `rgba(${Math.min(255, r + 40)},${Math.min(255, g + 30)},${Math.min(255, b + 20)},${a})`;
  if (vizModo === 'orbita' && capaEl && NP.tab === 'visual') {
    const rc = capaEl.getBoundingClientRect(), cx = rc.left + rc.width / 2, cy = rc.top + rc.height / 2, R = rc.width * .5 + 16;
    for (let k = 0; k < 2; k++) {
      x.beginPath();
      for (let i = 0; i <= 192; i++) {
        const v = e[Math.abs(((i % 192) < 96 ? i % 96 : 95 - (i % 96)))];
        const ang = i / 192 * Math.PI * 2 - Math.PI / 2, rr = R + v * (k ? 70 : 110) + k * 6;
        const px = cx + Math.cos(ang) * rr, py = cy + Math.sin(ang) * rr;
        i ? x.lineTo(px, py) : x.moveTo(px, py);
      }
      x.closePath(); x.fillStyle = cor(k ? .22 : .12); x.fill();
    }
    x.beginPath(); x.arc(cx, cy, R + graves * 40 + 60, 0, Math.PI * 2); x.strokeStyle = cor(.08 + graves * .2); x.lineWidth = 1.5; x.stroke();
  } else if (vizModo === 'barras' || (vizModo === 'orbita')) {
    const n = 64, bw = W / n;
    for (let i = 0; i < n; i++) {
      const v = e[Math.floor(i * 1.4)], h = v * H * .42;
      x.fillStyle = cor(.1 + v * .35);
      x.fillRect(i * bw + 1, H - h, bw - 2, h);
    }
  } else {
    for (let k = 0; k < 3; k++) {
      x.beginPath();
      const t = performance.now() / 1000 * (0.6 + k * .25);
      for (let px = 0; px <= W; px += 6) {
        const i = Math.floor(px / W * 70);
        const y = H * (.58 + k * .07) - e[i] * H * (.22 - k * .05) * (1 + .4 * Math.sin(px / 90 + t)) + Math.sin(px / 140 + t * 1.3 + k) * 14;
        px ? x.lineTo(px, y) : x.moveTo(px, y);
      }
      x.lineTo(W, H); x.lineTo(0, H); x.closePath();
      x.fillStyle = cor(.07 + k * .05); x.fill();
    }
  }
  vizRAF = requestAnimationFrame(vizLoop);
}
const vizIniciar = () => { if (!vizRAF) vizRAF = requestAnimationFrame(vizLoop); };

/* =========================================================================
   LETRAS (ficheiro .lrc ao lado do MP3, ou sincronizadas pelos amigos)
   ========================================================================= */
const LETRA = { id: null, linhas: [], tempos: false, por: null, i: -1 };
function lerLrc(txt) {
  const out = []; let tempos = false;
  for (const l of String(txt || '').split(/\r?\n/)) {
    const tags = [...l.matchAll(/\[(\d+):(\d+(?:[.:]\d+)?)\]/g)];
    const x = l.replace(/\[[^\]]*\]/g, '').trim();
    if (tags.length) { tempos = true; for (const t of tags) out.push({ t: +t[1] * 60 + parseFloat(t[2].replace(':', '.')), x }); }
    else if (!/^\s*\[/.test(l)) out.push({ t: null, x });
  }
  if (tempos) return { tempos, linhas: out.filter(l => l.t != null).sort((a, b) => a.t - b.t) };
  while (out.length && !out[0].x) out.shift();
  return { tempos, linhas: out };
}
async function carregarLetra(m) {
  Object.assign(LETRA, { id: m.id, linhas: [], tempos: false, por: null, i: -1, aCarregar: true });
  let txt = null, por = null;
  try { const d = await DB.get('letras', m.id); if (d && d.lrc) { txt = d.lrc; por = d.nome; } } catch { /* sem rede */ }
  if (!txt && m.lrc) { try { txt = await (await fetch(m.lrc)).text(); } catch { /* sem ficheiro */ } }
  if (!txt && LETRA.id === m.id) { const r = await letraDaNet(m); if (r) { txt = r; por = 'LRCLIB'; } }
  if (LETRA.id !== m.id) return;
  Object.assign(LETRA, lerLrc(txt), { por, aCarregar: false, ib: -2 });
  if (NP.tab === 'letra') desenharNP();
  letraNaBarra(); agoraAtualizar();
}
/* Letras automáticas: LRCLIB (base pública, sem chave). Só aceita letra com tempos se a duração bater certo (±4 s),
   para não ficar fora de sincronia com versões ao vivo. Guarda-se no Firestore (1 gravação, serve toda a gente);
   quem não tem letra fica registado no aparelho durante 30 dias para não repetir pedidos. */
async function letraDaNet(m) {
  const sem = ls.get('sintonia_sem_letra', {});
  if (sem[m.id] && Date.now() - sem[m.id] < 30 * 864e5) return null;
  const art = String(m.a).split(/\s*(?:,|&| e | feat\.?| ft\.?)\s*/i)[0], dur = m.d || 0;
  const url = (p, q) => `https://lrclib.net/api/${p}?` + new URLSearchParams(q);
  let achou = null;
  try {
    const r = await fetch(url('get', { track_name: m.t, artist_name: art, ...(m.al ? { album_name: m.al } : {}), ...(dur ? { duration: Math.round(dur) } : {}) }));
    if (r.ok) achou = await r.json();
    if (!achou?.syncedLyrics) {
      const r2 = await fetch(url('search', { track_name: m.t, artist_name: art }));
      const lista = r2.ok ? await r2.json() : [];
      const bom = x => x.syncedLyrics && (!dur || !x.duration || Math.abs(x.duration - dur) <= 4);
      achou = lista.filter(bom).sort((a, b) => Math.abs((a.duration || 0) - dur) - Math.abs((b.duration || 0) - dur))[0] || achou || lista.find(x => x.plainLyrics && norm(x.trackName || '') === norm(m.t)) || null;
    }
  } catch { return null; }
  const sinc = achou?.syncedLyrics && (!dur || !achou.duration || Math.abs(achou.duration - dur) <= 4);
  const txt = sinc ? achou.syncedLyrics : (achou?.plainLyrics || null);
  if (!txt) { sem[m.id] = Date.now(); ls.set('sintonia_sem_letra', sem); return null; }
  try { await DB.set('letras', m.id, { lrc: txt, uid: 'lrclib', nome: 'LRCLIB', ts: DB.agora() }); } catch { /* fica só neste aparelho */ }
  return txt;
}
/* a frase que está a cantar-se aparece no leitor, no lugar do nome do artista */
function letraNaBarra() {
  const e = document.getElementById('b-art'); if (!e) return;
  const i = LETRA.tempos ? letraAtual() : -1;
  if (i === LETRA.ib) return; LETRA.ib = i;
  const m = atual(); e.textContent = i >= 0 && LETRA.linhas[i]?.x ? '♪ ' + LETRA.linhas[i].x : (m ? m.a : '');
}
function letraAtual() {
  if (!LETRA.tempos) return -1;
  const t = audio.currentTime + .25; let i = -1;
  for (let k = 0; k < LETRA.linhas.length; k++) { if (LETRA.linhas[k].t <= t) i = k; else break; }
  return i;
}
function seguirLetra() {
  letraNaBarra(); agoraAtualizar();
  if (NP.tab !== 'letra' || !LETRA.tempos) return;
  const i = letraAtual(); if (i === LETRA.i) return;
  LETRA.i = i;
  const ps = $$('.np-letra p');
  ps.forEach((p, k) => { p.classList.toggle('on', k === i); p.classList.toggle('passou', k < i); });
  if (ps[i]) ps[i].scrollIntoView({ block: 'center', behavior: 'smooth' });
}

/* ferramenta de sincronizar */
const SINC = { linhas: [], tempos: [], i: 0, m: null };
function abrirSinc(textoDado) {
  const m = atual(); if (!m) return;
  if (!podeControlar()) return toast('Na sala só quem controla a música pode sincronizar letras.');
  SINC.m = m;
  const texto = textoDado ?? LETRA.linhas.map(l => l.x).join('\n');
  fecharSinc();
  const d = document.createElement('div'); d.className = 'sinc'; d.id = 'sinc';
  d.innerHTML = `<div class="np-cab" style="padding:0"><button class="btn-i" data-a="sincFechar">${ic('fechar')}</button><div class="fonte">Escrever a letra<b>${esc(m.t)}</b></div><span style="width:22px"></span></div>
    <p class="nota">Cola a letra, uma frase por linha. Depois carrega em “Sincronizar”: a música começa do início e tocas no botão grande sempre que começa uma linha nova (no computador também podes usar a barra de espaços). Fica guardada para todos.</p>
    <textarea id="sinc-txt" placeholder="Cola aqui a letra…">${esc(texto)}</textarea>
    <div class="linha-form"><button class="btn-s" data-a="sincSoTexto">Guardar sem tempos</button><button class="btn" data-a="sincComecar">${ic('play')} Sincronizar</button></div>`;
  document.body.append(d);
}
function fecharSinc() { $('#sinc')?.remove(); SINC.ativo = false; }
function sincComecar() {
  const linhas = $('#sinc-txt').value.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  if (linhas.length < 2) return toast('Cola primeiro a letra (pelo menos duas linhas).');
  Object.assign(SINC, { linhas, tempos: [], i: 0, ativo: true });
  if (atual()?.id !== SINC.m.id) carregar(SINC.m, 0, false);
  audio.currentTime = 0; tocarAudio();
  desenharSinc();
}
function desenharSinc() {
  const d = $('#sinc'); if (!d) return;
  const L = SINC.linhas, i = SINC.i;
  if (i >= L.length) {
    d.innerHTML = `<div class="sinc-agora"><h2 style="font-family:var(--serif);font-size:32px;margin:0">Está feito! 🎉</h2><p class="nota">${L.length} linhas sincronizadas.</p>
      <div class="linha-form" style="justify-content:center"><button class="btn-s" data-a="sincComecar2">Repetir</button><button class="btn" data-a="sincGuardar">Guardar para todos</button></div></div>`;
    return;
  }
  d.innerHTML = `<div class="np-cab" style="padding:0"><button class="btn-i" data-a="sincFechar">${ic('fechar')}</button><div class="fonte">A sincronizar<b>${i} de ${L.length}</b></div><button class="btn-s peq" data-a="sincDesfazer">Desfazer</button></div>
    <div class="sinc-agora"><div class="ant">${esc(L[i - 1] || '')}</div><div class="cur">${esc(L[i])}</div><div class="prox">${esc(L[i + 1] || '')}</div></div>
    <button class="sinc-btn" data-a="sincMarcar">Esta linha começa agora</button>`;
}
function sincMarcar() { if (!SINC.ativo) return; SINC.tempos[SINC.i] = audio.currentTime; SINC.i++; desenharSinc(); if (SINC.i >= SINC.linhas.length) audio.pause(); }
const tagLrc = t => `[${String(Math.floor(t / 60)).padStart(2, '0')}:${(t % 60).toFixed(2).padStart(5, '0')}]`;
async function guardarLetra(lrc) {
  const m = SINC.m;
  try { await DB.set('letras', m.id, { lrc, uid: EU._id, nome: EU.nome, ts: DB.agora() }); toast('Letra guardada para toda a gente.'); }
  catch { toast('Não consegui guardar a letra. Tenta outra vez.'); return; }
  fecharSinc();
  if (atual()?.id === m.id) { Object.assign(LETRA, lerLrc(lrc), { por: EU.nome, i: -1 }); NP.tab = 'letra'; desenharNP(); }
}

/* =========================================================================
   SALAS — ouvir juntos em tempo real
   ========================================================================= */
const SALA = { code: null, doc: null, anf: false, loop: null, msgs: [], vistos: new Set(), gente: [], tick: 0, entrou: 0, ultTs: null, pAt: 0, gAt: 0, escondido: null, tab: 'chat', ocupado: false, bloqueado: false };
const LETRAS_COD = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const REACOES = ['🔥', '❤️', '😂', '🕺', '👏', '😮', '🥹', '🎶'];
async function criarSala() {
  if (!EU) return;
  const nome = ($('#nova-sala')?.value || '').trim() || `Sala de ${EU.nome}`;
  const code = Array.from({ length: 4 }, () => LETRAS_COD[Math.floor(Math.random() * LETRAS_COD.length)]).join('');
  const m = atual();
  const fila = m ? PL.fila.slice(PL.idx) : baralhar(MUS.map(x => x.id)).slice(0, 12);
  const doc = { nome, anf: EU._id, anfNome: EU.nome, fila, idx: 0, tocando: false, pos: m ? audio.currentTime : 0, inicio: 0, ts: DB.agora(), criada: DB.agora(), feitos: [], por: {} };
  try { await DB.set('salas', code, doc); } catch { return toast('Não consegui criar a sala. Verifica a internet.'); }
  if (QZ.ativo) quizParar();
  location.hash = '#/sala/' + code;
}
async function entrarSala(code) {
  code = String(code || '').toUpperCase().trim();
  if (!code) return;
  if (SALA.code === code) return;
  if (SALA.code) await sairSala(true);
  if (QZ.ativo) quizParar();
  if (BG.ativo) bgParar();
  if (TR.ativo) trParar();
  let doc = null;
  try { doc = await DB.get('salas', code); } catch { /* sem rede */ }
  if (!doc) { toast(`Não encontrei a sala ${code}.`); if (ROTA.nome === 'sala') location.hash = '#/amigos'; return; }
  Object.assign(SALA, { code, doc, anf: doc.anf === EU._id, msgs: [], vistos: new Set(), gente: [], tick: 0, entrou: DB.agora(), ultTs: null, pAt: 0, gAt: 0, escondido: null, bloqueado: false });
  await presenca();
  enviarMsg({ tipo: 'sistema', texto: `${EU.nome} entrou na sala` });
  if (SALA.anf) {
    PL.fila = [...doc.fila]; PL.idx = doc.idx; PL.fonte = 'Sala ' + code;
    const pos = doc.tocando ? (DB.agora() - doc.inicio) / 1000 : doc.pos;
    carregar(atual(), Math.max(0, pos || 0), !!doc.tocando);
  }
  agendarSala();
  salaCiclo();
  desenharBarra(); marcarAgora();
  if (ROTA.nome === 'sala') desenharSala(true);
}
/* Ritmo da sala: rápido quando estás a olhar, lento com o separador escondido, quase parado se está tudo em pausa.
   Quem fecha o site não gasta nada. Nunca se sai da sala sozinho. */
let ULT_ATIV = Date.now();
['pointerdown', 'keydown', 'touchstart'].forEach(e => document.addEventListener(e, () => { ULT_ATIV = Date.now(); }, { passive: true }));
function atrasoSala() {
  const tocando = !audio.paused;
  if (document.hidden) return tocando ? 6000 : 20000;
  if (!tocando && Date.now() - ULT_ATIV > 180000) return 15000;
  return ROTA.nome === 'sala' || tocando ? 2000 : 4000;
}
function agendarSala() {
  clearTimeout(SALA.loop);
  if (!SALA.code) return;
  SALA.loop = setTimeout(async () => { await salaCiclo(); agendarSala(); }, atrasoSala());
}
async function presenca(ts) {
  if (!SALA.code) return;
  SALA.pAt = Date.now();
  try { await DB.set(`salas/${SALA.code}/gente`, EU._id, { nome: EU.nome, emoji: EU.emoji, capaId: EU.capaId || '', cor: EU.cor, ts: ts ?? DB.agora(), entrou: SALA.entrou }); } catch { /* sem rede */ }
}
async function salaCiclo() {
  if (!SALA.code || SALA.ocupado) return;
  SALA.ocupado = true;
  const code = SALA.code;
  try {
    SALA.tick++;
    const doc = await DB.get('salas', code);
    if (SALA.code !== code) return;
    if (!doc) { toast('A sala foi fechada.'); sairSala(); return; }
    SALA.doc = doc;
    const eraAnf = SALA.anf;
    SALA.anf = doc.anf === EU._id;
    if (SALA.anf && !eraAnf) { PL.fila = [...doc.fila]; PL.idx = doc.idx; toast('Agora és tu quem controla a música.'); }
    if (Date.now() - SALA.pAt > 20000) await presenca();
    const msgs = SALA.ultTs == null ? (await DB.list(`salas/${code}/msgs`, { limite: 20 })).reverse() : await DB.novos(`salas/${code}/msgs`, SALA.ultTs - 8000);
    if (SALA.code !== code) return;
    SALA.ultTs = Math.max(SALA.ultTs ?? SALA.entrou, ...msgs.map(m => m.ts || 0));
    novasMsgs(msgs);
    if (Date.now() - SALA.gAt > 10000) { SALA.gAt = Date.now(); SALA.gente = (await DB.list(`salas/${code}/gente`, { limite: 20 })).filter(g => DB.agora() - g.ts < 75000); }
    if (SALA.anf) { processarPedidos(); if (DB.agora() - (doc.ts || 0) > 25000) salaPublicar(); }
    else { verificarAnfitriao(); aplicarSala(); }
    if (ROTA.nome === 'sala') desenharSala();
    desenharBarra();
  } catch (e) { console.warn('sala', e); }
  finally { SALA.ocupado = false; }
}
function novasMsgs(lista) {
  let mudou = false;
  for (const m of lista) {
    if (SALA.vistos.has(m._id)) continue;
    SALA.vistos.add(m._id); mudou = true;
    if (m.tipo === 'reacao') { if (m.uid !== EU._id && m.ts > SALA.entrou - 3000) flutuar(m.texto, m.nome); continue; }
    SALA.msgs.push(m);
    if (m.tipo === 'msg' && m.uid !== EU._id && ROTA.nome !== 'sala' && m.ts > SALA.entrou) toast(`${m.nome}: ${m.texto}`);
  }
  if (mudou) { SALA.msgs.sort((a, b) => a.ts - b.ts); SALA.msgs = SALA.msgs.slice(-80); }
}
async function enviarMsg(o) {
  if (!SALA.code) return;
  const msg = { uid: EU._id, nome: EU.nome, emoji: EU.emoji, capaId: EU.capaId || '', cor: EU.cor, ts: DB.agora(), tipo: 'msg', ...o };
  const code = SALA.code;
  try {
    const id = await DB.add(`salas/${code}/msgs`, msg);
    if (SALA.code !== code) return;
    msg._id = id;
    if (!SALA.vistos.has(id)) { SALA.vistos.add(id); if (msg.tipo !== 'reacao') SALA.msgs.push(msg); }
    if (ROTA.nome === 'sala') desenharSala();
  } catch { if (msg.tipo === 'msg') toast('A mensagem não foi enviada.'); }
}
function reagir(e) { flutuar(e, EU.nome); enviarMsg({ tipo: 'reacao', texto: e }); }
function flutuar(e, nome) {
  const s = document.createElement('div');
  s.className = 'reac';
  s.style.left = (12 + Math.random() * 76) + '%';
  s.style.setProperty('--dx', (Math.random() * 80 - 40) + 'px');
  s.innerHTML = `${esc(e)}<small>${esc(nome || '')}</small>`;
  $('#flutua').append(s);
  setTimeout(() => s.remove(), 2900);
}
function pedirNaSala(id) {
  const m = POR_ID[id]; if (!m || !SALA.code) return;
  if (SALA.anf) { PL.fila.push(id); (SALA.doc.por ||= {})[id] = EU.nome; salaPublicar(); toast('Adicionada à fila da sala.'); }
  fecharFolha();
}
function processarPedidos() {
  const d = SALA.doc; d.feitos ||= []; d.por ||= {};
  const novos = SALA.msgs.filter(m => m.tipo === 'pedido' && !d.feitos.includes(m._id) && POR_ID[m.musica]);
  if (!novos.length) return;
  for (const p of novos) { PL.fila.push(p.musica); d.feitos.push(p._id); d.por[p.musica] = p.nome; }
  d.feitos = d.feitos.slice(-120);
  if (!atual() || audio.ended) { PL.idx = Math.min(PL.idx < 0 ? 0 : PL.idx, PL.fila.length - 1); carregar(atual(), 0, true); }
  salaPublicar();
}
let pubT = 0;
function salaPublicar() {
  if (!SALA.code || !SALA.anf || !SALA.doc) return;
  const d = SALA.doc;
  Object.assign(d, { fila: PL.fila.slice(Math.max(0, PL.idx - 20)), idx: Math.min(PL.idx, 20), tocando: !audio.paused, pos: audio.currentTime || 0, inicio: DB.agora() - (audio.currentTime || 0) * 1000, ts: DB.agora(), anf: EU._id, anfNome: EU.nome });
  if (PL.idx > 20) { PL.fila = d.fila; PL.idx = d.idx; }
  const n = ++pubT;
  DB.set('salas', SALA.code, d).catch(() => { if (n === pubT) setTimeout(salaPublicar, 2000); });
  if (ROTA.nome === 'sala') desenharSala();
}
function aplicarSala() {
  const d = SALA.doc; if (!d || !d.fila || !d.fila.length) return;
  PL.fila = [...d.fila]; PL.idx = d.idx; PL.fonte = 'Sala ' + SALA.code;
  const m = POR_ID[d.fila[d.idx]]; if (!m) return;
  const esperado = d.tocando ? (DB.agora() - d.inicio) / 1000 : (d.pos || 0);
  if (carregadoId !== m.id) { carregar(m, Math.max(0, esperado), !!d.tocando && !SALA.bloqueado); return; }
  if (d.tocando) {
    if (audio.paused && !SALA.bloqueado) tocarAudio();
    if (!audio.seeking && audio.readyState >= 2 && Math.abs(audio.currentTime - esperado) > 1.5 && esperado < (m.d || 1e9) - 1) audio.currentTime = Math.max(0, esperado);
  } else if (!audio.paused) audio.pause();
  desenharNP();
}
function verificarAnfitriao() {
  const d = SALA.doc;
  if (SALA.gente.some(g => g._id === d.anf) || DB.agora() - (d.ts || 0) < 60000) return;
  const vivos = SALA.gente.filter(g => g._id !== d.anf).sort((a, b) => (a.entrou || 0) - (b.entrou || 0) || a._id.localeCompare(b._id));
  if (vivos[0] && vivos[0]._id === EU._id) {
    SALA.anf = true; PL.fila = [...d.fila]; PL.idx = d.idx;
    salaPublicar();
    enviarMsg({ tipo: 'sistema', texto: `${d.anfNome || 'O anfitrião'} saiu — agora quem controla é ${EU.nome}` });
  }
}
function passarControlo(uid) {
  const g = SALA.gente.find(x => x._id === uid); if (!g || !SALA.anf) return;
  SALA.doc.anf = uid; SALA.doc.anfNome = g.nome; SALA.doc.ts = DB.agora(); SALA.anf = false;
  DB.set('salas', SALA.code, SALA.doc).catch(() => {});
  enviarMsg({ tipo: 'sistema', texto: `${EU.nome} passou o controlo a ${g.nome}` });
  fecharFolha();
}
async function sairSala(semNavegar) {
  const code = SALA.code; if (!code) return;
  clearTimeout(SALA.loop);
  await enviarMsg({ tipo: 'sistema', texto: `${EU.nome} saiu da sala` });
  await presenca(0);
  if (SALA.anf) {
    const outro = SALA.gente.find(g => g._id !== EU._id);
    if (outro) { SALA.doc.anf = outro._id; SALA.doc.anfNome = outro.nome; SALA.doc.ts = DB.agora() - 20000; await DB.set('salas', code, SALA.doc).catch(() => {}); }
  }
  Object.assign(SALA, { code: null, doc: null, anf: false, msgs: [], gente: [], bloqueado: false });
  $('#desbloq')?.remove();
  desenharBarra(); marcarAgora();
  if (!semNavegar && ROTA.nome === 'sala') location.hash = '#/amigos';
}
function avisoSala() { toast(`Quem controla a música é ${SALA.doc?.anfNome || 'o anfitrião'}. Podes pedir músicas e reagir!`); }
function mostrarDesbloqueio() {
  if ($('#desbloq')) return;
  const d = document.createElement('div'); d.className = 'desbloq'; d.id = 'desbloq';
  d.innerHTML = `<div><h2>A sala já está a tocar</h2><p class="nota" style="margin-bottom:18px">O teu browser precisa de um toque para ligar o som.</p><button class="btn" data-a="desbloquear">${ic('play')} Ouvir com a sala</button></div>`;
  document.body.append(d);
}
function partilharSala() {
  const link = `${location.origin}${location.pathname}#/sala/${SALA.code}`;
  const txt = `Anda ouvir comigo na Sintonia — sala ${SALA.code}`;
  if (navigator.share) navigator.share({ title: 'Sintonia', text: txt, url: link }).catch(() => {});
  else navigator.clipboard?.writeText(link).then(() => toast('Link da sala copiado.'), () => toast(link));
}

/* =========================================================================
   QUIZ — adivinha a música
   ========================================================================= */
let QZ = { ativo: false };
const QZ_TEMPO = 15;
function quizComecar(modo) {
  if (SALA.code) return toast('Sai primeiro da sala para jogar.');
  let pool = MUS;
  if (modo === 'gostos') { pool = EU.likes.map(id => POR_ID[id]).filter(Boolean); if (pool.length < 6) return toast('Precisas de pelo menos 6 músicas de que gostas.'); }
  if (MUS.length < 4) return toast('São precisas pelo menos 4 músicas.');
  const r = modo === 'dia' ? rng('quiz-' + hoje()) : Math.random;
  const seq = baralhar(pool, r).slice(0, Math.min(10, pool.length));
  QZ = { ativo: true, modo, r, seq, i: -1, pontos: 0, certas: 0, fase: 'pergunta', ops: [], raf: null };
  audio.pause(); PL.fila = []; PL.idx = -1;
  quizRonda(); // dentro do toque, para o telemóvel deixar tocar
  location.hash = '#/quiz/jogo';
}
function quizRonda() {
  QZ.i++;
  if (QZ.i >= QZ.seq.length) return quizFim();
  const m = QZ.seq[QZ.i], r = QZ.r;
  const outros = baralhar(MUS.filter(x => x.id !== m.id && norm(x.t) !== norm(m.t)), r).slice(0, 3);
  QZ.ops = baralhar([m, ...outros], r);
  QZ.fase = 'pergunta'; QZ.escolha = null; QZ.ganho = 0;
  const ini = m.d > 40 ? Math.floor(m.d * (.25 + r() * .35)) : 0;
  fonteAudio(m); carregadoId = '__quiz';
  audio.addEventListener('loadedmetadata', () => { try { audio.currentTime = ini; } catch { /* */ } }, { once: true });
  audio.play().catch(() => {});
  QZ.t0 = performance.now();
  desenharQuiz();
  cancelAnimationFrame(QZ.raf);
  const passo = () => {
    if (!QZ.ativo || QZ.fase !== 'pergunta') return;
    const resto = Math.max(0, QZ_TEMPO - (performance.now() - QZ.t0) / 1000);
    const b = $('.q-tempo i'); if (b) b.style.width = (resto / QZ_TEMPO * 100) + '%';
    if (resto <= 0) return quizResponder(null);
    QZ.raf = requestAnimationFrame(passo);
  };
  QZ.raf = requestAnimationFrame(passo);
}
function quizResponder(id) {
  if (!QZ.ativo || QZ.fase !== 'pergunta') return;
  const m = QZ.seq[QZ.i];
  const resto = Math.max(0, QZ_TEMPO - (performance.now() - QZ.t0) / 1000);
  QZ.fase = 'revela'; QZ.escolha = id;
  if (id === m.id) { QZ.certas++; QZ.ganho = Math.round(200 + 800 * resto / QZ_TEMPO); QZ.pontos += QZ.ganho; }
  desenharQuiz();
  setTimeout(() => { if (QZ.ativo && QZ.fase === 'revela') { audio.pause(); quizRonda(); } }, 2300);
}
function quizFim() {
  QZ.fase = 'fim'; audio.pause();
  EU.quiz.jogos++;
  const recorde = QZ.pontos > EU.quiz.melhor;
  if (recorde) EU.quiz.melhor = QZ.pontos;
  if (QZ.modo === 'dia' && EU.quiz.dias[hoje()] == null) EU.quiz.dias[hoje()] = QZ.pontos;
  const ks = Object.keys(EU.quiz.dias).sort(); for (const k of ks.slice(0, -30)) delete EU.quiz.dias[k];
  QZ.recorde = recorde;
  guardarEu(true);
  desenharQuiz();
}
function quizParar() { cancelAnimationFrame(QZ.raf); QZ = { ativo: false }; audio.pause(); audio.removeAttribute('src'); carregadoId = null; desenharBarra(); }

/* Efeitos sonoros (sem músicas): a música que já estava a tocar continua como estava */
let SFX_CTX = null;
function sfx(tipo) {
  try {
    SFX_CTX ||= new (window.AudioContext || window.webkitAudioContext)();
    if (SFX_CTX.state === 'suspended') SFX_CTX.resume();
    const t0 = SFX_CTX.currentTime, notas = { vira: [[330, 0, .07, 'triangle']], ganha: [[523, 0, .1], [659, .09, .1], [784, .18, .22]], perde: [[330, 0, .12], [262, .11, .12], [196, .22, .26]],
      guerra: [[150, 0, .16, 'sawtooth'], [150, .2, .16, 'sawtooth'], [220, .4, .3, 'sawtooth']], vitoria: [[523, 0, .12], [659, .12, .12], [784, .24, .12], [1047, .36, .4]], derrota: [[392, 0, .2], [330, .2, .2], [262, .4, .2], [196, .6, .45]] }[tipo] || [];
    for (const [f, d, dur, w] of notas) {
      const o = SFX_CTX.createOscillator(), g = SFX_CTX.createGain(); o.type = w || 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t0 + d); g.gain.linearRampToValueAtTime(.12, t0 + d + .015); g.gain.exponentialRampToValueAtTime(.0001, t0 + d + dur);
      o.connect(g).connect(SFX_CTX.destination); o.start(t0 + d); o.stop(t0 + d + dur + .05);
    }
  } catch { /* sem som */ }
}
/* =========================================================================
   BINGO MUSICAL: cartela 3x3 de capas, uma música chamada (texto) a cada 10 s, sem tocar música, tocas na capa da música que ouves. Tudo sai da semente (igual nos dois aparelhos).
   Contra o computador é local; a dois só se usa o Firestore para o código (docs `bingo/<CODE>` e `bingo/<CODE>-c`), o lobby e o resultado final.
   ========================================================================= */
/* Introdução (regras) e "Começar agora" comum aos dois jogos. A dois, cada um escreve um doc `<CODE>-hp`/`-cp` e só começa quando
   os dois estão prontos: o início é marcado na hora do servidor (o último a carregar + 3,5 s) para os dois começarem juntos.
   Leituras: 1 por 1,2 s só enquanto se espera pelo outro (e 4 s com o separador escondido). */
function introHtml(sair, titulo, regras, G, acao, est) {
  const out = G.outro?.nome;
  const fim = est === 'contagem' ? `<div class="intro-cont"><small>O jogo vai começar</small><b>${Math.max(1, Math.ceil((G.T - DB.agora()) / 1000))}</b></div>`
    : est === 'pronto' ? `<button class="btn" disabled>À espera de ${esc(out || 'outro jogador')}…</button>`
    : `<button class="btn" data-a="${acao}">Começar agora</button>`;
  return `<div class="tr-topo">${sair}<span>${titulo}</span><span></span></div><div class="intro"><h2>Como se joga</h2>
    <ol>${regras.map(r => `<li>${r}</li>`).join('')}</ol>
    ${G.modo === 'rede' ? `<p class="nota">Vais jogar com <b>${esc(out || '')}</b>. O jogo só começa quando os dois carregarem em “Começar agora”.</p>` : ''}${fim}</div>`;
}
function prontoEnviar(get, set, esta, col, redesenhar, comecar) {
  const G = get(), meu = DB.agora(), meuDoc = G.codigo + (G.eu === 'h' ? '-hp' : '-cp'), outroDoc = G.codigo + (G.eu === 'h' ? '-cp' : '-hp');
  DB.set(col, meuDoc, { s: G.seed, ts: meu }).catch(() => toast('Não consegui avisar o outro. Verifica a internet.'));
  set('pronto'); redesenhar();
  const vivo = () => get() === G && G.ativo;
  const tic = () => {
    if (!vivo() || !esta('contagem')) return;
    const falta = G.T - DB.agora();
    if (falta <= 0) { comecar(falta); return; }
    redesenhar(); G.cdT = setTimeout(tic, Math.min(250, falta));
  };
  const ciclo = async () => {
    if (!vivo() || !esta('pronto')) return;
    try {
      const o = await DB.get(col, outroDoc);
      if (vivo() && esta('pronto') && o?.s === G.seed) { G.T = Math.max(meu, o.ts) + 3500; set('contagem'); tic(); return; }
    } catch { /* tenta outra vez */ }
    G.prT = setTimeout(ciclo, document.hidden ? 4000 : 1200);
  };
  G.prT = setTimeout(ciclo, 600);
}
const BG_REGRAS = [
  'Recebes uma cartela com 9 capas de músicas.',
  'Em cada jogo saem 30 músicas por ordem aleatória, uma de cada vez. A roda sorteia e a música aparece, com título e artista.',
  'Tens 5 segundos para tocar na capa dela, se a tiveres. Se a deixares passar, só a podes marcar quando voltar a sair: depois das 30, as mesmas voltam a passar.',
  'Acertar vale 2 pontos e enganar tira 1.',
  'Ganha quem fizer primeiro o bingo (as 9 capas). Fazer a linha primeiro desempata.',
  'Quando faltar pouco a alguém, o jogo faz uma pausa e a roda gira mais devagar, para haver suspense.',
  'Não toca música: a que estava a tocar continua.'];
const TR_REGRAS = [
  'Cada música é uma carta com a nota que tem no Meu Álbum: a média de Legado, Letra, Som e Vibe (as quatro barrinhas da carta).',
  'Cada um recebe 15 cartas, todas à vista. Em cada ronda escolhes uma para jogar.',
  'A nota mais alta leva as duas cartas, que vão para o teu baralho virado para baixo.',
  'Notas iguais: empate! Sai uma carta aleatória do baralho de cada um para a mesa e quem ganhar a ronda seguinte leva tudo.',
  'Só quando as tuas 15 cartas acabarem é que apanhas o baralho que ganhaste e continuas a jogar com ele.',
  'Não há limite de jogadas: o jogo acaba quando alguém ficar sem cartas, e ganha quem ficar com todas.',
  'Não toca música: a que estava a tocar continua.'];

const BG_N = 30, BG_CH = 60, BG_SLOT = 5, BG_SPIN = 1.3, BG_P = 2.8, BG_SPS = 8, BG_W = BG_SLOT - BG_SPIN, BG_LINHAS = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
let BG = { ativo: false };
const bgPool = () => { const vistas = new Set(); return MUS.filter(m => { if (m.d <= 40) return false; const k = m.ch || m.c || m.id; if (vistas.has(k)) return false; vistas.add(k); return true; }).map(m => m.id).sort(); }; // capas repetidas só entram uma vez
function bgMontar(seed, lado) {
  const U = baralhar(bgPool(), rng(seed)).slice(0, BG_N);
  return { chamadas: [...baralhar(U, rng(seed + 'c')), ...baralhar(U, rng(seed + 'c2'))], carta: baralhar(U, rng(seed + lado)).slice(0, 9) };
}
function bgPcEm(t, ate) { // o que o computador tinha feito até ao tempo `ate`
  const u = t.map(x => x <= ate ? x : Infinity);
  return { linhaT: Math.min(...BG_LINHAS.map(L => Math.max(...L.map(j => u[j])))), bingoT: Math.max(...u), pts: u.filter(x => x < Infinity).length * 2 };
}
const bgNome = () => BG.outro?.nome || 'Outro';
function bgPodeComecar() {
  if (SALA.code) { toast('Sai primeiro da sala para jogar.'); return false; }
  if (bgPool().length < BG_N) { toast(`São precisas pelo menos ${BG_N} músicas.`); return false; }
  if (QZ.ativo) quizParar();
  if (BG.ativo) bgParar();
  return true;
}
function bgNovo(o) {
  const { chamadas, carta } = bgMontar(o.seed, o.eu);
  const lado = o.modo === 'pc' ? 'pc' : o.eu === 'h' ? 'c' : 'h';
  BG = { ativo: true, cartaO: bgMontar(o.seed, lado).carta, marcasO: new Set(), pcTs: [], pcT: Array(9).fill(Infinity), ent: {}, ini: [0], i: -1, fase: 'intro', marcas: Array(9).fill(null), pts: 0, erros: 0, linhaT: Infinity, bingoT: Infinity, chamadas, carta, ...o };
}
function bgPc() {
  if (!bgPodeComecar()) return;
  const seed = 'pc-' + Math.random().toString(36).slice(2);
  bgNovo({ modo: 'pc', eu: 'h', seed, outro: { nome: 'Computador' } });
  BG.R = rng(seed + 'pcR');
  location.hash = '#/bingo/jogo';
}
async function bgCriar() {
  if (!bgPodeComecar()) return;
  const code = Array.from({ length: 4 }, () => LETRAS_COD[Math.floor(Math.random() * LETRAS_COD.length)]).join(''), seed = Math.random().toString(36).slice(2);
  try { await DB.set('bingo', code, { seed, h: { _id: EU._id, nome: EU.nome, capaId: EU.capaId || '', cor: EU.cor }, ts: DB.agora() }); } catch { return toast('Não consegui criar o jogo. Verifica a internet.'); }
  bgNovo({ modo: 'rede', eu: 'h', codigo: code, seed, outro: null, fase: 'lobby' });
  location.hash = '#/bingo/jogo';
}
async function bgEntrar(code) {
  code = String(code || '').toUpperCase().trim();
  if (!code) return toast('Escreve o código do jogo.');
  if (!bgPodeComecar()) return;
  let d = null; try { d = await DB.get('bingo', code); } catch { /* */ }
  if (!d || !d.seed) return toast(`Não encontrei o jogo ${code}.`);
  if (d.h?._id === EU._id) return toast('Esse jogo é teu. Pede ao outro para entrar com o código.');
  try { await DB.set('bingo', code + '-c', { c: { _id: EU._id, nome: EU.nome, capaId: EU.capaId || '', cor: EU.cor }, ts: DB.agora() }); } catch { return toast('Não consegui entrar. Verifica a internet.'); }
  bgNovo({ modo: 'rede', eu: 'c', codigo: code, seed: d.seed, outro: d.h });
  location.hash = '#/bingo/jogo';
}
function bgParar() { clearTimeout(BG.nT); clearTimeout(BG.pollT); clearTimeout(BG.lobbyT); clearTimeout(BG.jogoT); clearTimeout(BG.spT); clearTimeout(BG.prT); clearTimeout(BG.cdT); (BG.tks || []).forEach(clearTimeout); (BG.pcTs || []).forEach(clearTimeout); BG = { ativo: false }; }
function bgJa() { // "Começar agora"
  if (!BG.ativo || BG.fase !== 'intro') return;
  if (BG.modo === 'pc') { BG.t0 = Date.now(); bgComecar(); return; }
  prontoEnviar(() => BG, v => { BG.fase = v; }, v => BG.fase === v, 'bingo', bgDesenhar, falta => { BG.t0 = Date.now() + falta; bgComecar(); });
}
function bgComecar() { BG.fase = 'jogo'; bgChamar(0); if (BG.modo === 'rede') bgPollarJogo(); }
/* Suspense: quando falta 1 ou 2 músicas para o bingo (ou 1 para a linha) a alguém, a próxima chamada leva uma pausa e uma roda lenta.
   O anfitrião (ou o computador) decide e escreve a lista em `bingo/<CODE>-sp`; o convidado lê-a (2 leituras por música, só a dois), para os dois
   terem a mesma linha do tempo (a hora de cada música sai da hora do servidor + durações fixas). */
function bgFalta() {
  const meu = new Set(BG.marcas.map((x, j) => x != null ? j : -1).filter(j => j >= 0)), o = BG.marcasO;
  const av = st => ({ u: 9 - st.size, lin: bgLinhaDe(st) ? 9 : Math.min(...BG_LINHAS.map(L => L.filter(x => !st.has(x)).length)) });
  const tipo = x => x.u === 1 ? ['b', 1] : x.u === 2 ? ['b', 2] : x.lin === 1 ? ['l', 1] : null;
  const c = [['h', tipo(av(meu))], ['c', tipo(av(o))]].filter(x => x[1]).map(([w, t]) => ({ w, tp: t[0], n: t[1] }));
  if (!c.length) return null;
  c.sort((a, b) => (a.tp === 'b' ? 0 : 1) - (b.tp === 'b' ? 0 : 1) || a.n - b.n);
  return c.length > 1 && c[0].tp === c[1].tp && c[0].n === c[1].n ? { ...c[0], w: 'x' } : c[0];
}
function bgDecidir(k) {
  if (k >= BG_CH || (BG.modo === 'rede' && BG.eu !== 'h') || k - (BG.ult ?? -9) < 3) return;
  const f = bgFalta(); if (!f) return;
  BG.ent[k] = f; BG.ult = k;
  if (BG.modo === 'rede') DB.set('bingo', BG.codigo + '-sp', { s: BG.seed, l: Object.entries(BG.ent).map(([q, v]) => [+q, v.w, v.n, v.tp]), ts: DB.agora() }).catch(() => {});
}
function bgLerSp() {
  if (BG.modo !== 'rede' || BG.eu === 'h') return;
  const id = BG, ler = async () => {
    try { const o = await DB.get('bingo', BG.codigo + '-sp'); if (id === BG && o?.s === BG.seed) o.l.forEach(([k, w, n, tp]) => { if (!BG.ent[k] && k > BG.i) BG.ent[k] = { w, n, tp }; }); } catch { /* */ }
  };
  [1100, 3000].forEach(ms => BG.pcTs.push(setTimeout(ler, ms)));
}
function bgSuspTxt(e) {
  const quem = e.w === 'x' ? null : e.w === BG.eu ? 'tu' : bgNome();
  if (!quem) return e.tp === 'b' ? 'Falta pouco para o bingo dos dois!' : 'Falta pouco para os dois fazerem linha!';
  const alvo = e.tp === 'b' ? 'bingo' : 'linha', mus = e.n === 1 ? 'Falta 1 música' : `Faltam ${e.n} músicas`;
  return quem === 'tu' ? `${mus} para fazeres ${alvo}` : `${mus} para ${esc(quem)} fazer ${alvo}`;
}
function bgPcMarca(j) {
  if (!BG.ativo || BG.fase !== 'jogo' || BG.pcT[j] !== Infinity) return;
  BG.pcT[j] = (Date.now() - BG.t0) / 1000; BG.marcasO.add(j); sfx('vira');
  if (BG.marcasO.size === 9) { toast('O computador fez bingo!'); BG.pcTs.push(setTimeout(() => { if (BG.ativo && BG.fase === 'jogo') bgAcabar(); }, 900)); }
  bgDesenhar();
}
function bgPollarJogo() {
  const id = BG; clearTimeout(BG.jogoT);
  BG.jogoT = setTimeout(async () => {
    if (id !== BG || !BG.ativo || BG.fase !== 'jogo') return;
    try {
      const o = await DB.get('bingo', BG.codigo + (BG.eu === 'h' ? '-cm' : '-hm'));
      if (id === BG && o?.m && o.m.length !== BG.marcasO.size) {
        const antes = bgLinhaDe(BG.marcasO); BG.marcasO = new Set(o.m); sfx('vira');
        if (!antes && bgLinhaDe(BG.marcasO)) toast(`${bgNome()} fez linha!`);
        if (BG.marcasO.size === 9) { toast(`${bgNome()} fez bingo!`); setTimeout(() => { if (BG.ativo && BG.fase === 'jogo') bgAcabar(); }, 900); }
        bgDesenhar();
      }
    } catch { /* tenta outra vez */ }
    if (id === BG && BG.fase === 'jogo') bgPollarJogo();
  }, document.hidden ? 8000 : 3000);
}
const bgLinhaDe = set => BG_LINHAS.some(L => L.every(x => set.has(x)));
function bgMini() {
  return `<div class="bg-outro"><small>Cartela de ${esc(bgNome())}</small><div class="bg-grelha mini">${BG.cartaO.map((id, j) => `<div class="bg-c ${BG.marcasO.has(j) ? 'on' : ''}"><span class="bg-im"><img src="${esc(capa(POR_ID[id]))}" alt="">${BG.marcasO.has(j) ? `<i class="bg-ok">${ic('visto')}</i>` : ''}</span></div>`).join('')}</div></div>`;
}
function bgChamar(i) {
  if (!BG.ativo) return;
  const e = BG.ent[i], pa = e ? BG_P : 0, sp = e ? BG_SPS : BG_SPIN, id = BG.chamadas[i];
  BG.i = i; BG.callT = BG.t0 + BG.ini[i] * 1000; BG.revT = BG.callT + (pa + sp) * 1000; BG.ini[i + 1] = BG.ini[i] + pa + sp + BG_W;
  clearTimeout(BG.spT); clearTimeout(BG.nT); (BG.tks || []).forEach(clearTimeout);
  // cada "tic" cai quando uma capa passa pelo ponteiro (a roda de suspense abranda como uma curva cúbica: 5 voltas = 1800 graus)
  BG.tks = e ? Array.from({ length: 40 }, (_, j) => setTimeout(() => sfx('vira'), (pa + sp * (1 - Math.cbrt(1 - 45 * (j + 1) / 1800))) * 1000))
    : Array.from({ length: 7 }, (_, j) => setTimeout(() => sfx('vira'), (pa + sp * (1 - Math.pow(1 - j / 7, 2.2))) * 1000));
  if (e) sfx('guerra');
  BG.spT = setTimeout(() => { if (BG.ativo && BG.fase === 'jogo' && BG.i === i) { sfx('ganha'); bgDesenhar(); } }, (pa + sp) * 1000);
  if (BG.modo === 'pc') { const j = BG.cartaO.indexOf(id); if (j >= 0 && BG.pcT[j] === Infinity && BG.R() < .65) BG.pcTs.push(setTimeout(() => bgPcMarca(j), (pa + sp) * 1000 + 600 + BG.R() * 2000)); }
  bgDecidir(i + 1); bgLerSp();
  BG.nT = setTimeout(() => i + 1 < BG_CH ? bgChamar(i + 1) : bgAcabar(), Math.max(0, BG.t0 + BG.ini[i + 1] * 1000 - Date.now()));
  bgDesenhar();
}
function bgTocar(j) {
  if (!BG.ativo || BG.fase !== 'jogo' || BG.marcas[j] != null) return;
  if (Date.now() < BG.revT) return; // ainda a sortear
  const id = BG.carta[j], t = (Date.now() - BG.t0) / 1000;
  if (id === BG.chamadas[BG.i]) {
    BG.marcas[j] = t; BG.pts += 2;
    const ok = BG_LINHAS.some(L => L.every(x => BG.marcas[x] != null));
    if (BG.marcas.every(x => x != null)) { BG.bingoT = t; if (BG.linhaT === Infinity) BG.linhaT = t; sfx('vitoria'); toast('Bingo!'); }
    else if (ok && BG.linhaT === Infinity) { BG.linhaT = t; sfx('vitoria'); toast('Linha!'); }
    else sfx('ganha');
  } else { BG.pts -= 1; BG.erros++; BG.err = j; sfx('perde'); setTimeout(() => { if (BG.ativo) { BG.err = null; bgDesenhar(); } }, 500); }
  if (BG.modo === 'rede') DB.set('bingo', BG.codigo + (BG.eu === 'h' ? '-hm' : '-cm'), { m: BG.marcas.map((x, k) => x != null ? k : -1).filter(k => k >= 0), ts: DB.agora() }).catch(() => {});
  bgDesenhar();
  if (BG.bingoT < Infinity) setTimeout(() => { if (BG.ativo && BG.fase === 'jogo') bgAcabar(); }, 900);
}
const bgFin = x => x === Infinity ? -1 : x, bgInf = x => x == null || x < 0 ? Infinity : x;
async function bgAcabar() {
  if (!BG.ativo) return;
  BG.fase = 'fim'; clearTimeout(BG.nT); clearTimeout(BG.spT); (BG.tks || []).forEach(clearTimeout); BG.res = { pts: BG.pts, linhaT: BG.linhaT, bingoT: BG.bingoT };
  EU.bingo.j++;
  if (BG.modo === 'pc') { BG.vs = bgPcEm(BG.pcT, Infinity); bgFecharConta(); return; }
  try { await DB.set('bingo', BG.eu === 'h' ? BG.codigo : BG.codigo + '-c', { r: { pts: BG.pts, linhaT: bgFin(BG.linhaT), bingoT: bgFin(BG.bingoT) }, ts: DB.agora() }); } catch { /* */ }
  bgPollar(); bgDesenhar();
}
function bgFecharConta() { const v = bgVenc(); if (v === 'eu') EU.bingo.v++; guardarEu(true); sfx(v === 'eu' ? 'vitoria' : v === 'e' ? 'vira' : 'derrota'); bgDesenhar(); }
function bgVenc() {
  const a = BG.res, b = BG.vs; if (!b) return null;
  for (const k of ['bingoT', 'linhaT']) { const x = a[k], y = b[k]; if (x !== y) return x < y ? 'eu' : 'outro'; }
  return a.pts > b.pts ? 'eu' : a.pts < b.pts ? 'outro' : 'e';
}
function bgPollar() {
  clearTimeout(BG.pollT); const id = BG, n = BG.n || 0;
  BG.pollT = setTimeout(async () => {
    if (id !== BG || !BG.ativo || BG.vs) return;
    try {
      const o = await DB.get('bingo', BG.eu === 'h' ? BG.codigo + '-c' : BG.codigo);
      if (id !== BG) return;
      if (o?.r) { BG.vs = { pts: o.r.pts, linhaT: bgInf(o.r.linhaT), bingoT: bgInf(o.r.bingoT) }; bgFecharConta(); return; }
    } catch { /* tenta outra vez */ }
    BG.n = n + 1; if (BG.n < 60) bgPollar();
  }, 3000);
}
function bgPollarLobby() {
  if (BG.lobbyT) return;
  const id = BG, ciclo = async () => {
    BG.lobbyT = null; if (id !== BG || !BG.ativo || BG.fase !== 'lobby') return;
    try { const o = await DB.get('bingo', BG.codigo + '-c'); if (id === BG && o?.c) { BG.outro = o.c; BG.fase = 'intro'; bgDesenhar(); return; } } catch { /* */ }
    BG.lobbyT = setTimeout(ciclo, document.hidden ? 8000 : 2500);
  };
  BG.lobbyT = setTimeout(ciclo, 1200);
}
function bgPartilhar() {
  const link = `${location.origin}${location.pathname}#/bingo/entrar/${BG.codigo}`;
  if (navigator.share) navigator.share({ title: 'Sintonia', text: `Joga bingo musical comigo — código ${BG.codigo}`, url: link }).catch(() => {});
  else navigator.clipboard?.writeText(link).then(() => toast('Link copiado.'), () => toast(link));
}
const bgSeg = t => t === Infinity ? 'não fez' : `aos ${Math.round(t)} s`;
function bgRoda(dec, e, pausa) {
  if (BG.rodaI !== BG.i) { // as capas da roda ficam fixas durante a chamada (a música sorteada está no topo; as que faltam a alguém ficam logo antes dela)
    const id = BG.chamadas[BG.i], R = rng(BG.seed + 'roda' + BG.i);
    const falta = e ? [...new Set([...BG.carta.filter((x, j) => BG.marcas[j] == null), ...BG.cartaO.filter((x, j) => !BG.marcasO.has(j))])].filter(x => x !== id) : [];
    const pref = baralhar(falta, R).slice(0, 2), resto = baralhar(bgPool().filter(x => x !== id && !pref.includes(x)), R);
    BG.rodaI = BG.i; BG.rodaIds = [id, pref[0] ?? resto.shift(), pref[1] ?? resto.shift(), ...resto.slice(0, 5)];
  }
  const dl = `animation-delay:-${dec.toFixed(2)}s`;
  return `<div class="bg-roda ${e ? 'susp' : ''} ${pausa ? 'pausa' : ''}"><i class="bg-seta"></i><div class="bg-disco" style="${dl}">${BG.rodaIds.map((id, k) => `<span class="bg-fat" style="--a:${k * 45}deg"><img src="${esc(capa(POR_ID[id]))}" alt="" style="${dl}"></span>`).join('')}</div><p>${e ? (pausa ? '' : 'Será a música certa?') : 'A sortear a próxima música…'}</p></div>`;
}
function bgDesenhar() {
  const el = $('#bg'); if (!el || !BG.ativo) return;
  const sair = `<button class="btn-i" data-a="bgSair" aria-label="Sair">${ic('fechar')}</button>`;
  if (['intro', 'pronto', 'contagem'].includes(BG.fase)) { el.innerHTML = introHtml(sair, 'Bingo musical', BG_REGRAS, BG, 'bgJa', BG.fase); return; }
  if (BG.fase === 'lobby') {
    el.innerHTML = `<div class="tr-topo">${sair}<span>Bingo musical</span><span></span></div><div class="tr-espera"><p class="nota">Diz este código a quem vai jogar contigo:</p><div class="tr-codigo">${esc(BG.codigo)}</div>
      <button class="btn" data-a="bgPartilhar">${ic('partilhar')} Partilhar o link</button><p class="nota" style="margin-top:18px">À espera de alguém entrar…</p></div>`;
    bgPollarLobby(); return;
  }
  const grelha = BG.carta.map((id, j) => { const m = POR_ID[id], mk = BG.marcas[j] != null;
    return `<button class="bg-c ${mk ? 'on' : ''} ${BG.err === j ? 'erro' : ''}" data-a="bgTocar" data-j="${j}" ${mk ? 'disabled' : ''}><span class="bg-im"><img src="${esc(capa(m))}" alt="">${mk ? `<i class="bg-ok">${ic('visto')}</i>` : ''}</span><span class="bg-t"><b>${esc(m.t)}</b><small>${esc(m.a)}</small></span></button>`; }).join('');
  if (BG.fase === 'jogo') {
    const e = BG.ent[BG.i], pa = e ? BG_P : 0, sp = e ? BG_SPS : BG_SPIN, dec = Math.max(0, (Date.now() - BG.callT) / 1000), fs = dec < pa ? 'pausa' : dec < pa + sp ? 'roda' : 'rev', marc = BG.marcas.filter(x => x != null).length;
    el.innerHTML = `<div class="tr-topo">${sair}<div class="tr-placar"><span><b>${BG.i % BG_N + 1}</b> de ${BG_N} · volta ${Math.floor(BG.i / BG_N) + 1}</span><i style="--p:${(BG.i + 1) / BG_CH * 100}%"></i><span><b>${BG.pts}</b> pontos</span></div><span></span></div>
      ${e && fs !== 'rev' ? `<div class="bg-susp"><small>Suspense</small><b>${bgSuspTxt(e)}</b></div>` : ''}${fs !== 'rev' ? bgRoda(Math.max(0, dec - pa), e, fs === 'pausa') : `<div class="bg-chamada ${dec - pa - sp < .8 ? 'pop' : ''}"><small>Música chamada</small><b>${esc(POR_ID[BG.chamadas[BG.i]].t)}</b><span>${esc(POR_ID[BG.chamadas[BG.i]].a)}</span></div>`}
      <div class="bg-barra">${fs === 'rev' ? `<i style="animation-duration:${BG_W}s;animation-delay:-${Math.min(BG_W - .05, dec - pa - sp).toFixed(2)}s"></i>` : ''}</div>
      <div class="bg-area"><div class="bg-grelha">${grelha}</div>${bgMini()}</div>
      <p class="nota" style="text-align:center">${marc} de 9 marcadas${BG.erros ? ` · ${BG.erros} ${BG.erros === 1 ? 'engano' : 'enganos'}` : ''}. Acertar vale 2 pontos, enganar tira 1. Só podes marcar enquanto a música está a ser chamada.</p>`;
    return;
  }
  const v = BG.vs ? bgVenc() : null, r = BG.res;
  el.innerHTML = `<div class="tr-topo">${sair}<span>Bingo musical</span><span></span></div><div class="tr-fim">
    <div class="big">${!BG.vs ? 'A esperar o resultado…' : v === 'eu' ? 'Ganhaste!' : v === 'e' ? 'Empate' : 'Perdeste desta vez'}</div>
    <p class="nota">Tu: ${r.pts} pontos · linha ${bgSeg(r.linhaT)} · bingo ${bgSeg(r.bingoT)}</p>
    ${BG.vs ? `<p class="nota">${esc(bgNome())}: ${BG.vs.pts} pontos · linha ${bgSeg(BG.vs.linhaT)} · bingo ${bgSeg(BG.vs.bingoT)}</p>` : ''}
    <div class="bg-grelha pequena">${grelha}</div>${bgMini()}
    <div class="linha-form" style="justify-content:center">${BG.modo === 'pc' ? '<button class="btn" data-a="bgPc">Jogar outra vez</button>' : ''}<a class="btn-s" href="#/jogos" data-a="bgSair">Voltar aos jogos</a></div></div>`;
}

/* =========================================================================
   GUERRA MUSICAL: cada música é uma carta com uma NOTA (1-10, de energia, ritmo, brilho, impacto e duração).
   Cada um tem uma mão de 3 cartas à vista e escolhe qual jogar; a nota mais alta leva as duas. Notas iguais = guerra
   (cada um joga outra carta e quem ganhar leva tudo). Sem música a tocar, só efeitos sonoros.
   Contra o computador é local. A dois: docs `trunfo/<CODE>` (anfitrião, semente) e `trunfo/<CODE>-c` (convidado) só para o lobby;
   as jogadas de cada um vão para `trunfo/<CODE>-hj` e `-cj` (lista de cartas). Só se lê o doc do outro enquanto se espera pela jogada dele.
   ========================================================================= */
const TR_N = 15, TR_VER = 3300;
let TR = { ativo: false };
const NOTAS_MA = {"a-beleza-e-voce-menina":[6,6,8,9,4],"amante-amado":[6,6,9,8,4],"amor":[4,5,6,8,2],"anjo-azul":[6,6,8,9,3],"apesar-de-voce":[10,9,8,7,4],"azul":[8,8,9,9,3],"balanca-pema":[7,5,9,9,5],"bb-garupa-de-moto-amarela":[5,8,8,9,2],"bebete-vaobora":[5,6,8,8,4],"bom-dia-boa-tarde-boa-noite":[5,6,8,8,4],"cabide":[6,7,8,9,4],"carolina-carol-bela":[6,7,8,9,3],"carolina":[8,8,8,9,3],"casinha-de-sape":[6,6,8,9,3],"chove-chuva":[9,6,9,9,3],"cigana":[6,6,8,8,3],"como-tudo-deve-ser":[7,8,8,8,3],"construcao":[10,10,10,6,3],"deixa-tudo-como-ta":[6,6,8,8,4],"deixa-acontecer":[8,7,8,9,3],"enamorado":[4,5,6,8,2],"eres-tu":[4,5,6,8,2],"essa-moca-ta-diferente":[7,8,8,8,3],"eu-sei-que-vou-te-amar":[9,10,8,9,1],"eu-te-devoro":[7,8,8,8,3],"falador-passa-mal":[6,6,8,8,4],"flor-do-medo":[6,8,8,7,2],"garota-de-ipanema":[10,8,9,9,2],"is-it-a-crime":[8,7,9,7,2],"lembrei-de-nos":[5,6,8,8,3],"magnolia":[5,6,8,8,3],"me-chamando-de-paixao":[5,6,8,8,4],"menina-mulher-da-pele-preta":[7,7,9,9,4],"meu-talisma":[5,6,8,8,3],"meu-bem-querer":[9,9,8,9,2],"meu-lugar":[8,8,8,9,4],"nem-um-dia":[8,9,8,8,2],"o-descobridor-dos-sete-mares":[9,7,9,10,4],"o-que-e-o-que-e":[9,9,8,9,4],"o-telefone-tocou-novamente":[6,6,9,8,4],"oba-la-vem-ela":[7,6,9,9,5],"oceano":[9,9,9,9,2],"onde-anda-voce":[7,9,8,8,2],"pe-na-areia":[6,6,8,10,4],"preciso-dizer-que-te-amo":[7,8,7,9,2],"preciso-me-encontrar":[9,9,8,7,2],"que-nem-mare":[6,7,7,9,2],"roda-viva":[10,10,8,6,3],"samba-de-verao":[8,6,8,10,3],"samurai":[9,8,9,8,4],"se":[8,9,9,8,2],"sera-que-e-amor":[7,8,8,9,3],"sinais-de-fogo":[5,6,7,8,3],"sol-do-meu-amanhecer":[5,6,7,9,3],"sorri-sou-rei":[6,6,7,9,3],"taj-mahal":[9,6,9,9,5],"take-it-easy-my-brother-charles":[8,6,9,9,4],"tiempos-de-amar":[4,5,6,8,3],"trem-das-onze":[10,8,8,7,4],"um-amor-puro":[7,8,8,9,2],"vive":[6,8,8,8,3],"voce-me-vira-a-cabeca":[8,7,8,9,3],"a-ilha":[6,8,8,9,2],"alivio":[5,8,8,8,2],"alo-alo-marciano":[8,9,8,7,4],"apenas-um-rapaz-latino-americano":[9,10,7,6,3],"calice":[10,10,9,5,2],"codinome-beija-flor":[8,9,8,9,2],"desastre-mental":[5,7,7,5,4],"eu-te-amo":[8,10,8,8,1],"faz-parte-do-meu-show":[8,8,8,8,3],"flor-de-tangerina":[6,7,8,9,3],"joao-e-maria":[8,9,8,9,2],"linha-do-equador":[7,8,8,9,3],"luiza":[7,9,8,8,1],"malandragem":[8,8,8,7,3],"maria-maria":[9,9,9,7,3],"meu":[5,7,7,8,2],"navio":[5,8,8,8,3],"o-nosso-amor-a-gente-inventa-estoria-romantica":[7,8,8,8,3],"o-segundo-sol":[8,8,8,8,3],"o-tempo-nao-para":[9,9,8,6,4],"outono":[5,8,8,7,2],"pais-tropical":[10,7,9,10,5],"pedaco-de-mim":[8,10,8,7,1],"petala":[8,9,8,9,2],"sina":[9,8,9,9,3],"tropicana-morena-tropicana":[9,7,9,10,4],"um-trem-para-as-estrelas":[7,8,8,6,3],"valsinha":[8,9,8,9,2],"voce-bem-sabe":[6,8,8,8,2],"pela-luz-dos-olhos-teus":[8,9,7,9,2]}; // [legado, letra, som, vibe, energia] do jogo Meu Álbum (EVAL), por id de música
const TR_ST = [['Legado', 0], ['Letra', 1], ['Som', 2], ['Vibe', 3]]; // os mesmos parâmetros do Meu Álbum
const trPool = () => MUS.filter(m => NOTAS_MA[m.id]).map(m => m.id).sort();
const trNota = id => { const e = NOTAS_MA[id]; return e ? Math.round((e[0] + e[1] + e[2] + e[3]) / 4 * 10) / 10 : 0; }; // média de legado, letra, som e vibe (como no Meu Álbum)
const trFmt = x => String(x).replace('.', ',');
function trMao(seed) { const ids = baralhar(trPool(), rng(seed)).slice(0, 2 * TR_N); return { A: ids.slice(0, TR_N), B: ids.slice(TR_N) }; }
/* Joga todas as jogadas já escolhidas por ambos (ea/eb = cartas jogadas pelo anfitrião e pelo convidado, passo a passo).
   Cada um começa com as 15 cartas na mão (todas à vista); o que ganha vai para o baralho virado (`ba`) e só se apanha quando a mão acaba. */
function trSim(A, B, ea, eb, seed) {
  const L = { h: { mao: A.slice(), ba: [] }, c: { mao: B.slice(), ba: [] } };
  const tot = x => x.mao.length + x.ba.length, enche = x => { if (!x.mao.length && x.ba.length) { x.mao = x.ba; x.ba = []; return true; } return false; };
  let pote = [], fim = false; const passos = [];
  for (let k = 0; !fim; k++) {
    const ia = ea[k], ib = eb[k]; if (ia == null || ib == null) break;
    const h = L.h, c = L.c; if (!h.mao.includes(ia) || !c.mao.includes(ib)) break;
    h.mao.splice(h.mao.indexOf(ia), 1); c.mao.splice(c.mao.indexOf(ib), 1); pote.push(ia, ib);
    const na = trNota(ia), nb = trNota(ib), d = na - nb, p = { ia, ib, na, nb, res: d === 0 ? 'e' : d > 0 ? 'h' : 'c', semGuerra: false, pegou: { h: false, c: false } };
    if (p.res === 'e') {
      p.pegou.h = enche(h); p.pegou.c = enche(c);
      if (!h.mao.length || !c.mao.length) { p.res = tot(h) > tot(c) ? 'h' : tot(c) > tot(h) ? 'c' : (k % 2 ? 'h' : 'c'); p.semGuerra = true; }
      else { // empate: sai uma carta aleatória do baralho de cada um e vai para a mesa; quem ganhar a próxima ronda leva tudo
        const R = rng(seed + 'emp' + k);
        for (const x of [h, c]) {
          const n = tot(x); if (n < 2) continue;
          const q = Math.floor(R() * n); pote.push(q < x.mao.length ? x.mao.splice(q, 1)[0] : x.ba.splice(q - x.mao.length, 1)[0]);
          if (x === h) p.pegou.h = enche(h) || p.pegou.h; else p.pegou.c = enche(c) || p.pegou.c;
        }
      }
    }
    if (p.res !== 'e') { L[p.res].ba.push(...pote); pote = []; p.pegou.h = enche(h) || p.pegou.h; p.pegou.c = enche(c) || p.pegou.c; }
    p.pote = pote.length; p.nh = tot(h); p.nc = tot(c); p.mh = h.mao.length; p.mc = c.mao.length; p.ph = h.ba.length; p.pc = c.ba.length;
    passos.push(p);
    if (p.res !== 'e' && (!tot(h) || !tot(c))) fim = true;
  }
  const h = L.h, c = L.c, nh = tot(h), nc = tot(c);
  return { passos, mao: { h: [...h.mao], c: [...c.mao] }, ba: { h: h.ba.length, c: c.ba.length }, nh, nc, pote: pote.length, fim, venc: !fim ? null : nh > nc ? 'h' : nc > nh ? 'c' : 'e', k: passos.length };
}
const trNome = lado => lado === TR.eu ? 'Tu' : (TR.outro?.nome || 'Outro');
const trOutroLado = () => TR.eu === 'h' ? 'c' : 'h';
function trComecarLocal() {
  if (SALA.code) { toast('Sai primeiro da sala para jogar.'); return false; }
  if (trPool().length < 2 * TR_N) { toast(`São precisas pelo menos ${2 * TR_N} músicas com nota do Meu Álbum.`); return false; }
  if (QZ.ativo) quizParar();
  if (BG.ativo) bgParar();
  if (TR.ativo) trParar();
  return true;
}
function trNovo(o) { const { A, B } = trMao(o.seed); TR = { ativo: true, A, B, eh: [], ec: [], vistas: 0, revI: -1, ...o }; }
function trPc() {
  if (!trComecarLocal()) return;
  trNovo({ modo: 'pc', eu: 'h', seed: 'pc-' + Math.random().toString(36).slice(2), outro: { nome: 'Computador' }, fase0: 'intro' });
  location.hash = '#/trunfo/jogo';
}
async function trCriar() {
  if (!trComecarLocal()) return;
  const code = Array.from({ length: 4 }, () => LETRAS_COD[Math.floor(Math.random() * LETRAS_COD.length)]).join(''), seed = Math.random().toString(36).slice(2);
  try { await DB.set('trunfo', code, { seed, h: { _id: EU._id, nome: EU.nome, capaId: EU.capaId || '', cor: EU.cor }, ts: DB.agora() }); } catch { return toast('Não consegui criar o jogo. Verifica a internet.'); }
  trNovo({ modo: 'rede', eu: 'h', codigo: code, seed, outro: null, fase0: 'lobby' });
  location.hash = '#/trunfo/jogo';
}
async function trEntrar(code) {
  code = String(code || '').toUpperCase().trim();
  if (!code) return toast('Escreve o código do jogo.');
  if (!trComecarLocal()) return;
  let d = null; try { d = await DB.get('trunfo', code); } catch { /* */ }
  if (!d || !d.seed) return toast(`Não encontrei o jogo ${code}.`);
  if (d.h?._id === EU._id) return toast('Esse jogo é teu. Pede ao outro para entrar com o código.');
  try { await DB.set('trunfo', code + '-c', { c: { _id: EU._id, nome: EU.nome, capaId: EU.capaId || '', cor: EU.cor }, ts: DB.agora() }); } catch { return toast('Não consegui entrar. Verifica a internet.'); }
  trNovo({ modo: 'rede', eu: 'c', codigo: code, seed: d.seed, outro: d.h, fase0: 'intro' });
  location.hash = '#/trunfo/jogo';
}
function trParar() { clearTimeout(TR.pollT); clearTimeout(TR.verT); clearTimeout(TR.varT); clearTimeout(TR.prT); clearTimeout(TR.cdT); TR = { ativo: false }; }
function trJa() { // "Começar agora"
  if (!TR.ativo || TR.fase0 !== 'intro') return;
  const ir = () => { TR.fase0 = null; trDesenhar(); };
  if (TR.modo === 'pc') return ir();
  prontoEnviar(() => TR, v => { TR.fase0 = v; }, v => TR.fase0 === v, 'trunfo', trDesenhar, ir);
}
const trMinhas = () => TR.eu === 'h' ? TR.eh : TR.ec, trDeles = () => TR.eu === 'h' ? TR.ec : TR.eh;
const trDocMeu = () => TR.codigo + (TR.eu === 'h' ? '-hj' : '-cj'), trDocOutro = () => TR.codigo + (TR.eu === 'h' ? '-cj' : '-hj');
function trIA(sim) {
  const mao = [...sim.mao[trOutroLado() === 'h' ? 'h' : 'c']].sort((a, b) => trNota(b) - trNota(a)), r = Math.random();
  return mao[r < .45 ? 0 : r < .8 ? Math.floor(mao.length / 2) : mao.length - 1] || mao[0];
}
function trEscolher(id) {
  const st = TR.estado; if (!TR.ativo || !st || st.fase !== 'escolher' || !st.mao.includes(id)) return;
  const k = st.sim.k; trMinhas()[k] = id; sfx('vira');
  if (TR.modo === 'pc') trDeles()[k] = trIA(st.sim);
  else DB.set('trunfo', trDocMeu(), { e: trMinhas(), ts: DB.agora() }).catch(() => toast('A jogada não chegou ao outro. Verifica a internet.'));
  trDesenhar();
}
function trPollar() {
  if (TR.pollT || TR.modo !== 'rede') return;
  const id = TR, ciclo = async () => {
    TR.pollT = null; const st = TR.estado; if (id !== TR || !TR.ativo || !st || !['esperar', 'lobby'].includes(st.fase)) return;
    try {
      if (st.fase === 'lobby') { const o = await DB.get('trunfo', TR.codigo + '-c'); if (id === TR && o?.c) { TR.outro = o.c; TR.fase0 = 'intro'; trDesenhar(); return; } }
      else { const o = await DB.get('trunfo', trDocOutro()); if (id === TR && o?.e && o.e.length > (trDeles().length)) { o.e.forEach((x, i) => { trDeles()[i] = x; }); trDesenhar(); return; } }
    } catch { /* sem rede: tenta outra vez */ }
    TR.pollT = setTimeout(ciclo, document.hidden ? 8000 : 2500);
  };
  TR.pollT = setTimeout(ciclo, 1200);
}
function trPartilhar() {
  const link = `${location.origin}${location.pathname}#/trunfo/entrar/${TR.codigo}`;
  if (navigator.share) navigator.share({ title: 'Sintonia', text: `Joga Guerra musical comigo — código ${TR.codigo}`, url: link }).catch(() => {});
  else navigator.clipboard?.writeText(link).then(() => toast('Link copiado.'), () => toast(link));
}
function trEstado() {
  if (TR.fase0) return { fase: TR.fase0 };
  const sim = trSim(TR.A, TR.B, TR.eh, TR.ec, TR.seed), i = TR.vistas, k = sim.k;
  if (i < sim.passos.length) return { fase: 'revela', sim, p: sim.passos[i], i };
  if (sim.fim) return { fase: 'fim', sim };
  const minha = trMinhas()[k], mao = sim.mao[TR.eu].filter(x => x !== minha);
  return { fase: minha == null ? 'escolher' : 'esperar', sim, mao, minha, k, guerra: sim.pote > 0 };
}
/* Cartas */
const trBarrinhas = id => TR_ST.map(([, k]) => `<u style="--v:${Math.max(8, NOTAS_MA[id][k] * 10)}%"></u>`).join('');
function trCartaHtml(id, cls = '', extra = '') {
  const m = POR_ID[id]; if (!m) return '';
  return `<div class="tc ${cls}" ${extra}><div class="tc-f"><img src="${esc(capa(m))}" alt=""><span class="tc-nota">${trFmt(trNota(id))}</span><div class="tc-i"><b>${esc(m.t)}</b><small>${esc(m.a)}</small><div class="tc-b">${trBarrinhas(id)}</div></div></div></div>`;
}
const trVersoHtml = (cls = '') => `<div class="tc verso ${cls}"><div class="tc-f"><div class="tr-logo"><i></i><i></i></div></div></div>`;
const trLeque = n => `<div class="tr-leque">${Array.from({ length: n }, (_, i) => trVersoHtml('mini')).join('')}</div>`;
function trDesenhar() {
  const el = $('#tr'); if (!el || !TR.ativo) return;
  const st = TR.estado = trEstado(); clearTimeout(TR.pollT); TR.pollT = null;
  const sair = `<button class="btn-i" data-a="trSair" aria-label="Sair">${ic('fechar')}</button>`, outroN = esc(trNome(trOutroLado()));
  if (st.fase === 'lobby') {
    el.innerHTML = `<div class="tr-topo">${sair}<span>Guerra musical</span><span></span></div><div class="tr-espera"><p class="nota">Diz este código a quem vai jogar contigo:</p><div class="tr-codigo">${esc(TR.codigo)}</div>
      <button class="btn" data-a="trPartilhar">${ic('partilhar')} Partilhar o link</button><p class="nota" style="margin-top:18px">À espera de alguém entrar…</p></div>`;
    trPollar(); return;
  }
  if (['intro', 'pronto', 'contagem'].includes(st.fase)) { el.innerHTML = introHtml(sair, 'Guerra musical', TR_REGRAS, TR, 'trJa', st.fase); return; }
  const ant = st.fase === 'revela' ? st.sim.passos[st.i - 1] : st.sim.passos[st.sim.passos.length - 1];
  const nh = ant ? ant.nh : TR_N, nc = ant ? ant.nc : TR_N, meus = TR.eu === 'h' ? nh : nc, deles = TR.eu === 'h' ? nc : nh;
  const topo = `<div class="tr-topo">${sair}<div class="tr-placar"><span><b>${meus}</b> tuas</span><i style="--p:${meus / (meus + deles || 1) * 100}%"></i><span><b>${deles}</b> de ${outroN}</span></div><span></span></div>`;
  if (st.fase === 'fim') {
    const venc = st.sim.venc, ganhei = venc === TR.eu, empate = venc === 'e';
    if (!TR.contado) { TR.contado = true; EU.trunfo.j++; if (ganhei) EU.trunfo.v++; guardarEu(true); sfx(ganhei ? 'vitoria' : empate ? 'vira' : 'derrota'); }
    el.innerHTML = `${topo}<div class="tr-fim"><div class="big">${empate ? 'Empate' : ganhei ? 'Ganhaste!' : 'Perdeste desta vez'}</div>
      <p class="nota">${TR.eu === 'h' ? st.sim.nh : st.sim.nc} cartas tuas, ${TR.eu === 'h' ? st.sim.nc : st.sim.nh} de ${outroN} · ${st.sim.passos.length} jogadas</p>
      <div class="linha-form" style="justify-content:center">${TR.modo === 'pc' ? '<button class="btn" data-a="trPc">Jogar outra vez</button>' : ''}<a class="btn-s" href="#/jogos" data-a="trSair">Voltar aos jogos</a></div></div>`;
    return;
  }
  const meuLado = TR.eu, outroL = trOutroLado();
  let centro = '', msg = '', mao = '', poteN = st.fase === 'revela' ? (st.i > 0 ? st.sim.passos[st.i - 1].pote : 0) : st.sim.pote;
  if (st.fase === 'revela') {
    const r = st.p, idMeu = meuLado === 'h' ? r.ia : r.ib, idOut = meuLado === 'h' ? r.ib : r.ia, ganhei = r.res === meuLado, empate = r.res === 'e';
    const notaMeu = meuLado === 'h' ? r.na : r.nb, notaOut = meuLado === 'h' ? r.nb : r.na;
    if (TR.revI !== st.i) {
      TR.revI = st.i; clearTimeout(TR.verT); clearTimeout(TR.varT);
      sfx(empate ? 'guerra' : ganhei ? 'ganha' : 'perde');
      TR.varT = setTimeout(() => { $('.tr-centro')?.classList.add(empate ? 'junta' : ganhei ? 'varre-eu' : 'varre-outro'); }, TR_VER - 750);
      TR.verT = setTimeout(() => { if (!TR.ativo) return; TR.vistas++; trDesenhar(); }, TR_VER);
    }
    msg = (empate ? (r.semGuerra ? 'Empate, mas já não há cartas para continuar.' : 'Empate! Sai uma carta aleatória do baralho de cada um para a mesa: quem ganhar a próxima ronda leva tudo.') : ganhei ? 'Ganhaste! As cartas vão para o teu baralho virado.' : `${outroN} leva as cartas da mesa.`) + (r.pegou[meuLado] ? ' Acabaram-te as cartas: vais apanhar o teu baralho.' : '');
    centro = `<div class="tr-slot outro">${trCartaHtml(idOut, `vira ${empate ? '' : ganhei ? 'perd' : 'venc'}`)}</div><div class="tr-vs">${empate ? '<em>EMPATE</em>' : `<b>${trFmt(notaMeu)}</b><small>contra</small><b>${trFmt(notaOut)}</b>`}</div><div class="tr-slot eu">${trCartaHtml(idMeu, empate ? '' : ganhei ? 'venc' : 'perd')}</div>`;
    mao = `<div class="tr-mao vazia"></div>`;
  } else {
    const ult = st.sim.passos[st.sim.passos.length - 1];
    msg = st.fase === 'escolher' ? ((ult?.pegou[meuLado] ? 'As tuas cartas acabaram: apanhaste o baralho que ganhaste! ' : '') + (st.guerra ? 'Há cartas na mesa: quem ganhar esta ronda leva tudo.' : 'A tua vez. Escolhe uma carta para jogar.')) : `À espera de ${outroN}…`;
    centro = `<div class="tr-slot outro">${st.fase === 'esperar' || st.guerra ? trVersoHtml(st.fase === 'esperar' && trDeles()[st.k] != null ? 'pronta' : 'vazio') : '<div class="tr-vazio"></div>'}</div><div class="tr-vs">${st.guerra ? '<em>EMPATE</em>' : ''}</div><div class="tr-slot eu">${st.minha != null ? trCartaHtml(st.minha, 'joga') : '<div class="tr-vazio"></div>'}</div>`;
    const ordem = [...st.mao].sort((a, b) => trNota(b) - trNota(a) || (a < b ? -1 : 1));
    mao = `<div class="tr-mao ${ordem.length > 5 ? 'denso' : ''}">${ordem.map((id, i) => trCartaHtml(id, `mao ${st.fase === 'esperar' ? 'espera' : ''}`, `data-a="trEsc" data-id="${esc(id)}" style="--i:${i};--n:${ordem.length}"`)).join('')}</div>`;
    if (st.fase === 'esperar') trPollar();
  }
  const maoOutro = st.fase === 'revela' ? st.p[outroL === 'h' ? 'mh' : 'mc'] : st.sim.mao[outroL].length - (st.fase === 'esperar' && trDeles()[st.k] != null ? 1 : 0);
  const pilhaN = st.fase === 'revela' ? st.p[meuLado === 'h' ? 'ph' : 'pc'] : st.sim.ba[meuLado];
  const pilha = `<div class="tr-pilha">${pilhaN ? trLeque(Math.min(3, pilhaN)) : ''}<span><b>${pilhaN}</b> no teu baralho virado${pilhaN ? '' : ' (ainda vazio)'}</span></div>`;
  el.innerHTML = `${topo}<div class="tr-mesa-g"><div class="tr-lado">${trLeque(Math.max(0, Math.min(7, maoOutro)))}<small>${outroN} · ${maoOutro} na mão${poteN ? ` · ${poteN} na mesa` : ''}</small></div>
    <p class="tr-msg ${st.fase === 'revela' ? (st.p.res === meuLado ? 'ganhei' : st.p.res === 'e' ? '' : 'perdi') : ''}">${msg}</p>
    <div class="tr-centro">${centro}</div>${mao}${pilha}${st.fase === 'revela' ? '<div class="tr-barra"><i style="animation-duration:' + TR_VER + 'ms"></i></div><div style="text-align:center"><button class="btn-s" data-a="trCont">Continuar</button></div>' : ''}</div>`;
}

/* =========================================================================
   FOLHAS (menus de baixo)
   ========================================================================= */
function abrirFolha(html) {
  $('#folha').innerHTML = `<div class="pega"></div>${html}`;
  $('#folha').classList.add('on'); $('#folha-fundo').classList.add('on');
}
function fecharFolha() { $('#folha').classList.remove('on'); $('#folha-fundo').classList.remove('on'); }
function menuMusica(id, ctx = {}) {
  const m = POR_ID[id]; if (!m) return;
  const op = (a, icone, txt, extra = '') => `<button class="f-op" data-a="${a}" data-id="${esc(id)}" ${extra}>${ic(icone)}${txt}</button>`;
  const naSala = SALA.code && !SALA.anf;
  abrirFolha(`<div class="f-cab"><img src="${capa(m)}" alt=""><div class="info"><b>${esc(m.t)}</b><small>${esc(m.a)}</small></div></div>
    ${naSala ? op('pedir', 'sala', 'Pedir na sala') : op('aSeguir', 'fila', 'Tocar a seguir') + op('aFila', 'mais', 'Adicionar à fila')}
    ${op('gosto', gostei(id) ? 'corf' : 'cor', gostei(id) ? 'Remover dos gostos' : 'Gosto desta')}
    ${op('paraPlaylist', 'bib', 'Adicionar a uma playlist')}
    ${ctx.pl ? op('tirarPlaylist', 'lixo', 'Tirar desta playlist', `data-pl="${esc(ctx.pl)}"`) : ''}
    ${op('radioDe', 'radio', 'Rádio a partir desta')}
    ${m.artistas.map(a => `<button class="f-op" data-a="ir" data-h="#/artista/${encodeURIComponent(a)}">${ic('estrela')}Ir para ${esc(a)}</button>`).join('')}
    ${m.ak && ALBUNS[m.ak] ? `<button class="f-op" data-a="ir" data-h="#/album/${encodeURIComponent(m.ak)}">${ic('disco')}Ir para o álbum</button>` : ''}`);
}
/* As playlists ficam DENTRO do perfil de cada pessoa (EU.playlists), na base de dados, e não no aparelho.
   Cada pessoa só altera as suas; as dos outros veem-se e ouvem-se, mas não se mexem. */
let PLAYLISTS = [];
function montarPlaylists() {
  PLAYLISTS = [];
  for (const pf of PERFIS) for (const l of (pf.playlists || [])) PLAYLISTS.push({ _id: `${pf._id}.${l.id}`, lid: l.id, dono: pf._id, donoNome: pf.nome, nome: l.nome, desc: l.desc || '', musicas: (l.musicas || []).map(id => ({ id })), faltam: l.faltam || [], ts: l.ts || 0 });
  PLAYLISTS.sort((a, b) => (a.dono === EU?._id ? 0 : 1) - (b.dono === EU?._id ? 0 : 1) || b.ts - a.ts);
  return PLAYLISTS;
}
const carregarPlaylists = async () => { await carregarPerfis(); return PLAYLISTS; };
function escolherPlaylist(id) {
  abrirFolha(`<div class="f-corpo"><h3>Adicionar a…</h3></div>
    <button class="f-op" data-a="novaPlaylist" data-id="${esc(id)}">${ic('mais')}Nova playlist</button>
    ${EU.playlists.map(l => `<button class="f-op" data-a="addPlaylist" data-pl="${esc(l.id)}" data-id="${esc(id)}">${ic('bib')}<span class="info"><b>${esc(l.nome)}</b><small>${pl(l.musicas.length)}</small></span></button>`).join('')}`);
}
function formNovaPlaylist(id) {
  abrirFolha(`<div class="f-corpo"><h3>Nova playlist</h3>
    <input class="campo" id="pl-nome" maxlength="60" placeholder="Nome da playlist">
    <input class="campo" id="pl-desc" maxlength="140" placeholder="Descrição (opcional)">
    <button class="btn" data-a="criarPlaylist" data-id="${esc(id || '')}" style="align-self:flex-start">Criar</button></div>`);
  setTimeout(() => $('#pl-nome')?.focus(), 250);
}
function criarPlaylist(primeira) {
  const nome = $('#pl-nome').value.trim(); if (!nome) return toast('Dá um nome à playlist.');
  const l = { id: slug(nome).slice(0, 30) + '-' + Math.random().toString(36).slice(2, 6), nome, desc: $('#pl-desc').value.trim(), musicas: primeira ? [primeira] : [], ts: DB.agora() };
  EU.playlists.unshift(l); guardarEu(true); montarPlaylists();
  fecharFolha(); toast('Playlist criada no teu perfil.'); desenharLado();
  location.hash = '#/playlist/' + encodeURIComponent(`${EU._id}.${l.id}`);
}
function addPlaylist(lid, id) {
  fecharFolha();
  const l = EU.playlists.find(x => x.id === lid); if (!l) return;
  if (l.musicas.includes(id)) return toast('Essa música já está na playlist.');
  l.musicas.push(id); l.ts = DB.agora(); guardarEu(true); montarPlaylists();
  toast(`Adicionada a “${l.nome}”.`);
  if (ROTA.nome === 'playlist') rota();
}
function tirarPlaylist(lid, id) {
  fecharFolha();
  const l = EU.playlists.find(x => x.id === lid); if (!l) return;
  l.musicas = l.musicas.filter(x => x !== id); l.ts = DB.agora(); guardarEu(true); montarPlaylists();
  rota();
}

/* =========================================================================
   DESENHO — barra, ecrã "a tocar", lado
   ========================================================================= */
const NAV = [['inicio', 'casa', 'Início'], ['pesquisa', 'lupa', 'Pesquisar'], ['biblioteca', 'bib', 'Biblioteca'], ['amigos', 'amigos', 'Amigos'], ['jogos', 'jogo', 'Jogos'], ['pedidos', 'pedido', 'Pedidos']];
function desenharLado() {
  const it = ([r, i, t]) => `<a class="nav-i ${ROTA.nome === r || (r === 'amigos' && ROTA.nome === 'sala') || (r === 'jogos' && ['quiz', 'wrapped', 'bingo', 'trunfo'].includes(ROTA.nome)) ? 'on' : ''}" href="#/${r}">${ic(i)}<span>${t}</span></a>`;
  const minhas = PLAYLISTS.filter(p => p.dono === EU?._id).slice(0, 14);
  $('#lado').innerHTML = `<div class="marca"><i></i>Sintonia</div>${NAV.map(it).join('')}
    <button class="nav-i malta-nav" id="malta-nav" data-a="maltaAbrir">${ic('radio')}<span>A ouvir</span><i class="pt"></i></button>
    <div class="lado-t">Playlists</div>
    <a class="lado-pl" href="#/gostos">♥ Músicas de que gostas</a>
    ${minhas.map(p => `<a class="lado-pl" href="#/playlist/${encodeURIComponent(p._id)}">${esc(p.nome)}</a>`).join('')}
    <button class="lado-pl" data-a="novaPlaylist">+ Nova playlist</button>
    <div style="flex:1"></div>
    ${EU ? `<a class="nav-i" href="#/perfil/${encodeURIComponent(EU._id)}">${avatar(EU, 'p')}<span>${esc(EU.nome)}</span></a>` : ''}
    <span class="estado ${DB.modo}" style="padding:6px 12px"><i></i>${DB.modo === 'nuvem' ? 'Ligado' : 'Só neste aparelho'}</span>`;
  $('#navb').innerHTML = NAV.map(it).join('') + `<button class="nav-i malta-nav" data-a="maltaAbrir">${ic('radio')}<span>A ouvir</span><i class="pt"></i></button>`;
  if (typeof maltaMontar === 'function') { maltaMontar(); maltaAtualizar(); maltaLigar(); }
}
function desenharBarra() {
  const b = $('#barra'), m = atual();
  if (!m || QZ.ativo) { b.classList.add('vazia'); return; }
  b.classList.remove('vazia');
  const tocando = !audio.paused;
  b.classList.toggle('a-tocar', tocando);
  const sala = SALA.code ? `<span class="selo-sala" data-a="ir" data-h="#/sala/${SALA.code}">● Sala ${SALA.code}</span>` : '';
  b.innerHTML = `
    <div class="b-mus" data-a="abrirNP"><img src="${capa(m)}" alt=""><div class="info"><b>${esc(m.t)}</b><small>${tocando ? '<span class="eq"><i></i><i></i><i></i></span> ' : ''}<span id="b-art">${esc(m.a)}</span></small></div>
      <button class="btn-i so-pc ${gostei(m.id) ? 'on' : ''}" data-a="gosto" data-id="${m.id}" aria-label="Gosto">${ic(gostei(m.id) ? 'corf' : 'cor')}</button></div>
    <div class="b-ctrl so-pc-ctrl"><div class="b-botoes">
      <button class="btn-i so-pc ${PL.aleatorio ? 'on' : ''}" data-a="aleatorio" aria-label="Aleatório">${ic('alea')}</button>
      <button class="btn-i so-pc" data-a="ant" aria-label="Anterior">${ic('ant')}</button>
      <button class="btn-play so-pc" data-a="play" aria-label="Tocar ou pausar">${ic(tocando ? 'pausa' : 'play')}</button>
      <button class="btn-i so-pc" data-a="seg" aria-label="Seguinte">${ic('seg')}</button>
      <button class="btn-i so-pc ${PL.repetir !== 'nao' ? 'on' : ''}" data-a="repetir" aria-label="Repetir">${ic('rep')}${PL.repetir === 'uma' ? '<small style="font-size:9px;margin-left:-4px">1</small>' : ''}</button>
    </div><div class="b-prog"><span id="b-t">0:00</span><input type="range" id="b-range" min="0" max="1000" value="0"><span id="b-d">${fmt(m.d)}</span></div></div>
    <div class="b-dir">${sala}
      <button class="btn-i so-pc" data-a="np" data-tab="letra" aria-label="Letra">${ic('letra')}</button>
      <button class="btn-i so-pc" data-a="np" data-tab="fila" aria-label="Fila">${ic('fila')}</button>
      ${IS_IOS ? '' : `<span class="so-pc" style="display:flex;align-items:center;gap:6px">${ic('vol')}<input type="range" class="vol" id="vol" min="0" max="100" value="${Math.round(audio.volume * 100)}" style="--p:${audio.volume * 100}%"></span>`}
      <button class="btn-i so-tlm ${gostei(m.id) ? 'on' : ''}" data-a="gosto" data-id="${m.id}" style="padding:8px">${ic(gostei(m.id) ? 'corf' : 'cor')}</button>
      <button class="btn-play so-tlm" data-a="play" aria-label="Tocar ou pausar">${ic(tocando ? 'pausa' : 'play')}</button>
    </div><div class="b-mini-prog"><i id="b-mini"></i></div>`;
  LETRA.ib = -2; atualizarProgresso(); agoraRedesenhar();
}
let arrastar = false;
function atualizarProgresso() {
  const d = audio.duration || atual()?.d || 0, t = audio.currentTime || 0, p = d ? t / d * 100 : 0;
  if (!arrastar) {
    for (const id of ['b-range', 'np-range']) { const r = document.getElementById(id); if (r) { r.value = Math.round(p * 10); r.style.setProperty('--p', p + '%'); } }
    const set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
    set('b-t', fmt(t)); set('np-t', fmt(t)); set('b-d', fmt(d)); set('np-d', fmt(d));
  }
  const mini = $('#b-mini'); if (mini) mini.style.width = p + '%';
  seguirLetra();
}
const NP = { tab: 'visual' };
function abrirNP(tab) {
  if (!atual()) return;
  if (tab) NP.tab = tab;
  else if (LETRA.tempos && NP.vista !== LETRA.id) NP.tab = 'letra'; /* com letra sincronizada, abre logo nela (1.ª vez por música) */
  NP.vista = LETRA.id;
  $('#np').classList.add('aberto');
  desenharNP(); vizIniciar();
  history.pushState({ np: 1 }, '');
}
function fecharNP() { $('#np').classList.remove('aberto'); }
window.addEventListener('popstate', () => { if ($('#np').classList.contains('aberto')) fecharNP(); });
function desenharNP() {
  const np = $('#np'); if (!np.classList.contains('aberto')) return;
  const m = atual(); if (!m) return fecharNP();
  const tocando = !audio.paused;
  const sala = SALA.code ? `Sala ${SALA.code}${SALA.anf ? ' · controlas tu' : ` · ${esc(SALA.doc?.anfNome || '')} controla`}` : esc(PL.fonte || 'A tua fila');
  let corpo = '';
  if (NP.tab === 'visual') corpo = `<img class="np-capa" src="${capa(m)}" alt="">`;
  else if (NP.tab === 'letra') {
    if (LETRA.aCarregar) corpo = `<div class="vazio">A procurar a letra…</div>`;
    else if (!LETRA.linhas.length) corpo = `<div class="vazio" style="max-width:360px">Ainda ninguém escreveu a letra desta música.<br><br><button class="btn" data-a="sinc">${ic('lapis')} Escrever e sincronizar</button></div>`;
    else corpo = `<div class="np-letra ${LETRA.tempos ? '' : 'livre'}">${LETRA.linhas.map((l, i) => `<p data-a="letraIr" data-i="${i}">${esc(l.x) || '♪'}</p>`).join('')}
      <div class="nota" style="text-align:center;margin-top:30px">${LETRA.por ? `Letra ${LETRA.tempos ? 'sincronizada' : 'escrita'} por ${esc(LETRA.por)} · ` : ''}<button data-a="sinc" style="text-decoration:underline">${LETRA.tempos ? 'corrigir' : 'sincronizar'}</button></div></div>`;
  } else {
    const prox = PL.fila.slice(PL.idx + 1), por = SALA.doc?.por || {};
    corpo = `<div class="np-fila"><h3>A tocar</h3>${linhaMusica(m, 0, regLista([m.id], PL.fonte), { semAcao: true })}
      <h3>A seguir${prox.length ? ` · ${prox.length}` : ''}</h3>
      ${prox.length ? `<div class="lista">${prox.map((id, k) => POR_ID[id] ? `<div class="linha" data-a="saltar" data-i="${PL.idx + 1 + k}"><img class="capa-p" src="${capa(POR_ID[id])}" alt="" loading="lazy"><div class="info"><b>${esc(POR_ID[id].t)}</b><small>${esc(POR_ID[id].a)}${por[id] ? ` · pedida por ${esc(por[id])}` : ''}</small></div>${podeControlar() ? `<button class="btn-i" data-a="tirarFila" data-i="${PL.idx + 1 + k}" aria-label="Tirar da fila">${ic('fechar')}</button>` : ''}</div>` : '').join('')}</div>` : '<div class="vazio">Quando a fila acabar, continua com músicas parecidas.</div>'}</div>`;
  }
  np.innerHTML = `<div class="fundo"></div><canvas id="viz"></canvas>
    <div class="np-cab"><button class="btn-i" data-a="fecharNP" aria-label="Fechar">${ic('baixo')}</button><div class="fonte">A tocar de<b>${sala}</b></div><button class="btn-i" data-a="menu" data-id="${m.id}" aria-label="Mais">${ic('pontos')}</button></div>
    <div class="np-tabs">${[['visual', 'Visual'], ['letra', 'Letra'], ['fila', 'Fila']].map(([k, t]) => `<button class="${NP.tab === k ? 'on' : ''}" data-a="npTab" data-tab="${k}">${t}</button>`).join('')}</div>
    <div class="np-corpo">${corpo}</div>
    <div class="np-pe">
      <div class="np-tit"><img class="np-mini" src="${capa(m)}" alt=""><div class="info" style="min-width:0;flex:1"><h2>${esc(m.t)}</h2><p data-a="ir" data-h="#/artista/${encodeURIComponent(m.artistas[0])}">${esc(m.a)}</p></div>
        <button class="btn-i ${gostei(m.id) ? 'on' : ''}" data-a="gosto" data-id="${m.id}" aria-label="Gosto">${ic(gostei(m.id) ? 'corf' : 'cor')}</button></div>
      <div class="np-prog"><input type="range" id="np-range" min="0" max="1000" value="0"><div class="np-tempos"><span id="np-t">0:00</span><span id="np-d">${fmt(m.d)}</span></div></div>
      <div class="np-botoes">
        <button class="btn-i ${PL.aleatorio ? 'on' : ''}" data-a="aleatorio">${ic('alea')}</button>
        <button class="btn-i" data-a="ant">${ic('ant')}</button>
        <button class="btn-play" data-a="play">${ic(tocando ? 'pausa' : 'play')}</button>
        <button class="btn-i" data-a="seg">${ic('seg')}</button>
        <button class="btn-i ${PL.repetir !== 'nao' ? 'on' : ''}" data-a="repetir">${ic('rep')}</button>
      </div>
      <div class="np-extra"><div class="modos">${[['orbita', 'Órbita'], ['barras', 'Barras'], ['onda', 'Onda']].map(([k, t]) => `<button class="${vizModo === k ? 'on' : ''}" data-a="vizModo" data-m="${k}">${t}</button>`).join('')}</div>
        ${SALA.code ? `<button class="btn-s peq" data-a="ir" data-h="#/sala/${SALA.code}">${ic('sala')} Sala</button>` : `<button class="btn-s peq" data-a="criarSalaRapida">${ic('sala')} Ouvir juntos</button>`}</div>
    </div>`;
  const fnp = np.querySelector('.fundo'); if (fnp) fnp.style.backgroundImage = `url("${capa(m).replace(/"/g, '%22')}")`;
  LETRA.i = -2; atualizarProgresso();
  if (NP.tab === 'letra') setTimeout(seguirLetra, 50);
}
function atualizarCoracoes() { desenharBarra(); desenharNP(); $$('.linha').forEach(l => { const id = l.dataset.id; if (!id) return; const c = l.querySelector('.coracao-p'); if (gostei(id) && !c) l.querySelector('.dur')?.insertAdjacentHTML('beforebegin', '<span class="coracao-p">♥</span>'); if (!gostei(id) && c) c.remove(); }); }
function marcarLinhaAtiva() { const id = atual()?.id; $$('.linha[data-id]').forEach(l => l.classList.toggle('ativa', l.dataset.id === id)); }

/* ---------- peças reutilizáveis ---------- */
function linhaMusica(m, i, lk, o = {}) {
  return `<div class="linha ${atual()?.id === m.id ? 'ativa' : ''}" ${o.semAcao ? '' : `data-a="tocar" data-l="${lk}" data-i="${i}"`} data-id="${esc(m.id)}">
    ${o.num ? `<span class="num">${i + 1}</span>` : ''}<img class="capa-p" src="${capa(m)}" alt="" loading="lazy">
    <div class="info"><b>${esc(m.t)}</b><small>${esc(m.a)}${o.extra ? ` · ${o.extra}` : ''}</small></div>
    ${gostei(m.id) ? '<span class="coracao-p">♥</span>' : ''}<span class="dur">${fmt(m.d)}</span>
    <button class="btn-i" data-a="menu" data-id="${esc(m.id)}" ${o.pl ? `data-pl="${esc(o.pl)}"` : ''} aria-label="Mais opções">${ic('pontos')}</button></div>`;
}
function listaMusicas(ids, fonte, o = {}) {
  ids = ids.filter(id => POR_ID[id]);
  if (!ids.length) return `<div class="vazio">${o.vazio || 'Nada por aqui ainda.'}</div>`;
  const k = regLista(ids, fonte);
  return `<div class="lista">${ids.map((id, i) => linhaMusica(POR_ID[id], i, k, { ...o, extra: o.extras?.[i] })).join('')}</div>`;
}
function cartaoMusica(m, ids, i, fonte) { const k = regLista(ids, fonte); return `<button class="cartao" data-a="tocar" data-l="${k}" data-i="${i}"><img src="${capa(m)}" alt="" loading="lazy"><b>${esc(m.t)}</b><small>${esc(m.a)}</small><span class="play-f">${ic('play')}</span></button>`; }
function cartaoArtista(a) { return `<a class="cartao red" href="#/artista/${encodeURIComponent(a)}"><img src="${capaArtista(a)}" alt="" loading="lazy"><b>${esc(a)}</b><small>Artista</small></a>`; }
function cartaoAlbum(k) { const [a, al] = k.split('|'); const m = POR_ID[ALBUNS[k][0]]; return `<a class="cartao" href="#/album/${encodeURIComponent(k)}"><img src="${capa(m)}" alt="" loading="lazy"><b>${esc(al)}</b><small>${esc(a)}</small></a>`; }
function mosaico(ids, cls = '') { const cs = [...new Set(ids.filter(id => POR_ID[id]).map(id => capa(POR_ID[id])))].slice(0, 4); if (cs.length < 4) return `<div class="mosaico um ${cls}">${cs[0] ? `<img src="${cs[0]}" alt="">` : ''}</div>`; return `<div class="mosaico ${cls}">${cs.map(c => `<img src="${c}" alt="">`).join('')}</div>`; }
function cartaoPlaylist(p) { const ids = p.musicas.map(x => x.id); return `<a class="cartao" href="#/playlist/${encodeURIComponent(p._id)}">${mosaico(ids)}<b>${esc(p.nome)}</b><small>de ${esc(p.donoNome || '?')}</small></a>`; }
const carrossel = (html) => `<div class="carrossel">${html}</div>`;

/* =========================================================================
   ECRÃS
   ========================================================================= */
let ROTA = { nome: '', args: [] }, rotaN = 0;
const ROTAS = {};
async function rota() {
  const partes = location.hash.replace(/^#\/?/, '').split('/').map(s => { try { return decodeURIComponent(s); } catch { return s; } });
  const nome = ROTAS[partes[0]] ? partes[0] : 'inicio';
  const antes = ROTA.nome;
  ROTA = { nome, args: partes.slice(1) };
  if (antes === 'quiz' && nome !== 'quiz' && QZ.ativo) quizParar();
  if (antes === 'bingo' && nome !== 'bingo' && BG.ativo) bgParar();
  if (antes === 'trunfo' && nome !== 'trunfo' && TR.ativo) trParar();
  if (antes === 'wrapped') pararHistorias();
  fecharFolha(); if (nome !== antes) fecharNP();
  desenharLado();
  const n = ++rotaN, main = $('#main');
  const html = await ROTAS[nome](...ROTA.args);
  if (n !== rotaN) return;
  if (html != null) { main.innerHTML = html; main.scrollTop = 0; animarEntrada(); }
  if (ROTAS[nome].depois) ROTAS[nome].depois(...ROTA.args);
}
let ioRev = null;
function animarEntrada() {
  if (!('IntersectionObserver' in window)) return;
  ioRev?.disconnect();
  ioRev = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vis'); ioRev.unobserve(e.target); } }), { threshold: .04 });
  $$('#main > .topo, #main > .flow-w, #main > .sec, #main > .cab, #main > .acoes, #main > .perfil-cab').forEach((el, i) => {
    el.classList.add('rev'); el.style.setProperty('--d', Math.min(i, 5) * 70 + 'ms'); ioRev.observe(el);
  });
}
window.addEventListener('hashchange', rota);

function saudacao() { const h = new Date().getHours(); return h < 6 ? 'Boa noite' : h < 13 ? 'Bom dia' : h < 20 ? 'Boa tarde' : 'Boa noite'; }
function topoGrupo(n = 20) {
  const soma = {};
  for (const p of PERFIS) for (const [id, k] of Object.entries(p.plays || {})) if (POR_ID[id]) soma[id] = (soma[id] || 0) + k;
  return Object.entries(soma).sort((a, b) => b[1] - a[1]).slice(0, n);
}
function mixGrupo() { const top = topoGrupo(25).map(x => x[0]); return [...new Set([...baralhar(top), ...baralhar(MUS.map(m => m.id))])].slice(0, 30); }
function amigosAOuvir() { return PERFIS.filter(p => p._id !== EU._id && p.agora && p.agora.tocando && POR_ID[p.agora.id] && DB.agora() - p.agora.ts < 4 * 60000); }

const FLOW = { i: 0, ids: [], fonte: '', moveu: false, ult: 0, roda: 0 };
function flowPos() {
  const w = $('.flow'); if (!w) return;
  const fw = w.clientWidth < 600 ? 206 : 270; w.style.setProperty('--fw', fw + 'px');
  $$('.fc', w).forEach((c, i) => {
    const d = i - FLOW.i, ad = Math.abs(d), sg = Math.sign(d);
    const x = ad ? sg * (fw * .6 + (ad - 1) * fw * .3) : 0;
    c.style.transform = `translateX(${x}px) translateZ(${-ad * 90}px) rotateY(${ad ? -sg * 38 : 0}deg)`;
    c.style.opacity = ad > 3 ? 0 : 1 - ad * .1;
    c.style.zIndex = 20 - ad; c.style.pointerEvents = ad > 3 ? 'none' : '';
    c.classList.toggle('c', !ad);
  });
  $$('.flow-dots i').forEach((p, i) => p.classList.toggle('on', i === FLOW.i));
}
function flowIr(i) { FLOW.i = Math.max(0, Math.min(FLOW.ids.length - 1, i)); flowPos(); }

/* Início com a música a tocar ao meio e a letra a acompanhar */
function agoraLinhas() {
  if (LETRA.aCarregar) return '<p class="ag-n">A procurar a letra…</p>';
  if (!LETRA.linhas.length) return '<p class="ag-n">Sem letra para esta música</p>';
  if (!LETRA.tempos) return LETRA.linhas.slice(0, 4).map(l => `<p class="d">${esc(l.x) || '♪'}</p>`).join('') + '<p class="ag-n"><button data-a="np" data-tab="letra">ver a letra completa</button></p>';
  const L = LETRA.linhas, i = letraAtual(), at = Math.max(i, 0);
  return [-1, 0, 1, 2].map(d => { const k = at + d; if (k < 0 || k >= L.length) return '<p class="d">&nbsp;</p>'; return `<p class="${k === i ? 'on' : k < i ? 'p' : 'd'}">${esc(L[k].x) || '♪'}</p>`; }).join('');
}
let AG_LETRA = ls.get('sintonia_ag_letra', false);
function agoraHtml(m) {
  const t = !audio.paused;
  return `<div class="agora" data-k="${esc(m.id)}${t ? 1 : 0}${AG_LETRA ? 1 : 0}">    <div class="ag-corpo"><button class="ag-capa" data-a="abrirNP" aria-label="Abrir o ecrã A tocar"><img src="${capa(m)}" alt=""></button>
    <div class="ag-dir"><div class="ag-t"><b>${esc(m.t)}</b><small>${esc(m.a)}</small></div>
    <div class="ag-meio ${AG_LETRA ? '' : 'sem'}">${AG_LETRA ? `<div class="ag-letra" id="ag-letra">${agoraLinhas()}</div>` : ''}
    <div class="ag-bt"><button class="btn-i" data-a="ant" aria-label="Anterior">${ic('ant')}</button><button class="btn-play" data-a="play" aria-label="Tocar ou pausar">${ic(t ? 'pausa' : 'play')}</button><button class="btn-i" data-a="seg" aria-label="Seguinte">${ic('seg')}</button>
      <button class="btn-i ${gostei(m.id) ? 'on' : ''}" data-a="gosto" data-id="${esc(m.id)}" aria-label="Gosto">${ic(gostei(m.id) ? 'corf' : 'cor')}</button>
      <button class="btn-s peq ag-mostrar" data-a="agLetra">${ic('letra')} ${AG_LETRA ? 'Esconder letra' : 'Mostrar letra'}</button></div></div></div></div></div>`;
}
function agoraAtualizar() {
  const el = document.getElementById('ag-letra'); if (!el) return;
  const h = agoraLinhas(); if (el._h !== h) { el._h = h; el.innerHTML = h; }
}
function agoraRedesenhar() {
  const m = atual(); if (ROTA.nome !== 'inicio' || !m) return;
  const w = $('.agora');
  if (!w) { if ($('.flow-w')) rota(); return; }
  if (w.dataset.k === m.id + (audio.paused ? 0 : 1) + (AG_LETRA ? 1 : 0)) return;
  w.outerHTML = agoraHtml(m);
}

/* Música sugerida: parecida com o que se ouviu há pouco (energia, brilho do som, ritmo, artista) */
let SOM = null;
function somPreparar() {
  const q = (arr, p) => { const a = [...arr].sort((x, y) => x - y); return a[Math.floor((a.length - 1) * p)]; };
  const com = MUS.filter(m => m.an); const lim = {};
  for (const k of ['r', 'x', 'h']) { const v = com.map(m => m.an[k]); lim[k] = [q(v, .05), q(v, .95)]; }
  const n = (k, v) => Math.max(0, Math.min(1, (v - lim[k][0]) / ((lim[k][1] - lim[k][0]) || 1)));
  SOM = {};
  for (const m of com) {
    const a = m.an, oit = Math.log2(Math.max(a.b, 40)); // ritmo dobrado numa oitava (metade/dobro do tempo = parecido)
    SOM[m.id] = { e: .6 * n('r', a.r) + .4 * n('x', a.x), h: n('h', a.h), t: ((oit - Math.log2(70)) % 1 + 1) % 1 };
  }
}
/* Playlists inteligentes (Playlists para ouvir): usam a energia, o brilho e o ritmo medidos em cada música (SOM),
   o nível de animação escolhido à mão (NIVEL) e os TEMAS de cada música, tirados da leitura das letras (15/12/2026).
   Temas: saudade (ausência, falta de alguém), dor (amor que faz sofrer, ciúme, amor não correspondido), declaracao (a dizer "amo-te"),
   desejo (paixão, sedução), casal (amor a dois, cumplicidade, dia a dia), encanto (admirar alguém à primeira vista),
   esperanca (fé, ânimo, dias melhores), pensar (vida, sociedade, protesto), praia (mar, sol, verão), humor (brincadeira, provocação),
   festa (samba, bailarico), es (cantadas em espanhol). Música nova: acrescentar o id aqui e em NIVEL. */
const TAGS = {
  'a-beleza-e-voce-menina': 'encanto declaracao praia', 'amante-amado': 'desejo declaracao', 'amor': 'declaracao desejo es',
  'anjo-azul': 'declaracao encanto', 'apesar-de-voce': 'pensar esperanca', 'azul': 'declaracao encanto praia',
  'balanca-pema': 'festa humor desejo', 'bb-garupa-de-moto-amarela': 'casal declaracao', 'bebete-vaobora': 'casal humor festa',
  'bom-dia-boa-tarde-boa-noite': 'declaracao casal', 'cabide': 'desejo humor', 'carolina-carol-bela': 'encanto dor',
  'carolina': 'desejo encanto declaracao', 'casinha-de-sape': 'dor saudade', 'chove-chuva': 'declaracao esperanca',
  'cigana': 'desejo encanto', 'como-tudo-deve-ser': 'esperanca casal praia', 'construcao': 'pensar',
  'cotidiano': 'casal pensar', 'deixa-tudo-como-ta': 'casal', 'deixa-acontecer': 'casal declaracao',
  'enamorado': 'declaracao es', 'eres-tu': 'desejo declaracao es', 'essa-moca-ta-diferente': 'humor pensar',
  'eu-sei-que-vou-te-amar': 'saudade declaracao', 'eu-te-devoro': 'desejo', 'falador-passa-mal': 'humor festa',
  'flor-do-medo': 'desejo', 'garota-de-ipanema': 'encanto praia saudade', 'is-it-a-crime': 'saudade dor',
  'lembrei-de-nos': 'casal desejo', 'magnolia': 'encanto esperanca', 'mas-que-nada': 'festa',
  'me-chamando-de-paixao': 'desejo declaracao', 'menina-mulher-da-pele-preta': 'desejo encanto', 'meu-talisma': 'casal declaracao humor',
  'meu-bem-querer': 'declaracao dor', 'meu-lugar': 'festa esperanca', 'nem-um-dia': 'saudade declaracao',
  'no-hace-falta-version-acustica': 'desejo declaracao es', 'o-descobridor-dos-sete-mares': 'praia esperanca', 'o-que-e-o-que-e': 'esperanca pensar',
  'o-telefone-tocou-novamente': 'saudade declaracao esperanca', 'oba-la-vem-ela': 'encanto', 'oceano': 'saudade dor declaracao',
  'onde-anda-voce': 'saudade desejo', 'pe-na-areia': 'casal praia festa', 'preciso-dizer-que-te-amo': 'declaracao dor',
  'preciso-me-encontrar': 'pensar esperanca', 'que-nem-mare': 'saudade declaracao praia', 'quem-me-dera': 'saudade dor',
  'roda-viva': 'pensar', 'samba-de-verao': 'praia encanto', 'samurai': 'dor desejo',
  'se': 'desejo', 'sera-que-e-amor': 'declaracao desejo encanto', 'sinais-de-fogo': 'saudade desejo',
  'sol-do-meu-amanhecer': 'declaracao praia esperanca', 'sorri-sou-rei': 'esperanca declaracao', 'taj-mahal': 'declaracao festa',
  'take-it-easy-my-brother-charles': 'pensar esperanca festa', 'tenha-fe': 'esperanca praia', 'tiempos-de-amar': 'declaracao desejo es',
  'trem-das-onze': 'humor', 'um-amor-puro': 'declaracao', 'vive': 'dor pensar',
  'voce-me-vira-a-cabeca': 'dor desejo',
  'faz-parte-do-meu-show': 'desejo declaracao', 'pedaco-de-mim': 'saudade dor', 'valsinha': 'casal encanto', 'noite-perfeita': 'casal desejo',
  'ceu-azul': 'esperanca declaracao praia', 'voce-bem-sabe': 'declaracao casal', 'poema-de-amor': 'declaracao casal', 'don-t-panic': 'pensar',
  'desastre-mental': 'dor pensar', 'thank-u-next': 'pensar esperanca', 'voo-turbulento': 'dor desejo', 'joao-e-maria': 'casal encanto',
  'sparks': 'dor saudade', 'luiza': 'declaracao saudade', 'meu': 'declaracao desejo', 'codinome-beija-flor': 'saudade declaracao',
  'um-trem-para-as-estrelas': 'encanto esperanca', 'a-ilha': 'casal encanto', 'maria-maria': 'pensar esperanca', 'alo-alo-marciano': 'pensar humor',
  'ate-que-enfim': 'declaracao casal', 'livin-on-a-prayer': 'esperanca casal', 'reus': 'pensar dor', 'uma-crianca-com-seu-olhar': 'saudade pensar',
  'magica': 'declaracao desejo', 'flor-de-tangerina': 'encanto declaracao', 'vicios-e-virtudes': 'pensar dor', 'ela-vai-voltar-todos-os-defeitos-de-uma-mulher-perfeita': 'saudade esperanca',
  'toda-hora': 'desejo casal', 'o-tempo-nao-para': 'pensar', 'that-s-what-i-like': 'desejo festa', 'highway-to-hell': 'festa',
  'so-os-loucos-sabem': 'pensar saudade', 'lugar-ao-sol': 'pensar esperanca', 'o-nosso-amor-a-gente-inventa-estoria-romantica': 'dor declaracao', 'te-encontrar-na-lapa': 'desejo casal',
  'bandido-nao-malandro': 'humor pensar', 'curtindo-a-vida': 'festa praia humor', 'sol-loiro': 'praia encanto', 'navio': 'saudade pensar',
  'oh-chuva': 'saudade casal', 'tropicana-morena-tropicana': 'praia festa desejo', 'calice': 'pensar', 'malandragem': 'saudade desejo',
  'let-go': 'dor', 'i-feel-so-good-today': 'esperanca humor', '505': 'saudade desejo', 'o-segundo-sol': 'encanto esperanca praia',
  'outono': 'saudade dor', 'alivio': 'declaracao esperanca', 'apenas-um-rapaz-latino-americano': 'pensar', 'linha-do-equador': 'desejo declaracao',
  'petala': 'declaracao encanto', 'a-sua-maneira': 'declaracao casal', 'hoje-sou-eu-que-nao-mais-te-quero': 'dor saudade', 'eu-te-amo': 'dor saudade',
  'sina': 'saudade declaracao', 'pais-tropical': 'praia festa humor', 'pela-luz-dos-olhos-teus': 'declaracao encanto',
};
const TAGSET = Object.fromEntries(Object.entries(TAGS).map(([k, v]) => [k, new Set(v.split(' '))]));
const TAG_NOME = { saudade: 'saudade', dor: 'dor de amor', declaracao: 'declaração', desejo: 'desejo', casal: 'a dois', encanto: 'encanto', esperanca: 'esperança', pensar: 'reflexão', praia: 'praia e verão', humor: 'humor', festa: 'festa', es: 'em espanhol' };
/* NIVEL: quão animada é cada música, escolhido à mão (1 = muito calma, 2 = suave, 3 = média, 4 = animada, 5 = para dançar sem parar).
   Manda nas playlists; a energia medida só desempata. Música nova sem nível entra como 3. */
const NIVEL = Object.fromEntries('enamorado:2 samba-de-verao:2 preciso-dizer-que-te-amo:1 preciso-me-encontrar:2 magnolia:2 menina-mulher-da-pele-preta:4 azul:1 meu-bem-querer:2 garota-de-ipanema:2 is-it-a-crime:1 oba-la-vem-ela:4 onde-anda-voce:2 eres-tu:1 cigana:3 tiempos-de-amar:3 trem-das-onze:3 bb-garupa-de-moto-amarela:2 nem-um-dia:3 bom-dia-boa-tarde-boa-noite:4 deixa-tudo-como-ta:3 o-descobridor-dos-sete-mares:3 o-que-e-o-que-e:3 oceano:2 anjo-azul:4 vive:2 pe-na-areia:4 se:2 sera-que-e-amor:4 samurai:3 voce-me-vira-a-cabeca:4 amante-amado:3 cabide:3 um-amor-puro:2 tenha-fe:4 eu-te-devoro:4 que-nem-mare:2 a-beleza-e-voce-menina:3 balanca-pema:5 sinais-de-fogo:3 roda-viva:3 apesar-de-voce:3 chove-chuva:3 deixa-acontecer:4 meu-lugar:4 carolina-carol-bela:4 construcao:3 eu-sei-que-vou-te-amar:2 flor-do-medo:2 quem-me-dera:2 taj-mahal:5 cotidiano:3 bebete-vaobora:5 essa-moca-ta-diferente:3 falador-passa-mal:5 carolina:3 no-hace-falta-version-acustica:2 sol-do-meu-amanhecer:3 me-chamando-de-paixao:4 o-telefone-tocou-novamente:4 como-tudo-deve-ser:3 amor:2 take-it-easy-my-brother-charles:5 sorri-sou-rei:3 casinha-de-sape:3 mas-que-nada:5 lembrei-de-nos:4 meu-talisma:4 faz-parte-do-meu-show:3 pedaco-de-mim:2 valsinha:2 noite-perfeita:3 ceu-azul:3 voce-bem-sabe:2 poema-de-amor:3 don-t-panic:2 desastre-mental:3 thank-u-next:3 voo-turbulento:3 joao-e-maria:2 sparks:1 luiza:2 meu:3 codinome-beija-flor:3 um-trem-para-as-estrelas:3 a-ilha:2 maria-maria:3 alo-alo-marciano:3 ate-que-enfim:3 livin-on-a-prayer:5 reus:4 uma-crianca-com-seu-olhar:3 magica:3 flor-de-tangerina:2 vicios-e-virtudes:3 ela-vai-voltar-todos-os-defeitos-de-uma-mulher-perfeita:3 toda-hora:3 lullaby-for-erik:1 o-tempo-nao-para:4 that-s-what-i-like:4 highway-to-hell:5 so-os-loucos-sabem:3 lugar-ao-sol:3 o-nosso-amor-a-gente-inventa-estoria-romantica:2 te-encontrar-na-lapa:3 bandido-nao-malandro:3 curtindo-a-vida:4 sol-loiro:3 navio:3 oh-chuva:3 tropicana-morena-tropicana:4 calice:2 malandragem:3 let-go:4 i-feel-so-good-today:4 505:3 o-segundo-sol:4 outono:2 alivio:2 apenas-um-rapaz-latino-americano:3 linha-do-equador:3 petala:2 a-sua-maneira:3 hoje-sou-eu-que-nao-mais-te-quero:3 eu-te-amo:1 sina:2 pais-tropical:5 pela-luz-dos-olhos-teus:1'.split(/\s+/).map(x => { const [k, v] = x.split(':'); return [k, +v]; }));
const HUMORES = [
  { k: 'hoje', nome: 'Para hoje', i: 'hoje', desc: 'Uma mistura nova todos os dias, escolhida ao acaso na biblioteca.' },
  { k: 'danca', nome: 'Para dançar', i: 'raio', desc: 'Só músicas animadas e para mexer: nível 4 e 5 de energia.', min: 0, f: (t, s) => t.n >= 4 ? t.n * .2 + .3 * s.e : -1 },
  { k: 'saudade', nome: 'Saudade e ausência', i: 'gota', tag: 'saudade', desc: 'Letras sobre sentir a falta de alguém: a ausência, a espera, as noites sem essa pessoa.', min: 0, f: (t, s) => t.tag && t.n <= 3 ? .5 + (3 - t.n) * .15 + .2 * (1 - s.e) : -1 },
  { k: 'dor', nome: 'Coração partido', i: 'corf', tag: 'dor', desc: 'Amor que faz sofrer: ciúme, amor não correspondido, medo de perder, a dor de amar demais.', min: 0, f: (t, s) => t.tag && t.n <= 3 ? .5 + (3 - t.n) * .15 + .2 * (1 - s.e) : -1 },
  { k: 'declaracao', nome: 'Declarações de amor', i: 'cor', tag: 'declaracao', desc: 'Canções feitas para dizer "amo-te": juras, promessas e amor sem medo.', min: 0, f: (t, s) => t.tag && t.n <= 3 ? .5 + (3 - t.n) * .12 + .2 * (1 - s.e) : -1 },
  { k: 'desejo', nome: 'Desejo e sedução', i: 'brilho', tag: 'desejo', desc: 'Paixão, olhares e vontade de estar perto: as mais quentes e provocadoras.', min: 0, f: (t, s) => t.tag && t.n >= 2 && t.n <= 4 ? .4 + .2 * t.n + .2 * s.e : -1 },
  { k: 'casal', nome: 'A dois', i: 'fones', tag: 'casal', desc: 'Amor do dia a dia: cumplicidade, namoro, rotina e viver a vida juntos.', min: 0, f: (t, s) => t.tag ? .4 + .1 * t.n + .2 * s.h : -1 },
  { k: 'encanto', nome: 'Primeiro olhar', i: 'alvo', tag: 'encanto', desc: 'Ficar rendido a alguém que passa: admirar de longe, o encanto e a beleza do outro.', min: 0, f: (t, s) => t.tag ? .4 + .1 * (5 - t.n) + .2 * s.h : -1 },
  { k: 'esperanca', nome: 'Fé e esperança', i: 'sol', tag: 'esperanca', desc: 'Letras que dão ânimo: acreditar, agradecer, deixar o tempo resolver e esperar um dia melhor.', min: 0, f: (t, s) => t.tag ? .4 + .1 * t.n + .3 * s.h : -1 },
  { k: 'pensar', nome: 'Para pensar na vida', i: 'lua', tag: 'pensar', desc: 'Músicas com mensagem: sociedade, trabalho, liberdade, tempo e sentido da vida.', min: 0, f: (t, s) => t.tag ? .5 + .2 * (1 - s.e) : -1 },
  { k: 'praia', nome: 'Sol, mar e verão', i: 'sol', tag: 'praia', desc: 'Praia, maresia e boa disposição: o mar e o sol nas letras e no som.', min: 0, f: (t, s) => t.tag ? .3 + .1 * t.n + .3 * s.h : -1 },
  { k: 'calma', nome: 'Calma', i: 'lua', desc: 'Só as mais tranquilas e suaves, nenhuma agitada.', min: 0, f: (t, s) => t.n <= 2 ? (3 - t.n) * .25 + .3 * (1 - s.e) : -1 },
  { k: 'humor', nome: 'Com sorriso', i: 'brilho', tag: 'humor', desc: 'Letras com graça: provocações, histórias do dia a dia e malandragem.', min: 0, f: (t, s) => t.tag ? .4 + .1 * t.n + .2 * s.e : -1 },
  { k: 'es', nome: 'Em espanhol', i: 'cor', tag: 'es', desc: 'Cantadas em espanhol: declarações e serenatas latinas.', min: 0, f: (t, s) => t.tag ? .5 + .2 * (1 - s.e) : -1 },
];
const HUM = { k: 'hoje', hoje: [] };
function humorIds(k, n = 16) {
  if (k === 'hoje') return HUM.hoje;
  if (!SOM) somPreparar();
  const h = HUMORES.find(x => x.k === k); if (!h) return [];
  return MUS.map(m => {
    const s = SOM[m.id] || { e: .5, h: .5 }, t = { n: NIVEL[m.id] || 3, tag: !h.tag || (TAGSET[m.id] && TAGSET[m.id].has(h.tag)) };
    return [m.id, h.f(t, s)];
  }).filter(x => x[1] >= h.min).sort((a, b) => b[1] - a[1]).slice(0, n).map(x => x[0]);
}
/* Temas de uma música em texto (os da playlist primeiro), para mostrar na lista */
const temasTxt = (id, tag) => { const t = [...(TAGSET[id] || [])].sort((a, b) => (b === tag) - (a === tag)).slice(0, 2); return t.map(x => TAG_NOME[x]).join(' · '); };
const HSALTA = new Set(ls.get('sintonia_hum_salta', []));
const hSk = (k, id) => `${k}:${id}`;
function humorHtml() {
  const k = HUM.k, h = HUMORES.find(x => x.k === k), ids = humorIds(k), nome = k === 'hoje' ? 'Para ouvir hoje' : h.nome;
  const bons = ids.filter(id => !HSALTA.has(hSk(k, id)));
  const lk = regLista(bons, nome), dur = bons.reduce((t, id) => t + (POR_ID[id].d || 0), 0);
  const tempo = dur >= 3600 ? `${Math.floor(dur / 3600)} h ${String(Math.round(dur % 3600 / 60)).padStart(2, '0')} min` : `${Math.round(dur / 60)} min`;
  let n = -1;
  const linhas = ids.map(id => {
    const m = POR_ID[id], sk = HSALTA.has(hSk(k, id)); if (!sk) n++;
    const l = linhaMusica(m, sk ? 0 : n, lk, { num: true, semAcao: sk, extra: temasTxt(id, h && h.tag) }).replace(/<span class="num">\d+<\/span>/, `<span class="num">${ids.indexOf(id) + 1}</span>`).replace('<div class="linha ', `<div class="linha ${sk ? 'salta ' : ''}`);
    return l.replace(/(<button class="btn-i" data-a="menu")/, `<button class="btn-i hum-mudo ${sk ? 'on' : ''}" data-a="humorSalta" data-k="${k}" data-id="${esc(id)}" aria-label="${sk ? 'Voltar a incluir' : 'Silenciar: passar esta música sem tocar'}" title="${sk ? 'Voltar a incluir na playlist' : 'Passar esta música sem tocar'}">${ic('mudo')}</button>$1`);
  }).join('');
  const salt = ids.length - bons.length;
  const html = ids.length ? `<div class="hum-pl">
    <div class="hum-cab"><div class="hum-capa">${ic(h.i)}</div>
      <div class="hum-info"><small>PLAYLIST AUTOMÁTICA</small><h3>${esc(nome)}</h3><p>${esc(h.desc)}</p><p class="hum-meta">${pl(bons.length)} · ${tempo}${salt ? ` · ${salt} silenciada${salt > 1 ? 's' : ''}` : ''}</p></div>
      <div class="hum-bts"><button class="btn" data-a="humorTocar">${ic('play')} Ouvir tudo</button><button class="btn-s" data-a="humorTocar" data-alea="1">${ic('alea')} Aleatório</button></div></div>
    <div class="lista hum-lista">${linhas}</div>
    <p class="nota hum-dica">${ic('mudo')} Carrega no altifalante riscado de uma música para ela ser passada sem tocar.</p></div>` : '<div class="vazio">Ainda não há músicas assim.</div>';
  return { ids, bons, html, nome };
}
function humorRender() {
  const r = humorHtml();
  for (const b of $$('.hum')) b.classList.toggle('on', b.dataset.k === HUM.k);
  const c = $('#hum-car'); if (c) c.innerHTML = r.html;
}
const artistasDe = m => (m.a || '').split(/,|&| e | feat\.?| x /i).map(s => s.trim().toLowerCase()).filter(Boolean);
function sugeridas(n = 9) {
  const hist = EU.recentes.filter(id => POR_ID[id]).slice(0, 8);
  if (!hist.length) return { ids: [], nota: '' };
  if (!SOM) somPreparar();
  let sw = 0, te = 0, th = 0, tx = 0, ty = 0; const art = {}, alb = {};
  hist.forEach((id, i) => {
    const w = Math.pow(.82, i), m = POR_ID[id], s = SOM[id];
    for (const a of artistasDe(m)) art[a] = Math.max(art[a] || 0, w);
    if (m.al) alb[m.al] = Math.max(alb[m.al] || 0, w);
    if (s) { sw += w; te += w * s.e; th += w * s.h; tx += w * Math.cos(s.t * 6.2832); ty += w * Math.sin(s.t * 6.2832); }
  });
  const T = sw ? { e: te / sw, h: th / sw, t: ((Math.atan2(ty, tx) / 6.2832) % 1 + 1) % 1 } : null;
  const fora = new Set(hist.slice(0, 6));
  const pts = MUS.filter(m => !fora.has(m.id)).map(m => {
    const s = SOM[m.id]; let p = 0;
    if (T && s) { const dt = Math.abs(s.t - T.t); p += .4 * (1 - Math.abs(s.e - T.e)) + .22 * (1 - Math.abs(s.h - T.h)) + .08 * (1 - Math.min(dt, 1 - dt) * 2); }
    else p += .3;
    p += .26 * Math.max(0, ...artistasDe(m).map(a => art[a] || 0));
    if (m.al && alb[m.al]) p += .08 * alb[m.al];
    if (gostei(m.id)) p += .07;
    if (!(EU.plays || {})[m.id]) p += .04;
    return { m, p: p + Math.random() * .03 };
  }).sort((a, b) => b.p - a.p);
  const ids = [], porArt = {};
  for (const { m } of pts) { // no máximo 3 do mesmo artista, para não ficar monótono
    const a = artistasDe(m)[0] || ''; if ((porArt[a] || 0) >= 3) continue;
    porArt[a] = (porArt[a] || 0) + 1; ids.push(m.id); if (ids.length >= n) break;
  }
  const en = T ? (T.e < .38 ? 'calma' : T.e < .66 ? 'média' : 'animada') : '';
  const nomes = [...new Set(hist.slice(0, 3).map(id => POR_ID[id].a.split(/,|&/)[0].trim()))].slice(0, 2).join(' e ');
  return { ids, nota: `Parecidas com o que ouviste há pouco${nomes ? ` (${nomes})` : ''}${en ? ` · energia ${en}` : ''}` };
}

ROTAS.inicio = async () => {
  await carregarPerfis();
  desenharLado();
  const amigos = amigosAOuvir();
  const recentes = EU.recentes.filter(id => POR_ID[id]);
  const top = topoGrupo(5);
  const hojeIds = baralhar(MUS.map(m => m.id), rng('hoje-' + hoje())).slice(0, 14);
  HUM.hoje = hojeIds; if (!HUMORES.some(x => x.k === HUM.k)) HUM.k = 'hoje';
  const artistas = Object.keys(ARTISTAS).sort((a, b) => ARTISTAS[b].length - ARTISTAS[a].length || a.localeCompare(b, 'pt')).slice(0, 12);
  const albuns = Object.keys(ALBUNS);
  const jogou = EU.quiz.dias[hoje()] != null;
  const tile = (a, cor, emoji, txt, extra = '') => `<button class="tile" data-a="${a}" ${extra}><span class="tq" style="background:${cor}">${emoji}</span><span>${txt}</span></button>`;
  // carrossel 3D: o que ouviste há pouco + sugestões do dia
  const sug = sugeridas(9);
  const flowIds = sug.ids.length ? sug.ids : hojeIds.slice(0, 9);
  FLOW.ids = flowIds; FLOW.i = 0; FLOW.fonte = sug.ids.length ? 'Música sugerida' : 'Para ouvir hoje';
  const hero = (atual() ? agoraHtml(atual()) : '') + (flowIds.length ? `<div class="flow-w"><div class="flow-eyebrow">${sug.ids.length ? 'Música sugerida' : 'Começa por aqui'}</div>${sug.nota ? `<div class="flow-sub">${esc(sug.nota)}</div>` : ''}
    <div class="flow">${flowIds.map((id, i) => { const m = POR_ID[id]; return `<div class="fc" role="button" tabindex="0" data-a="flowCard" data-i="${i}"><img src="${capa(m)}" alt=""><span class="fplay">${ic('play')}</span><b>${esc(m.t)}</b><small>${esc(m.a)}</small></div>`; }).join('')}</div>
    <div class="flow-nav"><button class="btn-i" data-a="flowMov" data-d="-1" aria-label="Anterior">${ic('ant')}</button><div class="flow-dots">${flowIds.map(() => '<i></i>').join('')}</div><button class="btn-i" data-a="flowMov" data-d="1" aria-label="Seguinte">${ic('seg')}</button></div>
    <div class="flow-bt"><button class="btn pulsa-b" data-a="flowCard" data-i="-1">${ic('play')} Ouvir</button><button class="btn-s" data-a="aleatorioTudo">${ic('alea')} Surpreende-me</button></div></div>` : '');
  return `<div class="topo"><h1>${saudacao()}, <span class="nome-brilho">${esc(EU.nome)}</span></h1><a href="#/perfil/${encodeURIComponent(EU._id)}">${avatar(EU)}</a></div>
  ${hero}
  <div class="sec"><div class="tiles">
    ${tile('ir', 'linear-gradient(135deg,#7a3b1e,#e8833a)', ic('cor'), 'Músicas de que gostas', 'data-h="#/gostos"')}
    ${tile('mixGrupo', 'linear-gradient(135deg,#6b2f22,#d4a24c)', ic('brilho'), 'Mix do grupo')}
    ${tile('ir', 'linear-gradient(135deg,#2e4a44,#5e9c8f)', ic('fones'), 'Ouvir juntos', 'data-h="#/amigos"')}
    ${tile('ir', 'linear-gradient(135deg,#4b2e5c,#9a74b8)', ic('alvo'), jogou ? `Jogos · quiz feito` : 'Jogos e quiz do dia', 'data-h="#/jogos"')}
  </div></div>
  ${amigos.length ? `<div class="sec"><h2>A ouvir agora</h2><div class="amigos">${amigos.map(p => { const m = POR_ID[p.agora.id]; return `<button class="amigo" data-a="ouvirCom" data-u="${esc(p._id)}"><span class="pulso">${avatar(p)}</span><span class="info"><b>${esc(p.nome)}</b><small>${p.agora.sala ? `🎧 na sala ${esc(p.agora.sala)}` : `${esc(m.t)} · ${esc(m.a)}`}</small></span></button>`; }).join('')}</div></div>` : ''}
  <div class="sec" id="hum-sec"><h2>Playlists para ouvir <small>${MUS.length} músicas na biblioteca</small></h2>
    <div class="humores">${HUMORES.map(h => `<button class="hum ${h.k === HUM.k ? 'on' : ''}" data-a="humor" data-k="${h.k}">${ic(h.i)}<span>${h.nome}</span></button>`).join('')}</div>
    <div id="hum-car">${humorHtml().html}</div></div>
  <div class="sec"><h2>Artistas</h2>${carrossel(artistas.map(cartaoArtista).join(''))}</div>
  ${top.length ? `<div class="sec"><h2>Mais ouvidas do grupo</h2>${listaMusicas(top.map(x => x[0]), 'Mais ouvidas do grupo', { num: true, extras: top.map(x => `${x[1]}×`) })}</div>` : ''}
  ${PLAYLISTS.some(p => p.dono === EU._id) ? `<div class="sec"><h2>As tuas playlists</h2>${carrossel(PLAYLISTS.filter(p => p.dono === EU._id).slice(0, 12).map(cartaoPlaylist).join(''))}</div>` : ''}
  ${albuns.length ? `<div class="sec"><h2>Álbuns completos</h2>${carrossel(albuns.slice(0, 12).map(cartaoAlbum).join(''))}</div>` : ''}`;
};

ROTAS.inicio.depois = () => {
  const w = $('.flow'); if (!w) return;
  flowPos();
  let x0 = null;
  w.addEventListener('pointerdown', e => { x0 = e.clientX; FLOW.moveu = false; });
  w.addEventListener('pointermove', e => {
    if (x0 == null) return; const dx = e.clientX - x0;
    if (Math.abs(dx) > 14) FLOW.moveu = true;
    if (Math.abs(dx) > 52) { flowIr(FLOW.i + (dx < 0 ? 1 : -1)); x0 = e.clientX; FLOW.ult = Date.now(); }
  });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) w.addEventListener(ev, () => { x0 = null; });
  w.addEventListener('wheel', e => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 8) return;
    e.preventDefault();
    if (Date.now() - FLOW.roda > 320) { FLOW.roda = Date.now(); flowIr(FLOW.i + Math.sign(e.deltaX)); }
  }, { passive: false });
};
addEventListener('resize', () => { if (ROTA.nome === 'inicio') flowPos(); });

let PESQ = { q: '', f: 'tudo' };
ROTAS.pesquisa = () => `<div class="topo"><h1>Pesquisar</h1></div>
  <div class="sec"><div class="pesq">${ic('lupa')}<input class="campo" id="q" placeholder="Músicas, artistas ou álbuns" value="${esc(PESQ.q)}" autocomplete="off"></div>
  <div class="chips" style="margin-top:12px">${[['tudo', 'Tudo'], ['musicas', 'Músicas'], ['artistas', 'Artistas'], ['albuns', 'Álbuns']].map(([k, t]) => `<button class="chip ${PESQ.f === k ? 'on' : ''}" data-a="filtro" data-f="${k}">${t}</button>`).join('')}</div></div>
  <div id="res"></div>`;
ROTAS.pesquisa.depois = () => { const q = $('#q'); q.addEventListener('input', () => { PESQ.q = q.value; desenharRes(); }); if (!IS_IOS) q.focus(); desenharRes(); };
function desenharRes() {
  const q = norm(PESQ.q.trim()), el = $('#res'); if (!el) return;
  if (!q) {
    const arts = Object.keys(ARTISTAS).sort((a, b) => a.localeCompare(b, 'pt'));
    el.innerHTML = `<div class="sec"><h2>Explorar artistas</h2><div class="grelha-art">${arts.map(a => { const h = hash(a) % 360; return `<a class="cx-art" href="#/artista/${encodeURIComponent(a)}" style="background:linear-gradient(140deg,hsl(${(h % 50) + 5},48%,34%),hsl(${(h % 50) + 345},40%,16%))">${esc(a)}<img src="${capaArtista(a)}" alt="" loading="lazy"></a>`; }).join('')}</div></div>`;
    return;
  }
  const termos = q.split(/\s+/);
  const bate = s => termos.every(t => norm(s).includes(t));
  const mus = MUS.filter(m => termos.every(t => m.chave.includes(t))).map(m => m.id);
  const arts = Object.keys(ARTISTAS).filter(bate);
  const albs = Object.keys(ALBUNS).filter(k => bate(k.replace('|', ' ')));
  const f = PESQ.f;
  const nada = !mus.length && !arts.length && !albs.length;
  el.innerHTML = `${nada ? `<div class="sec"><div class="vazio">Não encontrei nada para “${esc(PESQ.q.trim())}”.<br><br><button class="btn" data-a="pedirDaPesquisa">${ic('pedido')} Pedir esta música</button></div></div>` : ''}${(f === 'tudo' || f === 'musicas') && !nada ? `<div class="sec"><h2>Músicas</h2>${listaMusicas(f === 'tudo' ? mus.slice(0, 8) : mus, 'Pesquisa', { vazio: 'Nenhuma música encontrada.' })}</div>` : ''}
    ${(f === 'tudo' || f === 'artistas') && arts.length ? `<div class="sec"><h2>Artistas</h2>${carrossel(arts.map(cartaoArtista).join(''))}</div>` : ''}
    ${(f === 'tudo' || f === 'albuns') && albs.length ? `<div class="sec"><h2>Álbuns</h2>${carrossel(albs.map(cartaoAlbum).join(''))}</div>` : ''}`;
}

let BIB_TAB = 'playlists';
ROTAS.biblioteca = async () => {
  await carregarPerfis();
  const minhas = PLAYLISTS.filter(p => p.dono === EU._id);
  const t = BIB_TAB;
  let corpo = '';
  if (t === 'playlists') corpo = `<div class="lista">
      <a class="linha" href="#/gostos"><span class="capa-p" style="display:grid;place-items:center;background:linear-gradient(135deg,#7a3b1e,#e8833a)">♥</span><div class="info"><b>Músicas de que gostas</b><small>${pl(EU.likes.length)}</small></div></a>
      ${minhas.map(p => `<a class="linha" href="#/playlist/${encodeURIComponent(p._id)}">${mosaico(p.musicas.map(x => x.id), 'capa-p')}<div class="info"><b>${esc(p.nome)}</b><small>Playlist · ${esc(p.donoNome || '')} · ${pl(p.musicas.length)}</small></div></a>`).join('')}
      <button class="linha" data-a="novaPlaylist"><span class="capa-p" style="display:grid;place-items:center;background:var(--sup2)">${ic('mais')}</span><div class="info" style="text-align:left"><b>Criar playlist</b><small>Fica guardada no teu perfil</small></div></button></div>`;
  else if (t === 'artistas') corpo = `<div class="lista">${Object.keys(ARTISTAS).sort((a, b) => a.localeCompare(b, 'pt')).map(a => `<a class="linha" href="#/artista/${encodeURIComponent(a)}"><img class="capa-p" style="border-radius:50%" src="${capaArtista(a)}" alt="" loading="lazy"><div class="info"><b>${esc(a)}</b><small>${pl(ARTISTAS[a].length)}</small></div></a>`).join('')}</div>`;
  else if (!Object.keys(ALBUNS).length) corpo = `<div class="vazio">Ainda não há álbuns completos.<br>Quando tiveres todas as faixas de um álbum, ele aparece aqui.</div>`;
  else corpo = `<div class="lista">${Object.keys(ALBUNS).sort((a, b) => a.split('|')[1].localeCompare(b.split('|')[1], 'pt')).map(k => { const [a, al] = k.split('|'); return `<a class="linha" href="#/album/${encodeURIComponent(k)}"><img class="capa-p" src="${capa(POR_ID[ALBUNS[k][0]])}" alt="" loading="lazy"><div class="info"><b>${esc(al)}</b><small>${esc(a)} · ${pl(ALBUNS[k].length)}</small></div></a>`; }).join('')}</div>`;
  return `<div class="topo"><h1>Biblioteca</h1><button class="btn-i" data-a="novaPlaylist" aria-label="Nova playlist">${ic('mais')}</button></div>
    <div class="sec"><div class="chips">${[['playlists', 'Playlists'], ['artistas', 'Artistas'], ['albuns', 'Álbuns']].map(([k, n]) => `<button class="chip ${t === k ? 'on' : ''}" data-a="bibTab" data-t="${k}">${n}</button>`).join('')}</div></div>
    <div class="sec">${corpo}</div>`;
};

function cabecalho({ img, imgHtml, tipo, titulo, sub, red }) {
  return `<div class="cab">${imgHtml || `<img class="grande ${red ? 'red' : ''}" src="${img}" alt="">`}<div><div class="tipo">${tipo}</div><h1>${esc(titulo)}</h1><p>${sub}</p></div></div>`;
}
function botoesTocar(ids, fonte, extra = '') {
  const k = regLista(ids, fonte);
  return `<div class="acoes"><button class="btn-grande" data-a="tocar" data-l="${k}" data-i="0" aria-label="Tocar">${ic('play')}</button>
    <button class="btn-i" data-a="tocarAleatorio" data-l="${k}" aria-label="Aleatório" style="color:var(--txt2)">${ic('alea')}</button>${extra}</div>`;
}
ROTAS.gostos = () => {
  const ids = EU.likes.filter(id => POR_ID[id]);
  return cabecalho({ imgHtml: `<div class="grande" style="display:grid;place-items:center;font-size:80px;background:linear-gradient(135deg,#7a3b1e,#e8833a)">♥</div>`, tipo: 'Playlist', titulo: 'Músicas de que gostas', sub: `${esc(EU.nome)} · ${pl(ids.length)}` })
    + (ids.length ? botoesTocar(ids, 'Músicas de que gostas') : '') + `<div class="sec">${listaMusicas(ids, 'Músicas de que gostas', { num: true, vazio: 'Toca no ♡ de uma música para a guardares aqui.' })}</div>`;
};
ROTAS.artista = a => {
  const ids = ARTISTAS[a]; if (!ids) return `<div class="vazio">Artista não encontrado.</div>`;
  const plays = {}; for (const p of PERFIS) for (const id of ids) plays[id] = (plays[id] || 0) + (p.plays?.[id] || 0);
  const ord = [...ids].sort((x, y) => (plays[y] || 0) - (plays[x] || 0));
  const albs = Object.keys(ALBUNS).filter(k => ALBUNS[k].some(id => ids.includes(id)));
  const total = ord.reduce((s, id) => s + (plays[id] || 0), 0);
  return cabecalho({ img: capaArtista(a), red: true, tipo: 'Artista', titulo: a, sub: `${pl(ids.length)}${total ? ` · ${total} audições no grupo` : ''}` })
    + botoesTocar(ord, a, `<button class="btn-s peq" data-a="radioArtista" data-ar="${esc(a)}">${ic('radio')} Rádio</button>`)
    + `<div class="sec"><h2>Populares</h2>${listaMusicas(ord, a, { num: true })}</div>`
    + (albs.length ? `<div class="sec"><h2>Álbuns</h2>${carrossel(albs.map(cartaoAlbum).join(''))}</div>` : '');
};
ROTAS.album = k => {
  const ids = ALBUNS[k]; if (!ids) return `<div class="vazio">Álbum não encontrado.</div>`;
  const [a, al] = k.split('|'); const m = POR_ID[ids[0]];
  const dur = ids.reduce((s, id) => s + (POR_ID[id].d || 0), 0);
  return cabecalho({ img: capa(m), tipo: 'Álbum', titulo: al, sub: `<a href="#/artista/${encodeURIComponent(a)}">${esc(a)}</a>${m.ano ? ` · ${m.ano}` : ''} · ${pl(ids.length)} · ${minutos(dur)} min` })
    + botoesTocar(ids, al) + `<div class="sec">${listaMusicas(ids, al, { num: true })}</div>`;
};
ROTAS.playlist = async pid => {
  await carregarPerfis();
  const p = PLAYLISTS.find(x => x._id === pid);
  if (!p) return `<div class="vazio">Esta playlist não existe (ou foi apagada).</div>`;
  const { ids, por } = idsDaPlaylist(p);
  const dono = p.dono === EU._id;
  const apagar = dono ? `<button class="btn-s peq" data-a="apagarPlaylist" data-pl="${esc(p.lid)}">Apagar</button>` : '';
  return cabecalho({ imgHtml: mosaico(ids, 'grande'), tipo: 'Playlist', titulo: p.nome, sub: `${p.desc ? esc(p.desc) + '<br>' : ''}${dono ? 'no teu perfil' : `de ${esc(p.donoNome)} · só podes ouvir`} · ${pl(ids.length)}${por.length ? ` · ${por.length} por adicionar` : ''}` })
    + (ids.length ? botoesTocar(ids, p.nome, dono ? apagar : `<button class="btn-s peq" data-a="plCopiar" data-pid="${esc(p._id)}">${ic('mais')} Guardar cópia</button><button class="btn-i" data-a="plMenu" data-pid="${esc(p._id)}" aria-label="Mais" style="color:var(--txt2)">${ic('pontos')}</button>`) : (dono ? `<div class="acoes">${apagar}</div>` : ''))
    + `<div class="sec">${listaMusicas(ids, p.nome, { num: true, pl: dono ? p.lid : undefined, vazio: dono ? 'Ainda está vazia. Usa o ⋯ de qualquer música → “Adicionar a uma playlist”.' : 'Ainda está vazia.' })}</div>`
    + (por.length ? `<div class="sec"><h2>Ainda por adicionar (${por.length})</h2><p class="nota" style="color:var(--txt2)">Estas já estavam na playlist original, mas o MP3 ainda não está no site. Quando entrar, passam para a lista de cima.</p>${por.map(f => `<div class="ped"><div class="ped-ic">${ic('pedido')}</div><div class="info"><b>${esc(f.t)}</b><small>${esc(f.a)}</small></div></div>`).join('')}</div>` : '');
};

/* =========================================================================
   AMIGOS — ver as playlists de cada pessoa e fazer tudo com elas
   ========================================================================= */
/* Músicas de uma playlist que já estão no site (mais as "faltam" que entretanto entraram no catálogo) e as que ainda faltam. */
/* Gravações que o grupo aceita como a mesma música da lista (título normalizado → id) */
const EQUIV = { 'pela luz dos olhos teus': 'pela-luz-dos-olhos-teus' };
function idsDaPlaylist(p) {
  const achadas = (p.faltam || []).map(f => {
    const t = norm(f.t.replace(/\s*-\s*(ao vivo|live).*$/i, '').replace(/\(feat[^)]*\)/i, '')).replace(/[^a-z0-9]+/g, ' ').trim(), a = norm(f.a.split(',')[0]);
    const sp = x => norm(x).replace(/\([^)]*\)/g, '').replace(/[^a-z0-9]+/g, ' ').trim(), t2 = sp(f.t.replace(/\s*-\s*(ao vivo|live).*$/i, ''));
    return { f, m: MUS.find(m => (norm(m.t).replace(/[^a-z0-9]+/g, ' ').trim() === t || sp(m.t) === t2) && norm(m.a).includes(a)) || POR_ID[EQUIV[t]] || null };
  });
  return {
    ids: [...new Set([...p.musicas.map(x => x.id), ...achadas.filter(x => x.m).map(x => x.m.id)])].filter(x => POR_ID[x]),
    por: achadas.filter(x => !x.m).map(x => x.f),
  };
}
const todasDe = pf => new Set([...(pf.likes || []), ...Object.keys(pf.plays || {}), ...(pf.playlists || []).flatMap(l => l.musicas || [])].filter(id => POR_ID[id]));
function sintoniaCom(pf) {
  const a = todasDe(EU), b = todasDe(pf), com = [...a].filter(x => b.has(x)), uni = new Set([...a, ...b]);
  return { com, pct: uni.size ? Math.round(com.length / uni.size * 100) : 0, delas: [...b].filter(x => !a.has(x)) };
}
ROTAS.amigos = async () => {
  await carregarPerfis();
  const outros = PERFIS.filter(p => p._id !== EU._id && p.nome);
  const bloco = pf => {
    const agora = pf.agora && pf.agora.tocando && DB.agora() - pf.agora.ts < 4 * 60000 ? POR_ID[pf.agora.id] : null;
    const { com, pct, delas } = sintoniaCom(pf), pls = PLAYLISTS.filter(x => x.dono === pf._id);
    const linhaPl = p => {
      const { ids } = idsDaPlaylist(p), mesmas = ids.filter(id => com.includes(id)).length;
      return `<div class="linha ab-pl"><a class="ab-l" href="#/playlist/${encodeURIComponent(p._id)}">${mosaico(ids, 'capa-p')}<div class="info"><b>${esc(p.nome)}</b><small>${pl(ids.length)}${mesmas ? ` · ${mesmas} em comum contigo` : ''}</small></div></a>
        <button class="btn-i" data-a="plTocar" data-pid="${esc(p._id)}" aria-label="Ouvir">${ic('play')}</button><button class="btn-i" data-a="plMenu" data-pid="${esc(p._id)}" aria-label="Mais">${ic('pontos')}</button></div>`;
    };
    return `<div class="sec ab"><div class="ab-cab"><a href="#/perfil/${encodeURIComponent(pf._id)}">${avatar(pf, 'g')}</a>
        <div class="info"><b>${esc(pf.nome)}</b><small>${agora ? `🎧 A ouvir ${esc(agora.t)}` : `${numPT(minutos(pf.seg))} minutos ouvidos`}</small></div>
        <div class="ab-pct"><b>${pct}%</b><small>de sintonia</small></div></div>
      <div class="acoes ab-acoes"><button class="btn peq" data-a="amigoMistura" data-u="${esc(pf._id)}">${ic('alea')} Mistura nossa</button>
        ${agora ? `<button class="btn-s peq" data-a="ouvirCom" data-u="${esc(pf._id)}">${ic('sala')} Ouvir com ${esc(pf.nome)}</button>` : ''}
        ${delas.length ? `<button class="btn-s peq" data-a="amigoNovidades" data-u="${esc(pf._id)}">${ic('estrela')} O que ainda não tenho (${delas.length})</button>` : ''}
        ${com.length ? `<button class="btn-s peq" data-a="amigoComum" data-u="${esc(pf._id)}">${ic('corf')} Em comum (${com.length})</button>` : ''}
        ${pf.likes?.length ? `<button class="btn-s peq" data-a="tocarGostosDe" data-u="${esc(pf._id)}">${ic('cor')} Gostos de ${esc(pf.nome)}</button>` : ''}</div>
      ${pls.length ? `<div class="lista">${pls.map(linhaPl).join('')}</div>` : `<div class="vazio" style="padding:16px 0">${esc(pf.nome)} ainda não tem playlists.</div>`}</div>`;
  };
  return `<div class="topo"><h1>Amigos</h1></div>
  <div class="sec"><h2>Ouvir juntos</h2></div>${await salasHtml()}`
    + (outros.length ? outros.map(bloco).join('') : `<div class="sec"><div class="vazio">Ainda não há mais ninguém.<br>Quando mais alguém entrar no site, aparece aqui com as playlists.</div></div>`);
};
function menuPlaylistAmiga(pid) {
  const p = PLAYLISTS.find(x => x._id === pid); if (!p) return;
  const { ids } = idsDaPlaylist(p), dono = p.dono === EU._id, op = (a, i, t) => `<button class="f-op" data-a="${a}" data-pid="${esc(pid)}">${ic(i)}${t}</button>`;
  abrirFolha(`<div class="f-cab">${ids[0] ? `<img src="${capa(POR_ID[ids[0]])}" alt="">` : ''}<div class="info"><b>${esc(p.nome)}</b><small>${dono ? 'A tua playlist' : 'de ' + esc(p.donoNome)} · ${pl(ids.length)}</small></div></div>
    ${op('plTocar', 'play', 'Ouvir')}${op('plAlea', 'alea', 'Ouvir em aleatório')}${op('plASeguir', 'fila', 'Tocar a seguir')}${op('plFila', 'mais', 'Adicionar à fila')}
    ${dono ? '' : op('plCopiar', 'bib', 'Guardar uma cópia na minha biblioteca') + op('plGostos', 'cor', 'Gostar de todas as músicas') + op('plJuntar', 'mais', 'Juntar a uma playlist minha') + op('plNovidades', 'estrela', 'Ouvir só as que ainda não tenho')}
    <button class="f-op" data-a="ir" data-h="#/playlist/${encodeURIComponent(pid)}">${ic('disco')}Abrir a playlist</button>`);
}
const idsDeP = pid => { const p = PLAYLISTS.find(x => x._id === pid); return p ? { p, ...idsDaPlaylist(p) } : { p: null, ids: [], por: [] }; };
function juntarNaFila(ids, aSeguir) {
  if (SALA.code && !SALA.anf) return toast('Na sala só quem controla pode juntar à fila. Usa “Pedir” em cada música.');
  if (!atual()) return tocarLista(ids, 0, 'Fila');
  if (aSeguir) PL.fila.splice(PL.idx + 1, 0, ...ids); else PL.fila.push(...ids);
  toast(aSeguir ? `${pl(ids.length)} a tocar a seguir.` : `${pl(ids.length)} adicionadas à fila.`); salaPublicar(); desenharNP();
}
function copiarPlaylist(pid) {
  const { p, ids, por } = idsDeP(pid); if (!p) return;
  const igual = EU.playlists.some(l => norm(l.nome) === norm(p.nome));
  const l = { id: slug(p.nome).slice(0, 30) + '-' + Math.random().toString(36).slice(2, 6), nome: igual ? `${p.nome} (de ${p.donoNome})` : p.nome, desc: `Copiada de ${p.donoNome}`, musicas: [...ids], faltam: por.map(f => ({ ...f })), ts: DB.agora() };
  EU.playlists.unshift(l); guardarEu(true); montarPlaylists(); desenharLado();
  toast(`Guardada na tua biblioteca: “${l.nome}”.`);
}

ROTAS.salas = async () => { location.replace('#/amigos'); return ''; };
async function salasHtml() {
  let salas = [];
  try { salas = (await DB.list('salas', { limite: 25 })).filter(s => DB.agora() - s.ts < 3 * 3600e3); } catch { /* */ }
  return `<div class="sec"><div class="criar"><h2 style="margin:0;font-family:var(--serif)">Cria uma sala</h2>
    <p class="nota" style="color:var(--txt2)">Toda a gente na sala ouve a mesma música ao mesmo tempo, conversa no chat, manda reações e pede músicas. Quem cria a sala controla o que toca.</p>
    <div class="linha-form"><input class="campo" id="nova-sala" maxlength="40" placeholder="Nome da sala (ex.: Jantar de sexta)"><button class="btn" data-a="criarSala">Criar sala</button></div></div></div>
  <div class="sec"><h2>Entrar com código</h2><div class="linha-form"><input class="campo" id="cod-sala" maxlength="4" placeholder="ABCD" style="text-transform:uppercase;letter-spacing:.3em;max-width:200px"><button class="btn-s" data-a="entrarCodigo">Entrar</button></div></div>
  <div class="sec"><h2>Salas ativas</h2>${salas.length ? `<div class="cartoes-sala">${salas.map(s => { const m = POR_ID[s.fila?.[s.idx]]; return `<a class="c-sala" href="#/sala/${esc(s._id)}">${m ? `<img src="${capa(m)}" alt="">` : ''}<div class="info"><b>${esc(s.nome)}</b><small>${s.tocando && m ? `▶ ${esc(m.t)}` : 'Em pausa'} · ${esc(s.anfNome)}</small><small style="color:var(--ac2);letter-spacing:.1em">${esc(s._id)}</small></div></a>`; }).join('')}</div>` : '<div class="vazio">Não há salas abertas agora. Cria uma e manda o código a quem quiseres!</div>'}</div>`;
}
ROTAS.sala = code => {
  code = String(code || '').toUpperCase();
  if (SALA.code !== code) { entrarSala(code); return `<div class="vazio" style="padding-top:80px">A entrar na sala ${esc(code)}…</div>`; }
  return null;
};
ROTAS.sala.depois = code => { if (SALA.code === String(code || '').toUpperCase()) desenharSala(true); };
let salaAssin = {};
function desenharSala(tudo) {
  if (!SALA.code || ROTA.nome !== 'sala') return;
  const main = $('#main');
  if (tudo || !$('#s-np')) {
    main.innerHTML = `<div class="sala"><div style="display:flex;flex-direction:column;gap:16px;min-width:0">
      <div class="s-np" id="s-np"></div>
      <div class="reacoes">${REACOES.map(e => `<button data-a="reagir" data-e="${e}">${e}</button>`).join('')}</div>
      <div><h2 style="font-family:var(--serif);font-size:19px;margin:6px 0 10px">Na sala</h2><div class="gente" id="s-gente"></div></div>
      <div class="linha-form"><button class="btn-s peq" data-a="pedirMusica">${ic('mais')} Pedir música</button><button class="btn-s peq" data-a="partilharSala">${ic('partilhar')} Convidar</button><button class="btn-s peq" data-a="sairSala">${ic('sair')} Sair da sala</button></div>
    </div>
    <div class="s-lado"><div class="s-tabs"><button data-a="salaTab" data-t="chat" class="${SALA.tab === 'chat' ? 'on' : ''}">Chat</button><button data-a="salaTab" data-t="fila" class="${SALA.tab === 'fila' ? 'on' : ''}">Fila</button></div>
      <div id="s-corpo" class="${SALA.tab === 'chat' ? 'chat' : 's-painel'}"></div>
      <form class="s-escrever ${SALA.tab === 'chat' ? '' : 'oculto'}" id="s-form"><input class="campo" id="s-txt" maxlength="300" placeholder="Escreve uma mensagem…" autocomplete="off"><button class="btn-i" aria-label="Enviar">${ic('enviar')}</button></form></div></div>`;
    $('#s-form').addEventListener('submit', e => { e.preventDefault(); const t = $('#s-txt').value.trim(); if (!t) return; $('#s-txt').value = ''; enviarMsg({ tipo: 'msg', texto: t }); });
    salaAssin = {};
  }
  const d = SALA.doc || {}, m = POR_ID[d.fila?.[d.idx]];
  const tocando = SALA.anf ? !audio.paused : !!d.tocando;
  const npSig = JSON.stringify([m?.id, tocando, SALA.anf, d.anfNome, d.nome]);
  if (salaAssin.np !== npSig) {
    salaAssin.np = npSig;
    $('#s-np').innerHTML = `<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px"><div><div class="tipo" style="font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:var(--txt2);font-weight:700">${esc(d.nome || 'Sala')}</div><div class="s-codigo">${esc(SALA.code)}</div></div>
      <div class="nota" style="text-align:right">${SALA.anf ? '👑 Controlas tu a música' : `👑 ${esc(d.anfNome || '')} controla`}</div></div>
      ${m ? `<div class="s-np-m"><img src="${capa(m)}" alt="" data-a="abrirNP"><div class="info" style="min-width:0"><small>${tocando ? '<span class="eq" style="vertical-align:middle"><i></i><i></i><i></i></span> A tocar' : 'Em pausa'}</small><h2>${esc(m.t)}</h2><small>${esc(m.a)}</small>
        <div style="display:flex;gap:14px;align-items:center;margin-top:12px">${SALA.anf ? `<button class="btn-i" data-a="ant">${ic('ant')}</button><button class="btn-play" data-a="play">${ic(tocando ? 'pausa' : 'play')}</button><button class="btn-i" data-a="seg">${ic('seg')}</button>` : ''}
        <button class="btn-i ${gostei(m.id) ? 'on' : ''}" data-a="gosto" data-id="${m.id}">${ic(gostei(m.id) ? 'corf' : 'cor')}</button><button class="btn-i" data-a="abrirNP" data-tab="letra">${ic('letra')}</button></div></div></div>` : `<div class="vazio">A fila está vazia. ${SALA.anf ? 'Escolhe uma música!' : 'Pede uma música!'}</div>`}`;
    $('#s-np').classList.toggle('a-tocar', tocando);
  }
  const gSig = JSON.stringify(SALA.gente.map(g => [g._id, g.nome]).concat([[d.anf]]));
  if (salaAssin.g !== gSig) {
    salaAssin.g = gSig;
    $('#s-gente').innerHTML = SALA.gente.map(g => `<button class="pessoa" data-a="pessoaSala" data-u="${esc(g._id)}">${avatar(g, 'p')}${esc(g.nome)}${g._id === d.anf ? ' <span class="coroa">👑</span>' : ''}${g._id === EU._id ? ' <span class="ext">(tu)</span>' : ''}</button>`).join('') || '<span class="nota">Só tu, por agora.</span>';
  }
  const corpo = $('#s-corpo');
  if (SALA.tab === 'chat') {
    const cSig = SALA.msgs.length + ':' + (SALA.msgs.at(-1)?._id || '');
    if (salaAssin.c !== cSig) {
      salaAssin.c = cSig;
      const perto = corpo.scrollHeight - corpo.scrollTop - corpo.clientHeight < 80;
      corpo.innerHTML = SALA.msgs.map(x => {
        if (x.tipo === 'sistema') return `<div class="msg-sis">${esc(x.texto)}</div>`;
        const mm = POR_ID[x.musica];
        return `<div class="msg ${x.uid === EU._id ? 'eu' : ''}">${avatar(x)}<div class="bolha"><b>${esc(x.nome)}</b>${x.tipo === 'pedido' && mm ? `pediu uma música<div class="msg-ped"><img src="${capa(mm)}" alt=""><div class="info"><b style="color:var(--txt);font-size:14px">${esc(mm.t)}</b><small>${esc(mm.a)}</small></div></div>` : esc(x.texto)}</div></div>`;
      }).join('') || '<div class="vazio">Diz olá 👋</div>';
      if (perto || tudo) corpo.scrollTop = corpo.scrollHeight;
    }
  } else {
    const fSig = JSON.stringify([PL.fila, PL.idx, SALA.anf, d.por]);
    if (salaAssin.f !== fSig) {
      salaAssin.f = fSig;
      const prox = PL.fila.slice(PL.idx + 1), por = d.por || {};
      corpo.innerHTML = prox.length ? `<div class="lista">${prox.map((id, k) => { const mm = POR_ID[id]; if (!mm) return ''; return `<div class="linha" ${SALA.anf ? `data-a="saltar" data-i="${PL.idx + 1 + k}"` : ''}><img class="capa-p" src="${capa(mm)}" alt="" loading="lazy"><div class="info"><b>${esc(mm.t)}</b><small>${esc(mm.a)}${por[id] ? ` · pedida por ${esc(por[id])}` : ''}</small></div>${SALA.anf ? `<button class="btn-i" data-a="tirarFila" data-i="${PL.idx + 1 + k}">${ic('fechar')}</button>` : ''}</div>`; }).join('')}</div>` : `<div class="vazio">Nada na fila. ${SALA.anf ? 'Quando acabar, a sala continua com músicas parecidas.' : 'Pede uma música!'}</div>`;
    }
  }
}

ROTAS.jogos = async () => {
  await carregarPerfis();
  const d = hoje();
  const rankDia = PERFIS.filter(p => p.quiz?.dias?.[d] != null).sort((a, b) => b.quiz.dias[d] - a.quiz.dias[d]);
  const rankSempre = PERFIS.filter(p => p.quiz?.melhor).sort((a, b) => b.quiz.melhor - a.quiz.melhor).slice(0, 10);
  const linhaR = (p, pts, i) => `<a class="rank-l" href="#/perfil/${encodeURIComponent(p._id)}"><span class="pos">${i + 1}</span>${avatar(p, 'p')}<b>${esc(p.nome)}</b><span class="pts">${numPT(pts)}</span></a>`;
  return `<div class="topo"><h1>Jogos</h1></div>
  <div class="sec"><div class="jogos">
    <button class="c-jogo" data-a="quizDia" style="background:linear-gradient(140deg,#5a3570,#2a1a33)"><div><h3>Quiz do dia</h3><p>As mesmas 10 músicas para todos. Só a primeira tentativa conta para o ranking.</p></div><span class="emoji">🎯</span>${EU.quiz.dias[d] != null ? `<p><b>Hoje: ${numPT(EU.quiz.dias[d])} pontos</b></p>` : ''}</button>
    <button class="c-jogo" data-a="quizLivre" style="background:linear-gradient(140deg,#8a4a1f,#33190c)"><div><h3>Adivinha a música</h3><p>10 músicas ao calhas. Quanto mais depressa acertares, mais pontos.</p></div><span class="emoji">🎵</span></button>
    <button class="c-jogo" data-a="quizGostos" style="background:linear-gradient(140deg,#7a2f3a,#2c1216)"><div><h3>Só as tuas</h3><p>O quiz com as músicas de que gostas. Conheces mesmo as tuas favoritas?</p></div><span class="emoji">♥</span></button>
    <a class="c-jogo" href="#/trunfo" style="background:linear-gradient(140deg,#2f5f5a,#10231f)"><div><h3>Guerra musical</h3><p>Como a Guerra das cartas, com músicas. Joga contra o computador ou com a Clara.</p></div><span class="emoji">${ic('jogo')}</span></a>
    <a class="c-jogo" href="#/bingo" style="background:linear-gradient(140deg,#2f5f5a,#10231f)"><div><h3>Bingo musical</h3><p>Marca na cartela as capas das músicas que forem chamadas. Linha e bingo. Contra o computador ou com a Clara.</p></div><span class="emoji">${ic('jogo')}</span></a>
    <a class="c-jogo" href="#/wrapped" style="background:linear-gradient(140deg,#a0662a,#3a210d)"><div><h3>Wrapped do grupo</h3><p>O que o grupo mais ouviu, quem ouve mais e a música que vos une.</p></div><span class="emoji">✨</span></a>
  </div></div>
  <div class="sec"><h2>Ranking de hoje</h2>${rankDia.length ? `<div class="rank">${rankDia.map((p, i) => linhaR(p, p.quiz.dias[d], i)).join('')}</div>` : '<div class="vazio">Ainda ninguém jogou o quiz de hoje. Sê o primeiro!</div>'}</div>
  <div class="sec"><h2>Recordes de sempre</h2>${rankSempre.length ? `<div class="rank">${rankSempre.map((p, i) => linhaR(p, p.quiz.melhor, i)).join('')}</div>` : '<div class="vazio">Sem recordes ainda.</div>'}</div>`;
};
ROTAS.quiz = () => { if (!QZ.ativo) { location.hash = '#/jogos'; return ''; } return `<div class="quiz" id="quiz"></div>`; };
ROTAS.quiz.depois = () => desenharQuiz();
ROTAS.bingo = (sub, cod) => {
  if (sub === 'jogo') { if (!BG.ativo) { location.hash = '#/bingo'; return ''; } return '<div class="tr" id="bg"></div>'; }
  const rec = EU.bingo;
  return `<div class="topo"><h1>Bingo musical</h1></div>
  <div class="sec"><p class="nota" style="max-width:560px;margin:0 0 16px">Recebes uma cartela com 9 capas. Em cada jogo saem 30 músicas por ordem aleatória, uma a cada 5 segundos: tens esses 5 segundos para tocar na capa dela, se a tiveres. Se a deixares passar, só podes marcá-la quando voltar a sair, porque depois das 30 as músicas voltam a passar. Acertar vale 2 pontos, enganar tira 1. Ganha quem fizer primeiro o bingo (as 9 capas); a linha desempata. Quando faltar pouco a alguém, o jogo pára para criar suspense e a roda gira mais devagar. Não toca música: a que estava a tocar continua.</p>
    ${rec.j ? `<p class="nota" style="margin:0 0 16px">Já jogaste ${rec.j} ${rec.j === 1 ? 'vez' : 'vezes'} e ganhaste ${rec.v}.</p>` : ''}
    <div class="jogos">
      <button class="c-jogo" data-a="bgPc" style="background:linear-gradient(140deg,#8a4a1f,#33190c)"><div><h3>Contra o computador</h3><p>Joga já, sozinho.</p></div></button>
      <button class="c-jogo" data-a="bgCriar" style="background:linear-gradient(140deg,#5a3570,#2a1a33)"><div><h3>Criar jogo para dois</h3><p>Recebes um código para dar à outra pessoa.</p></div></button>
    </div>
    <h2 style="margin-top:26px">Entrar num jogo</h2>
    <div class="linha-form" style="max-width:420px"><input class="campo" id="bg-cod" maxlength="4" placeholder="Código de 4 letras" value="${esc((cod || '').toUpperCase())}" autocomplete="off" style="text-transform:uppercase"><button class="btn" data-a="bgEntrar">Entrar</button></div>
  </div>`;
};
ROTAS.bingo.depois = sub => { if (sub === 'jogo') bgDesenhar(); };
ROTAS.trunfo = (sub, cod) => {
  if (sub === 'jogo') { if (!TR.ativo) { location.hash = '#/trunfo'; return ''; } return '<div class="tr" id="tr"></div>'; }
  const rec = EU.trunfo;
  return `<div class="topo"><h1>Guerra musical</h1></div>
  <div class="sec"><p class="nota" style="max-width:560px;margin:0 0 16px">Joga-se como a Guerra das cartas, mas com as cartas à vista. Cada música tem a nota do Meu Álbum (média de Legado, Letra, Som e Vibe). Só entram as músicas que também estão no Meu Álbum. Cada um tem 15 cartas à vista e escolhe qual jogar; a nota mais alta leva as duas cartas para o seu baralho virado, que só se apanha quando as 15 acabarem. Se as notas forem iguais, sai uma carta aleatória do baralho de cada um para a mesa e quem ganhar a ronda seguinte leva tudo. Não há limite de jogadas: ganha quem ficar com todas as cartas.</p>
    ${rec.j ? `<p class="nota" style="margin:0 0 16px">Já jogaste ${rec.j} ${rec.j === 1 ? 'vez' : 'vezes'} e ganhaste ${rec.v}.</p>` : ''}
    <div class="jogos">
      <button class="c-jogo" data-a="trPc" style="background:linear-gradient(140deg,#8a4a1f,#33190c)"><div><h3>Contra o computador</h3><p>15 cartas cada. Joga já, sozinho.</p></div></button>
      <button class="c-jogo" data-a="trCriar" style="background:linear-gradient(140deg,#5a3570,#2a1a33)"><div><h3>Criar jogo para dois</h3><p>Recebes um código para dar à outra pessoa.</p></div></button>
    </div>
    <h2 style="margin-top:26px">Entrar num jogo</h2>
    <div class="linha-form" style="max-width:420px"><input class="campo" id="tr-cod" maxlength="4" placeholder="Código de 4 letras" value="${esc((cod || '').toUpperCase())}" autocomplete="off" style="text-transform:uppercase"><button class="btn" data-a="trEntrar">Entrar</button></div>
  </div>`;
};
ROTAS.trunfo.depois = sub => { if (sub === 'jogo') trDesenhar(); };
function desenharQuiz() {
  const el = $('#quiz'); if (!el || !QZ.ativo) return;
  if (QZ.fase === 'fim') {
    const n = QZ.seq.length;
    el.innerHTML = `<div class="q-fim"><div class="nota">${QZ.modo === 'dia' ? 'Quiz do dia' : 'Adivinha a música'}</div><div class="big">${numPT(QZ.pontos)}</div><div>pontos · ${QZ.certas} de ${n} certas</div>
      ${QZ.recorde ? '<div style="color:var(--ok);font-weight:700">Novo recorde pessoal! 🏆</div>' : ''}
      <div class="linha-form" style="justify-content:center"><button class="btn" data-a="${QZ.modo === 'gostos' ? 'quizGostos' : 'quizLivre'}">Jogar outra vez</button><a class="btn-s" href="#/jogos">Ver rankings</a></div>
      <div class="lista" style="width:100%;margin-top:10px">${QZ.seq.map(m => `<div class="linha" data-a="tocarId" data-id="${m.id}"><img class="capa-p" src="${capa(m)}" alt=""><div class="info"><b>${esc(m.t)}</b><small>${esc(m.a)}</small></div></div>`).join('')}</div></div>`;
    return;
  }
  const m = QZ.seq[QZ.i], rev = QZ.fase === 'revela';
  el.innerHTML = `<div class="q-topo"><a class="btn-i" href="#/jogos" aria-label="Sair">${ic('fechar')}</a><span>${QZ.i + 1} / ${QZ.seq.length}</span><span class="q-pts">${numPT(QZ.pontos)}</span></div>
    <div class="q-tempo"><i style="width:${rev ? 0 : 100}%"></i></div>
    <div class="q-disco ${rev ? 'revela' : 'gira'}"><img src="${capa(m)}" alt=""></div>
    <div class="q-ganho">${rev ? (QZ.escolha === m.id ? `+${QZ.ganho}` : QZ.escolha ? 'Não era essa…' : 'Acabou o tempo!') : 'Que música é esta?'}</div>
    <div class="q-ops">${QZ.ops.map(o => `<button class="q-op ${rev && o.id === m.id ? 'certa' : ''} ${rev && QZ.escolha === o.id && o.id !== m.id ? 'errada' : ''}" data-a="quizResp" data-id="${o.id}" ${rev ? 'disabled' : ''}><b>${esc(o.t)}</b><small>${esc(o.a)}</small></button>`).join('')}</div>`;
}

/* ---------- pedidos de músicas novas ---------- */
let PED_PREF = '';
const haTempo = ts => { const m = Math.max(0, Math.round((DB.agora() - ts) / 60000)); if (m < 2) return 'agora mesmo'; if (m < 60) return `há ${m} min`; const h = Math.round(m / 60); if (h < 24) return `há ${h} h`; const d = Math.round(h / 24); return d === 1 ? 'ontem' : `há ${d} dias`; };
function jaTemos(p) {
  const t = norm(p.titulo).split(/\s+/).filter(Boolean), a = norm(p.artista || '').split(/\s+/).filter(Boolean);
  if (!t.length) return null;
  return MUS.find(m => t.every(w => m.chave.includes(w)) && a.every(w => m.chave.includes(w))) || null;
}
ROTAS.pedidos = async () => {
  let lista = [];
  try { lista = (await DB.list('pedidos', { limite: 80 })).filter(p => p.titulo && p.estado !== 'apagado'); } catch { /* sem rede */ }
  const com = lista.map(p => ({ ...p, musica: jaTemos(p) }));
  const pendentes = com.filter(p => p.estado !== 'feito' && !p.musica), feitos = com.filter(p => p.estado === 'feito' || p.musica);
  const val = PED_PREF; PED_PREF = '';
  const linha = p => `<div class="ped"><div class="ped-ic">${ic(p.musica || p.estado === 'feito' ? 'visto' : 'pedido')}</div><div class="info"><b>${esc(p.titulo)}</b><small>${esc([p.artista, p.nota].filter(Boolean).join(' · ') || 'sem mais detalhes')}</small><small class="ext">pedida por ${esc(p.nome)} · ${haTempo(p.ts)}</small></div>
    <div class="ped-bt">${p.musica ? `<button class="btn peq" data-a="tocarId" data-id="${esc(p.musica.id)}">${ic('play')} Ouvir</button>` : (p.estado === 'feito' ? '<span class="ext">já adicionada</span>' : `<button class="btn-s peq" data-a="pedidoFeito" data-id="${esc(p._id)}">Já adicionei</button>`)}
      ${p.uid === EU._id && !p.musica ? `<button class="btn-i" data-a="pedidoApagar" data-id="${esc(p._id)}" aria-label="Apagar pedido">${ic('lixo')}</button>` : ''}</div></div>`;
  return `<div class="topo"><h1>Pedir uma música</h1></div>
  <div class="sec"><p class="nota" style="max-width:560px;margin:0 0 14px">Falta uma música na biblioteca? Pede-a aqui. Fica na lista e, assim que o MP3 for carregado, aparece sozinha como “Ouvir”.</p>
    <form class="ped-form" id="ped-form"><input class="campo" id="ped-titulo" maxlength="80" placeholder="Nome da música" value="${esc(val)}" autocomplete="off" required>
      <input class="campo" id="ped-artista" maxlength="80" placeholder="Artista (opcional)" autocomplete="off">
      <input class="campo" id="ped-nota" maxlength="140" placeholder="Álbum, versão ou link (opcional)" autocomplete="off">
      <button class="btn" type="submit">${ic('pedido')} Pedir</button></form></div>
  <div class="sec"><h2>Por adicionar <small>${pendentes.length}</small></h2>${pendentes.length ? `<div class="peds">${pendentes.map(linha).join('')}</div>` : '<div class="vazio">Não há pedidos à espera. Está tudo em dia!</div>'}</div>
  ${feitos.length ? `<div class="sec"><h2>Já adicionadas</h2><div class="peds">${feitos.slice(0, 12).map(linha).join('')}</div></div>` : ''}`;
};
ROTAS.pedidos.depois = () => {
  $('#ped-form').addEventListener('submit', async e => {
    e.preventDefault();
    const o = { titulo: $('#ped-titulo').value.trim(), artista: $('#ped-artista').value.trim(), nota: $('#ped-nota').value.trim() };
    if (!o.titulo) return;
    const ja = jaTemos(o);
    if (ja) { toast(`“${ja.t}” já está na biblioteca!`); return tocarLista([ja.id], 0, 'Pedido'); }
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    try { await DB.set('pedidos', id, { ...o, uid: EU._id, nome: EU.nome, estado: 'pendente', ts: DB.agora() }); }
    catch { return toast('Não consegui enviar o pedido. Tenta outra vez.'); }
    toast('Pedido enviado!'); rota();
  });
  pedidosSugestoes();
};
/* Sugestões enquanto se escreve: primeiro o que já temos no site, depois músicas de uma base pública (MusicBrainz), que aceita
   começos de palavras. Cada campo filtra pelas letras com que começa (nome, artista ou álbum). Não usa o Firestore. */
function pedidosSugestoes() {
  const F = { t: $('#ped-titulo'), a: $('#ped-artista'), n: $('#ped-nota') };
  const form = $('#ped-form'); if (!form || !F.t) return;
  const box = document.createElement('div'); box.id = 'ped-sug'; box.className = 'ped-sug'; box.hidden = true; form.after(box);
  const cache = new Map(); let lista = [], seq = 0, tm = null;
  const palavras = v => norm(v).replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(Boolean);
  const comeca = (txt, v) => { const q = palavras(v); if (!q.length) return true; const t = palavras(txt); return q.every((w, i) => i < q.length - 1 ? t.includes(w) : t.some(x => x.startsWith(w))); };
  const valores = () => ({ t: F.t.value.trim(), a: F.a.value.trim(), n: /^https?:/i.test(F.n.value.trim()) ? '' : F.n.value.trim() });
  const clausula = (campo, v) => { const q = palavras(v); return q.length ? `${campo}:(${q.map((w, i) => i === q.length - 1 ? w + '*' : w).join(' AND ')})` : ''; };
  async function buscar(v) {
    const q = [clausula('recording', v.t), clausula('artist', v.a), clausula('release', v.n)].filter(Boolean).join(' AND ');
    if (cache.has(q)) return cache.get(q);
    let itens = [];
    try {
      const r = await fetch('https://musicbrainz.org/ws/2/recording/?fmt=json&limit=30&query=' + encodeURIComponent(q));
      if (!r.ok) throw new Error('HTTP ' + r.status);
      itens = ((await r.json()).recordings || []).map(x => ({ t: x.title, a: (x['artist-credit'] || []).map(c => (c.name || '') + (c.joinphrase || '')).join('').trim(), als: (x.releases || []).map(rl => rl.title) }));
    } catch {
      /* se a MusicBrainz estiver ocupada, tenta o iTunes (só serve para procurar, não se descarrega nada) */
      const r = await fetch('https://itunes.apple.com/search?media=music&entity=song&limit=50&term=' + encodeURIComponent([v.t, v.a, v.n].filter(Boolean).join(' ')));
      if (!r.ok) throw new Error('HTTP ' + r.status);
      itens = ((await r.json()).results || []).map(x => ({ t: x.trackName || '', a: x.artistName || '', als: [x.collectionName || ''] }));
    }
    const vistos = new Set(), out = [];
    for (const x of itens) {
      const k = norm(x.t) + '|' + norm(x.a); if (vistos.has(k)) continue; vistos.add(k);
      if (comeca(x.t, v.t) && comeca(x.a, v.a) && (!v.n || x.als.some(al => comeca(al, v.n)))) out.push({ t: x.t, a: x.a, al: x.als[0] || '' });
    }
    cache.set(q, out); return out;
  }
  function desenhar(daCasa, deFora, carregando) {
    lista = [...daCasa.map(m => ({ casa: m.id, t: m.t, a: m.a, al: m.al || '' })), ...deFora];
    if (!lista.length && !carregando) { box.hidden = true; return; }
    box.hidden = false;
    box.innerHTML = lista.slice(0, 9).map((s, i) => `<button type="button" class="sug" data-i="${i}">${ic(s.casa ? 'visto' : 'pedido')}<span class="info"><b>${esc(s.t)}</b><small>${esc([s.a, s.al].filter(Boolean).join(' · '))}</small></span>${s.casa ? '<span class="sug-tag">já no site · ouvir</span>' : ''}</button>`).join('')
      + (carregando ? '<div class="sug-n">A procurar mais…</div>' : '');
  }
  function atualizar() {
    const v = valores(), n = ++seq;
    if (!(v.t || v.a || v.n) || (v.t + v.a + v.n).length < 2) { box.hidden = true; return; }
    const casa = MUS.filter(m => (!v.t || comeca(m.t, v.t)) && (!v.a || comeca(m.a, v.a)) && (!v.n || comeca(m.al || '', v.n))).slice(0, 3);
    desenhar(casa, [], true);
    clearTimeout(tm);
    tm = setTimeout(async () => {
      try { const fora = (await buscar(v)).filter(s => !casa.some(m => norm(m.t) === norm(s.t) && norm(m.a).includes(norm(s.a.split(/[,&]/)[0].trim())))); if (n === seq) desenhar(casa, fora.slice(0, 8), false); }
      catch { if (n === seq) desenhar(casa, [], false); }
    }, 550);
  }
  for (const k in F) F[k].addEventListener('input', atualizar);
  box.addEventListener('click', e => {
    const b = e.target.closest('.sug'); if (!b) return; const s = lista[+b.dataset.i]; if (!s) return;
    if (s.casa) { box.hidden = true; return tocarLista([s.casa], 0, 'Pedido'); }
    F.t.value = s.t; F.a.value = s.a; if (s.al && !/^https?:/i.test(F.n.value)) F.n.value = s.al;
    box.hidden = true; F.t.focus();
  });
  document.addEventListener('click', e => { if (!box.isConnected) return; if (!e.target.closest('#ped-form, #ped-sug')) box.hidden = true; });
}

/* ---------- wrapped ---------- */
let HIST = { i: 0, slides: [], t0: 0, raf: null, pausa: false, decorrido: 0 };
ROTAS.wrapped = async () => {
  await carregarPerfis();
  HIST = { i: 0, slides: montarWrapped(), raf: null, pausa: false, decorrido: 0 };
  return `<div class="historias" id="hist"><div class="h-palco" id="h-palco"><canvas id="h-liq"></canvas><div id="h-cont"></div></div></div>`;
};
ROTAS.wrapped.depois = () => { hLiquidoIniciar(); mostrarSlide(0); };
function montarWrapped() {
  const ps = PERFIS.filter(p => p.nome && (p.seg > 0 || Object.keys(p.plays || {}).length));
  const tocadas = p => Object.entries(p.plays || {}).filter(([id]) => POR_ID[id]);
  const somaV = o => Object.values(o || {}).reduce((a, b) => a + b, 0);
  const nivelMedio = pl => { let n = 0, w = 0; for (const [id, k] of pl) { w += k; n += k * (NIVEL[id] ?? 3); } return w ? n / w : 0; };
  const temaTop = pl => { const c = {}; for (const [id, k] of pl) for (const t of (TAGSET[id] || [])) c[t] = (c[t] || 0) + k; return Object.entries(c).sort((a, b) => b[1] - a[1])[0]; };
  const energiaTxt = n => n < 2.4 ? 'calmo e sentido' : n < 3.4 ? 'equilibrado' : 'animado e dançável';
  const top = topoGrupo(5);
  const meus = tocadas(EU).sort((a, b) => b[1] - a[1]);
  const meusArt = Object.entries(EU.artSeg || {}).sort((a, b) => b[1] - a[1]).filter(x => ARTISTAS[x[0]]);
  const ouvintes = [...ps].sort((a, b) => b.seg - a.seg);
  const totalSeg = ps.reduce((s, p) => s + p.seg, 0);
  const todasPl = ps.flatMap(p => tocadas(p));
  const totalPlays = todasPl.reduce((s, x) => s + x[1], 0);
  const grupoPl = {}; for (const [id, k] of todasPl) grupoPl[id] = (grupoPl[id] || 0) + k;
  const ouvidasGrupo = Object.keys(grupoPl).length;
  const quem = {}; for (const p of ps) for (const [id] of tocadas(p)) (quem[id] ||= []).push(p);
  const comum = Object.entries(quem).sort((a, b) => b[1].length - a[1].length || ((grupoPl[b[0]] || 0) - (grupoPl[a[0]] || 0)))[0];
  const artG = {}; for (const p of ps) for (const [a, s] of Object.entries(p.artSeg || {})) if (ARTISTAS[a]) artG[a] = (artG[a] || 0) + s;
  const artGrupo = Object.entries(artG).sort((a, b) => b[1] - a[1]);
  const abaixo = ps.filter(p => p.seg < EU.seg).length;
  const S = [];
  const bg = (a, b) => `linear-gradient(160deg,${a},${b})`;
  const rowsTop = lista => `<div class="h-top">${lista.map(([id, n], i) => `<div style="--i:${i}"><b class="n">${i + 1}</b><img src="${capa(POR_ID[id])}" alt=""><span class="info"><b>${esc(POR_ID[id].t)}</b><small>${esc(POR_ID[id].a)}</small></span><b class="v"><span data-contar="${n}" data-atraso="${.5 + i * .12}">0</span>×</b></div>`).join('')}</div>`;
  const barras = (itens, fmt = v => numPT(v), suf = '') => { const mx = Math.max(1, ...itens.map(x => x.v)); return `<div class="h-barras-l">${itens.map((x, i) => `<div class="hb" style="--i:${i}"><span class="hb-l">${x.l}</span><span class="hb-t"><i style="--w:${Math.max(6, x.v / mx * 100).toFixed(1)}%;--d:${.45 + i * .15}s"></i></span><b><span data-contar="${x.v}" data-atraso="${.45 + i * .15}">0</span>${suf}</b></div>`).join('')}</div>`; };
  const anel = (pct, centro, leg) => `<div class="h-anel"><svg viewBox="0 0 120 120"><circle class="f" cx="60" cy="60" r="52"/><circle class="v" cx="60" cy="60" r="52" style="--o:${(327 * (1 - Math.min(1, pct / 100))).toFixed(1)}"/></svg><div><b>${centro}</b><small>${leg}</small></div></div>`;
  const tag = t => `<div class="pq">${t}</div>`;
  const sub = t => `<p class="h-sub">${t}</p>`;

  S.push({ bg: bg('#e8833a', '#3a1608'), fx: 'eq', html: `${tag('Sintonia · ' + new Date().getFullYear())}<h2>O som do grupo</h2><div class="num" data-contar="${minutos(totalSeg)}">0</div><h2 style="font-size:26px">minutos de música</h2>${sub(`${ps.length} ${ps.length === 1 ? 'pessoa' : 'pessoas'}, ${numPT(totalPlays)} reproduções. Vamos a isto.`)}` });
  if (!meus.length && !top.length) { S.push({ bg: bg('#3a2d23', '#120d0a'), html: `<h2>Ainda há pouca música ouvida…</h2>${sub('Ouçam umas quantas músicas e voltem cá. O Wrapped vai-se enchendo sozinho.')}<a class="btn" href="#/inicio">Ir ouvir</a>` }); return S; }

  /* --- tu --- */
  const horas = EU.seg / 3600;
  S.push({ bg: bg('#5e9c8f', '#0f2421'), fx: 'ondas', html: `${tag('Tu')}<h2>Ouviste</h2><div class="num" data-contar="${minutos(EU.seg)}">0</div><h2 style="font-size:28px">minutos de música</h2>${sub(horas >= 1 ? `São ${horas.toFixed(1).replace('.', ',')} horas, mais ou menos ${numPT(Math.max(1, Math.round(minutos(EU.seg) / 45)))} álbuns inteiros.` : 'É só o começo.')}${ps.length > 1 ? sub(abaixo ? `Mais do que ${Math.round(abaixo / Math.max(1, ps.length - 1) * 100)}% do grupo.` : 'Ainda há quem ouça mais do que tu. Bora recuperar!') : ''}` });
  S.push({ bg: bg('#6a8fb8', '#0d1a2b'), html: `${tag('Tu')}<h2>A tua coleção</h2><div class="h-duo"><div><div class="num m" data-contar="${meus.length}">0</div><small>músicas diferentes</small></div><div><div class="num m" data-contar="${somaV(EU.plays)}" data-atraso=".5">0</div><small>reproduções</small></div></div>${anel(MUS.length ? meus.length / MUS.length * 100 : 0, Math.round(meus.length / Math.max(1, MUS.length) * 100) + '%', `das ${MUS.length} músicas do site`)}` , dur: 7000 });
  if (meus[0]) { const m = POR_ID[meus[0][0]]; S.push({ bg: bg('#9a74b8', '#1d1026'), capa: m, fx: 'vinil', html: `${tag('A tua música do ano')}<div class="h-vinil"><img src="${capa(m)}" alt=""><i></i></div><h2>${esc(m.t)}</h2>${sub(`${esc(m.a)} · ouviste-a <b data-contar="${meus[0][1]}">0</b> vezes`)}<button class="btn" data-a="tocarId" data-id="${m.id}">${ic('play')} Tocar</button>`, dur: 7500 }); }
  if (meus.length > 1) S.push({ bg: bg('#8a6a4f', '#1c130c'), html: `${tag('O teu top 5')}${rowsTop(meus.slice(0, 5))}`, dur: 8000 });
  if (meusArt[0]) S.push({ bg: bg('#c9563c', '#2a0d07'), fx: 'pulsos', html: `${tag('O teu artista')}<div class="h-art"><img src="${capaArtista(meusArt[0][0])}" alt=""></div><h2>${esc(meusArt[0][0])}</h2>${sub(`${numPT(minutos(meusArt[0][1]))} minutos juntos.`)}${meusArt.length > 2 ? barras(meusArt.slice(1, 4).map(x => ({ l: esc(x[0]), v: minutos(x[1]) })), undefined, ' min') : ''}`, dur: 7500 });
  const meuTema = temaTop(meus), meuNivel = nivelMedio(meus);
  if (meuTema || meuNivel) S.push({ bg: bg('#d06a8a', '#2b0c18'), html: `${tag('O teu som')}${meuTema ? `<h2>${esc(TAG_NOME[meuTema[0]] || meuTema[0])}</h2>${sub('é o tema que mais ouviste nas letras.')}` : ''}${meuNivel ? `<div class="h-medidor"><i style="--w:${((meuNivel - 1) / 4 * 100).toFixed(0)}%"></i><span>calmo</span><span>dançável</span></div>${sub(`A tua música é ${energiaTxt(meuNivel)}.`)}` : ''}`, dur: 7000 });
  const jg = p => ({ q: p.quiz?.melhor || 0, b: p.bingo || { v: 0, j: 0 }, g: p.trunfo || { v: 0, j: 0 } });
  const eJ = jg(EU);
  S.push({ bg: bg('#7a8f4a', '#151c08'), html: `${tag('Tu')}<h2>Gostos e jogos</h2><div class="h-grelha"><div><b data-contar="${EU.likes.length}">0</b><small>gostos</small></div><div><b data-contar="${EU.playlists.length}" data-atraso=".5">0</b><small>playlists</small></div><div><b data-contar="${eJ.q}" data-atraso=".6">0</b><small>recorde no quiz</small></div><div><b><span data-contar="${eJ.b.v}" data-atraso=".7">0</span>/${eJ.b.j}</b><small>vitórias no bingo</small></div><div><b><span data-contar="${eJ.g.v}" data-atraso=".8">0</span>/${eJ.g.j}</b><small>vitórias na guerra</small></div></div>`, dur: 7000 });

  /* --- grupo --- */
  S.push({ bg: bg('#2f2a4a', '#0a0814'), fx: 'brilhos', html: `${tag('Agora')}<h2 style="font-size:54px">E o grupo todo?</h2>`, dur: 3200 });
  S.push({ bg: bg('#d4a24c', '#2b1c06'), html: `${tag('O grupo')}<h2>Juntos ouviram</h2><div class="h-duo"><div><div class="num m" data-contar="${minutos(totalSeg)}">0</div><small>minutos</small></div><div><div class="num m" data-contar="${totalPlays}" data-atraso=".4">0</div><small>reproduções</small></div></div>${anel(MUS.length ? ouvidasGrupo / MUS.length * 100 : 0, `${ouvidasGrupo}/${MUS.length}`, 'músicas já ouvidas')}`, dur: 7000 });
  if (top.length) S.push({ bg: bg('#c98a3a', '#2a1704'), html: `${tag('O top 5 do grupo')}${rowsTop(top)}`, dur: 8000 });
  if (artGrupo[0]) S.push({ bg: bg('#b0523a', '#260c06'), fx: 'pulsos', html: `${tag('O artista do grupo')}<div class="h-art"><img src="${capaArtista(artGrupo[0][0])}" alt=""></div><h2>${esc(artGrupo[0][0])}</h2>${artGrupo.length > 2 ? barras(artGrupo.slice(0, 4).map(x => ({ l: esc(x[0]), v: minutos(x[1]) })), undefined, ' min') : sub(`${numPT(minutos(artGrupo[0][1]))} minutos.`)}`, dur: 7500 });
  if (ouvintes.length > 1) {
    S.push({ bg: bg('#6b8fc2', '#0e1626'), fx: 'ondas', html: `${tag('Quem não larga os auscultadores')}<div style="align-self:center">${avatar(ouvintes[0], 'g')}</div><h2>${esc(ouvintes[0].nome)}</h2>${barras(ouvintes.slice(0, 5).map(p => ({ l: esc(p.nome), v: minutos(p.seg) })), undefined, ' min')}`, dur: 7500 });
    const num1 = ps.map(p => [p, tocadas(p).sort((a, b) => b[1] - a[1])[0]]).filter(x => x[1]);
    if (num1.length > 1) S.push({ bg: bg('#8a6aa8', '#170f22'), html: `${tag('A música de cada um')}<div class="h-top">${num1.map(([p, [id, n]], i) => `<div style="--i:${i}">${avatar(p, 'p')}<span class="info"><b>${esc(p.nome)}</b><small>${esc(POR_ID[id].t)} · ${esc(POR_ID[id].a)}</small></span><img src="${capa(POR_ID[id])}" alt=""></div>`).join('')}</div>`, dur: 7500 });
    const outros = ps.filter(p => p._id !== EU._id).map(p => ({ p, s: sintoniaCom(p) }));
    if (outros.length) S.push({ bg: bg('#c26b8f', '#2a0f1b'), fx: 'coracoes', html: `${tag('Sintonia')}<h2>Quanto se parecem os vossos gostos</h2><div class="h-aneis">${outros.slice(0, 3).map(({ p, s }) => `<div>${anel(s.pct, s.pct + '%', esc(p.nome))}</div>`).join('')}</div>${sub(`${outros[0].s.com.length} músicas em comum com ${esc(outros[0].p.nome)}.`)}`, dur: 7500 });
  }
  if (comum && comum[1].length > 1) { const m = POR_ID[comum[0]]; S.push({ bg: bg('#c26b8f', '#2a0f1b'), capa: m, fx: 'vinil', html: `${tag('A música que vos une')}<div class="h-vinil"><img src="${capa(m)}" alt=""><i></i></div><h2>${esc(m.t)}</h2>${sub(`Ouvida por ${comum[1].map(p => esc(p.nome)).join(', ')}.`)}`, dur: 7000 }); }
  const gPl = Object.entries(grupoPl), gNivel = nivelMedio(gPl), gTema = temaTop(gPl);
  if (gNivel) S.push({ bg: bg('#4f9a8f', '#0b211e'), html: `${tag('O ambiente do grupo')}${gTema ? `<h2>${esc(TAG_NOME[gTema[0]] || gTema[0])}</h2>${sub('é o tema que mais passa nas vossas letras.')}` : ''}<div class="h-medidor"><i style="--w:${((gNivel - 1) / 4 * 100).toFixed(0)}%"></i><span>calmo</span><span>dançável</span></div>${sub(`O som do grupo é ${energiaTxt(gNivel)}.`)}`, dur: 7000 });
  /* campeões */
  const camp = [], maxPor = (f, tit, fmt) => { const l = ps.map(p => [p, f(p)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]); if (l.length && (l.length === 1 || l[0][1] > l[1][1])) camp.push({ p: l[0][0], tit, txt: fmt(l[0][1]) }); };
  maxPor(p => p.quiz?.melhor || 0, 'Rei do quiz', v => `${numPT(v)} pontos`);
  maxPor(p => (p.bingo?.v || 0) + (p.trunfo?.v || 0), 'Campeão dos jogos', v => `${v} ${v === 1 ? 'vitória' : 'vitórias'}`);
  maxPor(p => tocadas(p).length, 'O explorador', v => `${v} músicas diferentes`);
  maxPor(p => p.likes?.length || 0, 'O coração generoso', v => `${v} gostos`);
  if (ps.length > 1 && camp.length) S.push({ bg: bg('#8fae6b', '#141f0c'), fx: 'confete', html: `${tag('Os prémios')}<div class="h-premios">${camp.map((c, i) => `<div style="--i:${i}">${avatar(c.p, 'p')}<span class="info"><small>${c.tit}</small><b>${esc(c.p.nome)}</b><small>${c.txt}</small></span></div>`).join('')}</div><button class="btn-s" data-a="quizLivre">Tentar bater o quiz</button>`, dur: 8000 });
  const ids = top.map(x => x[0]);
  S.push({ bg: bg('#e8833a', '#120d0a'), fx: 'confete', html: `${tag('Fim')}<h2>Obrigado por ouvires connosco.</h2>${ids.length ? `<button class="btn" data-a="mixGrupo">${ic('play')} Tocar o mix do grupo</button>` : ''}<a class="btn-s" href="#/inicio">Voltar ao início</a>`, dur: 12000 });
  return S;
}
const DUR_SLIDE = 6500;
const HFX = {
  eq: () => `<div class="fx-eq">${Array.from({ length: 22 }, (_, i) => `<i style="--d:${(i * .37 % 1.1).toFixed(2)}s;--h:${30 + (i * 53 % 60)}%"></i>`).join('')}</div>`,
  ondas: () => `<div class="fx-ondas"><i></i><i></i><i></i></div>`,
  pulsos: () => `<div class="fx-pulsos"><i></i><i></i><i></i></div>`,
  brilhos: () => `<div class="fx-brilhos">${Array.from({ length: 26 }, (_, i) => `<i style="--x:${(i * 37 % 100)}%;--y:${(i * 61 % 100)}%;--d:${(i * .23 % 2.4).toFixed(2)}s;--s:${4 + (i % 4) * 3}px"></i>`).join('')}</div>`,
  coracoes: () => `<div class="fx-sobe">${Array.from({ length: 14 }, (_, i) => `<i style="--x:${(i * 43 % 100)}%;--d:${(i * .5 % 5).toFixed(2)}s;--t:${5 + i % 4}s"></i>`).join('')}</div>`,
  confete: () => `<div class="fx-confete">${Array.from({ length: 40 }, (_, i) => `<i style="--x:${(i * 29 % 100)}%;--d:${(i * .13 % 2.6).toFixed(2)}s;--c:${['#f7c27a', '#e8665a', '#f2e8da', '#8fd19e', '#9a74b8'][i % 5]};--r:${(i * 47) % 360}deg"></i>`).join('')}</div>`,
  vinil: () => '',
};
/* Fundo líquido desfocado (o mesmo dos ecrãs normais) a mexer por trás de cada slide: as cores passam devagar de um slide para o seguinte */
function hLiquidoIniciar() {
  const cv = $('#h-liq'); if (!cv) return;
  const S = HIST.lq = lqNovo(cv); let ult = performance.now();
  const f = t => {
    if (ROTA.nome !== 'wrapped' || HIST.lq !== S) return;
    const dd = Math.min(.05, (t - ult) / 1000); ult = t;
    lqPintar(S, dd, .3 + .15 * Math.sin(t / 1900), .35, ((t / 1000) % 1.3) < dd);
    if (!REDUZ.matches && !document.hidden) HIST.liqRAF = requestAnimationFrame(f); else HIST.liqRAF = null;
  };
  HIST.liqRAF = requestAnimationFrame(f);
  document.addEventListener('visibilitychange', () => { if (HIST.lq === S && !HIST.liqRAF && !document.hidden && ROTA.nome === 'wrapped') { ult = performance.now(); HIST.liqRAF = requestAnimationFrame(f); } });
}
function hPaleta(s) {
  const hex = (s.bg.match(/#[0-9a-f]{6}/gi) || ['#e8833a', '#3a1608']).map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
  const [A, B] = hex, C = A.map(v => Math.min(255, v + 60));
  return [{ c: A, p: .45 }, { c: B.map(v => v * 1.4), p: .35 }, { c: C, p: .2 }];
}
function mostrarSlide(i) {
  const palco = $('#h-cont'); if (!palco) return;
  HIST.i = Math.max(0, Math.min(i, HIST.slides.length - 1)); HIST.decorrido = 0; HIST.t0 = performance.now();
  const s = HIST.slides[HIST.i], dur = s.dur || DUR_SLIDE;
  palco.innerHTML = `${s.fx && HFX[s.fx] ? HFX[s.fx]() : ''}
    <div class="h-barras">${HIST.slides.map((_, k) => `<i><b style="width:${k < HIST.i ? 100 : 0}%"></b></i>`).join('')}</div>
    <a class="btn-i h-fechar" href="#/jogos" aria-label="Fechar">${ic('fechar')}</a>
    <div class="h-toque e" data-a="hAnt"></div><div class="h-toque d" data-a="hSeg"></div>
    <div class="h-slide">${s.html}</div>`;
  [...palco.querySelector('.h-slide').children].forEach((c, k) => { c.style.animationDelay = (k * .14).toFixed(2) + 's'; });
  palco.querySelectorAll('[data-contar]').forEach(n => {
    const alvo = +n.dataset.contar, atraso = (+n.dataset.atraso || .25) * 1000, t0 = performance.now() + atraso;
    const f = () => { const p = Math.max(0, Math.min(1, (performance.now() - t0) / 1500)); n.textContent = numPT(Math.round(alvo * (1 - Math.pow(1 - p, 3)))); if (p < 1 && n.isConnected) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  });
  if (HIST.lq) { HIST.lq.alvo = hPaleta(s); if (s.capa) paletaDe(s.capa).then(pal => { if (pal && HIST.slides[HIST.i] === s && HIST.lq) HIST.lq.alvo = pal; }); }
  cancelAnimationFrame(HIST.raf);
  const passo = () => {
    if (ROTA.nome !== 'wrapped') return;
    const p = Math.min(1, (performance.now() - HIST.t0) / dur);
    const b = $$('.h-barras b')[HIST.i]; if (b) b.style.width = p * 100 + '%';
    if (p >= 1) { if (HIST.i < HIST.slides.length - 1) return mostrarSlide(HIST.i + 1); return; }
    HIST.raf = requestAnimationFrame(passo);
  };
  HIST.raf = requestAnimationFrame(passo);
}
function pararHistorias() { cancelAnimationFrame(HIST.raf); cancelAnimationFrame(HIST.liqRAF); HIST.lq = null; }

/* ---------- perfil ---------- */
ROTAS.perfil = async uid => {
  await carregarPerfis();
  const p = perfilDe(uid); if (!p) return `<div class="vazio">Pessoa não encontrada.</div>`;
  const eu = p._id === EU._id;
  const top = Object.entries(p.plays || {}).filter(([id]) => POR_ID[id]).sort((a, b) => b[1] - a[1]).slice(0, 10);
  const pls = PLAYLISTS.filter(x => x.dono === p._id);
  const agora = p.agora && p.agora.tocando && DB.agora() - p.agora.ts < 4 * 60000 ? POR_ID[p.agora.id] : null;
  const artTop = Object.entries(p.artSeg || {}).sort((a, b) => b[1] - a[1]).slice(0, 8).map(x => x[0]).filter(a => ARTISTAS[a]);
  return `<div class="perfil-cab">${avatar(p, 'g')}<div><div class="tipo" style="font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:var(--txt2);font-weight:700">Perfil</div><h1>${esc(p.nome)}</h1>
    ${agora ? `<p style="margin:0;color:var(--ac2)">🎧 A ouvir ${esc(agora.t)} — ${esc(agora.a)}</p>` : ''}</div></div>
  <div class="acoes">${eu ? `<button class="btn-s peq" data-a="editarPerfil">${ic('lapis')} Editar</button><button class="btn-s peq" data-a="mudarPessoa">${ic('sair')} Mudar de pessoa</button>` : (agora ? `<button class="btn peq" data-a="ouvirCom" data-u="${esc(p._id)}">${ic('play')} Ouvir também</button>` : '')}
    ${p.likes.length ? `<button class="btn-s peq" data-a="tocarGostosDe" data-u="${esc(p._id)}">${ic('corf')} Tocar os gostos${eu ? '' : ' de ' + esc(p.nome)}</button>` : ''}</div>
  <div class="sec"><div class="stats">
    <div class="stat"><b>${numPT(minutos(p.seg))}</b><small>minutos ouvidos</small></div>
    <div class="stat"><b>${Object.keys(p.plays || {}).length}</b><small>músicas diferentes</small></div>
    <div class="stat"><b>${p.likes.length}</b><small>gostos</small></div>
    <div class="stat"><b>${numPT(p.quiz?.melhor || 0)}</b><small>recorde no quiz</small></div></div></div>
  ${top.length ? `<div class="sec"><h2>Mais ouvidas</h2>${listaMusicas(top.map(x => x[0]), `Mais ouvidas por ${p.nome}`, { num: true, extras: top.map(x => `${x[1]}×`) })}</div>` : ''}
  ${artTop.length ? `<div class="sec"><h2>Artistas favoritos</h2>${carrossel(artTop.map(cartaoArtista).join(''))}</div>` : ''}
  ${pls.length ? `<div class="sec"><h2>Playlists</h2>${carrossel(pls.map(cartaoPlaylist).join(''))}</div>` : ''}
  ${eu ? `<div class="sec"><p class="nota">${DB.modo === 'nuvem' ? 'Os teus dados estão ligados.' : 'Sem ligação à base de dados partilhada: o que fazes fica guardado só neste aparelho.'}</p></div>` : ''}`;
};

/* ---------- entrada (escolher quem és) ---------- */
let ENT = { emoji: EMOJIS[0], capaId: '', cor: CORES_AV[0] };
async function mostrarEntrada(editar) {
  const el = $('#entrada'); el.classList.remove('oculto');
  if (!editar) await carregarPerfis();
  if (editar) ENT = { emoji: EU.emoji, capaId: EU.capaId || '', cor: EU.cor };
  const outros = editar ? [] : PERFIS.filter(p => p.nome);
  el.innerHTML = `<div class="ent"><div class="marca" style="padding:0"><i></i>Sintonia</div>
    <h1>${editar ? 'Editar perfil' : 'Quem está a ouvir?'}</h1>
    ${editar ? '' : `<p>A vossa música, num sítio só. Escolhe o teu perfil ou cria um novo.</p>`}
    ${outros.length ? `<div class="ent-lista">${outros.map(p => `<button class="ent-p" data-a="souEu" data-u="${esc(p._id)}">${avatar(p)}${esc(p.nome)}</button>`).join('')}</div><p style="margin-top:8px">Ou cria um novo:</p>` : ''}
    <input class="campo" id="ent-nome" maxlength="24" placeholder="O teu nome" value="${editar ? esc(EU.nome) : ''}">
    <p style="margin:10px 0 6px">A tua foto é uma capa de música. Escolhe a que quiseres:</p>
    <div class="capas-av">${(() => { const v = new Set(); return MUS.filter(m => { const k = m.ch || m.c || m.id; if (v.has(k)) return false; v.add(k); return true; }); })().map(m => `<button data-a="entCapa" data-i="${esc(m.id)}" class="${ENT.capaId === m.id ? 'on' : ''}" title="${esc(m.t)}"><img src="${esc(capa(m))}" alt="" loading="lazy"></button>`).join('')}</div>
    <div class="cores">${CORES_AV.map(c => `<button data-a="entCor" data-c="${c}" class="${ENT.cor === c ? 'on' : ''}" style="background:${c}" aria-label="Cor"></button>`).join('')}</div>
    <div class="linha-form">${editar ? '<button class="btn-s" data-a="entCancelar">Cancelar</button>' : ''}<button class="btn" data-a="${editar ? 'entGuardar' : 'entCriar'}">${editar ? 'Guardar' : 'Entrar'}</button></div>
    <span class="estado ${DB.modo}"><i></i>${DB.modo === 'nuvem' ? 'Ligado à base de dados partilhada' : 'Sem ligação: os dados ficam só neste aparelho'}</span></div>`;
}
async function entrarComo(p) {
  EU = normPerfil(p);
  EU.emoji ||= EMOJIS[0]; EU.cor ||= CORES_AV[0];
  ls.set('sintonia_uid', EU._id);
  $('#entrada').classList.add('oculto');
  guardarEu(true);
  await rota();
}

/* =========================================================================
   AÇÕES (cliques)
   ========================================================================= */
const A = {
  flowCard: el => {
    if (FLOW.moveu || Date.now() - FLOW.ult < 350) return;
    const i = +el.dataset.i;
    if (i < 0 || i === FLOW.i) tocarLista(FLOW.ids, FLOW.i, FLOW.fonte); else flowIr(i);
  },
  flowMov: el => flowIr(FLOW.i + +el.dataset.d),
  tocar: el => { const L = LISTAS[el.dataset.l]; if (L) tocarLista(L.ids, +el.dataset.i || 0, L.fonte); },
  tocarId: el => tocarLista([el.dataset.id, ...radio(POR_ID[el.dataset.id], 8)], 0, 'Rádio · ' + (POR_ID[el.dataset.id]?.t || '')),
  tocarAleatorio: el => { const L = LISTAS[el.dataset.l]; if (!L) return; PL.aleatorio = true; tocarLista(L.ids, Math.floor(Math.random() * L.ids.length), L.fonte); },
  menu: el => menuMusica(el.dataset.id, { pl: el.dataset.pl }),
  play: () => alternarPlay(), seg: () => seguinte(), ant: () => anterior(),
  aleatorio: () => { PL.aleatorio = !PL.aleatorio; if (PL.aleatorio && PL.fila.length && podeControlar()) { const cur = PL.fila[PL.idx]; PL.fila = [cur, ...baralhar(PL.fila.slice(PL.idx + 1))]; PL.idx = 0; salaPublicar(); } toast(PL.aleatorio ? 'Aleatório ligado.' : 'Aleatório desligado.'); desenharBarra(); desenharNP(); },
  repetir: () => { PL.repetir = { nao: 'todas', todas: 'uma', uma: 'nao' }[PL.repetir]; toast({ nao: 'Sem repetir.', todas: 'A repetir a fila.', uma: 'A repetir esta música.' }[PL.repetir]); desenharBarra(); desenharNP(); },
  gosto: el => alternarGosto(el.dataset.id), abrirNP: el => abrirNP(el.dataset.tab), np: el => abrirNP(el.dataset.tab), fecharNP: () => history.back(),
  npTab: el => { NP.tab = el.dataset.tab; desenharNP(); },
  vizModo: el => { vizModo = el.dataset.m; ls.set('sintonia_viz', vizModo); NP.tab = 'visual'; desenharNP(); },
  letraIr: el => { const l = LETRA.linhas[+el.dataset.i]; if (l && l.t != null) procurar(l.t); },
  saltar: el => { if (!podeControlar()) return; PL.idx = +el.dataset.i; carregar(atual(), 0, true); salaPublicar(); },
  tirarFila: el => { if (!podeControlar()) return; PL.fila.splice(+el.dataset.i, 1); salaPublicar(); desenharNP(); },
  aSeguir: el => { tocarASeguir(el.dataset.id); fecharFolha(); }, aFila: el => { adicionarFila(el.dataset.id); fecharFolha(); },
  pedir: el => pedirNaSala(el.dataset.id), paraPlaylist: el => escolherPlaylist(el.dataset.id),
  radioDe: el => { fecharFolha(); A.tocarId(el); },
  radioArtista: el => { const a = el.dataset.ar; const ids = baralhar(ARTISTAS[a] || []); tocarLista([...ids, ...radio(POR_ID[ids[0]], 10)], 0, 'Rádio · ' + a); },
  ir: el => { fecharFolha(); if ($('#np').classList.contains('aberto')) fecharNP(); location.hash = el.dataset.h; },
  novaPlaylist: el => formNovaPlaylist(el.dataset.id), criarPlaylist: el => criarPlaylist(el.dataset.id),
  addPlaylist: el => addPlaylist(el.dataset.pl, el.dataset.id), tirarPlaylist: el => tirarPlaylist(el.dataset.pl, el.dataset.id),
  apagarPlaylist: el => { if (!confirm('Apagar esta playlist? Não dá para desfazer.')) return; EU.playlists = EU.playlists.filter(x => x.id !== el.dataset.pl); guardarEu(true); montarPlaylists(); desenharLado(); toast('Playlist apagada.'); location.hash = '#/biblioteca'; },
  filtro: el => { PESQ.f = el.dataset.f; $$('.chip').forEach(c => c.classList.toggle('on', c === el)); desenharRes(); },
  bibTab: el => { BIB_TAB = el.dataset.t; rota(); },
  mixGrupo: () => tocarLista(mixGrupo(), 0, 'Mix do grupo'),
  aleatorioTudo: () => { PL.aleatorio = true; tocarLista(MUS.map(m => m.id), Math.floor(Math.random() * MUS.length), 'Tudo em aleatório'); },
  ouvirCom: el => { const p = perfilDe(el.dataset.u); if (!p?.agora) return; if (p.agora.sala) { location.hash = '#/sala/' + p.agora.sala; return; } tocarLista([p.agora.id, ...radio(POR_ID[p.agora.id], 8)], 0, `Com ${p.nome}`); },
  tocarGostosDe: el => { const p = perfilDe(el.dataset.u); if (p) tocarLista(p.likes, 0, `Gostos de ${p.nome}`); },
  humor: el => { HUM.k = el.dataset.k; humorRender(); },
  humorSalta: el => {
    const key = hSk(el.dataset.k, el.dataset.id);
    if (HSALTA.has(key)) HSALTA.delete(key); else HSALTA.add(key);
    ls.set('sintonia_hum_salta', [...HSALTA]); humorRender();
  },
  humorTocar: el => {
    const r = humorHtml(); if (!r.bons.length) return toast('Todas as músicas desta playlist estão silenciadas.');
    const alea = !!el?.dataset?.alea; PL.aleatorio = alea;
    tocarLista(r.bons, alea ? Math.floor(Math.random() * r.bons.length) : 0, r.nome);
  },
  criarSala: () => criarSala(), criarSalaRapida: () => { fecharNP(); location.hash = '#/amigos'; setTimeout(() => $('#nova-sala')?.focus(), 300); },
  entrarCodigo: () => { const c = $('#cod-sala').value.trim().toUpperCase(); if (c.length < 4) return toast('O código tem 4 letras.'); location.hash = '#/sala/' + c; },
  sairSala: () => sairSala(), partilharSala: () => partilharSala(),
  salaTab: el => { SALA.tab = el.dataset.t; desenharSala(true); },
  reagir: el => reagir(el.dataset.e),
  pedirMusica: () => { location.hash = '#/pesquisa'; toast(SALA.anf ? 'Escolhe uma música: vai para a fila da sala.' : 'Escolhe uma música para pedir à sala.'); },
  pessoaSala: el => { const g = SALA.gente.find(x => x._id === el.dataset.u); if (!g) return; abrirFolha(`<div class="f-cab">${avatar(g)}<div class="info"><b>${esc(g.nome)}</b><small>Na sala</small></div></div>${SALA.anf && g._id !== EU._id ? `<button class="f-op" data-a="passar" data-u="${esc(g._id)}">👑 Passar o controlo da música</button>` : ''}<button class="f-op" data-a="ir" data-h="#/perfil/${encodeURIComponent(g._id)}">${ic('estrela')}Ver perfil</button>`); },
  passar: el => passarControlo(el.dataset.u),
  desbloquear: () => { SALA.bloqueado = false; $('#desbloq')?.remove(); const d = SALA.doc; if (d?.tocando) { try { audio.currentTime = Math.max(0, (DB.agora() - d.inicio) / 1000); } catch { /* */ } } tocarAudio(); },
  pedirDaPesquisa: () => { PED_PREF = PESQ.q.trim(); location.hash = '#/pedidos'; },
  pedidoFeito: async el => { const p = await DB.get('pedidos', el.dataset.id).catch(() => null); if (!p) return; await DB.set('pedidos', el.dataset.id, { ...p, estado: 'feito' }).catch(() => toast('Não consegui guardar.')); rota(); },
  pedidoApagar: async el => { const p = await DB.get('pedidos', el.dataset.id).catch(() => null); if (!p || p.uid !== EU._id) return; await DB.set('pedidos', el.dataset.id, { ...p, estado: 'apagado' }).catch(() => toast('Não consegui apagar.')); toast('Pedido apagado.'); rota(); },
  quizDia: () => quizComecar('dia'), quizLivre: () => quizComecar('livre'), quizGostos: () => quizComecar('gostos'),
  quizResp: el => quizResponder(el.dataset.id),
  trJa: () => trJa(), bgJa: () => bgJa(), trPc: () => trPc(), trCriar: () => trCriar(), trEntrar: () => trEntrar($('#tr-cod')?.value), trEsc: el => trEscolher(el.dataset.id), trPartilhar: () => trPartilhar(),
  trCont: () => { if (!TR.ativo || TR.estado?.fase !== 'revela') return; clearTimeout(TR.verT); clearTimeout(TR.varT); TR.vistas++; trDesenhar(); },
  trSair: () => { if (TR.ativo) trParar(); if (location.hash.startsWith('#/trunfo')) location.hash = '#/jogos'; },
  bgPc: () => bgPc(), bgCriar: () => bgCriar(), bgEntrar: () => bgEntrar($('#bg-cod')?.value), bgPartilhar: () => bgPartilhar(), bgTocar: el => bgTocar(+el.dataset.j),
  bgSair: () => { if (BG.ativo) bgParar(); if (location.hash.startsWith('#/bingo')) location.hash = '#/jogos'; },
  hSeg: () => { if (HIST.i < HIST.slides.length - 1) mostrarSlide(HIST.i + 1); }, hAnt: () => mostrarSlide(HIST.i - 1),
  sinc: () => abrirSinc(), sincFechar: () => { fecharSinc(); }, sincComecar: () => sincComecar(), sincComecar2: () => { const t = SINC.linhas.join('\n'); abrirSinc(t); sincComecar(); },
  sincMarcar: () => sincMarcar(), sincDesfazer: () => { if (SINC.i > 0) { SINC.i--; audio.currentTime = Math.max(0, (SINC.tempos[SINC.i - 1] ?? 0)); } desenharSinc(); },
  sincGuardar: () => guardarLetra(SINC.linhas.map((l, i) => tagLrc(SINC.tempos[i]) + l).join('\n')),
  sincSoTexto: () => { const t = $('#sinc-txt').value.trim(); if (!t) return toast('Cola primeiro a letra.'); guardarLetra(t); },
  souEu: el => { const p = PERFIS.find(x => x._id === el.dataset.u); if (p) entrarComo(p); },
  entCapa: el => { ENT.capaId = el.dataset.i; $$('.capas-av button').forEach(b => b.classList.toggle('on', b === el)); },
  entCor: el => { ENT.cor = el.dataset.c; $$('.cores button').forEach(b => b.classList.toggle('on', b === el)); },
  entCriar: () => { const nome = $('#ent-nome').value.trim(); if (!nome) return toast('Escreve o teu nome.'); entrarComo({ _id: slug(nome).slice(0, 20) + '-' + Math.random().toString(36).slice(2, 6), nome, emoji: ENT.emoji, capaId: ENT.capaId, cor: ENT.cor, criado: DB.agora() }); },
  entGuardar: () => { const nome = $('#ent-nome').value.trim(); if (!nome) return toast('Escreve o teu nome.'); Object.assign(EU, { nome, emoji: ENT.emoji, capaId: ENT.capaId, cor: ENT.cor }); guardarEu(true); $('#entrada').classList.add('oculto'); rota(); },
  entCancelar: () => $('#entrada').classList.add('oculto'),
  editarPerfil: () => mostrarEntrada(true),
  mudarPessoa: async () => { if (SALA.code) await sairSala(true); audio.pause(); ls.set('sintonia_uid', null); EU = null; mostrarEntrada(); },
};
/* ação do Início: mostrar ou esconder a letra */
A.agLetra = () => { AG_LETRA = !AG_LETRA; ls.set('sintonia_ag_letra', AG_LETRA); const w = $('.agora'), m = atual(); if (w && m) w.outerHTML = agoraHtml(m); };
/* ações da aba Amigos */
Object.assign(A, {
  plMenu: el => menuPlaylistAmiga(el.dataset.pid),
  plTocar: el => { fecharFolha(); const { p, ids } = idsDeP(el.dataset.pid); if (ids.length) tocarLista(ids, 0, p.nome); },
  plAlea: el => { fecharFolha(); const { p, ids } = idsDeP(el.dataset.pid); if (ids.length) { PL.aleatorio = true; tocarLista(ids, Math.floor(Math.random() * ids.length), p.nome); } },
  plASeguir: el => { fecharFolha(); juntarNaFila(idsDeP(el.dataset.pid).ids, true); },
  plFila: el => { fecharFolha(); juntarNaFila(idsDeP(el.dataset.pid).ids, false); },
  plCopiar: el => { fecharFolha(); copiarPlaylist(el.dataset.pid); },
  plGostos: el => {
    fecharFolha(); const novos = idsDeP(el.dataset.pid).ids.filter(id => !gostei(id));
    if (!novos.length) return toast('Já gostas de todas.');
    EU.likes = [...novos, ...EU.likes]; guardarEu(); atualizarCoracoes(); toast(`${pl(novos.length)} nas músicas de que gostas.`);
  },
  plJuntar: el => {
    const pid = el.dataset.pid;
    abrirFolha(`<div class="f-corpo"><h3>Juntar a…</h3></div>${EU.playlists.length ? EU.playlists.map(l => `<button class="f-op" data-a="plJuntarEm" data-pid="${esc(pid)}" data-pl="${esc(l.id)}">${ic('bib')}<span class="info"><b>${esc(l.nome)}</b><small>${pl(l.musicas.length)}</small></span></button>`).join('') : '<div class="vazio">Ainda não tens playlists. Usa “Guardar uma cópia”.</div>'}`);
  },
  plJuntarEm: el => {
    fecharFolha(); const l = EU.playlists.find(x => x.id === el.dataset.pl); if (!l) return;
    const novos = idsDeP(el.dataset.pid).ids.filter(id => !l.musicas.includes(id));
    if (!novos.length) return toast('Essas músicas já estão lá.');
    l.musicas.push(...novos); l.ts = DB.agora(); guardarEu(true); montarPlaylists(); toast(`${pl(novos.length)} juntadas a “${l.nome}”.`);
  },
  plNovidades: el => {
    fecharFolha(); const meus = todasDe(EU), ids = idsDeP(el.dataset.pid).ids.filter(id => !meus.has(id));
    if (!ids.length) return toast('Já tens todas estas músicas nos teus gostos e playlists.');
    tocarLista(baralhar(ids), 0, 'Novidades');
  },
  amigoMistura: el => {
    const pf = perfilDe(el.dataset.u); if (!pf) return; const { com, delas } = sintoniaCom(pf), meus = [...todasDe(EU)].filter(x => !com.includes(x));
    const ids = [...baralhar(com), ...baralhar([...delas, ...meus])].slice(0, 40);
    if (!ids.length) return toast('Ainda não há músicas para misturar.');
    tocarLista(ids, 0, `Mistura com ${pf.nome}`);
  },
  amigoNovidades: el => { const pf = perfilDe(el.dataset.u); if (pf) tocarLista(baralhar(sintoniaCom(pf).delas), 0, `Novidades de ${pf.nome}`); },
  amigoComum: el => { const pf = perfilDe(el.dataset.u); if (pf) tocarLista(baralhar(sintoniaCom(pf).com), 0, `Em comum com ${pf.nome}`); },
});

/* =========================================================================
   PAINEL LATERAL "A OUVIR" — o que as outras pessoas estão a ouvir, quase em tempo real
   Cada pessoa grava no seu perfil `agora` {id, ts, tocando, pos, sala} (ao tocar, pausar, mudar de música, saltar no tempo e de 90 em 90 s a tocar).
   Aqui só se lê o perfil dos outros ENQUANTO o painel está aberto e o separador visível: de 4 em 4 s se alguém está a ouvir, de 8 em 8 s se não
   (1 leitura cada). A barra de progresso anda sozinha (pos + tempo passado), sem rede.
   ========================================================================= */
const MALTA = { aberto: ls.get('sintonia_malta_aberto', false), t: null, tick: null, k: '' };
function haQuanto(ms) { const m = Math.round(ms / 60000); if (m < 1) return 'agora mesmo'; if (m < 60) return `há ${m} min`; const h = Math.round(m / 60); return h < 24 ? `há ${h} h` : `há ${Math.round(h / 24)} d`; }
function maltaEstado(p) {
  const a = p.agora, m = a && POR_ID[a.id]; if (!a || !m) return { k: 'off' };
  const idade = Math.max(0, DB.agora() - (a.ts || 0));
  if (a.tocando && idade < 4 * 60000) return { k: 'toca', m, a, pos: Math.min(m.d || 9999, (a.pos || 0) + idade / 1000) };
  if (!a.tocando && idade < 30 * 60000) return { k: 'pausa', m, a, pos: a.pos || 0 };
  return { k: 'off', m, a, idade };
}
const maltaOutros = () => PERFIS.filter(p => EU && p._id !== EU._id);
function maltaMontar() {
  if ($('#malta')) return;
  const bt = document.createElement('button'); bt.id = 'malta-bt'; bt.dataset.a = 'maltaAbrir'; bt.setAttribute('aria-label', 'Ver o que os outros estão a ouvir');
  const pn = document.createElement('aside'); pn.id = 'malta'; pn.setAttribute('aria-label', 'A ouvir agora');
  document.body.append(bt, pn); maltaAtualizar();
}
function maltaAtualizar() {
  const bt = $('#malta-bt'), pn = $('#malta'); if (!bt || !pn) return;
  const alguem = EU && maltaOutros().some(p => maltaEstado(p).k === 'toca');
  bt.className = (MALTA.aberto ? 'on ' : '') + (alguem ? 'vivo' : '');
  for (const nv of $$('.malta-nav')) { nv.classList.toggle('on', !!MALTA.aberto); nv.classList.toggle('vivo', !!alguem); }
  bt.innerHTML = `${ic('amigos')}<span>A ouvir</span><i class="pt"></i>`;
  bt.hidden = !EU;
  pn.classList.toggle('on', !!(MALTA.aberto && EU));
  if (MALTA.aberto && EU) maltaDesenhar(true);
}
function maltaDesenhar(forcar) {
  const pn = $('#malta'); if (!pn) return;
  const outros = maltaOutros(), est = outros.map(p => ({ p, e: maltaEstado(p) }));
  const k = est.map(({ p, e }) => `${p._id}|${e.k}|${e.m?.id || ''}|${e.a?.sala || ''}|${p.nome}|${p.capaId}`).join(';');
  if (!forcar && k === MALTA.k) { maltaProgresso(); return; }
  MALTA.k = k;
  pn.innerHTML = `<div class="ml-topo"><b>A ouvir agora</b><button class="btn-i" data-a="maltaAbrir" aria-label="Fechar">${ic('fechar')}</button></div>
  <div class="ml-corpo">${est.length ? est.map(({ p, e }) => {
    const st = e.k === 'toca' ? (e.a.sala ? `🎧 na sala ${esc(e.a.sala)}` : '<span class="eq"><i></i><i></i><i></i></span> a ouvir agora') : e.k === 'pausa' ? 'em pausa' : (e.a?.ts ? `visto ${haQuanto(e.idade)}` : 'ainda não ouviu nada');
    return `<div class="mc ${e.k}" data-u="${esc(p._id)}"><div class="mc-topo"><span class="${e.k === 'toca' ? 'pulso' : ''}">${avatar(p)}</span><div><b>${esc(p.nome)}</b><small>${st}</small></div></div>
      ${e.m ? `<div class="mc-m"><img src="${capa(e.m)}" alt=""><div><b>${esc(e.m.t)}</b><small>${esc(e.m.a)}</small></div></div>
      ${e.k !== 'off' ? `<div class="mc-prog"><span class="mc-t0">${fmt(e.pos)}</span><i><u style="width:${Math.min(100, e.pos / (e.m.d || 1) * 100).toFixed(1)}%"></u></i><span>${fmt(e.m.d)}</span></div>` : ''}
      <div class="mc-bt"><button class="btn peq" data-a="ouvirCom" data-u="${esc(p._id)}">${ic(e.a.sala && e.k === 'toca' ? 'sala' : 'play')} ${e.a.sala && e.k === 'toca' ? 'Entrar na sala' : e.k === 'toca' ? `Ouvir com ${esc(p.nome)}` : 'Ouvir esta'}</button></div>` : ''}</div>`; }).join('') : '<p class="vazio">Ainda não há mais ninguém por aqui.</p>'}</div>
  <p class="ml-nota">Atualiza sozinho enquanto este painel está aberto.</p>`;
  maltaAtualizarBt();
}
function maltaAtualizarBt() { const v = !!EU && maltaOutros().some(p => maltaEstado(p).k === 'toca'); for (const b of $$('#malta-bt, .malta-nav')) b.classList.toggle('vivo', v); }
function maltaProgresso() { // anda sozinho, sem rede
  for (const c of $$('#malta .mc[data-u]')) {
    const p = perfilDe(c.dataset.u); if (!p) continue; const e = maltaEstado(p); if (e.k !== 'toca') continue;
    const t0 = $('.mc-t0', c), u = $('u', c); if (t0) t0.textContent = fmt(e.pos); if (u) u.style.width = Math.min(100, e.pos / (e.m.d || 1) * 100).toFixed(1) + '%';
  }
}
async function maltaPoll() {
  clearTimeout(MALTA.t); MALTA.t = null;
  if (!MALTA.aberto || document.hidden || !EU || MALTA.busy) return;
  MALTA.busy = true;
  try {
    if (!maltaOutros().length) await carregarPerfis();
    else for (const p of maltaOutros()) { const n = await DB.get('perfis', p._id); const i = PERFIS.findIndex(x => x._id === p._id); if (n && i >= 0) PERFIS[i] = normPerfil(n); }
  } catch (e) { console.warn('painel A ouvir', e); }
  MALTA.busy = false;
  if (!MALTA.aberto) return;
  maltaDesenhar();
  const ks = maltaOutros().map(p => maltaEstado(p).k);
  MALTA.t = setTimeout(maltaPoll, ks.includes('toca') ? 10000 : ks.includes('pausa') ? 20000 : 30000); // poupa leituras: a barra anda sozinha entre leituras
}
function maltaLigar() {
  clearInterval(MALTA.tick); MALTA.tick = null;
  if (MALTA.aberto && EU && !document.hidden) { MALTA.tick = setInterval(maltaProgresso, 1000); if (!MALTA.t) maltaPoll(); } else { clearTimeout(MALTA.t); MALTA.t = null; }
}
document.addEventListener('visibilitychange', maltaLigar);
A.maltaAbrir = () => { MALTA.aberto = !MALTA.aberto; ls.set('sintonia_malta_aberto', MALTA.aberto); maltaAtualizar(); maltaLigar(); };
A.ouvirCom = el => {
  const p = perfilDe(el.dataset.u); if (!p?.agora) return;
  const e = maltaEstado(p);
  if (p.agora.sala && e.k === 'toca') { location.hash = '#/sala/' + p.agora.sala; return; }
  const id = p.agora.id, mesmo = carregadoId === id;
  tocarLista([id, ...radio(POR_ID[id], 8)], 0, `Com ${p.nome}`);
  if (e.k === 'toca') { // entra na mesma altura da música
    if (mesmo) { try { audio.currentTime = e.pos; } catch { /* */ } }
    else audio.addEventListener('loadedmetadata', () => { try { audio.currentTime = Math.min(e.pos + 1, (audio.duration || 9999) - 2); } catch { /* */ } }, { once: true });
  }
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el) return;
  const f = A[el.dataset.a]; if (!f) return;
  if (el.tagName === 'A' && el.getAttribute('href')) return;
  e.preventDefault(); e.stopPropagation();
  f(el, e);
});
$('#folha-fundo').addEventListener('click', fecharFolha);
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'b-range' || t.id === 'np-range') { arrastar = true; t.style.setProperty('--p', t.value / 10 + '%'); const d = audio.duration || atual()?.d || 0; const el = document.getElementById(t.id === 'b-range' ? 'b-t' : 'np-t'); if (el) el.textContent = fmt(t.value / 1000 * d); }
  if (t.id === 'vol') { audio.volume = t.value / 100; t.style.setProperty('--p', t.value + '%'); ls.set('sintonia_vol', audio.volume); }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'b-range' || t.id === 'np-range') { arrastar = false; const d = audio.duration || atual()?.d || 0; if (podeControlar()) procurar(t.value / 1000 * d); else { avisoSala(); atualizarProgresso(); } }
});
document.addEventListener('keydown', e => {
  if (e.target.closest('input, textarea')) { if (e.key === 'Enter' && e.target.id === 'cod-sala') A.entrarCodigo(); if (e.key === 'Enter' && e.target.id === 'nova-sala') criarSala(); return; }
  if (SINC.ativo && (e.code === 'Space' || e.key === 'Enter')) { e.preventDefault(); sincMarcar(); return; }
  if (e.code === 'Space') { e.preventDefault(); alternarPlay(); }
  else if (e.key === 'ArrowRight' && e.shiftKey) seguinte(); else if (e.key === 'ArrowLeft' && e.shiftKey) anterior();
  else if (e.key === 'ArrowRight') procurar(audio.currentTime + 5); else if (e.key === 'ArrowLeft') procurar(audio.currentTime - 5);
  else if (e.key === 'Escape') { fecharFolha(); if ($('#np').classList.contains('aberto')) history.back(); }
});
document.addEventListener('visibilitychange', () => { if (SALA.code) { if (!document.hidden) salaCiclo(); agendarSala(); } });
window.addEventListener('pagehide', () => { if (EU) { if (EU.agora) EU.agora.tocando = false; DB.set('perfis', EU._id, EU).catch(() => {}); } });

/* Perfis que já vêm feitos (perfis-iniciais.json, ex.: a Clara com as playlists do Spotify). Corre uma vez por aparelho:
   cria o perfil se não existir (ou acrescenta as playlists que faltarem) e nunca volta a mexer nas que a pessoa apagou. */
async function semearPerfis() {
  if (DB.modo !== 'nuvem' || ls.get('sintonia_semente_v1', false)) return;
  let sem; try { const r = await fetch('perfis-iniciais.json', { cache: 'no-cache' }); if (!r.ok) return; sem = await r.json(); } catch { return; }
  try {
    const lista = await DB.list('perfis', { limite: 100 });
    for (const s of sem.perfis || []) {
      const ex = lista.find(p => p._id === s._id || norm(p.nome) === norm(s.nome));
      if (!ex) { await DB.set('perfis', s._id, normPerfil({ ...s, semeado: s.playlists.map(l => l.id), ts: DB.agora(), criado: DB.agora() })); continue; }
      const p = normPerfil(ex); p.semeado ||= []; let mudou = false;
      for (const l of s.playlists) if (!p.semeado.includes(l.id) && !p.playlists.some(x => x.id === l.id)) { p.playlists.push({ ...l, ts: DB.agora() }); p.semeado.push(l.id); mudou = true; }
      if (mudou) { p.ts = DB.agora(); await DB.set('perfis', p._id, p); }
    }
    ls.set('sintonia_semente_v1', true);
  } catch (e) { console.warn('semente', e); }
}

/* =========================================================================
   ARRANQUE
   ========================================================================= */
(async function arrancar() {
  audio.volume = ls.get('sintonia_vol', 1);
  $('#main').innerHTML = '<div class="vazio" style="padding-top:120px">A afinar…</div>';
  await Promise.all([carregarCatalogo().catch(e => { console.error(e); toast('Não encontrei a lista de músicas (musicas.json).'); }), DB.iniciar()]);
  await semearPerfis();
  const uid = ls.get('sintonia_uid', null);
  if (uid) {
    let p = null;
    try { p = await DB.get('perfis', uid); } catch { /* sem rede */ }
    if (!p) p = ls.get('sintonia_eu_copia', null);
    if (p && p._id === uid) { const antes = p.statsReset; EU = normPerfil(p); if (antes !== STATS_RESET) guardarEu(true); await rota(); }
  }
  if (!EU) { desenharLado(); mostrarEntrada(); }
  setInterval(() => { if (EU) ls.set('sintonia_eu_copia', EU); }, 15000);
  if (DB.modo === 'local' && CFG.firestore?.projeto) setTimeout(() => toast('Sem ligação à base de dados: o que fizeres NÃO fica guardado no teu perfil, só neste aparelho.'), 1200);
})();
