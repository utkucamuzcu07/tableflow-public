# TableFlow

QR menü, masa adisyonu ve personel ekranları sunan bağımsız restoran yönetimi projesi.

## Özellikler

- Kategorili menü, ürün boyları ve fiyatları
- Masa QR kodları ve garson çağrısı
- Görselli kasa ürün seçimi ve hesap bölüşümü
- Masa taşıma, birleştirme ve kısmi ödeme kaydı
- Gün sonu raporu, CSV ve yedekleme
- Menü düzenleme ve ayrı klasöre geri yükleme

## Çalıştırma

Node.js 22 veya üstü gerekir. Ek paket kurulumu gerekmez.

    npm start

Müşteri ekranı http://127.0.0.1:3000/?table=1 adresindedir. Personel ekranı http://127.0.0.1:3000/?staff=1 adresindedir. Yerel demo şifresi `tableflow-demo`.

Windows'ta `Baslat.cmd` kullanılabilir. Telefon için `Baslat-LAN.cmd` veya `npm run lan` çalıştırın. Telefon ve bilgisayar aynı güvenilir Wi-Fi ağında olmalıdır. Personel panelinde Masa QR bölümündeki test bağlantısını önce telefonda açın.

Sunum için `Sunum.cmd` veya `npm run demo` kullanın. Ayrı sunum kayıtları 3100 portunda çalışır. Telefonlu sunum için Windows'ta `Sunum-LAN.cmd` vardır.

## Test

    npm test

Testler geçici klasörlerde API, rapor, geri yükleme, eşzamanlı masa ve yeniden başlatma akışlarını denetler.

## Örnek veriler

Menüdeki ürünler ve fiyatlar gösterim amacıyla hazırlanmıştır. Görseller uygulamanın kendi SVG çizimleridir. Marka logosu ve üçüncü taraf ürün fotoğrafı içermez. Kullanıcı tarafından yüklenen görseller ile adisyon kayıtları Git'e alınmaz.

## Kapsam

Bu sürüm yerel geliştirme ve sunum içindir. Ödemeler kasada elle kaydedilir. Mevcut POS veya banka terminali entegrasyonu bulunmaz. İşletmede kullanımdan önce `ISLETME-PLANI.md` adımlarını değerlendirin.
