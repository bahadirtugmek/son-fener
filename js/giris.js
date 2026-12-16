/* =============================================================
   SON FENER · giris.js
   Giriş sitesi: gemi kataloğu (kodla çizilen gemi portreleri),
   gecenin fırtına grafiği, olay çizelgesi, zorluk seçimi, en iyi
   skorlar ve kaydırma animasyonları (GSAP + ScrollTrigger).
   Sayfa kaydırıldıkça arkadaki haritada fırtına da sertleşir.
   ============================================================= */

let kaydirma = 0;   // sayfanın ne kadarı kaydırıldı (0..1)

function kaydirmaOrani() { return kaydirma; }

function girisKur() {
  gemiKataloguKur();
  geceGrafigiCiz();
  olayListesiKur();
  zorlukKur();
  enIyiGoster();

  const menu = document.getElementById('ustMenu');
  const kaydir = () => {
    const tavan = document.documentElement.scrollHeight - window.innerHeight;
    kaydirma = tavan > 0 ? sinirla(window.scrollY / tavan, 0, 1) : 0;
    menu.classList.toggle('dolu', window.scrollY > 40);
  };
  window.addEventListener('scroll', kaydir, { passive: true });
  kaydir();

  menuIsaretle();
  document.getElementById('nobetForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const secili = document.querySelector('input[name="zorluk"]:checked');
    geceBaslat(secili ? secili.value : 'firtina');
  });

  animasyonlariKur();
}

/* ---------- Gemi kataloğu ---------- */

function gemiKataloguKur() {
  const kap = document.getElementById('gemiKatalog');
  const olcek = 19;   // bütün gemiler aynı ölçekte: 1 u = 19 piksel
  for (const [tur, T] of Object.entries(GEMI_TURLERI)) {
    const kart = document.createElement('article');
    kart.className = 'gemi-kart ortaya-kart';

    const tuval = document.createElement('canvas');
    tuval.className = 'gemi-portre';
    tuval.setAttribute('role', 'img');
    tuval.setAttribute('aria-label', `${T.baslik} çizimi, yukarıdan`);
    const g = 240, y = 92, d = Math.min(2, window.devicePixelRatio || 1);
    tuval.width = g * d;
    tuval.height = y * d;
    const c = tuval.getContext('2d');
    c.scale(d, d);
    // deniz ve gemi izi
    c.fillStyle = RENK.deniz;
    c.fillRect(0, 0, g, y);
    c.strokeStyle = 'rgba(170, 205, 235, 0.16)';
    c.lineWidth = 1.5;
    for (let i = 0; i < 9; i++) {
      const dx = (i * 53) % g, dy = 12 + ((i * 37) % (y - 20));
      c.beginPath();
      c.moveTo(dx, dy);
      c.quadraticCurveTo(dx + 8, dy - 3, dx + 16, dy);
      c.stroke();
    }
    const L = T.boy * olcek, E = T.en * olcek;
    c.save();
    c.translate(g / 2 + 10, y / 2);
    c.strokeStyle = 'rgba(232, 238, 242, 0.35)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-L * 0.45, -E * 0.3); c.lineTo(-L * 0.62 - 30, -E * 0.95);
    c.moveTo(-L * 0.45, E * 0.3); c.lineTo(-L * 0.62 - 30, E * 0.95);
    c.stroke();
    gemiSekliCiz(c, tur, L, E);
    c.restore();
    // ölçek çizgisi
    c.fillStyle = 'rgba(232, 238, 242, 0.55)';
    c.font = '600 10px "IBM Plex Mono", monospace';
    c.fillText(T.metre, 10, y - 10);

    const baslik = document.createElement('h3');
    baslik.textContent = T.baslik;
    const aciklama = document.createElement('p');
    aciklama.textContent = T.aciklama;

    const bilgi = document.createElement('dl');
    bilgi.className = 'gemi-bilgi';
    const satirlar = [
      ['Mürettebat', `${T.ekip[0]}–${T.ekip[1]} kişi`],
      ['Hız', T.hizYazi],
      ['Dümen', T.donusYazi],
      ['Rüzgârda kayma', T.surukYazi],
      ['Işığı fark etme', `${sayiYaz(T.gorme, 1)} sn`],
      ['Fenere bıraktığı', T.teneke >= 1 ? `${T.teneke} teneke` : `${Math.round(1 / T.teneke)} gemide 1 teneke`],
    ];
    for (const [ad, deger] of satirlar) {
      const satir = document.createElement('div');
      const dt = document.createElement('dt');
      dt.textContent = ad;
      const dd = document.createElement('dd');
      dd.textContent = deger;
      satir.append(dt, dd);
      bilgi.append(satir);
    }
    kart.append(tuval, baslik, aciklama, bilgi);
    kap.append(kart);
  }
}

