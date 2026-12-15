// Servidor de testes: serve o site e imita a API REST do Firestore (só o que a Sintonia usa).
// Uso: node tests/servidor.mjs [porta]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PORTA = +(process.argv[2] || 8765);
const docs = new Map(); // caminho -> {fields, createTime, updateTime}
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.lrc': 'text/plain; charset=utf-8' };
let n = 0;
const LEITURAS = { pedidos: 0, docs: 0 };
const PREF = '/v1/projects/teste/databases/(default)/documents/';

function fsResposta(req, res, u) {
  let rel = decodeURIComponent(u.pathname.slice(PREF.length));
  const consulta = rel.endsWith(':runQuery');
  if (consulta) rel = rel.slice(0, -9);
  LEITURAS.pedidos++;
  const seg = rel.split('/');
  const ehDoc = seg.length % 2 === 0;
  const nome = p => `projects/teste/databases/(default)/documents/${p}`;
  const agora = () => new Date(Date.now() + 2500).toISOString().replace('Z', '123Z'); // relógio do "servidor" 2,5 s adiantado
  let corpo = '';
  req.on('data', c => corpo += c);
  req.on('end', () => {
    const json = (code, o) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }); res.end(JSON.stringify(o)); };
    if (consulta && req.method === 'POST') {
      const q = JSON.parse(corpo || '{}').structuredQuery, col = q.from[0].collectionId;
      const minimo = +(q.where?.fieldFilter?.value?.integerValue ?? -Infinity);
      const lista = [...docs.entries()].filter(([k]) => k.startsWith(rel + '/' + col + '/') && k.split('/').length === rel.split('/').length + 2)
        .filter(([, d]) => +d.fields.ts.integerValue > minimo).map(([k, d]) => ({ name: nome(k), ...d }))
        .sort((a, b) => +a.fields.ts.integerValue - +b.fields.ts.integerValue).slice(0, q.limit || 50);
      LEITURAS.docs += lista.length;
      return json(200, lista.length ? lista.map(document => ({ document, readTime: agora() })) : [{ readTime: agora() }]);
    }
    if (req.method === 'GET' && !ehDoc) LEITURAS.docs += 0;
    if (req.method === 'GET' && ehDoc) { const d = docs.get(rel); return d ? json(200, { name: nome(rel), ...d }) : json(404, { error: { code: 404 } }); }
    if (req.method === 'PATCH' && ehDoc) {
      const b = JSON.parse(corpo || '{}'); const t = agora(); const antes = docs.get(rel);
      docs.set(rel, { fields: b.fields, createTime: antes?.createTime || t, updateTime: t });
      return json(200, { name: nome(rel), ...docs.get(rel) });
    }
    if (req.method === 'POST' && !ehDoc) {
      const id = 'auto' + (++n).toString(36) + Math.random().toString(36).slice(2, 8);
      const p = rel + '/' + id, b = JSON.parse(corpo || '{}'), t = agora();
      docs.set(p, { fields: b.fields, createTime: t, updateTime: t });
      return json(200, { name: nome(p), ...docs.get(p) });
    }
    if (req.method === 'GET' && !ehDoc) {
      const lim = +(u.searchParams.get('pageSize') || 50);
      const lista = [...docs.entries()].filter(([k]) => k.startsWith(rel + '/') && k.split('/').length === seg.length + 1 && docs.get(k).fields?.ts)
        .map(([k, d]) => ({ name: nome(k), ...d }))
        .sort((a, b) => +b.fields.ts.integerValue - +a.fields.ts.integerValue).slice(0, lim);
      return json(200, lista.length ? { documents: lista } : {});
    }
    json(400, { error: 'não suportado' });
  });
}

http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (req.method === 'OPTIONS') { res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,PATCH,POST', 'Access-Control-Allow-Headers': 'Content-Type' }); return res.end(); }
  if (u.pathname === '/__leituras') { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify(LEITURAS)); }
  if (u.pathname.startsWith(PREF)) return fsResposta(req, res, u);
  if (u.pathname === '/config.js') {
    res.writeHead(200, { 'Content-Type': 'text/javascript' });
    return res.end(`window.SINTONIA_CONFIG={firestore:{base:'http://localhost:${PORTA}${PREF.slice(0, -1)}',chave:'teste'},prefixo:'sintonia_'};`);
  }
  let f = path.join(RAIZ, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname));
  if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('404'); }
  const tam = fs.statSync(f).size, tipo = TIPOS[path.extname(f)] || 'application/octet-stream';
  const r = req.headers.range && /bytes=(\d*)-(\d*)/.exec(req.headers.range);
  if (r) {
    const ini = r[1] ? +r[1] : 0, fim = r[2] ? Math.min(+r[2], tam - 1) : tam - 1;
    res.writeHead(206, { 'Content-Type': tipo, 'Content-Range': `bytes ${ini}-${fim}/${tam}`, 'Accept-Ranges': 'bytes', 'Content-Length': fim - ini + 1 });
    return fs.createReadStream(f, { start: ini, end: fim }).pipe(res);
  }
  res.writeHead(200, { 'Content-Type': tipo, 'Accept-Ranges': 'bytes', 'Content-Length': tam });
  fs.createReadStream(f).pipe(res);
}).listen(PORTA, () => console.log(`Sintonia de teste em http://localhost:${PORTA}`));
