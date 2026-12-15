import crypto from 'node:crypto';
// Gera musicas.json a partir dos MP3 da pasta musicas/.
// Lê título, artista, álbum e capa de cada ficheiro (etiquetas ID3).
// Se existir um ficheiro com o mesmo nome e extensão .lrc, usa-o como letra sincronizada;
// se existir .jpg/.png com o mesmo nome, usa-o como capa.
import { parseFile } from 'music-metadata';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PASTA = path.join(RAIZ, 'musicas');
const CAPAS = path.join(RAIZ, 'capas');
fs.mkdirSync(CAPAS, { recursive: true });

const AUDIO = /\.(mp3|m4a|aac|ogg|opus|wav|flac)$/i;
const bonito = s => s.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/(^|\s)\S/g, c => c.toUpperCase());


// Análise de som (energia, ritmo, brilho) para as sugestões. Usa o ffmpeg; o resultado fica em analise.json
// (por nome de ficheiro + tamanho), por isso só se analisa de novo o que for novo. Sem ffmpeg, salta este passo.
const FICH_AN = path.join(RAIZ, 'analise.json');
let CACHE = {};
try { CACHE = JSON.parse(fs.readFileSync(FICH_AN, 'utf8')); } catch { /* primeira vez */ }
function analisar(ficheiro) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', ficheiro, '-ac', '1', '-ar', '11025', '-f', 's16le', '-'], { maxBuffer: 1 << 29 });
  if (r.status !== 0 || !r.stdout || r.stdout.length < 11025 * 4) return null;
  const b = r.stdout, n = b.length >> 1, x = new Float32Array(n);
  for (let i = 0; i < n; i++) x[i] = b.readInt16LE(i * 2) / 32768;
  const F = 512, H = 256, nf = Math.floor((n - F) / H);
  const rms = new Float32Array(nf); let dif = 0, tot = 0;
  for (let k = 0; k < nf; k++) {
    let s = 0, d = 0; const o = k * H;
    for (let i = 0; i < F; i++) { const v = x[o + i]; s += v * v; if (i) { const w = v - x[o + i - 1]; d += w * w; } }
    rms[k] = Math.sqrt(s / F); dif += d; tot += s;
  }
  // volume médio (dB) só nos trechos que não são silêncio
  const ativos = Array.from(rms).filter(v => v > 0.01); if (ativos.length < 50) return null;
  const db = 20 * Math.log10(ativos.reduce((a, v) => a + v, 0) / ativos.length);
  // envolvente de ataques (subidas de volume) -> densidade de batidas e tempo
  const fps = 11025 / H, on = new Float32Array(nf);
  for (let k = 1; k < nf; k++) on[k] = Math.max(0, rms[k] - rms[k - 1]);
  const mon = on.reduce((a, v) => a + v, 0) / nf; let picos = 0;
  for (let k = 2; k < nf - 2; k++) if (on[k] > mon * 2 && on[k] >= on[k - 1] && on[k] > on[k + 1] && on[k] > on[k - 2]) picos++;
  const fx = picos / (nf / fps);
  let melhor = 0, bpm = 0;
  for (let B = 60; B <= 180; B += 1) {
    const lag = Math.round(60 / B * fps); let c = 0, m = 0;
    for (let k = lag; k < nf; k++) { c += on[k] * on[k - lag]; m++; }
    c /= m; if (c > melhor) { melhor = c; bpm = B; }
  }
  return { r: +db.toFixed(1), x: +fx.toFixed(2), b: bpm, h: +(Math.sqrt(dif / tot) / 1.2).toFixed(3) };
}

