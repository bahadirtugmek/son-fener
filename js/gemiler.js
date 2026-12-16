/* =============================================================
   SON FENER · gemiler.js
   Gemiler, can salları ve limanın kurtarma botu.
   Bir geminin hâlleri:
     kayip    sisin içinde yanlış yere (kıyıya) gidiyor
     yonlu    ışığı gördü, limana dönüyor
     kurtuldu limana girdi
     batti    kayalara ya da karaya vurdu (mürettebat sala biner)
   ============================================================= */

function siradakiIsim() {
  const o = oyun;
  const sira = o.isimNo++;
  return o.isimler[sira % o.isimler.length] + (sira >= o.isimler.length ? ' II' : '');
}

// Gecenin saatine ve fırtınaya göre gelecek geminin türü
function turSec() {
  const o = oyun;
  const tankerVar = o.gemiler.some((g) => g.tur === 'tanker' && (g.durum === 'kayip' || g.durum === 'yonlu'));
  const agirlik = {
    tekne: 0.36,
    yelkenli: 0.16 * (1 - 0.5 * o.firtina),
    yolcu: 0.18,
    yuk: 0.22 + 0.08 * o.firtina,
    tanker: o.p > 0.45 && !tankerVar ? 0.07 : 0,
  };
  let toplam = 0;
  for (const k in agirlik) toplam += agirlik[k];
  let r = Math.random() * toplam;
  for (const k in agirlik) { r -= agirlik[k]; if (r <= 0) return k; }
  return 'tekne';
}

// ozel: { tur, isim, ekip, ariza, dekor }
function gemiDogur(ozel = {}) {
  const o = oyun, W = width, H = height;
  const ilk = o.ilkGemi && !ozel.dekor;
  const tur = ozel.tur || (ilk ? 'tekne' : turSec());
  const T = GEMI_TURLERI[tur];

  // Nereden gelecek: çoğunlukla üstten (kuzeyden), bazen yanlardan
  let x, y;
  if (ilk) {
    // ilk gemi ışığın dışında doğar: oyuncu feneri ona çevirmeyi öğrensin
    x = sinirla(fener.lx + W * (0.22 + Math.random() * 0.1), W * 0.08, W * 0.92);
    y = -4 * u;
  } else if (tur === 'tanker') {
    x = Math.random() < 0.5 ? W * 0.12 : W * 0.88;
    y = -T.boy * u;
  } else {
    const k = Math.random();
    if (k < 0.7) { x = W * (0.05 + Math.random() * 0.9); y = -4 * u; }
    else if (k < 0.85) { x = -4 * u; y = H * (0.05 + Math.random() * 0.3); }
    else { x = W + 4 * u; y = H * (0.05 + Math.random() * 0.3); }
  }

  // Kaybolmuş gemi kıyıda yanlış bir yere gidiyor (limandan uzak bir nokta)
  let hx;
  do {
    hx = ilk ? x + (Math.random() - 0.5) * W * 0.3 : W * (0.05 + Math.random() * 0.9);
    hx = sinirla(hx, W * 0.05, W * 0.95);
  } while (Math.abs(hx - D.lx) < 12 * u);

  const g = {
    tur, T,
    isim: ozel.isim || siradakiIsim(),
    ekip: ozel.ekip || Math.round(rastgeleAralik(T.ekip[0], T.ekip[1])),
    x, y,
    hedefX: hx, hedefY: kiyiY(hx),
    aci: 0,
    hiz: T.hiz * u * (1 + 0.2 * o.firtina) * (ozel.ariza ? 0.85 : 1),
    donus: T.donus * (ozel.ariza ? 0.75 : 1),
    durum: ozel.dekor ? 'yonlu' : 'kayip',
    gorme: 0,                 // 0..1: ışığı fark etmeye ne kadar yakın
    faz: Math.random() * 3,
    tohum: Math.random() * 100,
    batma: 0, kurtulma: 0,
    tehlike: false, uyardi: false,
    kendi: !!ozel.dekor,      // sabah ya da süs gemisi: puana sayılmaz
    cevap: 0, cevapGecikme: 0, yavas: 0,
    sasirdi: false,
    ariza: !!ozel.ariza,
  };
  g.aci = Math.atan2(g.hedefY - y, g.hedefX - x);
  o.gemiler.push(g);

  if (ozel.dekor) return g;
  if (ilk) { o.ipucu = g; o.ilkGemi = false; return g; }
  if (ozel.isim || Math.random() < 0.65) {
    const yon = yonBilgisi(g.x, Math.max(g.y, 0));
    telsiz(g.isim, rastgeleSec(TELSIZ.geldi)(yon), { yon });
    // telsizle haber veren gemi seyir panosuna yazılır (yeri: son telsizdeki kerteriz)
    g.bilinen = true;
    g.sonYon = yon;
  }
  return g;
}

