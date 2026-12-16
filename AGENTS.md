# AGENTS.md · Son Fener için kurallar

## Proje
Son Fener, fırtınalı bir gecede Şile Feneri'nin ışığını elle çevirip sisteki gemileri limana getirdiğin tek sayfalık bir tarayıcı oyunu. Önce kaydırmalı bir giriş sitesi (hikâye, fener, gemiler, gece, nöbet), sonra oyun. Dosyalar: `index.html`, `stil.css` ve `js` klasöründeki dosyalar (`ses.js`, `ayarlar.js`, `yardimci.js`, `dunya.js`, `gece.js`, `fener.js`, `gemiler.js`, `cizim.js`, `arayuz.js`, `giris.js`, `oyun.js`; bu sırayla yüklenir).
- Oyunun bütün sayıları ve metinleri `js/ayarlar.js` içinde; denge değişikliği önce orada yapılır.
- Dosyalar aynı global alanı paylaşır: iki dosyada aynı isimde `const`, `let` ya da `function` tanımlanmaz.

## Tarz
- Kuşbakışı, düz renkli, sade bir gece haritası; gölgeler ve ışık katmanlarla veriliyor.
- Karanlık esas; ışık yalnızca fenerden, pencerelerden ve gemilerin fenerlerinden geliyor.
- Arayüz küçük, eşit aralıklı yazıyla; oyunun önüne geçmiyor.
- Yeni bir şey eklenirse aynı renk paletiyle ve aynı çizim diliyle eklenir.

## Renkler
- Gece laciverti `#070f1f` (zemin)
- Deniz `#0d2742`
- Fener sarısı `#ffd37a` (ışık, vurgu, düğmeler)
- Köpük beyazı `#e8eef2` (yazı, dalga)
- Pas kırmızısı `#e0603a` (tehlike, batan gemi)

## Yazı tipleri
- Başlıklar: **Fraunces** (Google Fonts, Türkçe harfleri var)
- Arayüz ve metin: **IBM Plex Mono** (Google Fonts, Türkçe harfleri var)

## Teknolojiler
- p5.js 1.11.1 (jsDelivr bağlantısıyla): çizim ve oyun döngüsü
- GSAP 3.12.5 + ScrollTrigger (jsDelivr bağlantısıyla): yalnızca giriş sitesindeki kaydırma animasyonları
- Web Audio API: bütün sesler kodla üretilir
- Başka kütüphane eklenmez (derste en fazla üç kütüphane serbest).

## Yasaklar
- Emoji yok.
- Hazır fotoğraf, stok görsel, logo, marka ve gerçek kişi yüzü yok.
- Görsel olarak yalnızca kodla çizilenler ve `resimler` klasöründeki dosyalar kullanılır.
- Ses dosyası indirilmez; ses gerekiyorsa `js/ses.js` içinde kodla üretilir.
- Ses, ziyaretçi bir düğmeye basmadan başlamaz.

## Her değişiklikte
- İstenmeyen hiçbir şeyi değiştirme.
- Sayfa telefonda da düzgün görünsün (dokunmatik kontroller çalışsın).
- Hareketi azaltmayı seçenlerde şimşek parlaması, ekran sarsıntısı ve GSAP animasyonları olmasın.
- Dosya yolları göreli kalsın; dosya adlarında boşluk ve Türkçe harf olmasın.
- Değişiklikten sonra sayfayı açıp konsolda kırmızı hata olmadığını kontrol et.
