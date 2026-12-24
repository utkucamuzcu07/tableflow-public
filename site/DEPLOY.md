# Railway üzerinde yayın

Canlı site [TableFlow](https://tableflow-production-0c5999d1.up.railway.app/) adresindedir. Proje Railway üzerinde oluşturuldu ve SQLite için `/data` kalıcı diski bağlandı.

## Mevcut yayını güncelleme

Railway CLI ile oturum açtıktan sonra proje kökünde `railway up` çalıştırın. Mevcut servis ve ortamın seçili olduğunu kontrol edin. GitHub deposu henüz Railway GitHub entegrasyonuna bağlı değildir. GitHub'a yapılan değişiklikler kendiliğinden Railway'ye aktarılmaz.

Mesajları görmek için Railway servisinde `DB_PATH=/data/tableflow.sqlite` ile `node site/db.cjs contacts` komutunu çalıştırın. Railway SSH erişimi yapılandırılmışsa bunu `railway ssh node site/db.cjs contacts` ile yapabilirsiniz. Bu komut ziyaretçi bilgilerini içerir, çıktısını herkese açık bir yere koymayın.

Menüyü değiştirmek için sunucuda `node site/db.cjs menu menu.json` ile JSON dışa aktarın ve düzenlenen dosyayı `node site/db.cjs import-menu menu.json` ile içe aktarın. İletişim kayıtları korunur. Veritabanını düzenli olarak yedekleyin.

Google Search Console'da canlı adresin sahipliği doğrulandı ve `https://tableflow-production-0c5999d1.up.railway.app/sitemap.xml` başarıyla gönderildi. Ana sayfa için dizine ekleme isteği günlük kota nedeniyle işlenemedi. Ertesi gün URL Denetimi üzerinden tekrar istenebilir. İndekslenme süresi ve sonuçları Google'a bağlıdır.

## Yeni kurulum

Bu yapılandırma Node.js 24 ve SQLite kullanan tek örnekli bir web servisi içindir. Railway hesabı ve GitHub depo erişimi gerekir. Free planın aylık kullanım kredisi sınırlıdır, boşta çalışan servisler uyuyabilir ve kredi bittiğinde hizmet durur.

## Adımlar

1. Railway'de yeni proje oluşturup `tableflow-public` deposunu bağlayın veya proje kökünden `railway up --new` çalıştırın.
2. Servise bir Volume ekleyip mount path değerini `/data` yapın. Veritabanı dosyasının kalıcı olması için bu adım gereklidir.
3. Servis değişkenlerinde `DB_PATH=/data/tableflow.sqlite` ve `HOST=0.0.0.0` değerlerini kullanın. `PORT` Railway tarafından sağlanır. İletişim formu ziyaretçi başına 10 dakikada 5 mesajla sınırlıdır. Railway dışında bir ters vekil sunucu kullanıyorsanız ve `X-Real-IP` başlığını o ayarlıyorsa `TRUST_PROXY=1` ekleyin.
4. Servisin Dockerfile kullandığını kontrol edin. Komut `node site/server.cjs` şeklindedir.
5. **Settings → Networking → Generate Domain** ile bir adres oluşturun. Açılan sitede menüyü ve iletişim formunu deneyin.
6. Servisi yeniden başlattıktan sonra örnek bir iletişim kaydının ve menünün korunduğunu doğrulayın.

Dockerfile otomatik algılanır. Gerekirse healthcheck yolunu servis ayarlarından `/health` olarak seçin.

SQLite tek servis örneğinde çalıştırılmalıdır. Gerçek iletişim kayıtlarını düzenli yedekleyin. Ödeme ve sipariş entegrasyonu bu sitenin kapsamına dahil değildir.

## Kaynaklar

- [Railway Free](https://docs.railway.com/pricing/free-plan)
- [Railway Volumes](https://docs.railway.com/volumes)
- [Dockerfile algılama](https://docs.railway.com/builds/dockerfiles)
- [Config as Code durum bilgisi](https://docs.railway.com/config-as-code)
