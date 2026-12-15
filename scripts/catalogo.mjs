// Gera musicas.json a partir dos MP3 da pasta musicas/.
// Lê título, artista, álbum e capa de cada ficheiro (etiquetas ID3).
// Se existir um ficheiro com o mesmo nome e extensão .lrc, usa-o como letra sincronizada;
// se existir .jpg/.png com o mesmo nome, usa-o como capa.
import { parseFile } from 'music-metadata';
import fs from 'node:fs';
import path from 'node:path';

const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PASTA = path.join(RAIZ, 'musicas');
const CAPAS = path.join(RAIZ, 'capas');
fs.mkdirSync(CAPAS, { recursive: true });

const AUDIO = /\.(mp3|m4a|aac|ogg|opus|wav|flac)$/i;
const bonito = s => s.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/(^|\s)\S/g, c => c.toUpperCase());

const ficheiros = fs.readdirSync(PASTA).filter(f => AUDIO.test(f)).sort((a, b) => a.localeCompare(b, 'pt'));
const lista = [];
for (const f of ficheiros) {
  const stem = f.replace(AUDIO, '');
  const id = stem.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'musica';
  let meta = { common: {}, format: {} };
  try { meta = await parseFile(path.join(PASTA, f), { duration: true }); } catch (e) { console.warn('Não consegui ler', f, e.message); }
  const c = meta.common;
  let capa = null;
  for (const ext of ['jpg', 'jpeg', 'png', 'webp']) {
    if (fs.existsSync(path.join(PASTA, `${stem}.${ext}`))) { capa = `musicas/${stem}.${ext}`; break; }
  }
  if (!capa && c.picture && c.picture[0]) {
    const p = c.picture[0];
    const ext = /png/.test(p.format) ? 'png' : 'jpg';
    fs.writeFileSync(path.join(CAPAS, `${id}.${ext}`), p.data);
    capa = `capas/${id}.${ext}`;
  }
  const lrc = fs.existsSync(path.join(PASTA, `${stem}.lrc`)) ? `musicas/${stem}.lrc` : null;
  const txt = !lrc && fs.existsSync(path.join(PASTA, `${stem}.txt`)) ? `musicas/${stem}.txt` : null;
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
    f: `musicas/${f}`,
    c: capa,
    lrc: lrc || txt,
    d: Math.round(meta.format.duration || 0),
  });
}
// ids únicos
const vistos = {};
for (const m of lista) { if (vistos[m.id]) m.id += '-' + (++vistos[m.id]); else vistos[m.id] = 1; }
fs.writeFileSync(path.join(RAIZ, 'musicas.json'), JSON.stringify(lista, null, 1));
console.log(`musicas.json: ${lista.length} músicas`);
