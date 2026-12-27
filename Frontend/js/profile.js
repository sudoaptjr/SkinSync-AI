document.addEventListener('DOMContentLoaded', () => {
  const DEFAULT_PROFILE = {
    nickname: 'Pengguna SkinSync',
    username: 'pengguna',
    email: '-',
    avatar_url: '',
    notif_enabled: 1,
    language: 'id'
  };

  const avatarEl = document.getElementById('profile-avatar');
  const nicknameEl = document.getElementById('profile-nickname');
  const usernameEl = document.getElementById('profile-username');
  const emailEl = document.getElementById('profile-email');
  const notifToggle = document.getElementById('notif-toggle');
  const btnNotif = document.getElementById('btn-notif');
  const btnLanguage = document.getElementById('btn-language');
  const languageValueEl = document.getElementById('language-value');
  const btnLogout = document.getElementById('btn-logout');
  const btnEditProfile = document.getElementById('btn-edit-profile');
  const btnEditAvatar = document.getElementById('btn-edit-avatar');
  const editModal = document.getElementById('edit-modal');
  const btnCloseModal = document.getElementById('btn-close-modal');
  const btnCancelEdit = document.getElementById('btn-cancel-edit');
  const editForm = document.getElementById('edit-profile-form');
  const editAvatarPreview = document.getElementById('edit-avatar-preview');
  const editAvatarInput = document.getElementById('edit-avatar-input');
  const editNicknameInput = document.getElementById('edit-nickname');
  const editUsernameInput = document.getElementById('edit-username');
  const editErrorEl = document.getElementById('edit-error');
  const toastEl = document.getElementById('toast');

  let profileState = { ...DEFAULT_PROFILE };
  let pendingAvatarUrl = '';
  let pendingAvatarFile = null;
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

  const isSafeImageUrl = (url) => {
    if (typeof url !== 'string') return false;
    const trimmed = url.trim();
    return (
      trimmed.startsWith('/uploads/') ||
      trimmed.startsWith('uploads/') ||
      trimmed.startsWith('../') ||
      trimmed.startsWith('data:image/')
    );
  };

  const renderAvatarInto = (container, avatarUrl, iconClass) => {
    if (!container) return;
    container.textContent = '';

    const appendFallback = () => {
      container.textContent = '';
      const icon = document.createElement('span');
      icon.className = `material-symbols-outlined ${iconClass}`;
      icon.setAttribute('aria-hidden', 'true');
      icon.textContent = 'person';
      container.appendChild(icon);
    };

    if (isSafeImageUrl(avatarUrl)) {
      const img = document.createElement('img');
      img.className = 'profile-avatar__img';
      img.src = avatarUrl;
      img.alt = `Foto profil ${profileState.nickname}`;
      img.addEventListener('error', appendFallback);
      container.appendChild(img);
    } else {
      appendFallback();
    }
  };

  const applyProfileToUI = () => {
    const cleanUsername = String(profileState.username || 'pengguna').replace(/^@+/, '');
    const notifOn =
      profileState.notif_enabled === 1 ||
      profileState.notif_enabled === true ||
      profileState.notif_enabled === '1';
    const isEnglish = profileState.language === 'en';

    if (nicknameEl) nicknameEl.textContent = profileState.nickname || cleanUsername;
    if (usernameEl) usernameEl.textContent = `@${cleanUsername}`;
    if (emailEl) emailEl.textContent = profileState.email || DEFAULT_PROFILE.email;

    renderAvatarInto(avatarEl, profileState.avatar_url, 'profile-avatar__icon');

    if (notifToggle) {
      notifToggle.setAttribute('aria-checked', String(notifOn));
      notifToggle.classList.toggle('is-on', notifOn);
    }

    if (languageValueEl) {
      languageValueEl.textContent = isEnglish ? 'English' : 'Bahasa Indonesia';
    }
    document.documentElement.lang = isEnglish ? 'en' : 'id';
    applyLanguage(isEnglish ? 'en' : 'id');
  };


  // Kamus terjemahan antarmuka ID / EN (FR-08)
  const I18N_MAP = {
    id: {
      'Profil Pengguna': 'Profil Pengguna',
      'User Profile': 'Profil Pengguna',
      'Edit Profil': 'Edit Profil',
      'Edit Profile': 'Edit Profil',
      'Identitas Kulit': 'Identitas Kulit',
      'Skin Identity': 'Identitas Kulit',
      'Notifikasi': 'Notifikasi',
      'Notifications': 'Notifikasi',
      'Bahasa': 'Bahasa',
      'Language': 'Bahasa',
      'Tentang SkinSync AI': 'Tentang SkinSync AI',
      'About SkinSync AI': 'Tentang SkinSync AI',
      'Bantuan & FAQ': 'Bantuan & FAQ',
      'Help & FAQ': 'Bantuan & FAQ',
      'Keluar Akun': 'Keluar Akun',
      'Log Out': 'Keluar Akun'
    },
    en: {
      'Profil Pengguna': 'User Profile',
      'User Profile': 'User Profile',
      'Edit Profil': 'Edit Profile',
      'Edit Profile': 'Edit Profile',
      'Identitas Kulit': 'Skin Identity',
      'Skin Identity': 'Skin Identity',
      'Notifikasi': 'Notifications',
      'Notifications': 'Notifications',
      'Bahasa': 'Language',
      'Language': 'Language',
      'Tentang SkinSync AI': 'About SkinSync AI',
      'About SkinSync AI': 'About SkinSync AI',
      'Bantuan & FAQ': 'Help & FAQ',
      'Help & FAQ': 'Help & FAQ',
      'Keluar Akun': 'Log Out',
      'Log Out': 'Log Out'
    }
  };

  const applyLanguage = (lang) => {
    const dict = I18N_MAP[lang === 'en' ? 'en' : 'id'];
    document.querySelectorAll('h1, h2, h3, span, a, button, p').forEach((el) => {
      if (el.children.length > 0) return;
      const txt = el.textContent.trim();
      if (dict[txt]) el.textContent = dict[txt];
    });
    try { localStorage.setItem('skinsync_lang', lang === 'en' ? 'en' : 'id'); } catch {}
  };

  const syncSettingsToServer = async (settingsPayload) => {
    const userId = localStorage.getItem('skinsync_user_id');
    const token = localStorage.getItem('skinsync_token');
    if (!userId || !token) return false;
    try {
      const res = await fetch('/api/profile/settings', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ user_id: Number(userId), ...settingsPayload })
      });
      return res.ok;
    } catch {
      return false;
    }
  };

  const uploadAvatarToServer = async (file) => {
    const userId = localStorage.getItem('skinsync_user_id');
    const token = localStorage.getItem('skinsync_token');
    if (!userId || !token || !file) return null;
    try {
      const formData = new FormData();
      formData.append('avatar', file);
      const res = await fetch(`/api/profile/${encodeURIComponent(userId)}/avatar`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      if (!res.ok) return null;
      const json = await res.json();
      return json?.success && json.data?.avatar_url ? json.data.avatar_url : null;
    } catch {
      return null;
    }
  };

  const saveLocalProfile = () => {
    try {
      localStorage.setItem('skinsync_user', JSON.stringify(profileState));
    } catch {
      // Abaikan jika kapasitas localStorage penuh (mis. foto terlalu besar)
    }
  };

  const loadLocalProfile = () => {
    try {
      const raw = localStorage.getItem('skinsync_user');
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved && typeof saved === 'object') {
        profileState = {
          ...profileState,
          nickname: saved.nickname || saved.username || profileState.nickname,
          username: String(saved.username || profileState.username).replace(/^@+/, ''),
          email: saved.email || profileState.email,
          avatar_url: saved.avatar_url || '',
          notif_enabled:
            saved.notif_enabled !== undefined ? saved.notif_enabled : profileState.notif_enabled,
          language: saved.language === 'en' ? 'en' : 'id'
        };
      }
    } catch {
      // Gunakan default jika data lokal tidak valid
    }
  };

  const syncProfileToServer = async (partialPayload) => {
    let userId = null;
    let token = null;
    try {
      userId = localStorage.getItem('skinsync_user_id');
      token = localStorage.getItem('skinsync_token');
    } catch {
      return false;
    }

    if (!userId) return false;

    try {
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;

      const response = await fetch(`/api/profile/${encodeURIComponent(userId)}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify(partialPayload)
      });
      return response.ok;
    } catch {
      return false;
    }
  };

  // === 1. Toggle Notifikasi ===
  notifToggle?.addEventListener('click', async () => {
    const next = notifToggle.getAttribute('aria-checked') !== 'true';
    profileState.notif_enabled = next ? 1 : 0;
    applyProfileToUI();
    saveLocalProfile();

    await syncSettingsToServer({ notif_enabled: profileState.notif_enabled });
    showToast(next ? 'Notifikasi pengingat diaktifkan.' : 'Notifikasi pengingat dinonaktifkan.');
  });

  // Tombol lonceng header
  btnNotif?.addEventListener('click', () => {
    const isOn = profileState.notif_enabled === 1 || profileState.notif_enabled === true;
    showToast(
      isOn
        ? 'Notifikasi aktif: Pengingat sunscreen & Daily Routine menyala.'
        : 'Notifikasi sedang nonaktif. Aktifkan lewat tombol switch di bawah.'
    );
  });

  // === 2. Toggle Bahasa (Bahasa Indonesia / English) ===
  btnLanguage?.addEventListener('click', async () => {
    profileState.language = profileState.language === 'en' ? 'id' : 'en';
    applyProfileToUI();
    saveLocalProfile();

    await syncSettingsToServer({ language: profileState.language });
    showToast(
      profileState.language === 'en'
        ? 'Preferensi bahasa diubah ke English.'
        : 'Preferensi bahasa diubah ke Bahasa Indonesia.'
    );
  });

  // === 3. Modal Edit Profil (Foto, Nickname, Username) ===
  const openEditModal = () => {
    if (!editModal) return;
    pendingAvatarUrl = profileState.avatar_url || '';
    if (editNicknameInput) editNicknameInput.value = profileState.nickname || '';
    if (editUsernameInput) {
      editUsernameInput.value = String(profileState.username || '').replace(/^@+/, '');
    }
    if (editErrorEl) {
      editErrorEl.hidden = true;
      editErrorEl.textContent = '';
    }
    renderAvatarInto(editAvatarPreview, pendingAvatarUrl, 'avatar-picker__icon');
    editModal.hidden = false;
    editNicknameInput?.focus();
  };

  const closeEditModal = () => {
    if (!editModal) return;
    editModal.hidden = true;
    if (editAvatarInput) editAvatarInput.value = '';
  };

  btnEditProfile?.addEventListener('click', openEditModal);
  btnEditAvatar?.addEventListener('click', openEditModal);
  btnCloseModal?.addEventListener('click', closeEditModal);
  btnCancelEdit?.addEventListener('click', closeEditModal);

  editModal?.addEventListener('click', (event) => {
    if (event.target === editModal) closeEditModal();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && editModal && !editModal.hidden) {
      closeEditModal();
    }
  });

  // Pratinjau foto profil baru (maksimal 2MB)
  editAvatarInput?.addEventListener('change', (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      if (editErrorEl) {
        editErrorEl.textContent = 'Ukuran foto maksimal 2 MB.';
        editErrorEl.hidden = false;
      }
      return;
    }

    pendingAvatarFile = file;
    const reader = new FileReader();
    reader.onload = () => {
      pendingAvatarUrl = String(reader.result || '');
      renderAvatarInto(editAvatarPreview, pendingAvatarUrl, 'avatar-picker__icon');
      if (editErrorEl) editErrorEl.hidden = true;
    };
    reader.readAsDataURL(file);
  });

  editForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!editNicknameInput || !editUsernameInput) return;

    const nickname = editNicknameInput.value.trim();
    const username = editUsernameInput.value.trim().replace(/^@+/, '');

    if (nickname.length < 2) {
      editErrorEl.textContent = 'Nama panggilan minimal 2 karakter.';
      editErrorEl.hidden = false;
      editNicknameInput.focus();
      return;
    }

    if (!/^[a-zA-Z0-9._]{3,30}$/.test(username)) {
      editErrorEl.textContent = 'Username 3–30 karakter (huruf, angka, titik, atau garis bawah).';
      editErrorEl.hidden = false;
      editUsernameInput.focus();
      return;
    }

    let finalAvatarUrl = pendingAvatarUrl;
    if (pendingAvatarFile) {
      const uploadedUrl = await uploadAvatarToServer(pendingAvatarFile);
      if (uploadedUrl) finalAvatarUrl = uploadedUrl;
    }

    profileState.nickname = nickname;
    profileState.username = username;
    profileState.avatar_url = finalAvatarUrl;

    applyProfileToUI();
    saveLocalProfile();
    closeEditModal();

    await syncProfileToServer({
      nickname: profileState.nickname,
      username: profileState.username,
      avatar_url: profileState.avatar_url
    });
    showToast('Profil berhasil diperbarui.');
  });

  // === 4. Keluar Akun (Logout) ===
  btnLogout?.addEventListener('click', () => {
    const confirmed = window.confirm('Yakin ingin keluar dari akun SkinSync AI?');
    if (!confirmed) return;

    try {
      [
        'skinsync_token',
        'skinsync_user_id',
        'skinsync_user',
        'skinsync_identity'
      ].forEach((key) => localStorage.removeItem(key));
      sessionStorage.clear();
    } catch {
      // Tetap lanjutkan pengalihan ke halaman masuk
    }

    window.location.href = 'login.html';
  });

  // === 5. Muat Profil (REST API -> Fallback localStorage -> Default) ===
  const initProfile = async () => {
    loadLocalProfile();
    applyProfileToUI();

    let userId = null;
    let token = null;
    try {
      userId = localStorage.getItem('skinsync_user_id');
      token = localStorage.getItem('skinsync_token');
    } catch {
      return;
    }

    if (!userId) return;

    try {
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const response = await fetch(`/api/profile/${encodeURIComponent(userId)}`, { headers });
      if (response.ok) {
        const payload = await response.json();
        if (payload?.success && payload.data) {
          profileState = {
            ...profileState,
            ...payload.data
          };
          applyProfileToUI();
          saveLocalProfile();
        }
      }
    } catch {
      // Tetap gunakan profil dari localStorage/default jika server backend belum aktif
    }
  };

  initProfile();
});