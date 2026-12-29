(() => {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const page = (location.pathname.split('/').pop() || '').toLowerCase();
  const isCamera = page.includes('scan-camera');
  const COLORS = ['#F07890', '#FFA3B5', '#6ECDB8', '#FDE68A', '#FFFFFF'];

  const haptic = (p) => { try { if (navigator.vibrate) navigator.vibrate(p); } catch {} };
  const loadScript = (src) => new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = src; s.async = true; s.onload = res; s.onerror = rej;
    document.head.appendChild(s);
  });
  const loadWithFallback = (urls) => urls.reduce(
    (p, url) => p.catch(() => loadScript(url)),
    Promise.reject()
  );

  const burstSparkles = (x, y, count = 8) => {
    for (let i = 0; i < count; i++) {
      const s = document.createElement('span');
      s.className = 'ss-spark' + (i % 2 === 0 ? ' ss-spark--star' : '');
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const dist = 22 + Math.random() * 28, sz = 6 + Math.random() * 5;
      s.style.width = sz + 'px'; s.style.height = sz + 'px';
      s.style.background = COLORS[i % COLORS.length];
      s.style.setProperty('--x0', (x - sz / 2) + 'px');
      s.style.setProperty('--y0', (y - sz / 2) + 'px');
      s.style.setProperty('--x1', (x + Math.cos(ang) * dist - sz / 2) + 'px');
      s.style.setProperty('--y1', (y + Math.sin(ang) * dist - sz / 2) + 'px');
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 660);
    }
  };

  const TAP_SEL = 'button,a,.btn-primary,.chip,.option-chip,.selection-chip,.quick-card,.cta-card,.scan-card,.ingredient-card,.routine-item,.history-item,.menu-item,.faq-item,[role="button"]';
  const SPARK_SEL = '.btn-primary,.cta-card,.chip,.option-chip,.selection-chip,#shutter-btn,input[type="checkbox"],.routine-item,.avc-apply';

  const spawnRipple = (el, x, y) => {
    const r = el.getBoundingClientRect();
    if (r.width < 20 || r.height < 20 || r.width > 440) return;
    const cs = getComputedStyle(el);
    if (cs.position === 'static' || cs.overflow !== 'hidden') el.classList.add('ss-ripple-host');
    const size = Math.max(r.width, r.height) * 0.72;
    const dot = document.createElement('span');
    dot.className = 'ss-ripple';
    dot.style.width = size + 'px'; dot.style.height = size + 'px';
    dot.style.left = (x - r.left - size / 2) + 'px';
    dot.style.top = (y - r.top - size / 2) + 'px';
    el.appendChild(dot);
    setTimeout(() => dot.remove(), 600);
  };

  let pressedEl = null;
  const clearPress = () => {
    if (!pressedEl) return;
    const el = pressedEl; pressedEl = null;
    if (window.gsap) {
      window.gsap.to(el, { scale: 1, duration: 0.38, ease: 'elastic.out(1, 0.55)', overwrite: 'auto', clearProps: 'transform' });
    } else {
      el.classList.remove('ss-pressed');
    }
  };

  document.addEventListener('pointerdown', (e) => {
    const el = e.target.closest(TAP_SEL);
    if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
    pressedEl = el;
    if (window.gsap) {
      window.gsap.to(el, { scale: 0.94, duration: 0.12, ease: 'power2.out', overwrite: 'auto' });
    } else {
      el.classList.add('ss-tap', 'ss-pressed');
    }
    spawnRipple(el, e.clientX, e.clientY);
    if (el.matches(SPARK_SEL)) {
      burstSparkles(e.clientX, e.clientY, el.matches('.btn-primary,#shutter-btn') ? 10 : 6);
      haptic([10, 24, 12]);
    } else { haptic(8); }
  }, { passive: true });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => window.addEventListener(ev, clearPress, { passive: true }));

  document.addEventListener('change', (e) => {
    const inp = e.target;
    if (inp?.type !== 'checkbox') return;
    const row = inp.closest('.routine-item,label,li') || inp;
    if (window.gsap) {
      window.gsap.fromTo(row, { scale: 0.95 }, { scale: 1, duration: 0.45, ease: 'elastic.out(1, 0.5)', clearProps: 'transform' });
    } else {
      row.classList.remove('ss-pop'); void row.offsetWidth; row.classList.add('ss-pop');
    }
    if (inp.checked) {
      const r = inp.getBoundingClientRect();
      burstSparkles(r.left + r.width / 2, r.top + r.height / 2, 9);
      haptic([12, 28, 16]);
    }
  });

  window.addEventListener('pageshow', () => document.body.classList.remove('ss-leaving'));
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
    const href = a.getAttribute('href') || '';
    if (!href || href.startsWith('#') || href.startsWith('javascript:') || href.startsWith('mailto:') || /^https?:/i.test(href)) return;
    e.preventDefault();
    document.body.classList.add('ss-leaving');
    setTimeout(() => { window.location.href = a.href; }, 160);
  });

  const loadGsap = async () => {
    if (!window.gsap) {
      await loadWithFallback([
        'https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js',
        'https://unpkg.com/gsap@3.12.5/dist/gsap.min.js'
      ]);
    }
    if (window.gsap && !window.ScrollTrigger) {
      await loadWithFallback([
        'https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/ScrollTrigger.min.js',
        'https://unpkg.com/gsap@3.12.5/dist/ScrollTrigger.min.js'
      ]);
    }
  };
  const loadLenis = async () => {
    if (window.Lenis) return;
    await loadWithFallback([
      'https://cdn.jsdelivr.net/npm/lenis@1.1.18/dist/lenis.min.js',
      'https://unpkg.com/lenis@1.1.18/dist/lenis.min.js'
    ]);
  };

  if (isCamera) { loadGsap().catch(() => {}); return; }

  const bar = document.createElement('div');
  bar.className = 'ss-scroll-bar';
  bar.innerHTML = '<div class="ss-scroll-bar__fill"></div>';
  document.body.appendChild(bar);
  const fill = bar.firstElementChild;

  const REV_SEL = '.card,.cta-card,.scan-card,.quick-card,.tip-card,.daily-tip,.ska-card,.ska-item,.ingredient-card,.routine-item,.history-item,.progress-card,.comparison-card,.menu-item,.faq-item,.detail-card,.result-card,.stat-card,article';

  const initMotion = async () => {
    const hdr = document.querySelector('header, .top-header, .page-header');
    const hero = document.querySelector('.cta-card, .hero-card, .score-card, .summary-card');
    await Promise.allSettled([loadLenis(), loadGsap()]);

    const gsap = window.gsap, ST = window.ScrollTrigger;
    let lenis = null;
    if (typeof window.Lenis === 'function' && !window.SkinSyncLenis) {
      lenis = new window.Lenis({
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true, syncTouch: true, syncTouchLerp: 0.085,
        touchMultiplier: 1.25, wheelMultiplier: 0.95,
        prevent: (n) => Boolean(n?.closest?.('.avc-backdrop,.modal,[role="dialog"],[data-lenis-prevent],input[type="range"],textarea,select'))
      });
      window.SkinSyncLenis = lenis;
    }

    if (gsap && ST) {
      gsap.registerPlugin(ST);
      document.documentElement.classList.add('ss-gsap-active');

      // Sinkronkan Lenis + GSAP Ticker (1 loop 60fps tanpa jitter)
      if (lenis) {
        lenis.on('scroll', ST.update);
        gsap.ticker.add((time) => { lenis.raf(time * 1000); });
        gsap.ticker.lagSmoothing(0);
      }

      // Reading progress bar (GPU scaleX scrub)
      gsap.to(fill, { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.15 } });

      // Dynamic frosted header saat mulai scroll
      if (hdr && getComputedStyle(hdr).position === 'sticky') {
        ST.create({
          start: 'top -12',
          onEnter: () => hdr.classList.add('ss-scrolled-header'),
          onLeaveBack: () => hdr.classList.remove('ss-scrolled-header')
        });
      }

      // Subtle scrub parallax pada kartu hero/CTA
      if (hero) {
        gsap.to(hero, {
          y: -14, ease: 'none',
          scrollTrigger: { trigger: hero, start: 'top 25%', end: 'bottom top', scrub: 0.45 }
        });
      }

      // ScrollTrigger.batch untuk kartu statis & hasil fetch API dinamis
      const bound = new WeakSet();
      const collectTargets = (root = document) => {
        const list = [];
        if (root !== document && root.matches?.(REV_SEL)) list.push(root);
        root.querySelectorAll?.(REV_SEL).forEach((el) => list.push(el));
        return list.filter((el) => {
          if (bound.has(el) || el.closest('nav,header,[role="dialog"],.modal,.avc-backdrop')) return false;
          if (el.querySelector(REV_SEL)) return false;
          bound.add(el);
          return true;
        });
      };

      const animateTargets = (els) => {
        if (!els.length) return;
        const inView = [], below = [];
        const vh = window.innerHeight;
        els.forEach((el) => (el.getBoundingClientRect().top < vh * 0.94 ? inView : below).push(el));

        if (inView.length) {
          gsap.fromTo(inView,
            { opacity: 0, y: 20, scale: 0.96 },
            { opacity: 1, y: 0, scale: 1, duration: 0.56, stagger: 0.06, ease: 'back.out(1.25)', clearProps: 'transform,opacity' }
          );
        }
        if (below.length) {
          gsap.set(below, { opacity: 0, y: 28, scale: 0.96 });
          ST.batch(below, {
            start: 'top 92%',
            once: true,
            onEnter: (batch) => gsap.to(batch, {
              opacity: 1, y: 0, scale: 1, duration: 0.58, stagger: 0.065,
              ease: 'back.out(1.25)', overwrite: 'auto', clearProps: 'transform,opacity'
            })
          });
        }
      };

      animateTargets(collectTargets(document));

      let refTimer = null;
      const scheduleRefresh = () => { clearTimeout(refTimer); refTimer = setTimeout(() => ST.refresh(), 120); };
      new MutationObserver((muts) => {
        const added = [];
        muts.forEach((m) => m.addedNodes.forEach((n) => {
          if (n.nodeType === 1) added.push(...collectTargets(n));
        }));
        if (added.length) { animateTargets(added); scheduleRefresh(); }
      }).observe(document.body, { childList: true, subtree: true });
      window.addEventListener('load', scheduleRefresh);
    } else {
      // Fallback ringan jika offline / CDN GSAP gagal dimuat
      const onScroll = () => {
        const y = window.scrollY || document.documentElement.scrollTop || 0;
        const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        fill.style.transform = 'scaleX(' + (max > 24 ? Math.min(1, y / max) : 0) + ')';
        if (hdr && getComputedStyle(hdr).position === 'sticky') hdr.classList.toggle('ss-scrolled-header', y > 12);
      };
      if (lenis) {
        lenis.on('scroll', onScroll);
        const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
        requestAnimationFrame(raf);
      } else { window.addEventListener('scroll', onScroll, { passive: true }); }
      onScroll();
    }

    // Smooth anchor scroll via Lenis
    if (lenis) {
      document.addEventListener('click', (e) => {
        const a = e.target.closest('a[href^="#"]');
        const id = a?.getAttribute('href');
        if (id && id.length > 1) {
          const target = document.querySelector(id);
          if (target) { e.preventDefault(); lenis.scrollTo(target, { offset: -16 }); }
        }
      });
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initMotion);
  else initMotion();
})();