// Armazéns: outros repositórios só com músicas (cada um com o seu site no GitHub Pages, 1 GB cada). Ver armazens.json.
// O workflow clona-os para a pasta armazens/<nome>/ antes de correr este script. As músicas ficam no endereço deles;
// só as capas pequenas são copiadas para capas/.
let ARMAZENS = [];
try { ARMAZENS = JSON.parse(fs.readFileSync(path.join(RAIZ, 'armazens.json'), 'utf8')); } catch { /* sem armazéns */ }
const fontes = [{ pasta: PASTA, base: '', pref: '', web: '' }];
for (const a of ARMAZENS) {
  const p = path.join(RAIZ, 'armazens', a.nome, 'musicas');
  if (fs.existsSync(p)) fontes.push({ pasta: p, base: a.url.replace(/\/?$/, '/'), pref: a.nome + '/', web: a.url.replace(/\/?$/, '/') });
  else console.warn('Armazém sem pasta (não foi clonado?):', a.nome);
}
const todos = [];
for (const fo of fontes) for (const f of fs.readdirSync(fo.pasta).filter(f => AUDIO.test(f)).sort((a, b) => a.localeCompare(b, 'pt'))) todos.push({ f, fo });
const ficheiros = todos.map(x => x.fo.pref + x.f);
const lista = [];
for (const { f, fo } of todos) {
  const PASTA = fo.pasta, chave = fo.pref + f;
  const stem = f.replace(AUDIO, '');
  const id = stem.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'musica';
  let meta = { common: {}, format: {} };
  try { meta = await parseFile(path.join(PASTA, f), { duration: true }); } catch (e) { console.warn('Não consegui ler', f, e.message); }
  const c = meta.common;
  let capa = null;
  for (const ext of ['jpg', 'jpeg', 'png', 'webp']) {
    if (fs.existsSync(path.join(PASTA, `${stem}.${ext}`))) { capa = `musicas/${stem}.${ext}`;
      if (fo.web) { fs.copyFileSync(path.join(PASTA, `${stem}.${ext}`), path.join(CAPAS, `${fo.pref.replace('/', '-')}${stem}.${ext}`)); capa = `capas/${fo.pref.replace('/', '-')}${stem}.${ext}`; }
      break; }
  }
  if (!capa && c.picture && c.picture[0]) {
    const p = c.picture[0];
    const ext = /png/.test(p.format) ? 'png' : 'jpg';
    fs.writeFileSync(path.join(CAPAS, `${id}.${ext}`), p.data);
    capa = `capas/${id}.${ext}`;
  }
  let ch = null; try { if (capa) ch = crypto.createHash('md5').update(fs.readFileSync(path.join(RAIZ, capa))).digest('hex').slice(0, 10); } catch { /* sem capa */ }
  const tam = fs.statSync(path.join(PASTA, f)).size;
  let an = CACHE[chave] && CACHE[chave].s === tam ? CACHE[chave].v : null;
  if (!an) { an = analisar(path.join(PASTA, f)); if (an) { CACHE[chave] = { s: tam, v: an }; console.log('analisada:', chave, JSON.stringify(an)); } }
  const lrc = fs.existsSync(path.join(PASTA, `${stem}.lrc`)) ? fo.web + `musicas/${stem}.lrc` : null;
  const txt = !lrc && fs.existsSync(path.join(PASTA, `${stem}.txt`)) ? fo.web + `musicas/${stem}.txt` : null;
  lista.push({
    id,
    t: c.title || bonito(stem),
    a: c.artist || c.albumartist || 'Artista desconhecido',
    al: c.album || '',
    aa: c.albumartist || '',
    n: (c.track && c.track.no) || null,
    de: (c.track && c.track.of) || null,
    dk: (c.disk && c.disk.no) || 1,
    ano: c.year || null,
    g: (c.genre && c.genre[0]) || '',
    f: fo.web ? fo.web + `musicas/${encodeURIComponent(f)}` : `musicas/${f}`,
    c: capa,
    ch,
    lrc: lrc || txt,
    d: Math.round(meta.format.duration || 0),
    an: an || null,
  });
}
// ids únicos
const vistos = {};
for (const m of lista) { if (vistos[m.id]) m.id += '-' + (++vistos[m.id]); else vistos[m.id] = 1; }
for (const f of Object.keys(CACHE)) if (!ficheiros.includes(f)) delete CACHE[f];
fs.writeFileSync(FICH_AN, JSON.stringify(CACHE));
fs.writeFileSync(path.join(RAIZ, 'musicas.json'), JSON.stringify(lista, null, 1));
console.log(`musicas.json: ${lista.length} músicas`);