function gemiGuncelle(g, dt) {
  g.faz += dt;
  g.cevap = Math.max(0, g.cevap - dt);
  g.yavas = Math.max(0, g.yavas - dt);
  if (g.cevapGecikme > 0) {
    g.cevapGecikme -= dt;
    if (g.cevapGecikme <= 0) gemiDudugeCevap(g);
  }

  if (g.durum === 'kayip') kayipGemiGuncelle(g, dt);
  else if (g.durum === 'yonlu') yonluGemiGuncelle(g, dt);
  else if (g.durum === 'kurtuldu') {
    // havuzun ortasına süzülüp kaybolur
    g.kurtulma += dt;
    const k = Math.min(1, dt * 1.2);
    g.x += (D.havuzX - g.x) * k;
    g.y += (D.havuzY - g.y) * k;
    if (g.kurtulma > 2.4) g.sil = true;
  } else if (g.durum === 'batti') {
    g.batma += dt;
    if (g.batma > 5) g.sil = true;
  }
}

function kayipGemiGuncelle(g, dt) {
  const o = oyun, T = g.T;
  const pay = T.boy * u * 0.45;

  // Işık gemiye değiyorsa gemi yavaş yavaş ışığı fark eder
  if (isikta(g.x, g.y, pay)) {
    g.gorme += (dt / T.gorme) * (fener.guclu ? 1.6 : 1);
    if (g.gorme >= 1) { gemiGordu(g); return; }
  } else {
    if (sisBankasiIcinde(g.x, g.y) && isikta(g.x, g.y, pay, false)) ipucuGoster('sisBankasi');
    g.gorme = Math.max(0, g.gorme - dt * 0.3);
  }

  // Gün ağarınca kıyıyı kendileri görürler (puana sayılmaz)
  if (o.safak > 0.5) { gemiGordu(g, true); return; }

  // Sisin içinde yalpalayarak yanlış yere gidiyor; düdüğü duyduysa yavaşlar
  const sapma = (noise(g.tohum, o.t * 0.12) - 0.5) * 1.2;
  donusYap(g, Math.atan2(g.hedefY - g.y, g.hedefX - g.x) + sapma, 0.45, dt);
  ilerlet(g, dt, g.yavas > 0 ? 0.35 : 1);
  suruklen(g, dt, 1);

  g.tehlike = tehlikede(g);
  if (g.tehlike && !g.uyardi && g.y > 0) {
    g.uyardi = true;
    if (Math.random() < 0.75) {
      const yon = yonBilgisi(g.x, g.y);
      telsiz(g.isim, rastgeleSec(TELSIZ.tehlike)(yon), { kotu: true, yon });
    }
  }

  const carpma = carptiMi(g, false);
  if (carpma === 'liman') gemiKurtuldu(g);
  else if (carpma) gemiBatti(g, carpma, false);
}

function yonluGemiGuncelle(g, dt) {
  const o = oyun;
  const limanaUzaklik = Math.hypot(g.x - D.lx, g.y - D.ly);

  // Elektrik kesikken mendirek lambaları sönük: limanın ağzına ışık tutulmazsa gemi bocalar
  let hizCarpan = 1.6;
  g.sasirdi = false;
  if (o.elektrikYok && !g.kendi && limanaUzaklik < 16 * u && !isikta(g.x, g.y, g.T.boy * u * 0.5, false)) {
    hizCarpan = 0.25;
    g.sasirdi = true;
    ipucuGoster('karanlikLiman');
  }

  donusYap(g, limanaYon(g), g.donus, dt);
  ilerlet(g, dt, hizCarpan);
  suruklen(g, dt, 0.3);

  if (g.T.boy >= 8 && !g.kendi) {
    // Büyük gemiler ağır döner: kayaya geç kalırsa çarpar
    if (carptiMi(g, true) === 'kaya') { gemiBatti(g, 'kaya', true); return; }
    kiyidanUzakTut(g);
  } else {
    kayadanUzakTut(g);
  }
  if (limanaUzaklik < 2.6 * u) gemiKurtuldu(g);
}

