<div align="center">

<img src="docs/favicon.svg" width="76" alt="TableFlow logosu">

# TableFlow

**Kafe ve restoranlar için dijital menü sitesi**

Ziyaretçiler ürünleri, boyları ve fiyatları telefondan veya bilgisayardan inceler, işletmeye tek sayfadan ulaşır.

[![Canlı siteyi aç](https://img.shields.io/badge/Canlı_siteyi_aç-1d4235?style=for-the-badge)](https://tableflow-production-0c5999d1.up.railway.app/)
[![Kasa demosunu dene](https://img.shields.io/badge/Kasa_demosunu_dene-a35d35?style=for-the-badge)](https://utkucamuzcu07.github.io/tableflow-public/demo/)

<a href="https://tableflow-production-0c5999d1.up.railway.app/"><img src="docs/screenshots/web-desktop.png" alt="TableFlow ana sayfası, dijital menü ve ürün kategorileri" width="900"></a>

</div>

## Öne çıkanlar

- **Kolay gezinme:** Kategoriler, Türkçe karakterlere duyarsız arama ve boya göre değişen fiyatlar
- **Her ekrana uygun:** Telefon, tablet ve bilgisayar için ayrı ayrı düzenlenen görünüm
- **İletişim formu:** Mesajlar SQLite veritabanına kaydedilir, art arda gönderim sınırlandırılır
- **Hafif altyapı:** Yalnızca Node.js ile çalışır, ek paket gerektirmez

## Ekran görüntüleri

<table>
  <tr>
    <th width="50%">Mobil menü</th>
    <th width="50%">Masa QR kodu</th>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/web-mobile.png" alt="Telefonda TableFlow menüsü" height="420"></td>
    <td align="center"><img src="docs/screenshots/table-qr.png" alt="Masaya özel QR kodu" width="320"></td>
  </tr>
  <tr>
    <th>Müşteri ekranı</th>
    <th>Kasa paneli</th>
  </tr>
  <tr>
    <td><img src="docs/screenshots/customer.png" alt="Masadan açılan müşteri menüsü"></td>
    <td><img src="docs/screenshots/cashier.png" alt="Masalar, adisyon ve ödeme kaydı bulunan kasa paneli"></td>
  </tr>
</table>

## Projede neler var?

| Bölüm | Açıklama | Bağlantı |
| --- | --- | --- |
| **Menü sitesi** | Ürün menüsü ve iletişim formu | [Canlı site](https://tableflow-production-0c5999d1.up.railway.app/) · [Statik sürüm](https://utkucamuzcu07.github.io/tableflow-public/) |
| **Masa ve kasa uygulaması** | QR ile masa menüsü, garson çağrısı, adisyon, ödeme kaydı ve gün sonu raporu | [Tarayıcı demosu](https://utkucamuzcu07.github.io/tableflow-public/demo/) |

Statik sürümde iletişim formu ziyaretçinin e-posta uygulamasını açar. Demodaki kayıtlar yalnızca kullanılan tarayıcıda tutulur. Menüdeki fiyatlar örnektir.

## Kurulum

[Node.js](https://nodejs.org/) 24 veya üstü yeterlidir.

```bash
git clone https://github.com/utkucamuzcu07/tableflow-public.git
cd tableflow-public
npm run site
```

Site http://127.0.0.1:3000 adresinde açılır. Masa ve kasa uygulaması için `npm run site` yerine `npm start` kullanın:

- Müşteri ekranı: http://127.0.0.1:3000/?table=1
- Personel ekranı: http://127.0.0.1:3000/?staff=1

Gerçek kullanımda personel şifresini `STAFF_PASSWORD` ortam değişkeniyle belirleyin.

<details>
<summary><b>Menü ve mesaj yönetimi</b></summary>

<br>

| Komut | Ne yapar |
| --- | --- |
| `node site/db.cjs menu menu-yedegi.json` | Menüyü yeni bir dosyaya kaydeder |
| `node site/db.cjs import-menu menu-yedegi.json` | Menüyü dosyadan günceller, mesajları korur |
| `node site/db.cjs contacts` | Gelen mesajları listeler |

Veritabanı varsayılan olarak `site/data/tableflow.sqlite` dosyasındadır. Konumu `DB_PATH`, portu `PORT` ile değiştirebilirsiniz. Komutları sunucuyla aynı `DB_PATH` değeriyle çalıştırın.

Gerçek fiyatları girdikten sonra `site/public/index.html` içindeki `menu-notice` notunu kaldırın. İletişim adresi `site/public/site-config.json` dosyasındadır.

</details>

<details>
<summary><b>Test ve derleme</b></summary>

<br>

| Komut | Ne yapar |
| --- | --- |
| `npm run test:site` | Sunucu, menü ve iletişim formunu test eder |
| `npm run test:browser` | Siteyi Chrome'da masaüstü ve mobil boyutlarda test eder |
| `npm test` | Masa ve kasa uygulamasını test eder |
| `npm run build:site` | Statik siteyi `docs/` klasörüne üretir |
| `npm run build:demo` | Kasa demosunu `docs/demo/` klasörüne üretir |

Tarayıcı testi yerel Chrome'u kullanır, farklı konum için `CHROME_PATH` ayarlayın. `TABLEFLOW_URL` verilirse o adreste yalnızca okuma amaçlı testler çalışır.

</details>

<details>
<summary><b>Proje yapısı ve yayın</b></summary>

<br>

| Yol | İçerik |
| --- | --- |
| `site/` | Menü sitesinin sunucusu, veritabanı ve arayüzü |
| `server.cjs`, `app.js` | Masa ve kasa uygulaması |
| `docs/` | GitHub Pages çıktısı |
| `demo/`, `scripts/` | Demo kaynakları, derleme ve tarayıcı testi |

GitHub Pages `docs/` klasöründen otomatik yayımlanır. Railway ayrıca güncellenir, adımlar [yayın rehberinde](site/DEPLOY.md) bulunur.

</details>

## Lisans

[MIT](LICENSE)
