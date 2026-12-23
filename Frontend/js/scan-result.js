document.addEventListener('DOMContentLoaded', () => {
  const RING_RADIUS = 66;
  const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS; // ~414.69

  // Data default (dipakai jika belum ada respons backend / mode pratinjau statis)
  const DEFAULT_RESULT = {
    health_score: 88,
    detected_skin_type: 'Kulit Kering',
    acne_category: '',
    skin_issues: ['Acne', 'Chicken Skin'],
    summary_text:
      'Kondisi kulitmu tergolong baik! Fokuskan perawatan pada hidrasi intensif dan eksfoliasi lembut untuk meredakan tekstur chicken skin serta jerawat ringan.',
    primary_advice: 'Hidrasi & Barrier Care'
  };

  const progressWrapper = document.getElementById('progress-wrapper');
  const scoreRing = document.getElementById('score-ring');
  const scoreValue = document.getElementById('score-value');
  const resultBadge = document.getElementById('result-badge');
  const resultSummary = document.getElementById('result-summary');
  const resultSkinType = document.getElementById('result-skin-type');
  const resultIssues = document.getElementById('result-issues');
  const resultAdvice = document.getElementById('result-advice');

  if (!progressWrapper || !scoreRing || !scoreValue) return;

  const prefersReducedMotion = window.matchMedia?.(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  const clampScore = (raw) => {
    const num = Number(raw);
    if (!Number.isFinite(num)) return 0;
    return Math.min(100, Math.max(0, Math.round(num)));
  };

  const parseSkinIssues = (raw) => {
    if (Array.isArray(raw)) {
      return raw.map((item) => String(item).trim()).filter(Boolean);
    }
    if (typeof raw === 'string' && raw.trim()) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.map((item) => String(item).trim()).filter(Boolean);
        }
      } catch {
        return [raw.trim()];
      }
    }
    return [];
  };

  const formatList = (items) => {
    if (items.length === 0) return 'Tidak terdeteksi';
    if (items.length === 1) return items[0];
    if (items.length === 2) return `${items[0]} & ${items[1]}`;
    return `${items.slice(0, -1).join(', ')} & ${items[items.length - 1]}`;
  };

  const getScoreTheme = (score) => {
    if (score >= 80) {
      return { stroke: '#2D7A69', badgeClass: '' };
    }
    if (score >= 60) {
      return { stroke: '#D97706', badgeClass: 'is-warn' };
    }
    return { stroke: '#E11D48', badgeClass: 'is-alert' };
  };

  const animateScoreCounter = (targetScore) => {
    if (prefersReducedMotion || targetScore === 0) {
      scoreValue.textContent = `${targetScore}%`;
      return;
    }

    const duration = 700;
    const startTime = performance.now();

    const step = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      // Cubic ease-out selaras dengan transisi SVG ring
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(targetScore * eased);
      scoreValue.textContent = `${current}%`;

      if (progress < 1) {
        requestAnimationFrame(step);
      }
    };

    requestAnimationFrame(step);
  };

  const renderResult = (data) => {
    const score = clampScore(data.health_score);
    const skinType = String(data.detected_skin_type || 'Tidak terdeteksi').trim();
    const rawIssues = parseSkinIssues(data.skin_issues);
    const acneCategory = String(data.acne_category || '').trim();

    // Hindari duplikasi jika skin_type ikut masuk ke array skin_issues
    const filteredIssues = rawIssues.filter(
      (issue) => issue.toLowerCase() !== skinType.toLowerCase()
    );

    if (
      filteredIssues.length === 0 &&
      acneCategory &&
      acneCategory.toLowerCase() !== 'tidak ada'
    ) {
      filteredIssues.push(acneCategory);
    }

    const issuesLabel = formatList(filteredIssues);
    const badgeItems =
      filteredIssues.length > 0 ? [skinType, ...filteredIssues] : [skinType];
    const theme = getScoreTheme(score);

    // Perbarui konten teks secara aman menggunakan textContent
    if (resultBadge) {
      resultBadge.textContent = formatList(badgeItems);
      resultBadge.classList.remove('is-warn', 'is-alert');
      if (theme.badgeClass) resultBadge.classList.add(theme.badgeClass);
    }
    if (resultSummary && data.summary_text) {
      resultSummary.textContent = String(data.summary_text);
    }
    if (resultSkinType) {
      resultSkinType.textContent = skinType;
    }
    if (resultIssues) {
      resultIssues.textContent = issuesLabel;
    }
    if (resultAdvice && data.primary_advice) {
      resultAdvice.textContent = String(data.primary_advice);
    }

    // Perbarui aksesibilitas & animasi lingkaran progres
    progressWrapper.setAttribute('aria-valuenow', String(score));
    scoreRing.style.strokeDasharray = RING_CIRCUMFERENCE.toFixed(2);
    scoreRing.style.stroke = theme.stroke;

    const targetOffset = RING_CIRCUMFERENCE * (1 - score / 100);

    if (prefersReducedMotion) {
      scoreRing.style.strokeDashoffset = targetOffset.toFixed(2);
    } else {
      scoreRing.style.strokeDashoffset = RING_CIRCUMFERENCE.toFixed(2);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          scoreRing.style.strokeDashoffset = targetOffset.toFixed(2);
        });
      });
    }

    animateScoreCounter(score);
  };

  const loadScanResult = async () => {
    // 1. Cek hasil scan terbaru dari sessionStorage (setelah POST /api/scan)
    try {
      const cached = sessionStorage.getItem('skinsync_last_scan');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && typeof parsed === 'object') {
          renderResult(parsed);
          return;
        }
      }
    } catch {
      // Lanjutkan ke pengecekan API atau fallback default
    }

    // 2. Jika user_id tersimpan, ambil hasil terakhir dari backend REST API
    let userId = null;
    let token = null;
    try {
      userId = localStorage.getItem('skinsync_user_id');
      token = localStorage.getItem('skinsync_token');
    } catch {
      // Abaikan bila storage tidak tersedia
    }

    if (userId) {
      try {
        const headers = token ? { Authorization: `Bearer ${token}` } : {};
        const response = await fetch(
          `/api/scan/latest/${encodeURIComponent(userId)}`,
          { headers }
        );
        if (response.ok) {
          const payload = await response.json();
          if (payload?.success && payload.data) {
            renderResult(payload.data);
            return;
          }
        }
      } catch {
        // Fallback ke data default jika server backend belum berjalan
      }
    }

    // 3. Fallback ke data statis pratinjau
    renderResult(DEFAULT_RESULT);
  };

  loadScanResult();
});