document.addEventListener('DOMContentLoaded', () => {
  if (window.SkinSyncAPI && !window.SkinSyncAPI.requireAuth()) return;

  const videoEl = document.getElementById('camera-feed');
  const canvasEl = document.getElementById('capture-canvas');
  const galleryInput = document.getElementById('gallery-input');
  const pill = document.getElementById('detection-status-pill');
  const icon = document.getElementById('detection-status-icon');
  const text = document.getElementById('detection-status-text');
  const guide = document.getElementById('detection-guide-text');
  const box = document.getElementById('detection-box');
  const flashBtn = document.getElementById('flash-toggle-btn');
  const flashIcon = document.getElementById('flash-icon');
  const galleryBtn = document.getElementById('gallery-btn');
  const shutterBtn = document.getElementById('shutter-btn');
  const flipBtn = document.getElementById('flip-camera-btn');
  const toastEl = document.getElementById('toast');

  const RESULT_PAGE = 'scan-result.html';
  const MAX_DIM = 1024;

  let currentStream = null;
  let facingMode = 'user';
  let flashActive = false;
  let detected = false;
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

  // Kompres foto ke JPEG <= 1024px agar aman di sessionStorage & batas 5MB Multer
  const compressDataUrl = (dataUrl) =>
    new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, MAX_DIM / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        canvasEl.width = w;
        canvasEl.height = h;
        const ctx = canvasEl.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvasEl.toDataURL('image/jpeg', 0.84));
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });

  const proceedToAnalysis = (jpegDataUrl) => {
    try {
      sessionStorage.removeItem('skinsync_last_scan');
      sessionStorage.setItem('skinsync_pending_capture', jpegDataUrl);
      sessionStorage.setItem('skinsync_last_capture', jpegDataUrl);
    } catch {
      showToast('Ukuran foto terlalu besar. Coba pilih foto lain yang lebih kecil.');
      return;
    }
    stopCamera();
    window.location.href = RESULT_PAGE;
  };

  // 1. Status deteksi wajah
  const updateDetectionState = (isDetected) => {
    detected = isDetected;
    pill?.classList.toggle('is-detected', detected);
    box?.classList.toggle('is-detected', detected);

    if (detected) {
      if (icon) icon.textContent = 'check_circle';
      if (text) text.textContent = 'Wajah Terdeteksi';
      if (guide) guide.textContent = 'Posisi wajah sudah pas — Ketuk tombol kamera untuk scan';
    } else {
      if (icon) icon.textContent = 'center_focus_weak';
      if (text) text.textContent = 'Mencari wajah...';
      if (guide) guide.textContent = 'Posisikan wajah Anda di dalam kotak — Pastikan pencahayaan cukup';
    }
  };

  const toggleDetection = () => updateDetectionState(!detected);
  pill?.addEventListener('click', toggleDetection);
  box?.addEventListener('click', toggleDetection);
  box?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      toggleDetection();
    }
  });

  // 2. Inisialisasi Live Camera (fallback ke galeri jika izin ditolak)
  const stopCamera = () => {
    if (currentStream) {
      currentStream.getTracks().forEach((track) => track.stop());
      currentStream = null;
    }
  };

  const startCamera = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast('Kamera tidak didukung browser ini. Pilih foto dari galeri.');
      return;
    }

    stopCamera();
    try {
      currentStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode, width: { ideal: 720 }, height: { ideal: 960 } },
        audio: false
      });
      videoEl.srcObject = currentStream;
      videoEl.classList.toggle('is-mirrored', facingMode === 'user');
    } catch {
      showToast('Izin kamera belum aktif. Kamu tetap bisa pilih foto dari galeri.');
    }
  };

  // 3. Toggle Flash (torch perangkat)
  flashBtn?.addEventListener('click', async () => {
    flashActive = !flashActive;
    flashBtn.setAttribute('aria-pressed', String(flashActive));
    flashBtn.setAttribute('aria-label', flashActive ? 'Matikan flash' : 'Nyalakan flash');
    if (flashIcon) flashIcon.textContent = flashActive ? 'flash_off' : 'flash_on';

    const videoTrack = currentStream?.getVideoTracks()[0];
    const capabilities = videoTrack?.getCapabilities?.();
    if (videoTrack && capabilities?.torch) {
      try {
        await videoTrack.applyConstraints({ advanced: [{ torch: flashActive }] });
      } catch {
        showToast('Lampu flash tidak didukung pada mode kamera ini.');
      }
    }
  });

  // 4. Balik Kamera (Depan / Belakang)
  flipBtn?.addEventListener('click', () => {
    facingMode = facingMode === 'user' ? 'environment' : 'user';
    flashActive = false;
    flashBtn?.setAttribute('aria-pressed', 'false');
    if (flashIcon) flashIcon.textContent = 'flash_on';
    startCamera();
  });

  // 5. Ambil Foto dari Kamera (Shutter)
  shutterBtn?.addEventListener('click', () => {
    if (!currentStream || videoEl.videoWidth === 0 || videoEl.videoHeight === 0) {
      showToast('Kamera belum aktif. Pilih foto wajah dari galeri.');
      galleryInput?.click();
      return;
    }

    const scale = Math.min(1, MAX_DIM / Math.max(videoEl.videoWidth, videoEl.videoHeight));
    canvasEl.width = Math.max(1, Math.round(videoEl.videoWidth * scale));
    canvasEl.height = Math.max(1, Math.round(videoEl.videoHeight * scale));

    const ctx = canvasEl.getContext('2d');
    ctx.save();
    if (facingMode === 'user') {
      ctx.translate(canvasEl.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(videoEl, 0, 0, canvasEl.width, canvasEl.height);
    ctx.restore();

    const jpegDataUrl = canvasEl.toDataURL('image/jpeg', 0.85);
    proceedToAnalysis(jpegDataUrl);
  });

  // 6. Unggah Foto dari Galeri
  galleryBtn?.addEventListener('click', () => galleryInput?.click());

  galleryInput?.addEventListener('change', (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!/^image\/(jpeg|jpg|png|webp)$/i.test(file.type)) {
      showToast('Format foto harus JPG, PNG, atau WEBP.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const compressed = await compressDataUrl(String(reader.result || ''));
      proceedToAnalysis(compressed);
    };
    reader.readAsDataURL(file);
  });

  window.addEventListener('beforeunload', stopCamera);
  startCamera();
});