/* ---------- Gecenin grafiği (SVG) ---------- */

function geceGrafigiCiz() {
  const svg = document.getElementById('geceGrafik');
  const G = 800, Y = 240, sol = 40, sag = 20, ust = 34, alt = 34;
  const gx = (saat) => sol + (saat / AYAR.geceSaati) * (G - sol - sag);
  const gy = (deger) => Y - alt - deger * (Y - ust - alt);
  const ns = 'http://www.w3.org/2000/svg';
  const ekle = (ad, ozellikler, metin) => {
    const e = document.createElementNS(ns, ad);
    for (const k in ozellikler) e.setAttribute(k, ozellikler[k]);
    if (metin) e.textContent = metin;
    svg.append(e);
    return e;
  };

  // saat çizgileri
  for (let s = 0; s <= AYAR.geceSaati; s++) {
    ekle('line', { x1: gx(s), y1: ust - 8, x2: gx(s), y2: Y - alt, class: 'izgara' });
    ekle('text', { x: gx(s), y: Y - 12, class: 'eksen', 'text-anchor': 'middle' }, String((21 + s) % 24).padStart(2, '0'));
  }
  ekle('line', { x1: sol, y1: Y - alt, x2: G - sag, y2: Y - alt, class: 'eksen-cizgi' });

  // eğriler: fırtına ve sis (Fırtına gecesi için)
  let firtinaYolu = '', sisYolu = '';
  for (let i = 0; i <= 100; i++) {
    const p = i / 100, f = firtinaEgrisi(p);
    const x = gx(p * AYAR.geceSaati).toFixed(1);
    firtinaYolu += `${i ? 'L' : 'M'}${x} ${gy(f).toFixed(1)} `;
    sisYolu += `${i ? 'L' : 'M'}${x} ${gy(0.15 + 0.7 * f).toFixed(1)} `;
  }
  ekle('path', { d: `${firtinaYolu}L${gx(AYAR.geceSaati)} ${gy(0)} L${gx(0)} ${gy(0)} Z`, class: 'alan-firtina' });
  ekle('path', { d: sisYolu, class: 'cizgi-sis' });
  ekle('path', { d: firtinaYolu, class: 'cizgi-firtina', id: 'firtinaCizgisi' });

  // olaylar: numaralı işaretler
  OLAYLAR.forEach((olay, i) => {
    const x = gx(olay.saat);
    ekle('line', { x1: x, y1: 18, x2: x, y2: Y - alt, class: 'olay-cizgi' });
    ekle('circle', { cx: x, cy: 16, r: 10, class: 'olay-nokta' });
    ekle('text', { x, y: 20, class: 'olay-no', 'text-anchor': 'middle' }, String(i + 1));
  });
  ekle('text', { x: gx(0.72 * AYAR.geceSaati), y: gy(0.45), class: 'etiket-svg', 'text-anchor': 'middle' }, 'en sert: 9 bofor');
}

function olayListesiKur() {
  const ol = document.getElementById('olayListe');
  OLAYLAR.forEach((olay, i) => {
    const li = document.createElement('li');
    li.className = 'ortaya-kart';
    const no = document.createElement('span');
    no.className = 'olay-sira';
    no.textContent = String(i + 1);
    const zaman = document.createElement('time');
    zaman.textContent = saatYazisi(olay.saat * AYAR.saatSuresi);
    const baslik = document.createElement('h3');
    baslik.textContent = olay.baslik;
    const metin = document.createElement('p');
    metin.textContent = olay.metin;
    const kim = document.createElement('span');
    kim.className = 'olay-kim';
    kim.textContent = olay.kim;
    li.append(no, zaman, baslik, metin, kim);
    ol.append(li);
  });
}

/* ---------- Zorluk seçimi ve en iyi skorlar ---------- */

