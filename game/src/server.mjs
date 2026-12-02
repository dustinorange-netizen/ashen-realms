import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { openDatabase } from './db.mjs';
import { handle } from './app.mjs';
const host = '127.0.0.1';
const port = 8787;
const origin = `http://${host}:${port}`;
const asset = (name, type) => ({body:readFileSync(new URL(`../public/${name}`, import.meta.url)), type});
const assets = Object.freeze({
  '/': asset('index.html','text/html; charset=utf-8'),
  '/style.css': asset('style.css','text/css; charset=utf-8'),
  '/app.js': asset('app.js','text/javascript; charset=utf-8')
});
const db = openDatabase();
const health = () => db.prepare('SELECT version FROM schema_migrations WHERE version = ?').get(1)?.version === 1;
const server = createServer({requestTimeout: 10000, headersTimeout: 5000, maxHeaderSize: 8192}, async (req, res) => {
  const send = async (response) => {res.writeHead(response.status, Object.fromEntries(response.headers)); res.end(Buffer.from(await response.arrayBuffer()));};
  try {
    if (req.headers.host !== `${host}:${port}` || !req.url?.startsWith('/') || req.url.startsWith('//')) {
      res.writeHead(403, {'Content-Type':'text/plain','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}); res.end('Forbidden'); return;
    }
    if (req.headers['transfer-encoding'] || (req.headers['content-length'] && req.headers['content-length'] !== '0')) {
      res.writeHead(400, {'Connection':'close','Cache-Control':'no-store','Content-Type':'text/plain','X-Content-Type-Options':'nosniff'}); res.end('Request body not accepted'); return;
    }
    const request = new Request(origin + req.url, {method:req.method, headers: req.headers});
    await send(await handle(request,{health,assets,origin}));
  } catch {
    if (!res.headersSent) res.writeHead(400, {'Content-Type':'text/plain','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
    res.end('Invalid request');
  }
});
server.on('error', error => { console.error('LOCAL_SERVER_ERROR:', error.code ?? 'unknown'); db.close(); process.exitCode=1; });
server.listen(port,host,()=>console.log(`ASHEN_STAGE01_LOCAL_READY ${origin}`));
for (const signal of ['SIGINT','SIGTERM']) process.once(signal,()=>server.close(()=>{db.close();}));
