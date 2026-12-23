document.addEventListener('DOMContentLoaded', () => {
  // Ubah ke 'main.html' jika file halaman utama kamu bernama main.html
  const MAIN_PAGE = 'dashboard.html';

  const ageInput = document.getElementById('age-input');
  const continueBtn = document.getElementById('btn-continue');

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

  // Muat kembali data tersimpan jika pengguna membuka ulang halaman ini dari Profil
  try {
    const savedRaw = localStorage.getItem('skinsync_identity');
    if (savedRaw) {
      const saved = JSON.parse(savedRaw);
      if (saved.skin_type) selectChipInGroup('skin-type', saved.skin_type);
      if (saved.is_pregnant !== undefined) {
        selectChipInGroup('pregnant', saved.is_pregnant ? '1' : '0');
      }
      if (saved.monthly_budget) selectChipInGroup('budget', saved.monthly_budget);
      if (saved.age && ageInput) ageInput.value = String(saved.age);
    }
  } catch {
    // Gunakan pilihan default jika data lokal tidak valid
  }

  // Simpan profil Identitas Kulit lalu lanjut ke Halaman Utama
  continueBtn?.addEventListener('click', (event) => {
    event.preventDefault();

    const rawAge = Number(ageInput?.value);
    const age = Number.isFinite(rawAge)
      ? Math.min(90, Math.max(12, Math.round(rawAge)))
      : 22;

    if (ageInput) ageInput.value = String(age);

    const identityPayload = {
      skin_type: getSelectedValue('skin-type', 'Kering'),
      is_pregnant: Number(getSelectedValue('pregnant', '0')),
      monthly_budget: getSelectedValue('budget', '100rb - 300rb'),
      age
    };

    try {
      localStorage.setItem('skinsync_identity', JSON.stringify(identityPayload));
    } catch {
      // Tetap lanjutkan navigasi
    }

    window.location.href = MAIN_PAGE;
  });
});