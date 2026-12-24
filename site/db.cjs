'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

// Sample prices are in Turkish lira. The database stores integer kuruş.
const seed = [
  ['Sıcak Kahveler', [
    ['Espresso', 'Yoğun, kısa ve aromatik espresso.', [['Tek',90],['Duble',125]]],
    ['Americano', 'Espresso ve sıcak suyla hazırlanan sade kahve.', [['12 Oz.',130],['16 Oz.',155]]],
    ['Caffe Latte', 'Espresso, sıcak süt ve ince süt köpüğü.', [['12 Oz.',155],['16 Oz.',185]], true],
    ['Cappuccino', 'Espresso ve bol, yumuşak süt köpüğü.', [['12 Oz.',155],['16 Oz.',185]], true],
    ['Flat White', 'Çift espresso ve ipeksi süt dokusu.', [['12 Oz.',165],['16 Oz.',195]]],
    ['Mocha', 'Espresso, süt ve çikolata ile hazırlanan kahve.', [['12 Oz.',175],['16 Oz.',205]]],
    ['Caramel Latte', 'Espresso ve süt, karamel aromasıyla.', [['12 Oz.',175],['16 Oz.',205]], true],
    ['Vanilla Latte', 'Vanilya aromalı, sütlü espresso.', [['12 Oz.',175],['16 Oz.',205]]],
    ['Filtre Kahve', 'Taze demlenmiş, dengeli filtre kahve.', [['12 Oz.',120],['16 Oz.',145]]],
    ['Türk Kahvesi', 'Geleneksel usulde pişirilen Türk kahvesi.', [['Fincan',100]]],
    ['Beyaz Çikolatalı Mocha', 'Süt, espresso ve beyaz çikolata.', [['12 Oz.',185],['16 Oz.',215]]]
  ]],
  ['Soğuk Kahveler', [
    ['Iced Americano', 'Buz üzerinde espresso ve su.', [['16 Oz.',145],['22 Oz.',175]]],
    ['Iced Latte', 'Buzlu süt ve espresso.', [['16 Oz.',170],['22 Oz.',200]], true],
    ['Iced Mocha', 'Buzlu espresso, süt ve çikolata.', [['16 Oz.',190],['22 Oz.',220]]],
    ['Iced Caramel Latte', 'Karamel aromalı buzlu sütlü espresso.', [['16 Oz.',190],['22 Oz.',220]]],
    ['Cold Brew', 'Soğuk demlenmiş, yumuşak içimli kahve.', [['16 Oz.',165],['22 Oz.',195]], true]
  ]],
  ['Sıcak İçecekler', [
    ['Sıcak Çikolata', 'Sütle hazırlanan yoğun sıcak çikolata.', [['12 Oz.',150],['16 Oz.',180]]],
    ['Chai Latte', 'Baharatlı çay ve sıcak süt.', [['12 Oz.',165],['16 Oz.',195]]],
    ['Matcha Latte', 'Matcha ve sıcak süt ile hazırlanan içecek.', [['12 Oz.',180],['16 Oz.',210]]],
    ['Salep', 'Tarçın eşliğinde geleneksel sıcak salep.', [['12 Oz.',155],['16 Oz.',185]]]
  ]],
  ['Çaylar', [
    ['Siyah Çay', 'Taze demlenmiş siyah çay.', [['Fincan',45]]],
    ['Yeşil Çay', 'Hafif ve ferah yeşil çay.', [['Fincan',85]]],
    ['Ihlamur', 'Demlenmiş ıhlamur çiçeği.', [['Fincan',85]]],
    ['Nane Limon', 'Nane ve limon ile demlenen bitki çayı.', [['Fincan',85]]]
  ]],
  ['Soğuk İçecekler', [
    ['Klasik Limonata', 'Limonla hazırlanan serinletici içecek.', [['16 Oz.',125],['22 Oz.',155]], true],
    ['Naneli Limonata', 'Taze nane ve limon aromalı içecek.', [['16 Oz.',135],['22 Oz.',165]]],
    ['Buzlu Matcha', 'Soğuk sütle hazırlanan matcha.', [['16 Oz.',190],['22 Oz.',220]]],
    ['Soğuk Çikolata', 'Süt ve çikolata, buz ile servis edilir.', [['16 Oz.',160],['22 Oz.',190]]],
    ['Maden Suyu', 'Doğal gazlı maden suyu.', [['Şişe',45]]]
  ]],
  ['Frappeler', [
    ['Kahveli Frappe', 'Kahve ve buzla hazırlanan köpüklü içecek.', [['16 Oz.',185],['22 Oz.',215]]],
    ['Çikolatalı Frappe', 'Çikolata ve buzla hazırlanan soğuk içecek.', [['16 Oz.',190],['22 Oz.',220]]]
  ]],
  ['Tatlılar', [
    ['Cheesecake', 'Krem peynir dolgulu, bisküvi tabanlı tatlı.', [['Dilim',160]], true],
    ['Çikolatalı Pasta', 'Çikolatalı katlar ve krema ile hazırlanan pasta.', [['Dilim',155]]],
    ['Brownie', 'Yoğun çikolatalı, yumuşak dokulu brownie.', [['Porsiyon',130]], true],
    ['San Sebastian Cheesecake', 'Karamelize üst yüzeyli, kremalı cheesecake.', [['Dilim',175]]],
    ['Havuçlu Kek', 'Havuç ve baharatlarla hazırlanan kek.', [['Dilim',135]]]
  ]],
  ['Yiyecekler', [
    ['Kaşarlı Tost', 'Erimiş kaşar peynirli sıcak tost.', [['Porsiyon',140]], true],
    ['Tavuklu Sandviç', 'Tavuk ve taze yeşillikli sandviç.', [['Porsiyon',175]]],
    ['Peynirli Sandviç', 'Peynir ve yeşillik ile hazırlanan sandviç.', [['Porsiyon',155]]],
    ['Kruvasan', 'Kat kat, tereyağlı kruvasan.', [['Adet',95]]],
    ['Peynirli Pizza', 'Domates sosu ve erimiş peynirli pizza.', [['Porsiyon',240]]],
    ['Sebzeli Pizza', 'Mevsim sebzeleri ve peynirle pizza.', [['Porsiyon',260]]]
  ]]
];

