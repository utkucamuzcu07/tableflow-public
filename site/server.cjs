'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const crypto = require('node:crypto');
const { openDatabase } = require('./db.cjs');

const mime = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8'
};

const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"
};
const compressible = /^(?:text\/|application\/(?:json|xml)|image\/svg)/;
const notFoundPage = home => `<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sayfa bulunamadı · TableFlow</title><link rel="icon" href="${home}favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="${home}styles.css"></head>
<body><main class="shell menu-section"><h1>Sayfa bulunamadı</h1><p>Aradığınız sayfa taşınmış veya kaldırılmış olabilir.</p>
<a class="button submit" href="${home}">Menüye dön</a></main></body></html>`;

// Limits saved messages per visitor so the form cannot be used to fill the disk.
function createLimiter(max, windowMs) {
  const hits = new Map();
  return key => {
    const now = Date.now();
    if (hits.size > 1000) for (const [k, v] of hits) if (v.until <= now) hits.delete(k);
    const entry = hits.get(key);
    if (!entry || entry.until <= now) { hits.set(key, { count: 1, until: now + windowMs }); return false; }
    return ++entry.count > max;
  };
}

function createServer(options = {}) {
  const db = openDatabase(options.dbPath || process.env.DB_PATH);
  const publicDir = path.resolve(options.publicDir || path.join(__dirname, 'public'));
  const rawBase = options.basePath ?? process.env.BASE_PATH ?? '';
  const base = rawBase === '/' ? '' : '/' + rawBase.split('/').filter(Boolean).join('/');
  const basePath = base === '/' ? '' : base;
  const contactLimited = createLimiter(options.contactLimit ?? 5, options.contactWindowMs ?? 10 * 60 * 1000);
  // X-Real-IP is only trustworthy when a proxy in front of the app sets it.
  const trustProxy = options.trustProxy ?? Boolean(process.env.RAILWAY_PROJECT_ID || process.env.TRUST_PROXY === '1');
  const clientIp = req => (trustProxy && req.headers['x-real-ip']) || req.socket.remoteAddress;
  const sendContent = (req, res, status, type, content, extra = {}) => {
    let body = Buffer.from(content);
    const headers = { ...securityHeaders, 'Content-Type': type, 'Cache-Control': 'no-cache', ...extra };
    if (status === 200) {
      headers.ETag = 'W/"' + crypto.createHash('sha1').update(body).digest('base64url') + '"';
      if ((req.headers['if-none-match'] || '').split(/\s*,\s*/).includes(headers.ETag)) {
        res.writeHead(304, headers);
        return res.end();
      }
    }
    if (compressible.test(type)) {
      headers.Vary = 'Accept-Encoding';
      if (body.length > 1024 && /\bgzip\b(?!\s*;\s*q=0(?:\.0*)?(?:\s*,|$))/i.test(req.headers['accept-encoding'] || '')) {
        body = zlib.gzipSync(body);
        headers['Content-Encoding'] = 'gzip';
      }
    }
    headers['Content-Length'] = body.length;
    res.writeHead(status, headers);
    res.end(req.method === 'HEAD' ? undefined : body);
  };
  const json = (res, status, body) => {
    res.writeHead(status, { ...securityHeaders, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(body));
  };
  const server = http.createServer(async (req, res) => {
    try {
      // Parsed by hand: new URL() reads "//" as a host name and throws.
      const queryAt = req.url.indexOf('?');
      const search = queryAt < 0 ? '' : req.url.slice(queryAt);
      let route = queryAt < 0 ? req.url : req.url.slice(0, queryAt);
      const isRead = req.method === 'GET' || req.method === 'HEAD';
      const notFound = () => /\btext\/html\b/.test(req.headers.accept || '')
        ? sendContent(req, res, 404, mime['.html'], notFoundPage(basePath + '/'))
        : json(res, 404, { error: 'Sayfa bulunamadı.' });
      if (basePath) {
        if (route === basePath) {
          res.writeHead(308, { Location: basePath + '/' + search });
          return res.end();
        }
        if (!route.startsWith(basePath + '/')) return notFound();
        route = route.slice(basePath.length);
      }
      if (route === '/health' && isRead) return json(res, 200, { ok: true });
      if (route === '/api/menu' && isRead) return sendContent(req, res, 200, mime['.json'], JSON.stringify(db.menu()));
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
        if (contactLimited(clientIp(req))) {
          return json(res, 429, { error: 'Kısa sürede çok fazla mesaj gönderdiniz. Lütfen biraz sonra tekrar deneyin.' });
        }
        db.saveContact({ name, email, message });
        return json(res, 201, { ok: true });
      }
      if (['/health', '/api/menu', '/api/contact'].includes(route)) return json(res, 405, { error: 'İşlem desteklenmiyor.' });
      if (route.startsWith('/api/')) return json(res, 404, { error: 'İşlem bulunamadı.' });
      if (!isRead) return json(res, 405, { error: 'İşlem desteklenmiyor.' });
      let decoded;
      try { decoded = decodeURIComponent(route); }
      catch { return json(res, 400, { error: 'Geçersiz adres.' }); }
      if (decoded.includes('\0')) return json(res, 400, { error: 'Geçersiz adres.' });
      const file = path.resolve(publicDir, '.' + (decoded === '/' ? '/index.html' : decoded));
      if (!file.startsWith(publicDir + path.sep)) return notFound();
      let content;
      try { content = await fs.promises.readFile(file); }
      catch (error) {
        if (['ENOENT', 'EISDIR', 'ENOTDIR', 'ENAMETOOLONG'].includes(error.code)) return notFound();
        throw error;
      }
      return sendContent(req, res, 200, mime[path.extname(file).toLowerCase()] || 'application/octet-stream', content);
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
