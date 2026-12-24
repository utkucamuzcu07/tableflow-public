# TableFlow

**Dijital menüyü keşfetmeyi ve işletmeyle iletişim kurmayı tek sayfada buluşturan web sitesi.**

Ziyaretçiler ürünleri kategorilere göre inceleyebilir, fiyat ve boyları görebilir, arama yapabilir ve iletişim formunu kullanabilir. Node.js sürümü menüyü ve gelen mesajları SQLite veritabanında tutar.

## Site

[Canlı TableFlow sitesi](https://tableflow-production-0c5999d1.up.railway.app/) · [GitHub Pages sürümü](https://utkucamuzcu07.github.io/tableflow-public/) · [Masa ve kasa demosu](https://utkucamuzcu07.github.io/tableflow-public/demo/)

Railway sürümünde menü ve iletişim kayıtları kalıcı SQLite diskinde tutulur. GitHub Pages sürümünde menü statik olarak yayımlanır ve iletişim formu ziyaretçinin e-posta uygulamasını açar. Yayın ve yönetim adımları [Railway rehberinde](site/DEPLOY.md) bulunur.

GitHub Pages bu depodaki son sürümü otomatik yayımlar. Railway ayrıca güncellenir, bu nedenle son değişiklikler orada daha geç görünebilir.

## Özellikler

- Kategoriye göre süzme, Türkçe karakterlere duyarsız arama ve boya göre fiyat
- Masaüstü ve mobil uyumlu tasarım
- SQLite'a kaydedilen iletişim formu, ziyaretçi başına 10 dakikada en fazla 5 mesaj
- Güvenlik başlıkları, gzip sıkıştırma ve ETag ile önbellek doğrulama
- Ek paket gerektirmeyen Node.js sunucusu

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

| Komut | Ne yapar |
| --- | --- |
| `npm run test:site` | Sunucu, menü ve iletişim formu testleri |
| `npm run test:browser` | Chrome ile masaüstü ve mobil arayüz testleri |
| `npm test` | Masa ve kasa uygulamasının testleri |
| `npm run build:site` | Statik siteyi `docs/` klasörüne üretir |
| `npm run build:demo` | Masa ve kasa demosunu `docs/demo/` klasörüne üretir |

Tarayıcı testi yerel Chrome ve geçici bir SQLite veritabanı kullanır. Chrome farklı konumdaysa `CHROME_PATH` değişkenini ayarlayın. `TABLEFLOW_URL` verilirse belirtilen sitede yalnızca okuma amaçlı tarayıcı akışları çalışır.

GitHub Pages `docs/` klasörünü yayımlar. `site/public/` veya kök dizindeki uygulama değiştiğinde ilgili derleme komutunu çalıştırıp çıktıyı da commit edin. SQLite kullanan sunucu için [yayın rehberi](site/DEPLOY.md) ve Dockerfile bulunur.

## Önceki uygulama

Masa, garson ve kasa akışlarını içeren yerel uygulamayı `npm start` ile çalıştırabilirsiniz. Müşteri ekranı http://127.0.0.1:3000/?table=1, personel ekranı http://127.0.0.1:3000/?staff=1 adresindedir. Gerçek kullanımda personel şifresini `STAFF_PASSWORD` ile belirleyin.

![Müşteri menüsü](docs/screenshots/customer.png)

![Kasa paneli](docs/screenshots/cashier.png)

![Masa QR](docs/screenshots/table-qr.png)

## Proje yapısı

| Yol | İçerik |
| --- | --- |
| `site/` | Web sitesi sunucusu, veritabanı ve arayüz |
| `docs/` | GitHub Pages çıktısı |
| `server.cjs`, `app.js` | Masa ve kasa uygulaması |
| `demo/`, `scripts/` | Demo kaynakları, derleme ve tarayıcı testi |

## Lisans

[MIT](LICENSE)
