(() => {
  const VIEW = 280, CROP_D = 240, OUT = 512;
  let modal, canvas, ctx, zRange, zValEl, rRange, rValEl;
  let img = null, targetInput = null, bypass = false;
  let zoom = 1, angle = 0, ox = 0, oy = 0, base = 1;
  const ptrs = new Map();
  let lx = 0, ly = 0, pDist = 0, pZoom = 1, pMx = 0, pMy = 0;

  const normAngle = (a) => {
    const v = (((a + 180) % 360) + 360) % 360 - 180;
    return v === -180 ? 180 : Math.round(v);
  };

  const clampPan = () => {
    if (!img) return;
    const dw = img.naturalWidth * base * zoom, dh = img.naturalHeight * base * zoom;
    const rad = (angle * Math.PI) / 180;
    const bw = (Math.abs(dw * Math.cos(rad)) + Math.abs(dh * Math.sin(rad))) / 2;
    const bh = (Math.abs(dw * Math.sin(rad)) + Math.abs(dh * Math.cos(rad))) / 2;
    const mx = Math.max(0, bw - CROP_D / 2), my = Math.max(0, bh - CROP_D / 2);
    ox = Math.max(-mx, Math.min(mx, ox));
    oy = Math.max(-my, Math.min(my, oy));
  };

  const drawScene = (c, size, cropPx, overlay) => {
    const ratio = cropPx / CROP_D;
    c.clearRect(0, 0, size, size);
    c.fillStyle = '#161215';
    c.fillRect(0, 0, size, size);
    if (img) {
      c.save();
      c.translate(size / 2 + ox * ratio, size / 2 + oy * ratio);
      c.rotate((angle * Math.PI) / 180);
      const sc = base * zoom * ratio;
      c.scale(sc, sc);
      c.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
      c.restore();
    }
    if (overlay) {
      const r = cropPx / 2;
      c.save();
      c.fillStyle = 'rgba(0,0,0,0.55)';
      c.beginPath();
      c.rect(0, 0, size, size);
      c.arc(size / 2, size / 2, r, 0, Math.PI * 2, true);
      c.fill('evenodd');
      c.strokeStyle = 'rgba(255,255,255,0.9)';
      c.lineWidth = Math.max(2, size / 140);
      c.beginPath();
      c.arc(size / 2, size / 2, r, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }
  };

  const render = () => {
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== VIEW * dpr) { canvas.width = VIEW * dpr; canvas.height = VIEW * dpr; }
    drawScene(ctx, VIEW * dpr, CROP_D * dpr, true);
    if (zRange) zRange.value = String(zoom);
    if (zValEl) zValEl.textContent = zoom.toFixed(1) + 'x';
    if (rRange) rRange.value = String(angle);
    if (rValEl) rValEl.textContent = angle + '?';
  };

  const closeModal = (clearInput) => {
    if (modal) modal.hidden = true;
    ptrs.clear();
    if (clearInput && targetInput) targetInput.value = '';
    img = null;
  };

  const ensureModal = () => {
    if (modal) return;
    modal = document.createElement('div');
    modal.className = 'avc-backdrop';
    modal.hidden = true;
    modal.innerHTML =
      '<div class="avc-card" role="dialog" aria-modal="true" aria-label="Atur Foto Profil">' +
      '<div class="avc-head"><h3 class="avc-title">Atur Foto Profil</h3><button type="button" class="avc-close" data-avc="cancel">&times;</button></div>' +
      '<div class="avc-stage"><canvas class="avc-canvas"></canvas></div>' +
      '<p class="avc-hint">Geser foto untuk posisi ? Cubit atau slider untuk zoom</p>' +
      '<div class="avc-row"><button type="button" class="avc-btn" data-avc="zout">-</button><input class="avc-range" data-avc="zoom" type="range" min="1" max="4" step="0.05" value="1"><button type="button" class="avc-btn" data-avc="zin">+</button><span class="avc-val" data-avc="zval">1.0x</span></div>' +
      '<div class="avc-row"><button type="button" class="avc-btn" data-avc="rotl">? 90?</button><input class="avc-range" data-avc="rot" type="range" min="-180" max="180" step="1" value="0"><button type="button" class="avc-btn" data-avc="rotr">? 90?</button><button type="button" class="avc-btn" data-avc="reset">Reset</button></div>' +
      '<div class="avc-actions"><button type="button" class="avc-cancel" data-avc="cancel">Batal</button><button type="button" class="avc-apply" data-avc="apply">Gunakan Foto</button></div>' +
      '</div>';
    document.body.appendChild(modal);
    canvas = modal.querySelector('.avc-canvas');
    ctx = canvas.getContext('2d');
    zRange = modal.querySelector('[data-avc="zoom"]');
    zValEl = modal.querySelector('[data-avc="zval"]');
    rRange = modal.querySelector('[data-avc="rot"]');
    rValEl = null;

    const setZoom = (v) => { zoom = Math.max(1, Math.min(4, Number(v) || 1)); clampPan(); render(); };
    const setRot = (v) => { angle = normAngle(Number(v) || 0); clampPan(); render(); };

    zRange.addEventListener('input', (e) => setZoom(e.target.value));
    rRange.addEventListener('input', (e) => setRot(e.target.value));
    modal.addEventListener('click', (e) => {
      const act = e.target.closest('[data-avc]')?.dataset.avc;
      if (act === 'cancel') closeModal(true);
      else if (act === 'zout') setZoom(zoom - 0.25);
      else if (act === 'zin') setZoom(zoom + 0.25);
      else if (act === 'rotl') setRot(angle - 90);
      else if (act === 'rotr') setRot(angle + 90);
      else if (act === 'reset') { zoom = 1; angle = 0; ox = 0; oy = 0; clampPan(); render(); }
      else if (act === 'apply') applyCrop();
    });

    canvas.addEventListener('wheel', (e) => { e.preventDefault(); setZoom(zoom + (e.deltaY < 0 ? 0.15 : -0.15)); }, { passive: false });
    canvas.addEventListener('pointerdown', (e) => {
      canvas.setPointerCapture(e.pointerId);
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptrs.size === 1) { lx = e.clientX; ly = e.clientY; }
      else if (ptrs.size === 2) {
        const [a, b] = [...ptrs.values()];
        pDist = Math.hypot(b.x - a.x, b.y - a.y); pZoom = zoom;
        pMx = (a.x + b.x) / 2; pMy = (a.y + b.y) / 2;
      }
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!ptrs.has(e.pointerId)) return;
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptrs.size === 1) { ox += e.clientX - lx; oy += e.clientY - ly; lx = e.clientX; ly = e.clientY; clampPan(); render(); }
      else if (ptrs.size === 2) {
        const [a, b] = [...ptrs.values()];
        const d = Math.hypot(b.x - a.x, b.y - a.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        if (pDist > 10) zoom = Math.max(1, Math.min(4, pZoom * (d / pDist)));
        ox += mx - pMx; oy += my - pMy; pMx = mx; pMy = my; clampPan(); render();
      }
    });
    const endPtr = (e) => { ptrs.delete(e.pointerId); if (ptrs.size === 1) { const [p] = [...ptrs.values()]; lx = p.x; ly = p.y; } };
    canvas.addEventListener('pointerup', endPtr);
    canvas.addEventListener('pointercancel', endPtr);
  };

  const applyCrop = () => {
    if (!img || !targetInput) return;
    const out = document.createElement('canvas');
    out.width = OUT; out.height = OUT;
    drawScene(out.getContext('2d'), OUT, OUT, false);
    out.toBlob((blob) => {
      if (!blob) return closeModal(true);
      const dt = new DataTransfer();
      dt.items.add(new File([blob], 'avatar-' + Date.now() + '.jpg', { type: 'image/jpeg' }));
      const inp = targetInput;
      closeModal(false);
      inp.files = dt.files;
      bypass = true;
      inp.dispatchEvent(new Event('change', { bubbles: true }));
      bypass = false;
    }, 'image/jpeg', 0.9);
  };

  document.addEventListener('change', (e) => {
    const inp = e.target;
    if (!inp || inp.id !== 'edit-avatar-input' || bypass) return;
    const file = inp.files && inp.files[0];
    if (!file || !file.type.startsWith('image/')) return;
    e.stopImmediatePropagation();
    ensureModal();
    targetInput = inp;
    const url = URL.createObjectURL(file);
    const nextImg = new Image();
    nextImg.onload = () => {
      URL.revokeObjectURL(url);
      img = nextImg;
      base = CROP_D / Math.min(img.naturalWidth, img.naturalHeight);
      zoom = 1; angle = 0; ox = 0; oy = 0;
      clampPan();
      modal.hidden = false;
      render();
    };
    nextImg.onerror = () => { URL.revokeObjectURL(url); closeModal(true); window.SkinSyncAPI?.showToast('Gagal memuat gambar.'); };
    nextImg.src = url;
  }, true);
})();
