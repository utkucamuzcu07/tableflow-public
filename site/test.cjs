'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createServer } = require('./server.cjs');
const { openDatabase } = require('./db.cjs');

const listen = server => new Promise((resolve, reject) => {
  server.once('error', reject);
  server.listen(0, '127.0.0.1', () => resolve('http://127.0.0.1:' + server.address().port));
});
const close = server => new Promise(resolve => server.close(resolve));

test('menu, contact validation and persistence', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tableflow-test-'));
  const dbPath = path.join(dir, 'test.sqlite');
  fs.writeFileSync(path.join(dir, 'index.html'), '<h1>TableFlow</h1>');
  let server = createServer({ dbPath, publicDir: dir, basePath: '/tableflow' });
  try {
    const base = await listen(server);
    assert.equal((await fetch(base + '/tableflow/')).status, 200);
    const menu = await (await fetch(base + '/tableflow/api/menu')).json();
    assert.equal(menu.currency, 'TRY');
    assert.ok(menu.categories.length > 0);
    assert.ok(menu.categories.every(category => category.products.length > 0));
    const post = data => fetch(base + '/tableflow/api/contact', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
    });
    assert.equal((await post({ name: 'Test User', email: 'invalid', message: 'Test message.' })).status, 400);
    assert.equal((await post({ name: 'Test User', email: 'test@example.com', message: 'Test message.' })).status, 201);
    await close(server);
    server = createServer({ dbPath, publicDir: dir });
    await listen(server);
    const db = openDatabase(dbPath);
    try { assert.equal(db.contacts().length, 1); }
    finally { db.close(); }
  } finally {
    await close(server);
    for (const name of ['test.sqlite', 'index.html']) {
      const file = path.join(dir, name);
      if (fs.existsSync(file)) fs.unlinkSync(file);
    }
    fs.rmdirSync(dir);
  }
});

test('menu import validates before replacing and preserves contacts', () => {
  const db = openDatabase(':memory:');
  try {
    const previous = db.menu();
    assert.throws(() => db.replaceMenu({ categories: [{ name: 'Coffee', products: [{ name: 'Latte', price: -1 }] }] }));
    assert.deepEqual(db.menu(), previous);
    db.saveContact({ name: 'Test', email: 'test@example.com', message: 'Test message.' });
    db.replaceMenu({ currency: 'TRY', categories: [{ name: 'Coffee', products: [
      { name: 'Latte', size: 'Cup', price: 12.34, description: 'Demo', featured: true }
    ] }] });
    assert.equal(db.menu().categories[0].products[0].price, 12.34);
    assert.equal(db.contacts().length, 1);
  } finally { db.close(); }
});