function donusYap(nesne, hedefAci, hiz, dt) {
  nesne.aci += sinirla(aciFarki(hedefAci, nesne.aci), -hiz * dt, hiz * dt);
}

function ilerlet(g, dt, carpan) {
  g.x += Math.cos(g.aci) * g.hiz * carpan * dt;
  g.y += Math.sin(g.aci) * g.hiz * carpan * dt;
}

// Rüzgâr gemiyi sürükler: yelkenli çok, tanker az
function suruklen(g, dt, carpan) {
  const o = oyun;
  const k = g.T.ruzgar * o.ruzgar * 0.08 * u * dt * carpan;
  g.x += o.ruzgarVx * k;
  g.y += o.ruzgarVy * k;
}

// Gemi bir şeye çarptı mı? 'kaya', 'kiyi', 'liman' ya da null
function carptiMi(g, sadeceKaya) {
  const yaricap = g.T.en * u * 0.55;
  const bx = g.x + Math.cos(g.aci) * g.T.boy * u * 0.4;   // geminin burnu
  const by = g.y + Math.sin(g.aci) * g.T.boy * u * 0.4;
  for (const k of D.kayalar) {
    if (Math.hypot(bx - k.x, by - k.y) < k.r * 0.85 + yaricap) return 'kaya';
  }
  if (sadeceKaya) return null;
  if (by > kiyiY(bx) - 0.3 * u) return Math.abs(bx - D.lx) < 3 * u ? 'liman' : 'kiyi';
  return null;
}

// Önümüzdeki birkaç saniyede bir şeye çarpacak mı? (feneri kırmızı ve hızlı yanıp söner)
function tehlikede(g) {
  const cx = Math.cos(g.aci), cy = Math.sin(g.aci);
  for (const s of [1.5, 3, 4.5]) {
    const x = g.x + cx * g.hiz * s, y = g.y + cy * g.hiz * s;
    if (y > kiyiY(x) - u && Math.abs(x - D.lx) > 3 * u) return true;
    for (const k of D.kayalar) if (Math.hypot(x - k.x, y - k.y) < k.r + g.T.en * u) return true;
  }
  return false;
}

// Hedefe giden, kayalardan ve kıyıdan kaçan yön
function rotaHesapla(x, y, tx, ty, kayaPayi) {
  let vx = tx - x, vy = ty - y;
  const d = Math.hypot(vx, vy) || 1;
  vx /= d; vy /= d;
  for (const k of D.kayalar) {
    const dx = x - k.x, dy = y - k.y, dd = Math.hypot(dx, dy) || 1;
    const etki = k.r + kayaPayi;
    if (dd < etki) {
      const s = (1 - dd / etki) * 2.2;
      vx += (dx / dd) * s;
      vy += (dy / dd) * s;
    }
  }
  if (Math.abs(x - D.lx) > 4 * u) {
    const bosluk = kiyiY(x) - y;
    if (bosluk < 7 * u) vy -= (1 - bosluk / (7 * u)) * 2.5;
  }
  return Math.atan2(vy, vx);
}

// Işığı görmüş gemi limana hangi yönden gitsin?
function limanaYon(g) {
  const yan = Math.abs(g.x - D.lx);
  let ty = D.ly;
  // Limanın tam üstündeki koninin dışındaysa önce ağzın önündeki noktaya git
  if (yan > 3 * u && g.y > D.ly - yan) ty = D.ly - 9 * u;
  return rotaHesapla(g.x, g.y, D.lx, ty, (5 + g.T.boy * 0.5) * u);
}

// Küçük gemiler yolu bulduktan sonra kayaya girmez
function kayadanUzakTut(g) {
  for (const k of D.kayalar) {
    const dx = g.x - k.x, dy = g.y - k.y, dd = Math.hypot(dx, dy) || 1;
    const min = k.r + g.T.en * u * 0.7;
    if (dd < min) { g.x = k.x + (dx / dd) * min; g.y = k.y + (dy / dd) * min; }
  }
  kiyidanUzakTut(g);
}

