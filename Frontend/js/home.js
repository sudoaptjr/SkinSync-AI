document.addEventListener('DOMContentLoaded', () => {
  // Ambil elemen dengan fallback class agar tetap jalan walau ID belum terpasang
  const greetingEl = document.getElementById('home-greeting') || document.querySelector('.greeting-title');
  const subtitleEl = document.getElementById('home-subtitle') || document.querySelector('.greeting-subtitle');
  const tipBadgeEl = document.getElementById('daily-tip-badge') || document.querySelector('.tips-badge');
  const tipIconEl = document.getElementById('daily-tip-icon') || document.querySelector('.tips-card__icon');
  const tipTextEl = document.getElementById('daily-tip-text') || document.querySelector('.tips-card__text');
  const btnNotif = document.getElementById('btn-notif') || document.querySelector('.btn-icon');
  const notifDot = document.getElementById('notif-dot') || document.querySelector('.notif-dot');

  // Pastikan elemen toast selalu tersedia
  let toastEl = document.getElementById('toast');
  if (!toastEl) {
    toastEl = document.createElement('div');
    toastEl.id = 'toast';
    toastEl.className = 'toast';
    toastEl.setAttribute('role', 'status');
    toastEl.setAttribute('aria-live', 'polite');
    toastEl.hidden = true;
    document.body.appendChild(toastEl);
  }

  // Tips harian sesuai 5 tipe kulit SkinSync AI
  const tipsBySkinType = {
    Kering: {
      icon: 'water_drop',
      text: 'Minum air putih yang cukup dan kunci kelembapan dengan moisturizer Ceramide!'
    },
    Berminyak: {
      icon: 'spa',
      text: 'Gunakan pelembap bertekstur gel ringan agar sebum tetap seimbang sepanjang hari.'
    },
    Kombinasi: {
      icon: 'flare',
      text: 'Fokuskan eksfoliasi lembut di area T-zone dan hidrasi ekstra di area pipi.'
    },
    Sensitif: {
      icon: 'favorite',
      text: 'Pilih pembersih wajah tanpa pewangi dan selalu gunakan sunscreen di pagi hari.'
    },
    Normal: {
      icon: 'wb_sunny',
      text: 'Pertahankan skin barrier sehatmu dengan sunscreen SPF 50 dan tidur cukup!'
    }
  };

  // 1. Sapaan personal dinamis dari data akun di localStorage
  const savedUserRaw = localStorage.getItem('skinsync_user');
  if (savedUserRaw && greetingEl) {
    try {
      const user = JSON.parse(savedUserRaw);
      const displayName = user.nickname || user.username || 'Bilqis';
      greetingEl.textContent = `Halo, ${displayName}!`;
    } catch {
      greetingEl.textContent = 'Halo, Bilqis!';
    }
  }

  // 2. Tips harian & subteks dinamis sesuai profil Identitas Kulit
  const savedIdentityRaw = localStorage.getItem('skinsync_identity');
  if (savedIdentityRaw) {
    try {
      const identity = JSON.parse(savedIdentityRaw);
      const tip = tipsBySkinType[identity.skin_type];

      if (tip && tipBadgeEl && tipIconEl && tipTextEl) {
        tipBadgeEl.textContent = `Kulit ${identity.skin_type}`;
        tipIconEl.textContent = tip.icon;
        tipTextEl.textContent = tip.text;
      }

      if (subtitleEl && identity.skin_type) {
        subtitleEl.textContent = `Siap merawat kulit ${identity.skin_type.toLowerCase()} hari ini?`;
      }
    } catch {
      // Tetap tampilkan teks bawaan jika data lokal tidak valid
    }
  }

  // 3. Status titik notifikasi (hilang jika sudah dibaca di sesi ini)
  if (notifDot && sessionStorage.getItem('skinsync_notif_read') === 'true') {
    notifDot.hidden = true;
  }

  // 4. Fungsi popup toast sementara
  let toastTimer = null;
  const showToast = (message) => {
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2800);
  };

  // 5. Interaksi tombol lonceng notifikasi
  btnNotif?.addEventListener('click', () => {
    if (notifDot) notifDot.hidden = true;
    sessionStorage.setItem('skinsync_notif_read', 'true');
    showToast('Pengingat: Jangan lupa pakai sunscreen dan cek Daily Routine hari ini!');
  });
});