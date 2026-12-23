document.addEventListener('DOMContentLoaded', () => {
  const faqList = document.getElementById('faq-list');
  const btnSupport = document.getElementById('btn-support');
  const supportModal = document.getElementById('support-modal');
  const btnCloseSupport = document.getElementById('btn-close-support');
  const btnCopyEmail = document.getElementById('btn-copy-email');
  const supportEmailText = document.getElementById('support-email-text');
  const btnLogout = document.getElementById('btn-logout');
  const toastEl = document.getElementById('toast');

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

  // === 1. Interaksi Accordion FAQ (Event Delegation + Status Ikon) ===
  faqList?.addEventListener('click', (event) => {
    const trigger = event.target.closest('.faq-trigger');
    if (!trigger) return;

    const item = trigger.closest('.faq-item');
    const panel = item?.querySelector('.faq-panel');
    if (!item || !panel) return;

    const isExpanded = trigger.getAttribute('aria-expanded') === 'true';
    const nextExpanded = !isExpanded;

    trigger.setAttribute('aria-expanded', String(nextExpanded));
    panel.hidden = !nextExpanded;
    item.classList.toggle('is-open', nextExpanded);
  });

  // === 2. Modal Pusat Bantuan (Hubungi Bantuan) ===
  const openSupportModal = () => {
    if (!supportModal) return;
    supportModal.hidden = false;
    btnCopyEmail?.focus();
  };

  const closeSupportModal = () => {
    if (!supportModal) return;
    supportModal.hidden = true;
    btnSupport?.focus();
  };

  btnSupport?.addEventListener('click', openSupportModal);
  btnCloseSupport?.addEventListener('click', closeSupportModal);

  supportModal?.addEventListener('click', (event) => {
    if (event.target === supportModal) closeSupportModal();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && supportModal && !supportModal.hidden) {
      closeSupportModal();
    }
  });

  // Salin email dukungan ke clipboard
  btnCopyEmail?.addEventListener('click', async () => {
    const email = supportEmailText?.textContent?.trim() || 'bantuan@skinsync-ai.app';
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(email);
      } else {
        const tempInput = document.createElement('input');
        tempInput.value = email;
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand('copy');
        tempInput.remove();
      }
      showToast(`Email ${email} berhasil disalin.`);
    } catch {
      showToast(`Silakan kirim email ke ${email}.`);
    }
  });

  // === 3. Keluar Akun (Bersihkan Sesi Lokal & Alihkan ke Login) ===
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
});