function kiyidanUzakTut(g) {
  if (Math.abs(g.x - D.lx) > 3 * u) {
    const sinir = kiyiY(g.x) - 1.2 * u;
    if (g.y > sinir) g.y = sinir;
  }
}

function gemiDudugeCevap(g) {
  if (g.durum !== 'kayip') return;
  g.cevap = 2.8;              // fenerini parlak yakar
  g.bilinen = true;           // kornasının geldiği yön panoya yazılır
  g.sonYon = yonBilgisi(g.x, g.y);
  const o = oyun;
  o.cevapSayac = (o.cevapSayac || 0) + 1;
  if (o.cevapSayac <= 2) Ses.korna(g.T.boy >= 8, 0.6);   // çok gemi aynı anda korna çalmasın
  if (o.cevapSayac === 1) telsiz(g.isim, rastgeleSec(TELSIZ.duduk), { yon: yonBilgisi(g.x, g.y) });
}

function gemiGordu(g, kendi = false) {
  g.durum = 'yonlu';
  g.gorme = 1;
  g.kendi = kendi;
  g.bilinen = true;
  if (oyun.ipucu === g) oyun.ipucu = null;
  if (kendi) return;
  Ses.korna(g.T.boy >= 8);
  yaziEkle(g.x, g.y - 3 * u, 'Işığı gördü!', RENK.fener);
  telsiz(g.isim, rastgeleSec(TELSIZ.gordu));
}

function gemiKurtuldu(g) {
  const o = oyun;
  g.durum = 'kurtuldu';
  if (g.kendi) return;
  const s = o.istatistik;
  s.kurtarilanGemi++;
  s.kurtarilanCan += g.ekip;
  // Gemiler fenere gaz bırakır (büyük gemi bütün teneke, küçük gemi parça)
  fener.tenekeKesir += g.T.teneke;
  let yeniTeneke = 0;
  while (fener.tenekeKesir >= 1) { fener.tenekeKesir -= 1; fener.teneke++; yeniTeneke++; }
  Ses.liman();
  yaziEkle(D.lx, D.ly - 4 * u, `+${g.ekip} kişi`, RENK.yesil);
  if (yeniTeneke) yaziEkle(D.lx, D.ly - 7 * u, `+${yeniTeneke} teneke`, RENK.fener);
  defterEkle(`${g.isim} (${g.T.ad}, ${g.ekip} kişi) limana girdi.`);
  if (Math.random() < 0.35) telsiz(g.isim, rastgeleSec(TELSIZ.kurtuldu));
}

function gemiBatti(g, neye, yonluyken) {
  const o = oyun, s = o.istatistik;
  g.durum = 'batti';
  g.bilinen = true;
  s.batanGemi++;
  const olen = Math.round(g.ekip * rastgeleAralik(0.15, 0.4));
  const salda = g.ekip - olen;
  s.kaybedilenCan += olen;

  Ses.carpma();
  if (!azHareket) sarsinti = 1;
  for (let i = 0; i < 18; i++) {
    o.parcalar.push({
      x: g.x, y: g.y,
      vx: (Math.random() - 0.5) * 6 * u, vy: (Math.random() - 0.5) * 6 * u,
      t: 0, omur: 1.5 + Math.random() * 1.5, kopuk: i % 2 === 0,
    });
  }
  const olay = neye === 'kiyi' ? 'karaya oturdu' : yonluyken ? 'dönemedi, kayalara vurdu' : 'kayalara vurdu';
  yaziEkle(g.x, g.y - 3 * u, neye === 'kiyi' ? 'Karaya oturdu!' : yonluyken ? 'Dönemedi!' : 'Kayalara vurdu!', RENK.pas);
  defterEkle(`${g.isim} (${g.T.ad}) ${olay}. ${olen} kişi kayıp, ${salda} kişi salda.`, true);
  telsiz(g.isim, rastgeleSec(TELSIZ.batti), { kotu: true, yon: yonBilgisi(g.x, g.y) });
  if (o.ipucu === g) o.ipucu = null;
  if (salda > 0) salOlustur(g, salda);

  if (s.batanGemi >= o.Z.maxKayip && !o.kaybedildi) {
    o.kaybedildi = true;
    o.bitisBekle = 2;   // enkazı biraz görelim, sonra bitiş ekranı
  }
}