function openDatabase(dbPath = process.env.DB_PATH || path.join(__dirname, 'data', 'tableflow.sqlite')) {
  if (dbPath !== ':memory:') {
    dbPath = path.resolve(dbPath);
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  db.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, sort_order INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY, category_id INTEGER NOT NULL REFERENCES categories(id),
      name TEXT NOT NULL, size TEXT NOT NULL DEFAULT '', description TEXT NOT NULL,
      price_kurus INTEGER NOT NULL CHECK(price_kurus >= 0), featured INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL, UNIQUE(category_id, name, size)
    );
    CREATE TABLE IF NOT EXISTS contacts (
      id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL, message TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS metadata (key TEXT PRIMARY KEY, value TEXT NOT NULL);
  `);
  if (!db.prepare("SELECT value FROM metadata WHERE key = 'seed_version'").get()) {
    const categoryInsert = db.prepare('INSERT INTO categories (name, sort_order) VALUES (?, ?)');
    const productInsert = db.prepare('INSERT INTO products (category_id, name, size, description, price_kurus, featured, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)');
    db.exec('BEGIN');
    try {
      for (const [categoryOrder, [name, products]] of seed.entries()) {
        const categoryId = Number(categoryInsert.run(name, categoryOrder).lastInsertRowid);
        let productOrder = 0;
        for (const [productName, description, sizes, featured] of products) {
          for (const [size, price] of sizes) {
            productInsert.run(categoryId, productName, size, description, Math.round(price * 100), featured ? 1 : 0, productOrder++);
          }
        }
      }
      db.prepare('INSERT INTO metadata (key, value) VALUES (?, ?)').run('seed_version', '1');
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }
  const categoriesQuery = db.prepare('SELECT id, name FROM categories ORDER BY sort_order, id');
  const productsQuery = db.prepare('SELECT id, name, size, description, price_kurus, featured FROM products WHERE category_id = ? ORDER BY sort_order, id');
  const contactInsert = db.prepare('INSERT INTO contacts (name, email, message, created_at) VALUES (?, ?, ?, ?)');
  return {
    menu() {
      const categories = categoriesQuery.all().map(category => ({
        id: category.id, name: category.name,
        products: productsQuery.all(category.id).map(product => ({
          id: product.id, name: product.name, size: product.size, description: product.description,
          price: product.price_kurus / 100, currency: 'TRY', featured: Boolean(product.featured)
        }))
      }));
      return { categories, currency: 'TRY' };
    },
    saveContact({ name, email, message }) {
      return Number(contactInsert.run(name, email, message, new Date().toISOString()).lastInsertRowid);
    },
    replaceMenu(input) {
      if (!input || (input.currency && input.currency !== 'TRY') || !Array.isArray(input.categories) || !input.categories.length) {
        throw new Error('Menü, categories dizisi ve TRY fiyatları içermeli.');
      }
      const seenCategories = new Set();
      const categories = input.categories.map(category => {
        const name = typeof category.name === 'string' ? category.name.trim() : '';
        if (!name || name.length > 100 || seenCategories.has(name) || !Array.isArray(category.products) || !category.products.length) {
          throw new Error('Kategori bilgilerini kontrol edin.');
        }
        seenCategories.add(name);
        const seenProducts = new Set();
        const products = category.products.map(product => {
          const name = typeof product.name === 'string' ? product.name.trim() : '';
          const size = typeof product.size === 'string' ? product.size.trim() : '';
          const description = typeof product.description === 'string' ? product.description.trim() : '';
          const key = name + '\0' + size;
          if (!name || name.length > 150 || size.length > 50 || description.length > 1000 ||
              seenProducts.has(key) || !Number.isFinite(product.price) || product.price < 0 || product.price > 1000000 ||
              (product.currency && product.currency !== 'TRY')) {
            throw new Error('Ürün bilgilerini ve fiyatları kontrol edin.');
          }
          seenProducts.add(key);
          return { name, size, description, price: product.price, featured: product.featured === true };
        });
        return { name, products };
      });
      const categoryInsert = db.prepare('INSERT INTO categories (name, sort_order) VALUES (?, ?)');
      const productInsert = db.prepare('INSERT INTO products (category_id, name, size, description, price_kurus, featured, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)');
      db.exec('BEGIN IMMEDIATE');
      try {
        db.exec('DELETE FROM products; DELETE FROM categories;');
        categories.forEach((category, categoryOrder) => {
          const id = Number(categoryInsert.run(category.name, categoryOrder).lastInsertRowid);
          category.products.forEach((product, productOrder) => {
            productInsert.run(id, product.name, product.size, product.description, Math.round(product.price * 100), product.featured ? 1 : 0, productOrder);
          });
        });
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
    contacts() {
      return db.prepare('SELECT id, name, email, message, created_at FROM contacts ORDER BY id DESC').all();
    },
    close() { db.close(); }
  };
}

module.exports = { openDatabase };

// Local owner commands use DB_PATH when provided.
if (require.main === module) {
  const command = process.argv[2];
  if (!['contacts', 'menu', 'seed-menu', 'import-menu'].includes(command) || (command === 'import-menu' && !process.argv[3])) {
    console.error('Kullanım: node site/db.cjs contacts|menu [yedek.json]|seed-menu|import-menu menu.json');
    process.exitCode = 1;
  } else {
    const database = command === 'seed-menu' ? openDatabase(':memory:') : openDatabase();
    try {
      if (command === 'import-menu') {
        database.replaceMenu(JSON.parse(fs.readFileSync(process.argv[3], 'utf8').replace(/^\uFEFF/, '')));
        console.log('Menü güncellendi.');
      } else if (command === 'menu' && process.argv[3]) {
        // Written here because redirecting with > in PowerShell breaks Turkish characters.
        fs.writeFileSync(process.argv[3], JSON.stringify(database.menu(), null, 2) + '\n', { flag: 'wx' });
        console.log('Menü kaydedildi: ' + process.argv[3]);
      } else console.log(JSON.stringify(command === 'contacts' ? database.contacts() : database.menu(), null, 2));
    } catch (error) {
      console.error('İşlem yapılamadı: ' + (error.code === 'EEXIST' ? 'Dosya zaten var, başka bir ad seçin.' : error.message));
      process.exitCode = 1;
    } finally { database.close(); }
  }
}
