/* =============================================================
   SON FENER · gece.js
   Gecenin akışı: fırtına eğrisi, rüzgâr yönü, görüş, sis bankası,
   şimşek, saatli olaylar ve duruma göre çıkan ipuçları.
   ============================================================= */

// Rüzgârın aktığı yön (ekran açısı). Poyraz kuzeydoğudan eser, güneybatıya akar.
const RUZGAR_POYRAZ = Math.atan2(1, -1);
const RUZGAR_KARAYEL = Math.atan2(1, 1);

// Fırtına 03:00 civarında en sert hâline gelir, sabaha doğru diner (0..1)
function firtinaEgrisi(p) {
  return p < 0.72 ? yumusak(p / 0.72) : 1 - 0.45 * ((p - 0.72) / 0.28);
}

function ilerleme() { return sinirla(oyun.t / (AYAR.saatSuresi * AYAR.geceSaati), 0, 1); }

function gecenSaat() { return oyun.t / AYAR.saatSuresi; }

function ruzgarAyarla(aci) {
  oyun.ruzgarAci = aci;
  oyun.ruzgarVx = Math.cos(aci);
  oyun.ruzgarVy = Math.sin(aci);
}

function havaGuncelle(dt) {
  const o = oyun;
  o.p = ilerleme();
  o.firtina = firtinaEgrisi(o.p);
  o.sis = sinirla((0.15 + 0.7 * o.firtina) * o.Z.sis, 0, 0.95);
  o.ruzgar = Math.round(2 + o.firtina * 7);                 // bofor

  // 02:00'den sonra rüzgâr poyrazdan karayele döner
  const donus = yumusak((gecenSaat() - 5) / 0.6);
  ruzgarAyarla(aciKaristir(RUZGAR_POYRAZ, RUZGAR_KARAYEL, donus));
  o.ruzgarAdi = donus < 0.5 ? 'Poyraz' : 'Karayel';

  o.safak = yumusak((o.p - 0.9) / 0.1);
  o.gorus = Math.max(0.2, (1 - o.sis) * 3.2);               // görüş mesafesi (mil)

  sisBankasiGuncelle(dt);
  simsekGuncelle(dt);
}

/* ---------- Sis bankası: içini yalnızca güçlü ışık deler ---------- */

function sisBankasiBaslat() {
  const W = width, H = height;
  const r = 0.22 * Math.hypot(W, H);
  const hiz = (W + 2 * r) / 80;   // ekranı yaklaşık 80 saniyede geçer
  oyun.sisBankasi = { x: W + r * 0.7, y: H * 0.18, r, vx: -hiz, vy: hiz * 0.22 };
}

function sisBankasiGuncelle(dt) {
  const b = oyun.sisBankasi;
  if (!b) return;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  if (b.x < -b.r * 1.2) oyun.sisBankasi = null;
}

function sisBankasiIcinde(x, y) {
  const b = oyun.sisBankasi;
  return !!b && Math.hypot(x - b.x, (y - b.y) * 1.25) < b.r * 0.85;
}

/* ---------- Şimşek ---------- */

function simsekGuncelle(dt) {
  const o = oyun;
  o.sonrakiSimsek -= dt;
  if (durum === 'oyun' && o.firtina > 0.35 && o.sonrakiSimsek <= 0) {
    o.simsek = 1;
    o.ikinciSimsek = 0.16;                       // şimşek iki kez çakar
    o.gokGecikme = 0.5 + Math.random() * 0.9;    // gök gürültüsü biraz sonra gelir
    o.sonrakiSimsek = (9 + Math.random() * 12) / (0.4 + o.firtina);
  }
  if (o.ikinciSimsek > 0) {
    o.ikinciSimsek -= dt;
    if (o.ikinciSimsek <= 0) o.simsek = Math.max(o.simsek, 0.75);
  }
  if (o.gokGecikme > 0) {
    o.gokGecikme -= dt;
    if (o.gokGecikme <= 0) Ses.gok(o.firtina);
  }
  o.simsek = Math.max(0, o.simsek - dt * 3.2);
}

/* ---------- Saatli olaylar ---------- */

function olaylariIsle() {
  const o = oyun;
  while (o.olayNo < OLAYLAR.length && gecenSaat() >= OLAYLAR[o.olayNo].saat) {
    const olay = OLAYLAR[o.olayNo++];
    olayBandi(olay.baslik, olay.metin, olay.tur === 'mesaj' ? 'bilgi' : 'olay');
    telsiz(olay.kim, olay.metin, { onemli: true, sessiz: true });
    defterEkle(olay.baslik + '.', false, true);

    if (olay.tur === 'yolcu') o.bekleyenler.push({ t: o.t + 8, tur: 'yolcu', isim: 'Kerpe', ekip: 38 });
    if (olay.tur === 'elektrik') o.elektrikYok = true;
    if (olay.tur === 'elektrikGeldi') o.elektrikYok = false;
    if (olay.tur === 'sisBankasi') sisBankasiBaslat();
    if (olay.tur === 'tanker') o.bekleyenler.push({ t: o.t + 2, tur: 'tanker', isim: 'Demir Yıldız', ekip: 22, ariza: true });
  }

  // Zamanı gelen özel gemiler (Kerpe, Demir Yıldız)
  for (const b of o.bekleyenler) {
    if (!b.dogdu && o.t >= b.t) {
      b.dogdu = true;
      gemiDogur(b);
    }
  }
}

/* ---------- İpuçları: her biri bir gecede bir kez ---------- */

function ipucuGoster(anahtar) {
  if (durum !== 'oyun' || oyun.ipuclari.has(anahtar)) return;
  oyun.ipuclari.add(anahtar);
  olayBandi('İpucu', IPUCLARI[anahtar], 'ipucu');
}

function ipucuKontrol() {
  const f = fener, o = oyun;
  if (f.gaz < 35 && !f.islem) ipucuGoster(f.teneke > 0 ? 'gaz' : 'gazYok');
  if (f.mercek < 60) ipucuGoster('mercek');
  if (f.kol < 30) ipucuGoster('kol');
  if (f.duduk >= 100 && o.t > 20) {
    const menzil = isikMenzili();
    const uzakta = o.gemiler.some((g) => g.durum === 'kayip' && g.y > 0 &&
      Math.hypot(g.x - f.lx, g.y - f.ly) > menzil * 0.95);
    if (uzakta) ipucuGoster('duduk');
  }
}
