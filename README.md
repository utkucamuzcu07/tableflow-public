# TableFlow

**QR menü ve masa adisyonlarını tek bir akışta buluşturan restoran yönetimi projesi.**

Restoranlarda menüye erişim, garson çağrısı ve hesap bölüşümü farklı adımlara dağılabilir. TableFlow, müşterinin masa hesabını görmesini ve personelin ürün, çağrı ve tahsilat kayıtlarını aynı panelden yönetmesini sağlar.

## Canlı demo

[TableFlow demosunu aç](https://utkucamuzcu07.github.io/tableflow-public/) · [Personel paneli](https://utkucamuzcu07.github.io/tableflow-public/?staff=1)

Personel demo şifresi `tableflow-demo`. Çevrimiçi sürüm tarayıcıya özel bir simülasyondur. Veriler cihazlar arasında paylaşılmaz. Gerçek ödeme alınmaz. Başlangıç verilerini geri getirmek için üstteki **Demoyu sıfırla** düğmesini kullanın.

## Ekranlar

| Müşteri menüsü | Kasa paneli |
| --- | --- |
| ![Müşteri menüsü](docs/screenshots/customer.png) | ![Kasa paneli](docs/screenshots/cashier.png) |

### Masa QR

![Masa QR ekranı](docs/screenshots/table-qr.png)

## Özellikler

- Kategorili QR menü ve boy fiyatları
- Garson çağrısı, hesap görüntüleme ve bölüşüm
- Görselli kasa ürün seçimi, masa taşıma ve birleştirme
- Kısmi ödeme kaydı, hesap geçmişi ve gün sonu CSV raporu
- Menü düzenleme, yedekleme ve geri yükleme

## Yerelde çalıştırma

Node.js 22 veya üstü gerekir. Ek paket kurulumu gerekmez.

    npm start

Müşteri ekranı http://127.0.0.1:3000/?table=1 adresindedir. Personel ekranı http://127.0.0.1:3000/?staff=1 adresindedir. Yerel demo şifresi `tableflow-demo`.

Windows'ta `Baslat.cmd` kullanılabilir. Telefonlu deneme için `npm run lan` veya `Baslat-LAN.cmd` çalıştırın. Sunum için `npm run demo` veya `Sunum.cmd` ayrı kayıtlarla 3100 portunu kullanır.

## Test ve demo geliştirme

    npm test
    npm run build:demo

Testler API, rapor, geri yükleme, eşzamanlı masa ve yeniden başlatma akışlarını denetler. `build:demo` komutu GitHub Pages için `docs/` dosyalarını yeniden üretir.

## Mimari ve kapsam

Yerel uygulama Node.js, HTML, CSS ve JavaScript kullanır. JSON kayıtlarıyla çalışır. GitHub Pages sürümü aynı arayüzü tarayıcı içi veri modeliyle sunar. Yerel sunucu sürümünde ödeme kayıtları elle girilir. POS veya banka terminali bağlantısı yoktur.

Örnek menü ve fiyatlar gösterim amaçlıdır. İşletme kullanımına geçiş adımları [İşletme planı](ISLETME-PLANI.md) dosyasındadır.

## Lisans

[MIT](LICENSE)
