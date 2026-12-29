(() => {
  const initHero = async () => {
    const hdr = document.querySelector('header');
    if (!hdr || hdr.classList.contains('ss-hero-curved')) return;

    // Bungkus isi header lama ke baris atas agar badge status rapi di bawahnya
    const topRow = document.createElement('div');
    topRow.className = 'ss-hero-top-row';
    while (hdr.firstChild) topRow.appendChild(hdr.firstChild);

    const bg = document.createElement('div');
    bg.className = 'ss-hero-bg';
    bg.setAttribute('aria-hidden', 'true');

    const scrim = document.createElement('div');
    scrim.className = 'ss-hero-scrim';
    scrim.setAttribute('aria-hidden', 'true');

    // Pilih sapaan berdasarkan jam perangkat
    const hr = new Date().getHours();
    const timeMeta = hr < 11
      ? { icon: 'wb_sunny', label: 'Selamat Pagi' }
      : hr < 15 ? { icon: 'light_mode', label: 'Selamat Siang' }
      : hr < 18 ? { icon: 'wb_twilight', label: 'Selamat Sore' }
      : { icon: 'bedtime', label: 'Selamat Malam' };

    let skinType = 'Siap Perawatan';
    try {
      const id = JSON.parse(localStorage.getItem('skinsync_identity') || '{}');
      if (id.skin_type) skinType = 'Kulit ' + id.skin_type;
    } catch {}

    const pills = document.createElement('div');
    pills.className = 'ss-hero-pills';
    pills.innerHTML =
      '<span class="ss-hero-pill ss-hero-pill--coral"><span class="material-symbols-outlined">' + timeMeta.icon + '</span>' + timeMeta.label + '</span>' +
      '<span class="ss-hero-pill" id="ss-hero-skin-pill"><span class="material-symbols-outlined">face_5</span>' + skinType + '</span>' +
      '<span class="ss-hero-pill ss-hero-pill--mint" id="ss-hero-score-pill"><span class="material-symbols-outlined">auto_awesome</span>Siap Scan</span>';

    hdr.classList.add('ss-hero-curved');
    hdr.append(bg, scrim, topRow, pills);

    // Full-bleed otomatis mengikuti padding container induk (max-width 430px)
    const pStyle = hdr.parentElement ? getComputedStyle(hdr.parentElement) : null;
    if (pStyle) {
      const pt = parseFloat(pStyle.paddingTop) || 0;
      const pl = parseFloat(pStyle.paddingLeft) || 0;
      const pr = parseFloat(pStyle.paddingRight) || 0;
      if (pt) hdr.style.marginTop = -pt + 'px';
      if (pl) hdr.style.marginLeft = -pl + 'px';
      if (pr) hdr.style.marginRight = -pr + 'px';
      if (pl || pr) hdr.style.width = 'calc(100% + ' + (pl + pr) + 'px)';
    }

    // Muat gambar hero-banner.jpg (fallback otomatis ke .png jika disimpan sebagai PNG)
    const setBg = (urls) => {
      if (!urls.length) return;
      const [first, ...rest] = urls;
      const test = new Image();
      test.onload = () => { bg.style.backgroundImage = 'url("' + first + '")'; };
      test.onerror = () => setBg(rest);
      test.src = first;
    };
    setBg(['../assets/hero-banner.jpg', '../assets/hero-banner.png']);

    // Sinkronkan skor scan terakhir & tipe kulit dari Backend API jika tersedia
    try {
      const uid = localStorage.getItem('skinsync_user_id');
      const token = localStorage.getItem('skinsync_token');
      if (uid && token) {
        const res = await fetch('/api/scan/latest/' + encodeURIComponent(uid), {
          headers: { Authorization: 'Bearer ' + token }
        });
        if (res.ok) {
          const json = await res.json();
          const d = json?.data;
          if (d?.health_score != null) {
            const scoreEl = document.getElementById('ss-hero-score-pill');
            if (scoreEl) scoreEl.innerHTML = '<span class="material-symbols-outlined">auto_awesome</span>Skor ' + d.health_score + '%';
          }
          if (d?.detected_skin_type) {
            const skinEl = document.getElementById('ss-hero-skin-pill');
            if (skinEl) skinEl.innerHTML = '<span class="material-symbols-outlined">face_5</span>' + d.detected_skin_type;
          }
        }
      }
    } catch {}

    // Parallax GSAP + ScrollTrigger (tunggu motion.js selesai memuat GSAP)
    let tries = 0;
    const attachParallax = () => {
      if (window.gsap && window.ScrollTrigger) {
        window.gsap.fromTo(pills.children,
          { opacity: 0, y: 12, scale: 0.92 },
          { opacity: 1, y: 0, scale: 1, duration: 0.5, stagger: 0.08, ease: 'back.out(1.4)', clearProps: 'transform,opacity' }
        );
        window.gsap.to(bg, {
          y: 36, scale: 1.1, ease: 'none',
          scrollTrigger: { trigger: hdr, start: 'top top', end: 'bottom top', scrub: 0.35 }
        });
      } else if (++tries < 25) {
        setTimeout(attachParallax, 180);
      }
    };
    attachParallax();
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initHero);
  else initHero();
})();
