document.addEventListener('DOMContentLoaded', () => {
  if (window.SkinSyncAPI && !window.SkinSyncAPI.requireAuth()) return;

  const RING_RADIUS = 66;
  const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

  const DEFAULT_RESULT = {
    health_score: 0,
    detected_skin_type: 'Belum ada data',
    acne_category: 'Tidak Ada',
    skin_issues: [],
    summary_text: 'Belum ada hasil pemindaian wajah. Silakan lakukan scan terlebih dahulu.',
    primary_advice: 'Mulai Scan Wajah'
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

  const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // Overlay Loading & Error ("Coba Analisis Ulang") sesuai spesifikasi FR-04 & flow.md
  let overlayEl = document.getElementById('scan-status-overlay');
  const ensureOverlay = () => {
    if (overlayEl) return overlayEl;
    overlayEl = document.createElement('div');
    overlayEl.id = 'scan-status-overlay';
    overlayEl.style.cssText =
      'position:fixed;inset:0;background:rgba(255,240,242,0.94);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:24px;z-index:9998;font-family:"Plus Jakarta Sans","Inter",sans-serif;';
    overlayEl.hidden = true;
    document.body.appendChild(overlayEl);
    return overlayEl;
  };

  const showLoadingOverlay = () => {
    const el = ensureOverlay();
    el.innerHTML = `
      <div style="width:100%;max-width:340px;background:#FFFFFF;border-radius:24px;padding:28px 22px;text-align:center;border:1px solid #F3DDE1;box-shadow:0 12px 32px rgba(240,120,144,0.16);">
        <div style="width:52px;height:52px;margin:0 auto 14px;border-radius:50%;border:4px solid #FFE0E7;border-top-color:#F07890;animation:skinsyncSpin 0.9s linear infinite;"></div>
        <h2 style="margin:0 0 8px;font-size:18px;font-weight:700;color:#2D2A32;">Menganalisis Kulitmu...</h2>
        <p style="margin:0;font-size:13px;line-height:1.5;color:#7A7280;">AI sedang memeriksa kondisi kulit dan menyiapkan rekomendasi bahan yang aman untukmu.</p>
      </div>
      <style>@keyframes skinsyncSpin{to{transform:rotate(360deg)}}</style>
    `;
    el.hidden = false;
  };

  const showErrorOverlay = (message, onRetry) => {
    const el = ensureOverlay();
    el.innerHTML = `
      <div style="width:100%;max-width:340px;background:#FFFFFF;border-radius:24px;padding:26px 22px;text-align:center;border:1px solid #F3DDE1;box-shadow:0 12px 32px rgba(240,120,144,0.18);">
        <div style="width:52px;height:52px;margin:0 auto 12px;border-radius:50%;background:#FFF0F2;color:#E11D48;display:flex;align-items:center;justify-content:center;font-size:26px;font-weight:700;">!</div>
        <h2 style="margin:0 0 8px;font-size:18px;font-weight:700;color:#2D2A32;">Analisis Gagal</h2>
        <p id="scan-err-msg" style="margin:0 0 18px;font-size:13px;line-height:1.5;color:#7A7280;"></p>
        <div style="display:flex;flex-direction:column;gap:10px;">
          <button type="button" id="btn-retry-analysis"
            style="height:46px;border-radius:999px;border:none;background:#F07890;color:#FFFFFF;font-size:14px;font-weight:700;cursor:pointer;">
            Coba Analisis Ulang
          </button>
          <a href="scan-camera.html"
            style="height:44px;border-radius:999px;border:1px solid #F3DDE1;background:#FFF0F2;color:#2D2A32;font-size:14px;font-weight:600;display:flex;align-items:center;justify-content:center;text-decoration:none;">
            Ambil Foto Ulang
          </a>
        </div>
      </div>
    `;
    const msgEl = el.querySelector('#scan-err-msg');
    if (msgEl) msgEl.textContent = message || 'Terjadi kendala saat menghubungi AI. Foto kamu masih tersimpan.';
    el.querySelector('#btn-retry-analysis')?.addEventListener('click', onRetry);
    el.hidden = false;
  };

  const hideOverlay = () => {
    if (overlayEl) overlayEl.hidden = true;
  };

  const dataUrlToBlob = (dataUrl) => {
    const [header, base64] = dataUrl.split(',');
    const mimeMatch = header.match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type: mime });
  };

  const clampScore = (raw) => {
    const num = Number(raw);
    if (!Number.isFinite(num)) return 0;
    return Math.min(100, Math.max(0, Math.round(num)));
  };

  const parseSkinIssues = (raw) => {
    if (Array.isArray(raw)) return raw.map((item) => String(item).trim()).filter(Boolean);
    if (typeof raw === 'string' && raw.trim()) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.map((item) => String(item).trim()).filter(Boolean);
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
    if (score >= 80) return { stroke: '#2D7A69', badgeClass: '' };
    if (score >= 60) return { stroke: '#D97706', badgeClass: 'is-warn' };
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
      const eased = 1 - Math.pow(1 - progress, 3);
      scoreValue.textContent = `${Math.round(targetScore * eased)}%`;
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  const renderResult = (data) => {
    const score = clampScore(data.health_score);
    const skinType = String(data.detected_skin_type || 'Tidak terdeteksi').trim();
    const rawIssues = parseSkinIssues(data.skin_issues);
    const acneCategory = String(data.acne_category || '').trim();

    const filteredIssues = rawIssues.filter(
      (issue) => issue.toLowerCase() !== skinType.toLowerCase()
    );
    if (filteredIssues.length === 0 && acneCategory && acneCategory.toLowerCase() !== 'tidak ada') {
      filteredIssues.push(acneCategory);
    }

    const issuesLabel = formatList(filteredIssues);
    const badgeItems = filteredIssues.length > 0 ? [skinType, ...filteredIssues] : [skinType];
    const theme = getScoreTheme(score);

    if (resultBadge) {
      resultBadge.textContent = formatList(badgeItems);
      resultBadge.classList.remove('is-warn', 'is-alert');
      if (theme.badgeClass) resultBadge.classList.add(theme.badgeClass);
    }
    if (resultSummary && data.summary_text) resultSummary.textContent = String(data.summary_text);
    if (resultSkinType) resultSkinType.textContent = skinType;
    if (resultIssues) resultIssues.textContent = issuesLabel;
    if (resultAdvice && data.primary_advice) resultAdvice.textContent = String(data.primary_advice);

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

  // Kirim foto ke POST /api/scan (foto tetap tersimpan jika gagal agar bisa Coba Analisis Ulang)
  const analyzePendingCapture = async (pendingDataUrl) => {
    const userId = localStorage.getItem('skinsync_user_id');
    const token = localStorage.getItem('skinsync_token');
    if (!userId || !token) {
      window.location.replace('login.html');
      return;
    }

    showLoadingOverlay();
    try {
      const formData = new FormData();
      formData.append('user_id', userId);
      formData.append('image', dataUrlToBlob(pendingDataUrl), 'face-scan.jpg');

      const response = await fetch('/api/scan', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      const payload = await response.json().catch(() => ({}));

      if (!response.ok || !payload.success || !payload.data) {
        showErrorOverlay(
          payload.message || 'Gagal menganalisis foto wajah. Coba analisis ulang.',
          () => analyzePendingCapture(pendingDataUrl)
        );
        return;
      }

      sessionStorage.removeItem('skinsync_pending_capture');
      sessionStorage.setItem('skinsync_last_scan', JSON.stringify(payload.data));
      hideOverlay();
      renderResult(payload.data);
    } catch {
      showErrorOverlay(
        'Koneksi ke server terputus. Pastikan backend aktif lalu coba analisis ulang.',
        () => analyzePendingCapture(pendingDataUrl)
      );
    }
  };

  const loadScanResult = async () => {
    // 1. Jika ada foto baru dari scan-camera.html -> langsung kirim ke POST /api/scan
    const pendingCapture = sessionStorage.getItem('skinsync_pending_capture');
    if (pendingCapture && pendingCapture.startsWith('data:image/')) {
      await analyzePendingCapture(pendingCapture);
      return;
    }

    // 2. Cek hasil scan terbaru dari sessionStorage
    try {
      const cached = sessionStorage.getItem('skinsync_last_scan');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && typeof parsed === 'object') {
          renderResult(parsed);
          return;
        }
      }
    } catch {}

    // 3. Ambil hasil terakhir dari backend REST API
    const userId = localStorage.getItem('skinsync_user_id');
    const token = localStorage.getItem('skinsync_token');
    if (userId) {
      try {
        const headers = token ? { Authorization: `Bearer ${token}` } : {};
        const response = await fetch(`/api/scan/latest/${encodeURIComponent(userId)}`, { headers });
        if (response.ok) {
          const payload = await response.json();
          if (payload?.success && payload.data) {
            renderResult(payload.data);
            return;
          }
        }
      } catch {}
    }

    renderResult(DEFAULT_RESULT);
  };

  loadScanResult();
});
