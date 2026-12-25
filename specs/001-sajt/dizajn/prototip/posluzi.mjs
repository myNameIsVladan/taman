// node posluzi.mjs [port] [adresa] : lokalni pregled probe
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url'
const K = path.join(path.dirname(fileURLToPath(import.meta.url)), 'web'), P = +(process.argv[2] || 4650), H = process.argv[3] || '127.0.0.1', kes = new Map()
const T = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.bin': 'application/octet-stream', '.woff2': 'font/woff2' }
// brotli pregledači traže samo preko https-a i localhosta; na kućnoj mreži ostaje gzip
const nacin = q => { const a = q.headers['accept-encoding'] || ''; return /\bbr\b/.test(a) ? 'br' : /\bgzip\b/.test(a) ? 'gzip' : '' }
http.createServer((q, o) => { let u; try { u = decodeURIComponent(q.url.split('?')[0]) } catch { return o.writeHead(400).end() }
  if (u.includes('\0') || !['GET', 'HEAD'].includes(q.method)) return o.writeHead(400).end(); if (u.endsWith('/')) u += 'index.html'; const d = path.join(K, u); if (!d.startsWith(K + path.sep)) return o.writeHead(403).end()
  fs.stat(d, (e, s) => { if (e || !s.isFile()) return o.writeHead(404).end('nema'); const x = path.extname(d), h = { 'content-type': T[x] || 'application/octet-stream', 'cache-control': 'no-cache' }
    if (!['.html', '.js', '.json', '.bin', '.svg'].includes(x) || !nacin(q)) { o.writeHead(200, { ...h, 'content-length': s.size }); return fs.createReadStream(d).pipe(o) }
    const n = nacin(q), k = n + d + s.mtimeMs; let b = kes.get(k); if (!b) kes.set(k, b = n === 'br' ? zlib.brotliCompressSync(fs.readFileSync(d), { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 8 } }) : zlib.gzipSync(fs.readFileSync(d), { level: 9 })); o.writeHead(200, { ...h, 'content-encoding': n }); o.end(b) })
}).listen(P, H, () => console.log(`http://${H}:${P}/`))
