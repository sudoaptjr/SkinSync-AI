/**
 * SkinSync AI — Centralized API Helper & Session Guard
 * Otomatis menyisipkan Bearer token dan menangani HTTP 401 di semua halaman.
 */
(() => {
  const PUBLIC_PAGES = ['login.html', 'splash.html'];
  const currentPage = (window.location.pathname.split('/').pop() || 'splash.html').toLowerCase();

  const getToken = () => {
    try { return localStorage.getItem('skinsync_token'); } catch { return null; }
  };

  const getUserId = () => {
    try {
      const id = localStorage.getItem('skinsync_user_id');
      if (id) return id;
      const raw = localStorage.getItem('skinsync_user');
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed.user_id || parsed.id || null;
    } catch { return null; }
  };

  const getUser = () => {
    try {
      const raw = localStorage.getItem('skinsync_user');
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  };

  const clearSession = (redirectToLogin = true) => {
    try {
      localStorage.removeItem('skinsync_token');
      localStorage.removeItem('skinsync_user_id');
      localStorage.removeItem('skinsync_user');
    } catch {}
    if (redirectToLogin && !PUBLIC_PAGES.includes(currentPage)) {
      window.location.replace('login.html');
    }
  };

  const authHeaders = (extra = {}) => {
    const token = getToken();
    return token ? { ...extra, Authorization: `Bearer ${token}` } : { ...extra };
  };

  let toastTimer = null;
  const showToast = (message, duration = 2600) => {
    if (!message) return;
    let el = document.getElementById('toast') || document.getElementById('skinsync-global-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'skinsync-global-toast';
      el.className = 'skinsync-global-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, duration);
  };

  // Interceptor ringan khusus panggilan /api/* (tidak mengganggu halaman auth/splash)
  const nativeFetch = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    const url = typeof input === 'string' ? input : (input && input.url) || '';
    const isProtectedApi = /^\/api\//.test(url) && !/^\/api\/(auth|health)/.test(url);

    let nextInit = init;
    if (isProtectedApi) {
      const token = getToken();
      if (token) {
        const headers = new Headers(init.headers || (typeof input !== 'string' ? input.headers : undefined));
        if (!headers.has('Authorization')) {
          headers.set('Authorization', `Bearer ${token}`);
        }
        nextInit = { ...init, headers };
      }
    }

    const response = await nativeFetch(input, nextInit);
    if (isProtectedApi && response.status === 401 && !PUBLIC_PAGES.includes(currentPage)) {
      clearSession(true);
    }
    return response;
  };

  const request = async (url, options = {}) => {
    const isFormData = options.body instanceof FormData;
    const headers = new Headers(options.headers || {});
    if (!isFormData && options.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    const res = await window.fetch(url, { ...options, headers });
    const data = await res.json().catch(() => ({ success: false, message: 'Respons server tidak valid.' }));
    return { ok: res.ok, status: res.status, ...data };
  };

  window.SkinSyncAPI = {
    getToken,
    getUserId,
    getUser,
    isAuthenticated: () => Boolean(getToken() && getUserId()),
    requireAuth: () => {
      if (!getToken() || !getUserId()) {
        clearSession(true);
        return false;
      }
      return true;
    },
    clearSession,
    authHeaders,
    request,
    showToast
  };
})();

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}); });
}
