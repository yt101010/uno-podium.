# UNO PODIUM

Ücretsiz, tarayıcıda çalışan UNO tarzı kart oyunu. Kendi tasarımımızdır; resmi UNO logosu veya kart görselleri kullanılmaz.

## 1) VS Code'da açma
1. `uno-podium` klasörünü bilgisayarında oluştur.
2. Bu klasördeki `index.html`, `style.css`, `app.js` ve `README.md` dosyalarını içine koy.
3. VS Code > File > Open Folder ile klasörü aç.
4. VS Code'da Live Server eklentisini kurup `index.html` üzerinde **Open with Live Server** seç. Alternatif: dosyayı tarayıcıda aç.

## 2) Botlarla oyna
Lobi ekranında **Botlara karşı oyna** düğmesi hemen çalışır. Dört kişilik maçta üç bot bulunur. Online ayarı yapmadan da oyunu deneyebilirsin.

## 3) Ücretsiz online altyapı (Supabase)
Online odalar için ücretsiz Supabase projesi gerekir. Kart oyunu dosyaları statiktir; Supabase sadece oyuncular arasında gerçek zamanlı mesaj taşır.

1. https://supabase.com adresinde ücretsiz hesap aç.
2. Yeni bir proje oluştur. Ücretsiz plan yeterlidir; ödeme bilgisi istenirse ücretli plana geçme.
3. Project Settings > API bölümünden **Project URL** ve **anon / publishable key** değerlerini kopyala.
4. `app.js` dosyasının en üstündeki şu iki satırı doldur:

```js
const SUPABASE_URL = "https://PROJE-KODUN.supabase.co";
const SUPABASE_ANON_KEY = "SUPABASE_ANON_KEY_DEGERI";
```

5. Dosyayı kaydet ve sayfayı yenile.

**Önemli:** Yalnızca `anon` / publishable key kullan. `service_role` veya secret key'i asla tarayıcıya koyma.

## 4) İnternette ücretsiz yayınlama
GitHub hesabı açıp bu klasörü bir GitHub deposuna yükle. Repository > Settings > Pages > Deploy from a branch > `main` ve `/ (root)` seç. Kaydedince GitHub Pages bir adres verir. Arkadaşların o adresi açıp oda koduyla katılabilir.

## Online oyun nasıl çalışıyor?
Odayı oluşturan oyuncu oyun durumunu yönetir ve diğer oyunculara Supabase Realtime Broadcast ile iletir. Oda kodu beş karakterlidir. Ücretsiz plan limitleri değişebilir. Oda sahibi sayfayı kapatırsa mevcut maç sona erer; bu ilk sürümün basit ve ücretsiz mimarisidir.

## İlk sürümdeki sınırlar
- En fazla 4 oyuncu.
- Bot maçı yerel cihazda çalışır; online maçta diğer gerçek oyuncular gerekir.
- Online odanın sahibi oyunu açık tutmalıdır.
- Bu sürüm arkadaşlarla deneme içindir; rekabetçi/ödüllü kullanım için sunucu tarafında doğrulama, oda kimlik doğrulaması ve hile önleme gerekir.
- Bu proje UNO markasının resmi ürünü değildir. Yayınlamadan önce marka ve oyun kuralları konusunda kendi kullanım şartlarını kontrol et.
