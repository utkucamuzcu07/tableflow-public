# TableFlow

**Dijital menüyü keşfetmeyi ve işletmeyle iletişim kurmayı tek sayfada buluşturan web sitesi.**

Ziyaretçiler ürünleri kategorilere göre inceleyebilir, fiyat ve boyları görebilir, arama yapabilir ve iletişim formunu kullanabilir. Node.js sürümü menüyü ve gelen mesajları SQLite veritabanında tutar.

## Site

[TableFlow web sitesi](https://utkucamuzcu07.github.io/tableflow-public/) · [Masa ve kasa demosu](https://utkucamuzcu07.github.io/tableflow-public/demo/)

GitHub Pages sürümünde menü statik olarak yayımlanır ve iletişim formu ziyaretçinin e-posta uygulamasını açar. SQLite kayıtları, Node.js sunucusu çalıştırıldığında kullanılır. Kalıcı sunucu yayını için [Railway rehberine](site/DEPLOY.md) bakın.

## Yerelde çalıştırma

Node.js 24 veya üstü gerekir. Ek paket kurulumu gerekmez.

    npm run site

Site http://127.0.0.1:3000 adresinde açılır. Menü ve iletişim kayıtları varsayılan olarak `site/data/tableflow.sqlite` dosyasında tutulur. `DB_PATH` ve `PORT` ile konum ve port değiştirilebilir.

## Menü ve iletişim kayıtları

    node site/db.cjs menu
    node site/db.cjs import-menu menu-yedegi.json
    node site/db.cjs contacts

İlk komut menüyü JSON olarak dışa aktarır. İkinci komut menüyü günceller ve iletişim kayıtlarını korur. Üçüncü komut gelen mesajları listeler. Komutları sunucuyla aynı `DB_PATH` değeriyle çalıştırın.

Örnek menü fiyatları gösterim amaçlıdır. İletişim adresi `site/public/site-config.json` dosyasından düzenlenir.

### Web sitesi görünümü

![Masaüstü web sitesi](docs/screenshots/web-desktop.png)

![Mobil web sitesi](docs/screenshots/web-mobile.png)

## Test ve yayın

    npm run test:site
    npm run build:site

Statik site `docs/` klasörüne üretilir. SQLite kullanan sunucu için [yayın rehberi](site/DEPLOY.md) ve Dockerfile bulunur.

## Önceki uygulama

Masa, garson ve kasa akışlarını içeren yerel uygulamayı `npm start` ile çalıştırabilirsiniz. Testleri `npm test`, portföy demosu üretimini `npm run build:demo` ile çalıştırın.

![Müşteri menüsü](docs/screenshots/customer.png)

![Kasa paneli](docs/screenshots/cashier.png)

![Masa QR](docs/screenshots/table-qr.png)

## Lisans

[MIT](LICENSE)
