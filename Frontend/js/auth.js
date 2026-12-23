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

  if (!authForm) return;

  let isRegisterMode = false;

  const showError = (message) => {
    if (!errorBox) return;
    errorBox.textContent = message;
    errorBox.hidden = !message;
  };

  // Ubah tampilan antara mode Masuk dan Daftar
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

  // Lupa password (informasi sementara sebelum fitur reset email tersedia)
  forgotLink?.addEventListener('click', (event) => {
    event.preventDefault();
    showError('Fitur reset kata sandi belum aktif pada mode lokal. Gunakan akun terdaftar atau daftar baru.');
  });

  // Validasi dan simpan sesi saat submit
  authForm.addEventListener('submit', (event) => {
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

    const finalUsername = username || email.split('@')[0];
    try {
      localStorage.setItem('skinsync_token', 'local-dev-token');
      localStorage.setItem(
        'skinsync_user',
        JSON.stringify({
          username: finalUsername,
          nickname: finalUsername,
          email
        })
      );
    } catch {
      // Tetap lanjutkan navigasi
    }

    window.location.href = isRegisterMode ? 'identity.html' : 'dashboard.html';
  });

  // Masuk cepat Google / Apple
  const handleSocialLogin = (provider) => {
    try {
      localStorage.setItem('skinsync_token', `local-${provider}-token`);
      localStorage.setItem(
        'skinsync_user',
        JSON.stringify({
          username: 'bilqisnasywa',
          nickname: 'Bilqis Nasywa',
          email: 'bilqisnasywa@email.com',
          auth_provider: provider
        })
      );
    } catch {
      // Tetap lanjutkan navigasi
    }
    window.location.href = 'identity.html';
  };

  document.getElementById('btn-google')?.addEventListener('click', () => handleSocialLogin('google'));
  document.getElementById('btn-apple')?.addEventListener('click', () => handleSocialLogin('apple'));
});