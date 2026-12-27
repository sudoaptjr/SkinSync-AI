document.addEventListener('DOMContentLoaded', async () => {
  const MAIN_PAGE = 'dashboard.html';
  const token = localStorage.getItem('skinsync_token');
  const userId = localStorage.getItem('skinsync_user_id');

  if (!token || !userId) {
    window.location.replace('login.html');
    return;
  }

  const ageInput = document.getElementById('age-input');
  const continueBtn = document.getElementById('btn-continue');

  const clearSessionAndRedirect = () => {
    localStorage.removeItem('skinsync_token');
    localStorage.removeItem('skinsync_user_id');
    localStorage.removeItem('skinsync_user');
    window.location.replace('login.html');
  };

  const selectChipInGroup = (groupName, targetValue) => {
    const group = document.querySelector(`[data-chip-group="${groupName}"]`);
    if (!group) return;
    const chips = group.querySelectorAll('.chip-option');
    chips.forEach((chip) => {
      const value = chip.dataset.value || chip.textContent.trim();
      const matched = String(value) === String(targetValue);
      chip.setAttribute('aria-pressed', String(matched));
      chip.classList.toggle('is-selected', matched);
    });
  };

  const getSelectedValue = (groupName, fallback) => {
    const selected = document.querySelector(
      `[data-chip-group="${groupName}"] .chip-option.is-selected`
    );
    if (!selected) return fallback;
    return selected.dataset.value || selected.textContent.trim();
  };

  const applyIdentityToForm = (saved) => {
    if (!saved) return;
    if (saved.skin_type) selectChipInGroup('skin-type', saved.skin_type);
    if (saved.is_pregnant !== undefined) {
      selectChipInGroup('pregnant', Number(saved.is_pregnant) ? '1' : '0');
    }
    if (saved.monthly_budget) selectChipInGroup('budget', saved.monthly_budget);
    if (saved.age && ageInput) ageInput.value = String(saved.age);
  };

  // Interaksi pilih chip (single choice per grup)
  document.querySelectorAll('[data-chip-group]').forEach((group) => {
    const chips = group.querySelectorAll('.chip-option');
    chips.forEach((btn) => {
      btn.addEventListener('click', () => {
        chips.forEach((other) => {
          other.setAttribute('aria-pressed', 'false');
          other.classList.remove('is-selected');
        });
        btn.setAttribute('aria-pressed', 'true');
        btn.classList.add('is-selected');
      });
    });
  });

  // Muat data tersimpan dari backend (fallback ke localStorage)
  try {
    const res = await fetch(`/api/identity/${encodeURIComponent(userId)}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (res.status === 401) {
      clearSessionAndRedirect();
      return;
    }
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) {
        applyIdentityToForm(json.data);
        localStorage.setItem('skinsync_identity', JSON.stringify(json.data));
      }
    }
  } catch {
    try {
      const savedRaw = localStorage.getItem('skinsync_identity');
      if (savedRaw) applyIdentityToForm(JSON.parse(savedRaw));
    } catch {}
  }

  // Simpan profil Identitas Kulit ke SQLite lalu lanjut ke Beranda
  continueBtn?.addEventListener('click', async (event) => {
    event.preventDefault();

    const rawAge = Number(ageInput?.value);
    const age = Number.isFinite(rawAge)
      ? Math.min(90, Math.max(12, Math.round(rawAge)))
      : 22;

    if (ageInput) ageInput.value = String(age);

    const identityPayload = {
      user_id: Number(userId),
      skin_type: getSelectedValue('skin-type', 'Kering'),
      is_pregnant: Number(getSelectedValue('pregnant', '0')),
      monthly_budget: getSelectedValue('budget', '100rb - 300rb'),
      age
    };

    continueBtn.disabled = true;
    try {
      const res = await fetch('/api/identity', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(identityPayload)
      });

      if (res.status === 401) {
        clearSessionAndRedirect();
        return;
      }

      const json = await res.json();
      if (!res.ok || !json.success) {
        alert(json.message || 'Gagal menyimpan data identitas kulit.');
        return;
      }

      localStorage.setItem('skinsync_identity', JSON.stringify(identityPayload));
      window.location.href = MAIN_PAGE;
    } catch {
      alert('Gagal terhubung ke server. Pastikan backend berjalan di port 3000.');
    } finally {
      continueBtn.disabled = false;
    }
  });
});
