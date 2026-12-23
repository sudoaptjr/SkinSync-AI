document.addEventListener('DOMContentLoaded', () => {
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

  // 1. Status deteksi wajah (ketuk pill atau kotak untuk simulasi)
  const updateDetectionState = (isDetected) => {
    detected = isDetected;
    pill.classList.toggle('is-detected', detected);
    box.classList.toggle('is-detected', detected);

    if (detected) {
      icon.textContent = 'check_circle';
      text.textContent = 'Wajah Terdeteksi';
      guide.textContent = 'Posisi wajah sudah pas — Ketuk tombol kamera untuk scan';
    } else {
      icon.textContent = 'center_focus_weak';
      text.textContent = 'Mencari wajah...';
      guide.textContent = 'Posisikan wajah Anda di dalam kotak — Pastikan pencahayaan cukup';
    }
  };

  const toggleDetection = () => updateDetectionState(!detected);
  pill.addEventListener('click', toggleDetection);
  box.addEventListener('click', toggleDetection);
  box.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      toggleDetection();
    }
  });

  // 2. Inisialisasi Live Camera perangkat (fallback ke galeri jika izin ditolak)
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

  // 3. Toggle Flash (mendukung torch perangkat bila tersedia)
  flashBtn.addEventListener('click', async () => {
    flashActive = !flashActive;
    flashBtn.setAttribute('aria-pressed', String(flashActive));
    flashBtn.setAttribute('aria-label', flashActive ? 'Matikan flash' : 'Nyalakan flash');
    flashIcon.textContent = flashActive ? 'flash_off' : 'flash_on';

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
  flipBtn.addEventListener('click', () => {
    facingMode = facingMode === 'user' ? 'environment' : 'user';
    flashActive = false;
    flashBtn.setAttribute('aria-pressed', 'false');
    flashIcon.textContent = 'flash_on';
    startCamera();
  });

  // 5. Ambil Foto dari Kamera (Shutter)
  shutterBtn.addEventListener('click', () => {
    if (currentStream && videoEl.videoWidth > 0 && videoEl.videoHeight > 0) {
      const ctx = canvasEl.getContext('2d');
      canvasEl.width = videoEl.videoWidth;
      canvasEl.height = videoEl.videoHeight;

      if (facingMode === 'user') {
        ctx.translate(canvasEl.width, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(videoEl, 0, 0, canvasEl.width, canvasEl.height);

      try {
        sessionStorage.setItem('skinsync_last_capture', canvasEl.toDataURL('image/jpeg', 0.85));
      } catch {
        // Lewati penyimpanan pratinjau jika kapasitas sessionStorage penuh
      }
    }

    stopCamera();
    window.location.href = RESULT_PAGE;
  });

  // 6. Unggah Foto dari Galeri
  galleryBtn.addEventListener('click', () => {
    galleryInput.click();
  });

  galleryInput.addEventListener('change', (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        sessionStorage.setItem('skinsync_last_capture', String(reader.result));
      } catch {
        // Tetap lanjut ke halaman hasil analisis
      }
      stopCamera();
      window.location.href = RESULT_PAGE;
    };
    reader.readAsDataURL(file);
  });

  window.addEventListener('beforeunload', stopCamera);
  startCamera();
});