document.addEventListener('DOMContentLoaded', () => {
  const greetingEl = document.getElementById('home-greeting');
  const subtitleEl = document.getElementById('home-subtitle');
  const tipBadgeEl = document.getElementById('daily-tip-badge');
  const tipIconEl = document.getElementById('daily-tip-icon');
  const tipTextEl = document.getElementById('daily-tip-text');
  const btnNotif = document.getElementById('btn-notif');
  const notifDot = document.getElementById('notif-dot');
  const toastEl = document.getElementById('toast');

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

  try {
    const savedUserRaw = localStorage.getItem('skinsync_user');
    if (savedUserRaw && greetingEl) {
      const user = JSON.parse(savedUserRaw);
      const displayName = user.nickname || user.username || 'Bilqis';
      greetingEl.textContent = `Halo, ${displayName}!`;
    }
  } catch {
    if (greetingEl) greetingEl.textContent = 'Halo, Bilqis!';
  }

  try {
    const savedIdentityRaw = localStorage.getItem('skinsync_identity');
    if (savedIdentityRaw && tipTextEl && tipIconEl && tipBadgeEl) {
      const identity = JSON.parse(savedIdentityRaw);
      const tip = tipsBySkinType[identity.skin_type];
      if (tip) {
        tipBadgeEl.textContent = `Kulit ${identity.skin_type}`;
        tipIconEl.textContent = tip.icon;
        tipTextEl.textContent = tip.text;
      }
      if (subtitleEl && identity.skin_type) {
        subtitleEl.textContent = `Siap merawat kulit ${identity.skin_type.toLowerCase()} hari ini?`;
      }
    }
  } catch {
    // Gunakan teks default jika data lokal tidak valid
  }

  let toastTimer = null;
  const showToast = (message) => {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2600);
  };

  btnNotif?.addEventListener('click', () => {
    if (notifDot) notifDot.hidden = true;
    showToast('Pengingat: Jangan lupa pakai sunscreen dan cek Daily Routine hari ini!');
  });
});