function zorlukKur() {
  const kap = document.getElementById('zorlukListe');
  let kayitli = 'firtina';
  try { kayitli = localStorage.getItem('sonFener.zorluk') || 'firtina'; } catch (e) { /* gizli sekme */ }
  if (!ZORLUK[kayitli]) kayitli = 'firtina';

  for (const [anahtar, Z] of Object.entries(ZORLUK)) {
    const etiket = document.createElement('label');
    etiket.className = 'zorluk';
    const girdiKutusu = document.createElement('input');
    girdiKutusu.type = 'radio';
    girdiKutusu.name = 'zorluk';
    girdiKutusu.value = anahtar;
    girdiKutusu.checked = anahtar === kayitli;
    girdiKutusu.addEventListener('change', () => {
      try { localStorage.setItem('sonFener.zorluk', anahtar); } catch (e) { /* gizli sekme */ }
    });
    // kart: mod adı ve katı (Zor ×2), gecenin adı, açıklama, sayılar
    const ad = document.createElement('strong');
    ad.textContent = Z.ad;
    const kat = document.createElement('span');
    kat.className = Z.kat > 1 ? 'zorluk-kat zor' : 'zorluk-kat';
    kat.textContent = katYazisi(Z);
    ad.append(kat);
    const geceAdi = document.createElement('span');
    geceAdi.className = 'zorluk-gece';
    geceAdi.textContent = Z.gece;
    const aciklama = document.createElement('span');
    aciklama.className = 'zorluk-metin';
    aciklama.textContent = Z.aciklama;
    const sayilar = document.createElement('span');
    sayilar.className = 'zorluk-sayi';
    sayilar.textContent = `Hata hakkı ${Z.maxKayip} · Teneke ${Z.teneke} · Gemi, tuz, gaz ${katYazisi(Z)}`;
    etiket.append(girdiKutusu, ad, geceAdi, aciklama, sayilar);
    kap.append(etiket);
  }
}

function enIyiGoster() {
  const kap = document.getElementById('enIyiListe');
  kap.textContent = '';
  const satirlar = [];
  for (const [anahtar, Z] of Object.entries(ZORLUK)) {
    const k = enIyiOku(anahtar);
    if (k) satirlar.push(`${Z.ad} (${Z.gece}): ${k.can} kişi · ${k.rutbe}`);
  }
  if (!satirlar.length) return;
  const baslik = document.createElement('span');
  baslik.className = 'etiket';
  baslik.textContent = 'Bu tarayıcıdaki en iyi nöbetler';
  kap.append(baslik);
  for (const s of satirlar) {
    const p = document.createElement('p');
    p.textContent = s;
    kap.append(p);
  }
}

/* ---------- Üst menüde hangi bölümdeysek o işaretlenir ---------- */

function menuIsaretle() {
  if (!('IntersectionObserver' in window)) return;
  const linkler = [...document.querySelectorAll('.menu a')];
  const gozcu = new IntersectionObserver((girdiler) => {
    for (const g of girdiler) {
      if (!g.isIntersecting) continue;
      for (const a of linkler) {
        if (a.getAttribute('href') === '#' + g.target.id) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      }
    }
  }, { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('.bolum').forEach((b) => gozcu.observe(b));
}

/* ---------- GSAP: kaydırınca beliren bölümler ---------- */

function animasyonlariKur() {
  if (azHareket || !window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  gsap.from('.ortaya-ilk', { y: 28, opacity: 0, duration: 1.1, ease: 'power3.out', stagger: 0.12, delay: 0.2 });

  gsap.utils.toArray('.ortaya').forEach((e) => {
    gsap.from(e, {
      y: 40, opacity: 0, duration: 0.9, ease: 'power2.out',
      scrollTrigger: { trigger: e, start: 'top 85%', once: true },
    });
  });

  ScrollTrigger.batch('.ortaya-kart', {
    start: 'top 90%',
    once: true,
    onEnter: (kartlar) => gsap.from(kartlar, { y: 36, opacity: 0, duration: 0.7, ease: 'power2.out', stagger: 0.08 }),
  });

  // defter kayıtları satır satır yazılıyormuş gibi
  gsap.from('.kayit', {
    x: -24, opacity: 0, duration: 0.6, ease: 'power2.out', stagger: 0.18,
    scrollTrigger: { trigger: '.defter-sayfa', start: 'top 75%', once: true },
  });

  // fırtına çizgisi kaydırdıkça çizilir
  const cizgi = document.getElementById('firtinaCizgisi');
  if (cizgi) {
    const uzunluk = cizgi.getTotalLength();
    gsap.fromTo(cizgi, { strokeDasharray: uzunluk, strokeDashoffset: uzunluk }, {
      strokeDashoffset: 0, ease: 'none',
      scrollTrigger: { trigger: '#geceGrafik', start: 'top 85%', end: 'bottom 45%', scrub: true },
    });
  }

  // açılıştaki başlık kaydırınca yavaşça yukarı kayar ve söner
  gsap.to('.kahraman-ic', {
    y: -80, opacity: 0.15, ease: 'none',
    scrollTrigger: { trigger: '.kahraman', start: 'top top', end: 'bottom top', scrub: true },
  });
}

function girisYenile() {
  enIyiGoster();
  if (window.ScrollTrigger) ScrollTrigger.refresh();
}
