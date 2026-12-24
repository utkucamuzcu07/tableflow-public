'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { openDatabase } = require('./db.cjs');

const mime = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8'
};

function createServer(options = {}) {
  const db = openDatabase(options.dbPath || process.env.DB_PATH);
  const publicDir = path.resolve(options.publicDir || path.join(__dirname, 'public'));
  const rawBase = options.basePath ?? process.env.BASE_PATH ?? '';
  const base = rawBase === '/' ? '' : '/' + rawBase.split('/').filter(Boolean).join('/');
  const basePath = base === '/' ? '' : base;
  const json = (res, status, body) => {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(body));
  };
  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      let route = url.pathname;
      if (basePath) {
        if (route === basePath) {
          res.writeHead(308, { Location: basePath + '/' + url.search });
          return res.end();
        }
        if (!route.startsWith(basePath + '/')) return json(res, 404, { error: 'Sayfa bulunamadı.' });
        route = route.slice(basePath.length);
      }
      if (route === '/health' && req.method === 'GET') return json(res, 200, { ok: true });
      if (route === '/api/menu' && req.method === 'GET') return json(res, 200, db.menu());
      if (route === '/api/contact' && req.method === 'POST') {
        if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '')) {
          return json(res, 415, { error: 'JSON biçiminde bir istek gönderin.' });
        }
        let size = 0;
        const chunks = [];
        for await (const chunk of req) {
          size += chunk.length;
          if (size <= 32768) chunks.push(chunk);
        }
        if (size > 32768) return json(res, 413, { error: 'Mesaj çok uzun.' });
        let data;
        try { data = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
        catch { return json(res, 400, { error: 'Geçersiz JSON.' }); }
        if (!data || typeof data !== 'object' || Array.isArray(data)) return json(res, 400, { error: 'Form bilgilerini kontrol edin.' });
        const name = typeof data.name === 'string' ? data.name.trim() : '';
        const email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';
        const message = typeof data.message === 'string' ? data.message.trim() : '';
        if (name.length < 2 || name.length > 100) return json(res, 400, { error: 'Adınız 2–100 karakter olmalı.' });
        if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return json(res, 400, { error: 'Geçerli bir e-posta adresi yazın.' });
        }
        if (message.length < 10 || message.length > 4000) return json(res, 400, { error: 'Mesajınız 10–4000 karakter olmalı.' });
        db.saveContact({ name, email, message });
        return json(res, 201, { ok: true });
      }
      if (route.startsWith('/api/')) return json(res, 404, { error: 'İşlem bulunamadı.' });
      if (!['GET', 'HEAD'].includes(req.method)) return json(res, 405, { error: 'İşlem desteklenmiyor.' });
      let decoded;
      try { decoded = decodeURIComponent(route); }
      catch { return json(res, 400, { error: 'Geçersiz adres.' }); }
      const file = path.resolve(publicDir, '.' + (decoded === '/' ? '/index.html' : decoded));
      if (!file.startsWith(publicDir + path.sep)) return json(res, 404, { error: 'Sayfa bulunamadı.' });
      let content;
      try { content = await fs.promises.readFile(file); }
      catch (error) {
        if (['ENOENT', 'EISDIR', 'ENOTDIR'].includes(error.code)) return json(res, 404, { error: 'Sayfa bulunamadı.' });
        throw error;
      }
      res.writeHead(200, { 'Content-Type': mime[path.extname(file).toLowerCase()] || 'application/octet-stream' });
      return res.end(req.method === 'HEAD' ? undefined : content);
    } catch (error) {
      console.error('İstek tamamlanamadı:', error.message);
      if (!res.headersSent) return json(res, 500, { error: 'İşlem tamamlanamadı. Lütfen tekrar deneyin.' });
      res.end();
    }
  });
  server.on('close', () => db.close());
  return server;
}

module.exports = { createServer };
if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  const host = process.env.HOST || '0.0.0.0';
  const server = createServer();
  server.listen(port, host, () => console.log('TableFlow sitesi port ' + port + ' üzerinde çalışıyor.'));
  for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, () => server.close(() => process.exit(0)));
}
