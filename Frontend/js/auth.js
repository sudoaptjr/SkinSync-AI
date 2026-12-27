document.addEventListener('DOMContentLoaded', () => {
  const tabLogin = document.getElementById('tab-login');
  const tabRegister = document.getElementById('tab-register');
  const usernameField = document.getElementById('username-field');
  const usernameInput = document.getElementById('username-input');
  const emailInput = document.getElementById('email-input');
  const passwordInput = document.getElementById('password-input');
  const loginExtras = document.getElementById('login-extras');
  const submitText = document.getElementById('auth-submit-text');
  const subtitle = document.getElementById('auth-subtitle');
  const footerLabel = document.getElementById('auth-footer-label');
  const switchBtn = document.getElementById('switch-to-register');
  const errorBox = document.getElementById('auth-error');
  const forgotLink = document.getElementById('forgot-link');
  const authForm = document.getElementById('auth-form');
  const submitBtn = authForm?.querySelector('button[type="submit"]');

  if (!authForm) return;

  let isRegisterMode = false;

  const showError = (message) => {
    if (!errorBox) return;
    errorBox.textContent = message;
    errorBox.hidden = !message;
  };

  const setLoading = (loading) => {
    if (submitBtn) submitBtn.disabled = loading;
    if (submitText) {
      submitText.textContent = loading
        ? 'Memproses...'
        : isRegisterMode
          ? 'Daftar Akun'
          : 'Masuk';
    }
  };

  const saveSession = (data, extra = {}) => {
    localStorage.setItem('skinsync_token', data.token);
    localStorage.setItem('skinsync_user_id', String(data.user_id));
    localStorage.setItem(
      'skinsync_user',
      JSON.stringify({
        id: data.user_id,
        user_id: data.user_id,
        username: data.username,
        nickname: extra.nickname || data.username,
        email: extra.email || '',
        auth_provider: extra.auth_provider || 'local'
      })
    );
  };

  const setMode = (registerMode) => {
    isRegisterMode = registerMode;
    showError('');

    tabLogin?.setAttribute('aria-selected', String(!registerMode));
    tabRegister?.setAttribute('aria-selected', String(registerMode));
    tabLogin?.classList.toggle('is-active', !registerMode);
    tabRegister?.classList.toggle('is-active', registerMode);

    if (usernameField) usernameField.hidden = !registerMode;
    if (loginExtras) loginExtras.hidden = registerMode;
    if (submitText) submitText.textContent = registerMode ? 'Daftar Akun' : 'Masuk';
    if (subtitle) {
      subtitle.textContent = registerMode
        ? 'Daftar untuk mulai perjalanan merawat kulitmu ♡'
        : 'Masuk untuk mulai merawat kulitmu ♡';
    }
    if (footerLabel) {
      footerLabel.textContent = registerMode ? 'Sudah punya akun?' : 'Belum punya akun?';
    }
    if (switchBtn) {
      switchBtn.textContent = registerMode ? 'Masuk sekarang' : 'Daftar sekarang';
    }
    if (passwordInput) {
      passwordInput.autocomplete = registerMode ? 'new-password' : 'current-password';
    }
  };

  tabLogin?.addEventListener('click', () => setMode(false));
  tabRegister?.addEventListener('click', () => setMode(true));
  switchBtn?.addEventListener('click', () => setMode(!isRegisterMode));

  // Toggle tampil/sembunyikan kata sandi
  const toggleBtn = document.getElementById('toggle-password');
  const eyeIcon = document.getElementById('eye-icon');
  toggleBtn?.addEventListener('click', () => {
    if (!passwordInput || !eyeIcon) return;
    const isHidden = passwordInput.type === 'password';
    passwordInput.type = isHidden ? 'text' : 'password';
    eyeIcon.textContent = isHidden ? 'visibility' : 'visibility_off';
    toggleBtn.setAttribute(
      'aria-label',
      isHidden ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'
    );
  });

  forgotLink?.addEventListener('click', (event) => {
    event.preventDefault();
    showError('Fitur reset kata sandi belum aktif pada mode lokal. Gunakan akun terdaftar atau daftar baru.');
  });

  // Submit Login / Register ke Backend REST API
  authForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    showError('');

    const username = usernameInput?.value.trim() || '';
    const email = emailInput?.value.trim() || '';
    const password = passwordInput?.value || '';
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (isRegisterMode && username.length < 3) {
      showError('Username minimal 3 karakter.');
      usernameInput?.focus();
      return;
    }

    if (!emailPattern.test(email)) {
      showError('Masukkan alamat email yang valid.');
      emailInput?.focus();
      return;
    }

    if (password.length < 6) {
      showError('Kata sandi minimal terdiri dari 6 karakter.');
      passwordInput?.focus();
      return;
    }

    setLoading(true);
    try {
      const endpoint = isRegisterMode ? '/api/auth/register' : '/api/auth/login';
      const payload = isRegisterMode
        ? { email, password, username, nickname: username, auth_provider: 'local' }
        : { email, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const json = await res.json();

      if (!res.ok || !json.success) {
        showError(json.message || 'Autentikasi gagal. Periksa kembali data kamu.');
        return;
      }

      saveSession(json.data, { email, nickname: username || json.data.username });
      const nextPage = isRegisterMode
        ? 'identity.html'
        : json.data.has_identity
          ? 'dashboard.html'
          : 'identity.html';
      window.location.href = nextPage;
    } catch {
      showError('Tidak dapat terhubung ke server. Pastikan backend berjalan di port 3000.');
    } finally {
      setLoading(false);
    }
  });

  // Masuk cepat Google / Apple (modal input bersih, aman untuk Android WebView / APK)
  const openSocialModal = (provider) => {
    const existing = document.getElementById('skinsync-social-modal');
    if (existing) existing.remove();

    const providerLabel = provider === 'apple' ? 'Apple' : 'Google';
    const overlay = document.createElement('div');
    overlay.id = 'skinsync-social-modal';
    overlay.style.cssText =
      'position:fixed;inset:0;background:rgba(45,42,50,0.45);display:flex;align-items:center;justify-content:center;padding:20px;z-index:9999;backdrop-filter:blur(4px);';

    overlay.innerHTML = `
      <div role="dialog" aria-modal="true" aria-labelledby="social-modal-title"
        style="width:100%;max-width:360px;background:#FFFFFF;border-radius:20px;padding:22px;border:1px solid #F3DDE1;box-shadow:0 14px 36px rgba(240,120,144,0.2);font-family:'Plus Jakarta Sans','Inter',sans-serif;color:#2D2A32;">
        <h3 id="social-modal-title" style="margin:0 0 6px;font-size:18px;font-weight:700;">Masuk dengan ${providerLabel}</h3>
        <p style="margin:0 0 14px;font-size:13px;color:#7A7280;line-height:1.45;">
          Masukkan email akun ${providerLabel} kamu. Jika pengguna baru, lengkapi username (tanpa perlu password).
        </p>
        <form id="social-auth-form" style="display:flex;flex-direction:column;gap:10px;">
          <input id="social-email" type="email" required placeholder="Email akun ${providerLabel}"
            style="height:44px;padding:0 14px;border-radius:14px;border:1px solid #F3DDE1;font-size:14px;outline:none;">
          <input id="social-username" type="text" placeholder="Username (wajib untuk akun baru, min. 3 karakter)"
            style="height:44px;padding:0 14px;border-radius:14px;border:1px solid #F3DDE1;font-size:14px;outline:none;">
          <input id="social-nickname" type="text" placeholder="Nama panggilan (opsional)"
            style="height:44px;padding:0 14px;border-radius:14px;border:1px solid #F3DDE1;font-size:14px;outline:none;">
          <p id="social-error" hidden style="margin:2px 0 0;font-size:12px;color:#E11D48;"></p>
          <div style="display:flex;gap:10px;margin-top:6px;">
            <button type="button" id="social-cancel"
              style="flex:1;height:44px;border-radius:999px;border:1px solid #F3DDE1;background:#FFF0F2;color:#2D2A32;font-weight:600;cursor:pointer;">Batal</button>
            <button type="submit" id="social-submit"
              style="flex:1;height:44px;border-radius:999px;border:none;background:#F07890;color:#FFFFFF;font-weight:600;cursor:pointer;">Lanjutkan</button>
          </div>
        </form>
      </div>
    `;

    document.body.appendChild(overlay);
    const emailEl = overlay.querySelector('#social-email');
    const userEl = overlay.querySelector('#social-username');
    const nickEl = overlay.querySelector('#social-nickname');
    const errEl = overlay.querySelector('#social-error');
    const submitEl = overlay.querySelector('#social-submit');
    const closeModal = () => overlay.remove();

    overlay.querySelector('#social-cancel')?.addEventListener('click', closeModal);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });
    emailEl?.focus();

    overlay.querySelector('#social-auth-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      errEl.hidden = true;

      const email = emailEl.value.trim().toLowerCase();
      const username = userEl.value.trim();
      const nickname = nickEl.value.trim();
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!emailPattern.test(email)) {
        errEl.textContent = 'Masukkan alamat email yang valid.';
        errEl.hidden = false;
        return;
      }

      submitEl.disabled = true;
      submitEl.textContent = 'Memproses...';

      try {
        let res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email })
        });
        let json = await res.json();

        if (res.status === 400) {
          errEl.textContent = 'Email ini sudah terdaftar dengan kata sandi. Silakan masuk lewat tab Masuk.';
          errEl.hidden = false;
          return;
        }

        if (res.status === 401) {
          if (username.length < 3) {
            errEl.textContent = 'Akun baru terdeteksi. Isi username minimal 3 karakter untuk mendaftar.';
            errEl.hidden = false;
            userEl.focus();
            return;
          }

          res = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email,
              username,
              nickname: nickname || username,
              auth_provider: provider
            })
          });
          json = await res.json();
        }

        if (!res.ok || !json.success) {
          errEl.textContent = json.message || `Gagal masuk dengan ${providerLabel}.`;
          errEl.hidden = false;
          return;
        }

        saveSession(json.data, {
          email,
          nickname: nickname || json.data.username,
          auth_provider: provider
        });
        closeModal();
        window.location.href = json.data.has_identity ? 'dashboard.html' : 'identity.html';
      } catch {
        errEl.textContent = 'Tidak dapat terhubung ke server. Pastikan koneksi backend aktif.';
        errEl.hidden = false;
      } finally {
        submitEl.disabled = false;
        submitEl.textContent = 'Lanjutkan';
      }
    });
  };

  const handleSocialLogin = (provider) => openSocialModal(provider);


  document.getElementById('btn-google')?.addEventListener('click', () => handleSocialLogin('google'));
  document.getElementById('btn-apple')?.addEventListener('click', () => handleSocialLogin('apple'));
});
