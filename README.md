# TableFlow

**Dijital menüyü keşfetmeyi ve işletmeyle iletişim kurmayı tek sayfada buluşturan web sitesi.**

Ziyaretçiler ürünleri kategorilere göre inceleyebilir, fiyat ve boyları görebilir, arama yapabilir ve iletişim formunu kullanabilir. Node.js sürümü menüyü ve gelen mesajları SQLite veritabanında tutar.

## Site

[Canlı TableFlow sitesi](https://tableflow-production-0c5999d1.up.railway.app/) · [GitHub Pages sürümü](https://utkucamuzcu07.github.io/tableflow-public/) · [Masa ve kasa demosu](https://utkucamuzcu07.github.io/tableflow-public/demo/)

Railway sürümünde menü ve iletişim kayıtları kalıcı SQLite diskinde tutulur. GitHub Pages sürümünde menü statik olarak yayımlanır ve iletişim formu ziyaretçinin e-posta uygulamasını açar. Yayın ve yönetim adımları [Railway rehberinde](site/DEPLOY.md) bulunur.

## Yerelde çalıştırma

Node.js 24 veya üstü gerekir. Ek paket kurulumu gerekmez.

    npm run site

Site http://127.0.0.1:3000 adresinde açılır. Menü ve iletişim kayıtları varsayılan olarak `site/data/tableflow.sqlite` dosyasında tutulur. `DB_PATH` ve `PORT` ile konum ve port değiştirilebilir.

## Menü ve iletişim kayıtları

    node site/db.cjs menu menu-yedegi.json
    node site/db.cjs import-menu menu-yedegi.json
    node site/db.cjs contacts

İlk komut menüyü yeni bir JSON dosyasına kaydeder, dosya adı verilmezse ekrana yazar. İkinci komut menüyü günceller ve iletişim kayıtlarını korur. Üçüncü komut gelen mesajları listeler. Komutları sunucuyla aynı `DB_PATH` değeriyle çalıştırın.

Örnek menü fiyatları gösterim amaçlıdır. Gerçek fiyatlar içe aktarıldığında `site/public/index.html` içindeki `menu-notice` notunu güncelleyin. İletişim adresi `site/public/site-config.json` dosyasından düzenlenir.

### Web sitesi görünümü

![Masaüstü web sitesi](docs/screenshots/web-desktop.png)

![Mobil web sitesi](docs/screenshots/web-mobile.png)

## Test ve yayın

    npm run test:site
    npm run test:browser
    npm run build:site

Tarayıcı testi yerel Chrome ve geçici bir SQLite veritabanı kullanır. Chrome farklı konumdaysa `CHROME_PATH` değişkenini ayarlayın. `TABLEFLOW_URL` verilirse belirtilen sitede yalnızca okuma amaçlı tarayıcı akışları çalışır.

Statik site `docs/` klasörüne üretilir. SQLite kullanan sunucu için [yayın rehberi](site/DEPLOY.md) ve Dockerfile bulunur.

## Önceki uygulama

Masa, garson ve kasa akışlarını içeren yerel uygulamayı `npm start` ile çalıştırabilirsiniz. Testleri `npm test`, portföy demosu üretimini `npm run build:demo` ile çalıştırın.

![Müşteri menüsü](docs/screenshots/customer.png)

![Kasa paneli](docs/screenshots/cashier.png)

![Masa QR](docs/screenshots/table-qr.png)

## Lisans

[MIT](LICENSE)