/* ---------- Can salları ---------- */

function salOlustur(g, kisi) {
  const s = {
    x: g.x, y: g.y - 2.5 * u, kisi, gemi: g.isim,
    omur: AYAR.salOmur, gorme: 0,
    durum: 'suruklen',      // 'suruklen' | 'goruldu' | 'kayboldu'
    faz: Math.random() * 2, fisek: 0, fisekGecikme: 0, silT: 0,
  };
  // salı kayanın dışına it
  for (const k of D.kayalar) {
    const dx = s.x - k.x, dy = s.y - k.y, dd = Math.hypot(dx, dy) || 1;
    if (dd < k.r + 1.5 * u) { s.x = k.x + (dx / dd) * (k.r + 1.5 * u); s.y = k.y + (dy / dd) * (k.r + 1.5 * u); }
  }
  oyun.saller.push(s);
  ipucuGoster('sal');
}

function salGuncelle(s, dt) {
  const o = oyun;
  s.faz += dt;
  s.fisek = Math.max(0, s.fisek - dt);
  if (s.fisekGecikme > 0) { s.fisekGecikme -= dt; if (s.fisekGecikme <= 0) s.fisek = 3; }

  if (s.durum === 'kayboldu') { s.silT += dt; if (s.silT > 2.5) s.sil = true; return; }

  // Sal soğukta dayanır ama sonsuza kadar değil; rüzgârla kıyıya sürüklenir
  s.omur -= dt;
  const k = o.ruzgar * 0.05 * u * dt;
  s.x = sinirla(s.x + o.ruzgarVx * k, 2 * u, width - 2 * u);
  s.y += o.ruzgarVy * k + 0.12 * u * dt;

  if (s.omur <= 0) { salKaybet(s, 'soğuğa dayanamadı'); return; }
  for (const kaya of D.kayalar) {
    if (Math.hypot(s.x - kaya.x, s.y - kaya.y) < kaya.r * 0.9) { salKaybet(s, 'kayalarda parçalandı'); return; }
  }
  if (s.y > kiyiY(s.x) - 0.6 * u) {
    if (Math.abs(s.x - D.lx) < 4 * u) salKurtuldu(s, 'surukle');
    else salKaybet(s, 'kayalık kıyıya vurdu');
    return;
  }

  if (s.durum === 'suruklen') {
    if (isikta(s.x, s.y, u)) {
      s.gorme += dt / AYAR.salGorme;
      if (s.gorme >= 1) salGoruldu(s);
    } else {
      s.gorme = Math.max(0, s.gorme - dt * 0.3);
    }
  }
}

function salGoruldu(s) {
  s.durum = 'goruldu';
  yaziEkle(s.x, s.y - 2.5 * u, 'Sal görüldü!', RENK.turuncu);
  telsiz('Liman', '“Salı gördük! Kurtarma botu denize iniyor.”', { onemli: true });
  Ses.liman();
}

function salKaybet(s, neden) {
  s.durum = 'kayboldu';
  oyun.istatistik.kaybedilenCan += s.kisi;
  defterEkle(`${s.gemi} salı ${neden}; ${s.kisi} kişi kayıp.`, true);
  yaziEkle(s.x, s.y - 2.5 * u, 'Sal kayboldu', RENK.pas);
}

// nasil: 'bot' (kurtarma botu getirdi), 'surukle' (sal limana sürüklendi), 'sabah' (gün ağarınca bulundu)
function salKurtuldu(s, nasil) {
  s.durum = 'kayboldu';
  s.sil = true;
  const ist = oyun.istatistik;
  ist.kurtarilanCan += s.kisi;
  ist.salKurtarma++;
  const metin = {
    bot: `Kurtarma botu ${s.gemi} salındaki ${s.kisi} kişiyi limana getirdi.`,
    surukle: `${s.gemi} salı limanın önüne sürüklendi; ${s.kisi} kişi kurtuldu.`,
    sabah: `Sabah ışığında ${s.gemi} salı bulundu; ${s.kisi} kişi kurtuldu.`,
  };
  defterEkle(metin[nasil]);
}

/* ---------- Kurtarma botu (limanda bekler, görülen salları toplar) ---------- */

