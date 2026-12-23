document.addEventListener('DOMContentLoaded', () => {
  const SVG_NS = 'http://www.w3.org/2000/svg';

  // Data pratinjau default (selaras dengan skema tabel `scans` SQLite)
  const DEFAULT_HISTORY = [
    {
      id: 3,
      created_at: '2026-12-16T09:30:00',
      health_score: 88,
      detected_skin_type: 'Kulit Kering',
      acne_category: 'Acne Ringan',
      skin_issues: ['Acne', 'Chicken Skin'],
      summary_text:
        'Kondisi kulitmu tergolong baik! Fokuskan perawatan pada hidrasi intensif dan eksfoliasi lembut untuk meredakan tekstur chicken skin serta jerawat ringan.',
      primary_advice: 'Hidrasi & Barrier Care',
      short_note: 'Lebih Lembap'
    },
    {
      id: 2,
      created_at: '2026-12-09T09:15:00',
      health_score: 85,
      detected_skin_type: 'Kulit Kering',
      acne_category: 'Tidak Ada',
      skin_issues: [],
      summary_text:
        'Kelembapan kulit mulai meningkat dibanding minggu sebelumnya. Pertahankan pelembap kaya Ceramide dan sunscreen harian.',
      primary_advice: 'Kunci Kelembapan',
      short_note: 'Cukup Terhidrasi'
    },
    {
      id: 1,
      created_at: '2026-12-02T08:45:00',
      health_score: 82,
      detected_skin_type: 'Kulit Sensitif',
      acne_category: 'Tidak Ada',
      skin_issues: ['Kering', 'Kemerahan'],
      summary_text:
        'Kulit tampak sedikit kering dengan kemerahan ringan. Gunakan pembersih lembut tanpa pewangi dan fokus memperkuat skin barrier.',
      primary_advice: 'Tenangkan & Hidrasi',
      short_note: 'Kering & Kemerahan'
    }
  ];

  const emptySection = document.getElementById('progress-empty');
  const contentSection = document.getElementById('progress-content');
  const trendSubtitle = document.getElementById('trend-subtitle');
  const trendBadge = document.getElementById('trend-badge');
  const trendChart = document.getElementById('trend-chart');
  const compareCard = document.getElementById('compare-card');
  const compareDeltaBadge = document.getElementById('compare-delta-badge');
  const beforeDateEl = document.getElementById('before-date');
  const beforeScoreEl = document.getElementById('before-score');
  const beforeNoteEl = document.getElementById('before-note');
  const afterBoxEl = document.getElementById('after-box');
  const afterDateEl = document.getElementById('after-date');
  const afterScoreEl = document.getElementById('after-score');
  const afterNoteEl = document.getElementById('after-note');
  const historyListEl = document.getElementById('history-list');
  const btnNotif = document.getElementById('btn-notif');
  const toastEl = document.getElementById('toast');

  if (!emptySection || !contentSection || !trendChart || !historyListEl) return;

  let currentHistory = [];
  let latestSummaryToast = 'Belum ada catatan tren terbaru.';
  let toastTimer = null;

  const showToast = (message) => {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2800);
  };

  // === Helper Format Tanggal, Skor & Kondisi ===
  const clampScore = (raw) => {
    const num = Number(raw);
    if (!Number.isFinite(num)) return 0;
    return Math.min(100, Math.max(0, Math.round(num)));
  };

  const parseDate = (raw) => {
    if (!raw) return new Date();
    // Tangani format SQLite 'YYYY-MM-DD HH:MM:SS' agar kompatibel di semua browser
    const normalized = typeof raw === 'string' ? raw.replace(' ', 'T') : raw;
    const parsed = new Date(normalized);
    return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  };

  const formatShortDate = (raw) => {
    try {
      return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short'
      }).format(parseDate(raw));
    } catch {
      return '-';
    }
  };

  const formatFullDate = (raw) => {
    try {
      return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      }).format(parseDate(raw));
    } catch {
      return '-';
    }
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

  const buildConditionLabel = (scan) => {
    const skinType = String(scan.detected_skin_type || 'Analisis Kulit').trim();
    const issues = parseSkinIssues(scan.skin_issues).filter(
      (issue) => issue.toLowerCase() !== skinType.toLowerCase()
    );
    if (issues.length === 0) return skinType;
    return `${skinType} & ${issues[0]}`;
  };

  const isSafeImagePath = (path) => {
    if (typeof path !== 'string') return false;
    const trimmed = path.trim();
    return (
      trimmed.startsWith('/uploads/') ||
      trimmed.startsWith('uploads/') ||
      trimmed.startsWith('../') ||
      trimmed.startsWith('data:image/')
    );
  };

  const createSvgEl = (tag, attrs = {}) => {
    const node = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([key, val]) => node.setAttribute(key, String(val)));
    return node;
  };

  // === Render Grafik Garis SVG Secara Dinamis ===
  const renderTrendChart = (chronologicalScans, isAlertTrend) => {
    // Tampilkan maksimal 5 titik terbaru agar label tanggal tetap rapi di layar mobile
    const pointsData = chronologicalScans.slice(-5);
    trendChart.textContent = '';

    // 3 garis kisi horizontal
    [88, 54, 20].forEach((y) => {
      trendChart.appendChild(
        createSvgEl('line', { x1: 24, y1: y, x2: 296, y2: y, class: 'chart-grid' })
      );
    });

    const scores = pointsData.map((s) => clampScore(s.health_score));
    const minVal = Math.min(...scores);
    const maxVal = Math.max(...scores);
    const pad = Math.max(2, Math.round((maxVal - minVal) * 0.25));
    const rangeMin = Math.max(0, minVal - pad);
    const rangeMax = Math.min(100, Math.max(rangeMin + 10, maxVal + pad));

    const leftX = 44;
    const rightX = 276;
    const topY = 22;
    const bottomY = 86;

    const coords = pointsData.map((scan, index) => {
      const score = clampScore(scan.health_score);
      const x =
        pointsData.length === 1
          ? 160
          : leftX + ((rightX - leftX) * index) / (pointsData.length - 1);
      const ratio = (score - rangeMin) / (rangeMax - rangeMin);
      const y = bottomY - ratio * (bottomY - topY);
      return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)), score, scan };
    });

    if (coords.length >= 2) {
      const polyPoints = coords.map((pt) => `${pt.x},${pt.y}`).join(' ');
      trendChart.appendChild(
        createSvgEl('polyline', { points: polyPoints, class: 'chart-line' })
      );
    }

    coords.forEach((pt, idx) => {
      const isLatest = idx === coords.length - 1;
      const pointClass = isLatest
        ? isAlertTrend
          ? 'chart-point chart-point--alert'
          : 'chart-point chart-point--latest'
        : 'chart-point';

      trendChart.appendChild(
        createSvgEl('circle', {
          cx: pt.x,
          cy: pt.y,
          r: isLatest ? 7 : 6,
          class: pointClass
        })
      );

      const labelText =
        pointsData.length > 3
          ? `${formatShortDate(pt.scan.created_at)}`
          : `${formatShortDate(pt.scan.created_at)} (${pt.score}%)`;

      const textEl = createSvgEl('text', {
        x: pt.x,
        y: 112,
        'text-anchor': 'middle',
        class: isLatest ? 'chart-label chart-label--latest' : 'chart-label'
      });
      textEl.textContent = labelText;
      trendChart.appendChild(textEl);
    });

    const ariaParts = coords.map(
      (pt) => `${formatShortDate(pt.scan.created_at)} ${pt.score}%`
    );
    trendChart.setAttribute(
      'aria-label',
      `Grafik tren skor kesehatan kulit: ${ariaParts.join(', ')}`
    );
  };

  // === Render Daftar Riwayat Bertanggal (Dapat Diklik) ===
  const createHistoryRow = (scan, index) => {
    const score = clampScore(scan.health_score);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'history-item';
    btn.dataset.historyIndex = String(index);

    const left = document.createElement('div');
    left.className = 'history-item__left';

    const avatar = document.createElement('span');
    avatar.className = 'history-avatar';
    avatar.setAttribute('aria-hidden', 'true');

    const appendFallbackIcon = () => {
      avatar.textContent = '';
      const icon = document.createElement('span');
      icon.className = 'material-symbols-outlined history-avatar__icon';
      icon.textContent = 'face_retouching_natural';
      avatar.appendChild(icon);
    };

    if (isSafeImagePath(scan.image_path)) {
      const img = document.createElement('img');
      img.className = 'history-avatar__img';
      img.src = scan.image_path;
      img.alt = `Foto scan ${formatFullDate(scan.created_at)}`;
      img.addEventListener('error', appendFallbackIcon);
      avatar.appendChild(img);
    } else {
      appendFallbackIcon();
    }

    const meta = document.createElement('div');
    meta.className = 'history-item__meta';

    const dateSpan = document.createElement('span');
    dateSpan.className = 'history-item__date';
    dateSpan.textContent = formatFullDate(scan.created_at);

    const condSpan = document.createElement('span');
    condSpan.className = 'history-item__condition';
    condSpan.textContent = buildConditionLabel(scan);

    meta.appendChild(dateSpan);
    meta.appendChild(condSpan);
    left.appendChild(avatar);
    left.appendChild(meta);

    const right = document.createElement('div');
    right.className = 'history-item__right';

    const scoreSpan = document.createElement('span');
    scoreSpan.className =
      score >= 80
        ? 'history-item__score'
        : score >= 60
          ? 'history-item__score is-warn'
          : 'history-item__score is-alert';
    scoreSpan.textContent = `${score}%`;

    const chevron = document.createElement('span');
    chevron.className = 'material-symbols-outlined history-item__chevron';
    chevron.setAttribute('aria-hidden', 'true');
    chevron.textContent = 'chevron_right';

    right.appendChild(scoreSpan);
    right.appendChild(chevron);

    btn.appendChild(left);
    btn.appendChild(right);
    return btn;
  };

  // === Render Keseluruhan Halaman Progress ===
  const renderProgress = (historyRaw, apiMeta = {}) => {
    // Urutkan terbaru -> terlama untuk daftar riwayat
    const newestFirst = [...historyRaw].sort(
      (a, b) => parseDate(b.created_at).getTime() - parseDate(a.created_at).getTime()
    );
    currentHistory = newestFirst;

    // 1. Kondisi 0 scan: Empty State
    if (newestFirst.length === 0) {
      emptySection.hidden = false;
      contentSection.hidden = true;
      latestSummaryToast = 'Belum ada riwayat scan. Mulai scan pertamamu yuk!';
      return;
    }

    emptySection.hidden = true;
    contentSection.hidden = false;

    const chronological = [...newestFirst].reverse();
    const oldest = chronological[0];
    const latest = chronological[chronological.length - 1];

    // 2. Kondisi 1 scan: Baseline Awal
    if (newestFirst.length === 1) {
      if (trendSubtitle) trendSubtitle.textContent = '1 scan tercatat';
      if (trendBadge) {
        trendBadge.textContent = 'Baseline Awal';
        trendBadge.classList.remove('is-alert');
        trendBadge.classList.add('is-neutral');
      }
      if (compareCard) compareCard.hidden = true;

      renderTrendChart(chronological, false);
      latestSummaryToast = `Baseline awal kulitmu: ${clampScore(latest.health_score)}%. Lakukan scan berikutnya untuk melihat tren!`;
    } else {
      // 3. Kondisi >= 2 scan: Hitung delta & status tren
      const computedDelta = clampScore(latest.health_score) - clampScore(oldest.health_score);
      const delta = Number.isFinite(Number(apiMeta.score_delta))
        ? Math.round(Number(apiMeta.score_delta))
        : computedDelta;

      const deltaSign = delta > 0 ? `+${delta}%` : `${delta}%`;
      const trendStatus =
        apiMeta.trend_status ||
        (delta > 0 ? 'Membaik' : delta < 0 ? 'Perlu Perhatian' : 'Stabil');
      const isAlert = delta < 0 || trendStatus.toLowerCase().includes('perhatian');
      const isNeutral = !isAlert && (delta === 0 || trendStatus.toLowerCase().includes('stabil'));

      if (trendSubtitle) {
        trendSubtitle.textContent = `${Math.min(newestFirst.length, 5)} scan terakhir`;
      }

      const applyBadgeStyle = (el, text) => {
        if (!el) return;
        el.textContent = text;
        el.classList.remove('is-neutral', 'is-alert');
        if (isAlert) el.classList.add('is-alert');
        else if (isNeutral) el.classList.add('is-neutral');
      };

      applyBadgeStyle(
        trendBadge,
        isNeutral ? trendStatus : `${trendStatus} (${deltaSign})`
      );
      applyBadgeStyle(compareDeltaBadge, delta === 0 ? '0%' : deltaSign);

      if (compareCard) compareCard.hidden = false;
      if (beforeDateEl) beforeDateEl.textContent = `Sebelum (${formatShortDate(oldest.created_at)})`;
      if (beforeScoreEl) beforeScoreEl.textContent = `${clampScore(oldest.health_score)}%`;
      if (beforeNoteEl) beforeNoteEl.textContent = oldest.short_note || buildConditionLabel(oldest);

      if (afterDateEl) afterDateEl.textContent = `Sesudah (${formatShortDate(latest.created_at)})`;
      if (afterScoreEl) afterScoreEl.textContent = `${clampScore(latest.health_score)}%`;
      if (afterNoteEl) afterNoteEl.textContent = latest.short_note || buildConditionLabel(latest);
      if (afterBoxEl) {
        afterBoxEl.classList.remove('is-neutral', 'is-alert');
        if (isAlert) afterBoxEl.classList.add('is-alert');
        else if (isNeutral) afterBoxEl.classList.add('is-neutral');
      }

      renderTrendChart(chronological, isAlert);
      latestSummaryToast = `Tren kulitmu saat ini: ${trendStatus} (${deltaSign}).`;
    }

    // Render daftar riwayat yang dapat diklik
    historyListEl.textContent = '';
    newestFirst.forEach((scan, idx) => {
      historyListEl.appendChild(createHistoryRow(scan, idx));
    });
  };

  // Klik item riwayat -> buka detail di scan-result.html
  historyListEl.addEventListener('click', (event) => {
    const button = event.target.closest('.history-item');
    if (!button) return;

    const index = Number(button.dataset.historyIndex);
    const selectedScan = currentHistory[index];
    if (!selectedScan) return;

    try {
      sessionStorage.setItem('skinsync_last_scan', JSON.stringify(selectedScan));
    } catch {
      // Tetap lanjutkan navigasi
    }
    window.location.href = 'scan-result.html';
  });

  // Tombol notifikasi header menampilkan ringkasan tren terakhir
  btnNotif?.addEventListener('click', () => {
    showToast(latestSummaryToast);
  });

  // Muat data dari REST API (/api/progress/:userId) -> fallback data pratinjau
  const loadProgress = async () => {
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
        const response = await fetch(`/api/progress/${encodeURIComponent(userId)}`, { headers });
        if (response.ok) {
          const payload = await response.json();
          if (payload?.success && payload.data && Array.isArray(payload.data.history)) {
            renderProgress(payload.data.history, {
              trend_status: payload.data.trend_status,
              score_delta: payload.data.score_delta
            });
            return;
          }
        }
      } catch {
        // Fallback ke data pratinjau lokal jika server backend belum berjalan
      }
    }

    renderProgress(DEFAULT_HISTORY);
  };

  loadProgress();
});