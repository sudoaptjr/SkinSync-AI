document.addEventListener('DOMContentLoaded', async () => {
  const token = localStorage.getItem('skinsync_token');
  const userId = localStorage.getItem('skinsync_user_id');

  if (!token || !userId) {
    window.location.replace('login.html');
    return;
  }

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

  const renderUser = (user) => {
    if (!user || !greetingEl) return;
    const displayName = user.nickname || user.username || 'Sahabat SkinSync';
    greetingEl.textContent = `Halo, ${displayName}!`;
  };

  const renderIdentity = (identity) => {
    if (!identity || !identity.skin_type) return;
    const tip = tipsBySkinType[identity.skin_type];
    if (tip && tipTextEl && tipIconEl && tipBadgeEl) {
      tipBadgeEl.textContent = `Kulit ${identity.skin_type}`;
      tipIconEl.textContent = tip.icon;
      tipTextEl.textContent = tip.text;
    }
    if (subtitleEl) {
      subtitleEl.textContent = `Siap merawat kulit ${identity.skin_type.toLowerCase()} hari ini?`;
    }
  };

  // Render cepat dari cache lokal
  try {
    const savedUserRaw = localStorage.getItem('skinsync_user');
    if (savedUserRaw) renderUser(JSON.parse(savedUserRaw));
  } catch {}

  try {
    const savedIdentityRaw = localStorage.getItem('skinsync_identity');
    if (savedIdentityRaw) renderIdentity(JSON.parse(savedIdentityRaw));
  } catch {}

  // Sinkronisasi data aktual dari Backend REST API
  const authHeaders = { Authorization: `Bearer ${token}` };
  try {
    const [profileRes, identityRes] = await Promise.all([
      fetch(`/api/profile/${encodeURIComponent(userId)}`, { headers: authHeaders }),
      fetch(`/api/identity/${encodeURIComponent(userId)}`, { headers: authHeaders })
    ]);

    if (profileRes.status === 401 || identityRes.status === 401) {
      localStorage.removeItem('skinsync_token');
      localStorage.removeItem('skinsync_user_id');
      localStorage.removeItem('skinsync_user');
      window.location.replace('login.html');
      return;
    }

    if (profileRes.ok) {
      const profileJson = await profileRes.json();
      if (profileJson.success && profileJson.data) {
        renderUser(profileJson.data);
        localStorage.setItem('skinsync_user', JSON.stringify(profileJson.data));
      }
    }

    if (identityRes.status === 404) {
      window.location.replace('identity.html');
      return;
    }

    if (identityRes.ok) {
      const identityJson = await identityRes.json();
      if (identityJson.success && identityJson.data) {
        renderIdentity(identityJson.data);
        localStorage.setItem('skinsync_identity', JSON.stringify(identityJson.data));
      }
    }
  } catch {
    // Tetap tampilkan data cache jika jaringan lokal sedang sibuk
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
