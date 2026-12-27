document.addEventListener('DOMContentLoaded', () => {
  const token = localStorage.getItem('skinsync_token');
  const userId = localStorage.getItem('skinsync_user_id');

  if (!token || !userId) {
    window.location.replace('login.html');
    return;
  }

  const startBtn = document.getElementById('btn-start-scan');
  const toastEl = document.getElementById('toast');

  let toastTimer = null;
  const showToast = (message) => {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2400);
  };

  startBtn?.addEventListener('click', (event) => {
    event.preventDefault();
    try {
      sessionStorage.setItem('skinsync_ska_accepted', '1');
    } catch {}

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast('Kamera langsung tidak terdeteksi, kamu tetap bisa unggah foto dari galeri.');
      setTimeout(() => {
        window.location.href = 'scan-camera.html';
      }, 800);
      return;
    }

    window.location.href = 'scan-camera.html';
  });
});
