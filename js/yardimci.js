/* =============================================================
   SON FENER · yardimci.js
   Her dosyanın kullandığı küçük matematik ve yazı fonksiyonları.
   ============================================================= */

function sinirla(x, a, b) { return Math.max(a, Math.min(b, x)); }

// 0..1 arasını yumuşak geçişe çevirir (smoothstep)
function yumusak(x) { x = sinirla(x, 0, 1); return x * x * (3 - 2 * x); }

function rastgeleAralik(a, b) { return a + Math.random() * (b - a); }

function rastgeleSec(dizi) { return dizi[Math.floor(Math.random() * dizi.length)]; }

function karistir(dizi) {
  for (let i = dizi.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [dizi[i], dizi[j]] = [dizi[j], dizi[i]];
  }
  return dizi;
}

// İki açı arasındaki en kısa fark (-π..π)
function aciFarki(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}

function aciKaristir(a, b, k) { return a + aciFarki(b, a) * k; }

// Işık yalnızca denize, yani yukarı doğru dönebilir
function huzmeSinirla(a) {
  a = aciFarki(a, 0);
  if (a > 0) a = a < Math.PI / 2 ? -0.08 : -Math.PI + 0.08;
  return sinirla(a, -Math.PI + 0.08, -0.08);
}

// Ekran açısını pusula kerterizine çevirir (kuzey = 0°, doğu = 90°)
function aciDerece(aci) {
  return Math.round(((aci * 180) / Math.PI + 90 + 360) % 360);
}

// Bir noktanın fenere göre yönü ve uzaklığı (telsiz mesajları için)
function yonBilgisi(x, y) {
  const dx = x - fener.lx, dy = y - fener.ly;
  const derece = aciDerece(Math.atan2(dy, dx));
  const yon = YONLER[Math.round(derece / 45) % 8];
  const mil = Math.max(0.3, Math.hypot(dx, dy) / (25 * u));
  return { derece, ad: yon.ad, yer: yon.yer, mil: sayiYaz(mil, 1) };
}

function sayiYaz(x, basamak = 0) {
  return x.toFixed(basamak).replace('.', ',');
}

function dereceYaz(d) { return String(d).padStart(3, '0') + '°'; }

// Oyun modunun katı: 0.75 → "×0,75", 1 → "×1", 2 → "×2"
function katYazisi(Z) { return '×' + sayiYaz(Z.kat, 2).replace(/,?0+$/, ''); }

function saatYazisi(t) {
  const dakika = (21 * 60 + Math.floor((t / AYAR.saatSuresi) * 60)) % (24 * 60);
  return String(Math.floor(dakika / 60)).padStart(2, '0') + ':' + String(dakika % 60).padStart(2, '0');
}

function sisAdi(s) {
  if (s < 0.35) return 'hafif sis';
  if (s < 0.6) return 'sis';
  if (s < 0.78) return 'yoğun sis';
  return 'kör sis';
}

function renkAlfa(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

// Hep aynı sırayla sayı üreten rastgele (harita her açılışta aynı olsun diye)
function tohumluRastgele(tohum) {
  let s = tohum >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