function botGuncelle(dt) {
  const o = oyun;
  if (!o.bot) o.bot = { x: D.havuzX, y: D.havuzY, aci: -Math.PI / 2, durum: 'limanda', hedef: null, kisi: 0, bekle: 0, faz: 0 };
  const b = o.bot;
  b.faz += dt;
  const hiz = AYAR.botHiz * u;

  if (b.durum === 'limanda') {
    b.x = D.havuzX; b.y = D.havuzY;
    const hedef = o.saller.find((s) => s.durum === 'goruldu');
    if (hedef) {
      b.durum = 'gidiyor';
      b.hedef = hedef;
      b.cikiyor = true;
    }
    return;
  }

  if (b.durum === 'gidiyor') {
    if (b.hedef.durum !== 'goruldu' || b.hedef.sil) { b.durum = 'donuyor'; b.hedef = null; return; }
    botSur(b, b.hedef.x, b.hedef.y, hiz, dt);
    if (Math.hypot(b.x - b.hedef.x, b.y - b.hedef.y) < 1.8 * u) { b.durum = 'aliyor'; b.bekle = 1.5; }
  } else if (b.durum === 'aliyor') {
    b.bekle -= dt;
    b.x += (b.hedef.x - b.x) * Math.min(1, dt * 3);
    b.y += (b.hedef.y - b.y) * Math.min(1, dt * 3);
    if (b.hedef.durum !== 'goruldu') { b.durum = 'donuyor'; b.hedef = null; return; }
    if (b.bekle <= 0) {
      b.kisi = b.hedef.kisi;
      b.gemi = b.hedef.gemi;
      b.hedef.durum = 'kayboldu';
      b.hedef.sil = true;
      b.hedef = null;
      b.durum = 'donuyor';
      yaziEkle(b.x, b.y - 2.5 * u, 'Herkes botta', RENK.turuncu);
    }
  } else if (b.durum === 'donuyor') {
    const yan = Math.abs(b.x - D.lx);
    const ty = yan > 3 * u && b.y > D.ly - yan ? D.ly - 6 * u : D.ly;
    botSur(b, D.lx, ty, hiz, dt);
    if (Math.hypot(b.x - D.lx, b.y - D.ly) < 2.4 * u) {
      if (b.kisi) {
        salKurtuldu({ kisi: b.kisi, gemi: b.gemi }, 'bot');
        yaziEkle(D.lx, D.ly - 4 * u, `+${b.kisi} kişi`, RENK.yesil);
        Ses.liman();
      }
      b.kisi = 0;
      b.durum = 'limanda';
    }
  }
}

function botSur(b, tx, ty, hiz, dt) {
  // limandan çıkarken önce ağzın dışına
  if (b.cikiyor) {
    if (b.y < D.ly - 2 * u) b.cikiyor = false;
    else { tx = D.lx; ty = D.ly - 4 * u; }
  }
  donusYap(b, rotaHesapla(b.x, b.y, tx, ty, 4 * u), 3, dt);
  b.x += Math.cos(b.aci) * hiz * dt;
  b.y += Math.sin(b.aci) * hiz * dt;
  for (const k of D.kayalar) {
    const dx = b.x - k.x, dy = b.y - k.y, dd = Math.hypot(dx, dy) || 1;
    if (dd < k.r + u) { b.x = k.x + (dx / dd) * (k.r + u); b.y = k.y + (dy / dd) * (k.r + u); }
  }
  if (!b.cikiyor && Math.abs(b.x - D.lx) > 3 * u) b.y = Math.min(b.y, kiyiY(b.x) - 1.2 * u);
}

/* ---------- Enkaz parçaları ve uçan yazılar ---------- */

function parcalarGuncelle(dt) {
  for (const p of oyun.parcalar) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 1 - 2 * dt;
    p.vy *= 1 - 2 * dt;
    p.t += dt;
  }
  oyun.parcalar = oyun.parcalar.filter((p) => p.t < p.omur);
}

function yaziEkle(x, y, metin, renk) {
  oyun.yazilar.push({ x, y, metin, renk, t: 0 });
}

function yazilarGuncelle(dt) {
  for (const y of oyun.yazilar) y.t += dt;
  oyun.yazilar = oyun.yazilar.filter((y) => y.t < 1.8);
  for (const h of oyun.halkalar) h.t += dt;
  oyun.halkalar = oyun.halkalar.filter((h) => h.t < 2.5);
}
