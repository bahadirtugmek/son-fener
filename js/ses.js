/* =============================================================
   SON FENER · ses.js
   Bütün sesler tarayıcının Web Audio API'siyle kodla üretilir;
   projede hiç ses dosyası yok. Ses, ziyaretçi "Nöbete başla"ya
   basmadan başlamaz.
     ruzgar()  rüzgârın uğultusu (fırtınayla güçlenir)
     korna()   ışığı gören (ya da düdüğe cevap veren) geminin kornası
     liman()   limana giren gemi için çan
     carpma()  kayalara vuran gemi
     gok()     gök gürültüsü
     duduk()   fenerin sis düdüğü
     doldur()  kandile gaz boşaltmak
     sil()     merceği silmek
     cizirti() telsiz paraziti
   ============================================================= */

const Ses = (() => {
  let ctx = null;          // ses motoru
  let ana = null;          // ana ses düğmesi (bütün sesler buradan geçer)
  let gurultu = null;      // 2 saniyelik beyaz gürültü (rüzgâr, dalga, gök için ham madde)
  let ruzgarKazanc = null, ruzgarFiltre = null;
  let acik = true;
  let sonFirtina = -1;
  const ANA_SES = 0.8;

  function gurultuTamponu() {
    const uzunluk = ctx.sampleRate * 2;
    const tampon = ctx.createBuffer(1, uzunluk, ctx.sampleRate);
    const veri = tampon.getChannelData(0);
    for (let i = 0; i < uzunluk; i++) veri[i] = Math.random() * 2 - 1;
    return tampon;
  }

  function gurultuKaynagi(dongu = true) {
    const k = ctx.createBufferSource();
    k.buffer = gurultu;
    k.loop = dongu;
    return k;
  }

  // Yavaşça inip çıkan bir ses seviyesi (LFO)
  function dalgalandir(param, hiz, miktar) {
    const lfo = ctx.createOscillator();
    lfo.frequency.value = hiz;
    const derinlik = ctx.createGain();
    derinlik.gain.value = miktar;
    lfo.connect(derinlik);
    derinlik.connect(param);
    lfo.start();
  }

  function baslat() {
    if (ctx) { ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    ana = ctx.createGain();
    ana.gain.value = acik ? ANA_SES : 0;
    ana.connect(ctx.destination);
    gurultu = gurultuTamponu();

    // Rüzgâr: bant geçiren filtreden geçen gürültü
    const r = gurultuKaynagi();
    ruzgarFiltre = ctx.createBiquadFilter();
    ruzgarFiltre.type = 'bandpass';
    ruzgarFiltre.frequency.value = 450;
    ruzgarFiltre.Q.value = 0.8;
    ruzgarKazanc = ctx.createGain();
    ruzgarKazanc.gain.value = 0.05;
    r.connect(ruzgarFiltre).connect(ruzgarKazanc).connect(ana);
    dalgalandir(ruzgarKazanc.gain, 0.13, 0.03);
    r.start();

    // Dalgalar: kalın, yavaşça kabarıp çekilen uğultu
    const d = gurultuKaynagi();
    const dalgaFiltre = ctx.createBiquadFilter();
    dalgaFiltre.type = 'lowpass';
    dalgaFiltre.frequency.value = 380;
    const dalgaKazanc = ctx.createGain();
    dalgaKazanc.gain.value = 0.12;
    d.connect(dalgaFiltre).connect(dalgaKazanc).connect(ana);
    dalgalandir(dalgaKazanc.gain, 0.09, 0.08);
    d.start(0, 1);
  }

  // Fırtına (0..1) arttıkça rüzgâr güçlenir ve tizleşir
  function ruzgar(firtina) {
    if (!ctx || Math.abs(firtina - sonFirtina) < 0.02) return;
    sonFirtina = firtina;
    const t = ctx.currentTime;
    ruzgarKazanc.gain.setTargetAtTime(0.03 + 0.1 * firtina, t, 0.8);
    ruzgarFiltre.frequency.setTargetAtTime(380 + 700 * firtina, t, 0.8);
  }

  // Gemi kornası: küçük gemiler iki kısa, büyük gemiler bir uzun ve kalın
  function korna(buyuk, guc = 1) {
    if (!ctx) return;
    const t = ctx.currentTime + 0.05;
    const notalar = buyuk ? [[0, 1.2]] : [[0, 0.32], [0.45, 0.32]];
    const f = buyuk ? 78 : 140;
    const seviye = 0.14 * guc;
    for (const [bas, sure] of notalar) {
      const filtre = ctx.createBiquadFilter();
      filtre.type = 'lowpass';
      filtre.frequency.value = 650;
      const k = ctx.createGain();
      k.gain.setValueAtTime(0, t + bas);
      k.gain.linearRampToValueAtTime(seviye, t + bas + 0.06);
      k.gain.setValueAtTime(seviye, t + bas + sure - 0.08);
      k.gain.linearRampToValueAtTime(0, t + bas + sure);
      filtre.connect(k).connect(ana);
      for (const carpan of [1, 1.26]) {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = f * carpan;
        o.connect(filtre);
        o.start(t + bas);
        o.stop(t + bas + sure + 0.05);
      }
    }
  }

  // Tek bir çan vuruşu
  function zil(frekans, gecikme, sure, guc) {
    const t = ctx.currentTime + gecikme;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = frekans;
    const k = ctx.createGain();
    k.gain.setValueAtTime(0.0001, t);
    k.gain.exponentialRampToValueAtTime(guc, t + 0.01);
    k.gain.exponentialRampToValueAtTime(0.0001, t + sure);
    o.connect(k).connect(ana);
    o.start(t);
    o.stop(t + sure + 0.05);
  }

  function liman() {
    if (!ctx) return;
    zil(660, 0, 1.4, 0.12);
    zil(990, 0.02, 1.1, 0.06);
    zil(880, 0.22, 1.4, 0.1);
  }

  function carpma() {
    if (!ctx) return;
    const t = ctx.currentTime;
    // gövdenin kırılması: kısa, boğuk gürültü
    const g = gurultuKaynagi(false);
    const filtre = ctx.createBiquadFilter();
    filtre.type = 'lowpass';
    filtre.frequency.setValueAtTime(1400, t);
    filtre.frequency.exponentialRampToValueAtTime(200, t + 0.7);
    const k = ctx.createGain();
    k.gain.setValueAtTime(0.5, t);
    k.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
    g.connect(filtre).connect(k).connect(ana);
    g.start(t);
    g.stop(t + 0.9);
    // derin bir gümleme
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(90, t);
    o.frequency.exponentialRampToValueAtTime(40, t + 0.5);
    const ok = ctx.createGain();
    ok.gain.setValueAtTime(0.4, t);
    ok.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    o.connect(ok).connect(ana);
    o.start(t);
    o.stop(t + 0.7);
  }

  function gok(firtina) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const g = gurultuKaynagi(false);
    const filtre = ctx.createBiquadFilter();
    filtre.type = 'lowpass';
    filtre.frequency.value = 160;
    const k = ctx.createGain();
    const guc = 0.35 + 0.4 * firtina;
    k.gain.setValueAtTime(0.0001, t);
    k.gain.exponentialRampToValueAtTime(guc, t + 0.12);
    k.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
    g.connect(filtre).connect(k).connect(ana);
    g.start(t, Math.random());
    g.stop(t + 2.7);
  }

  // Sis düdüğü: önce yüksek, sonra kalın iki tonlu, uzun bir "boo-ooh"
  function duduk() {
    if (!ctx) return;
    const t = ctx.currentTime + 0.03;
    const filtre = ctx.createBiquadFilter();
    filtre.type = 'lowpass';
    filtre.frequency.setValueAtTime(900, t);
    filtre.frequency.linearRampToValueAtTime(420, t + 2.2);
    const k = ctx.createGain();
    k.gain.setValueAtTime(0, t);
    k.gain.linearRampToValueAtTime(0.22, t + 0.15);
    k.gain.setValueAtTime(0.22, t + 1.9);
    k.gain.linearRampToValueAtTime(0, t + 2.4);
    filtre.connect(k).connect(ana);
    for (const carpan of [1, 1.5, 2.01]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(180 * carpan, t);
      o.frequency.setValueAtTime(180 * carpan, t + 0.9);
      o.frequency.exponentialRampToValueAtTime(118 * carpan, t + 1.1);
      o.connect(filtre);
      o.start(t);
      o.stop(t + 2.5);
    }
  }

  // Teneke boşaltılırken: gaz akışının gurultusu ve sonunda kapak sesi
  function doldur() {
    if (!ctx) return;
    const t = ctx.currentTime;
    const g = gurultuKaynagi(false);
    const filtre = ctx.createBiquadFilter();
    filtre.type = 'bandpass';
    filtre.frequency.value = 900;
    filtre.Q.value = 3;
    const k = ctx.createGain();
    k.gain.setValueAtTime(0.0001, t);
    k.gain.exponentialRampToValueAtTime(0.08, t + 0.3);
    k.gain.setValueAtTime(0.08, t + 2.6);
    k.gain.exponentialRampToValueAtTime(0.0001, t + 3);
    // akışın "lıkır lıkır"ı: filtre frekansı saniyede yedi kez inip çıkar
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 7;
    const derinlik = ctx.createGain();
    derinlik.gain.value = 180;
    lfo.connect(derinlik).connect(filtre.frequency);
    lfo.start(t);
    lfo.stop(t + 3.1);
    g.connect(filtre).connect(k).connect(ana);
    g.start(t, Math.random());
    g.stop(t + 3.1);
    zil(1250, 3, 0.25, 0.05);
  }

  // Mercek silinirken: bez sürtünmesi (kısa, tekrar eden hışırtılar)
  function sil() {
    if (!ctx) return;
    for (let i = 0; i < 5; i++) {
      const t = ctx.currentTime + i * 0.42;
      const g = gurultuKaynagi(false);
      const filtre = ctx.createBiquadFilter();
      filtre.type = 'highpass';
      filtre.frequency.value = 2500;
      const k = ctx.createGain();
      k.gain.setValueAtTime(0.0001, t);
      k.gain.exponentialRampToValueAtTime(0.05, t + 0.12);
      k.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      g.connect(filtre).connect(k).connect(ana);
      g.start(t, Math.random());
      g.stop(t + 0.4);
    }
  }

  // Telsiz cızırtısı: mesaj gelmeden önce kısa bir parazit
  function cizirti() {
    if (!ctx) return;
    const t = ctx.currentTime;
    const g = gurultuKaynagi(false);
    const filtre = ctx.createBiquadFilter();
    filtre.type = 'bandpass';
    filtre.frequency.value = 1800;
    filtre.Q.value = 1.2;
    const k = ctx.createGain();
    k.gain.setValueAtTime(0.0001, t);
    k.gain.exponentialRampToValueAtTime(0.045, t + 0.03);
    k.gain.setValueAtTime(0.045, t + 0.16);
    k.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    g.connect(filtre).connect(k).connect(ana);
    g.start(t, Math.random());
    g.stop(t + 0.3);
  }

  // Gece bitince: sabahsa üç çan, değilse tek, uzun bir korna
  function bitis(sabah) {
    if (!ctx) return;
    ruzgar(0);
    if (sabah) {
      zil(523, 0, 2, 0.1);
      zil(659, 0.35, 2, 0.09);
      zil(784, 0.7, 2.6, 0.09);
    } else {
      korna(true);
    }
  }

  function duraklat() { if (ctx) ctx.suspend(); }
  function devam() { if (ctx) ctx.resume(); }

  function acKapat() {
    acik = !acik;
    if (ana) ana.gain.setTargetAtTime(acik ? ANA_SES : 0, ctx.currentTime, 0.05);
    return acik;
  }

  return { baslat, ruzgar, korna, liman, carpma, gok, duduk, doldur, sil, cizirti, bitis, duraklat, devam, acKapat };
})();
