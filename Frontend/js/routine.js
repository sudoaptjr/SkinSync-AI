document.addEventListener('DOMContentLoaded', () => {
  const listEl = document.getElementById('routine-list');
  const badgeEl = document.getElementById('routine-badge');
  const progressEl = document.getElementById('routine-progress');
  const barEl = document.getElementById('routine-bar');
  const dateEl = document.getElementById('routine-date');
  const btnNotif = document.getElementById('btn-notif');
  const toastEl = document.getElementById('toast');

  if (!listEl || !badgeEl || !progressEl || !barEl) return;

  let isRemoteMode = false;
  let toastTimer = null;

  // Format tanggal lokal YYYY-MM-DD (hindari pergeseran tanggal akibat UTC di WIB)
  const getLocalDateKey = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const formatDisplayDate = (date = new Date()) => {
    try {
      return new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      }).format(date);
    } catch {
      return 'Hari ini';
    }
  };

  const todayKey = getLocalDateKey();
  const storageKey = `skinsync_routines_${todayKey}`;

  if (dateEl) {
    dateEl.textContent = formatDisplayDate();
  }

  const showToast = (message) => {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2800);
  };

  const getChecks = () => Array.from(listEl.querySelectorAll('.routine-check'));

  const updateProgress = () => {
    const checks = getChecks();
    const total = checks.length;
    const done = checks.filter((chk) => chk.checked).length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;

    checks.forEach((chk) => {
      chk.closest('.routine-item')?.classList.toggle('is-completed', chk.checked);
    });

    badgeEl.textContent = `${pct}% Selesai hari ini`;
    progressEl.setAttribute('aria-valuenow', String(pct));
    barEl.style.width = `${pct}%`;
    barEl.classList.toggle('is-complete', total > 0 && pct === 100);
  };

  // Simpan status checklist harian secara lokal (fallback mode offline/pratinjau)
  const saveLocalState = () => {
    try {
      const snapshot = getChecks().map((chk) => {
        const item = chk.closest('.routine-item');
        const title = item?.querySelector('.routine-item__text')?.textContent?.trim() || '';
        return { title, is_completed: chk.checked ? 1 : 0 };
      });
      localStorage.setItem(storageKey, JSON.stringify(snapshot));
    } catch {
      // Abaikan bila localStorage penuh atau tidak diizinkan
    }
  };

  const applyLocalState = () => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (!Array.isArray(saved)) return;

      const byTitle = new Map(
        saved.map((entry) => [String(entry.title || '').trim().toLowerCase(), Boolean(entry.is_completed)])
      );

      getChecks().forEach((chk, index) => {
        const title = chk.closest('.routine-item')?.querySelector('.routine-item__text')?.textContent?.trim().toLowerCase() || '';
        if (byTitle.has(title)) {
          chk.checked = byTitle.get(title);
        } else if (saved[index] !== undefined) {
          chk.checked = Boolean(saved[index].is_completed);
        }
      });
    } catch {
      // Gunakan status centang default di HTML jika data lokal rusak
    }
  };

  const createRoutineItemEl = (item) => {
    const label = document.createElement('label');
    const isCompleted = item.is_completed === 1 || item.is_completed === true;
    const category = item.category === 'lifestyle' ? 'lifestyle' : 'skincare';

    label.className = `routine-item${isCompleted ? ' is-completed' : ''}`;
    label.dataset.category = category;
    if (item.id !== undefined && item.id !== null) {
      label.dataset.routineId = String(item.id);
    }

    const input = document.createElement('input');
    input.type = 'checkbox';
    input.className = 'routine-check';
    input.checked = isCompleted;

    const textSpan = document.createElement('span');
    textSpan.className = 'routine-item__text';
    textSpan.textContent = String(item.title || '').trim();

    const tagSpan = document.createElement('span');
    tagSpan.className = `routine-tag routine-tag--${category}`;
    tagSpan.textContent = category === 'lifestyle' ? 'Lifestyle' : 'Skincare';

    label.appendChild(input);
    label.appendChild(textSpan);
    label.appendChild(tagSpan);
    return label;
  };

  // Delegasi event change pada daftar agar tetap berjalan setelah render ulang dari API
  const getAuthToken = () => {
    try {
      return localStorage.getItem('skinsync_token');
    } catch {
      return null;
    }
  };

  listEl.addEventListener('change', async (event) => {
    const checkbox = event.target;
    if (!(checkbox instanceof HTMLInputElement) || !checkbox.classList.contains('routine-check')) {
      return;
    }

    const itemEl = checkbox.closest('.routine-item');
    const routineId = itemEl?.dataset.routineId;
    const nextCompleted = checkbox.checked ? 1 : 0;

    // Update UI secara langsung (optimistic update)
    updateProgress();

    if (isRemoteMode && routineId) {
      checkbox.disabled = true;
      try {
        const token = getAuthToken();
        const headers = { 'Content-Type': 'application/json' };
        if (token) headers.Authorization = `Bearer ${token}`;

        const response = await fetch(`/api/routines/${encodeURIComponent(routineId)}`, {
          method: 'PATCH',
          headers,
          body: JSON.stringify({ is_completed: nextCompleted })
        });
        const payload = await response.json().catch(() => null);

        if (!response.ok || payload?.success === false) {
          throw new Error(payload?.message || 'Gagal memperbarui status');
        }
        saveLocalState();
      } catch {
        // Kembalikan status checkbox jika penyimpanan ke backend gagal
        checkbox.checked = !checkbox.checked;
        updateProgress();
        showToast('Gagal menyimpan ke server. Coba lagi sebentar ya.');
      } finally {
        checkbox.disabled = false;
      }
      return;
    }

    saveLocalState();
  });

  // Tombol notifikasi header menampilkan sisa rutinitas hari ini
  btnNotif?.addEventListener('click', () => {
    const checks = getChecks();
    const remaining = checks.filter((chk) => !chk.checked).length;
    if (checks.length === 0) {
      showToast('Belum ada daftar rutinitas untuk hari ini.');
    } else if (remaining === 0) {
      showToast('Semua rutinitas hari ini sudah selesai. Mantap!');
    } else {
      showToast(`Pengingat: Masih ada ${remaining} rutinitas tersisa hari ini.`);
    }
  });

  // Muat data rutinitas (REST API -> fallback localStorage / default HTML)
  const loadRoutines = async () => {
    let userId = null;
    try {
      userId = localStorage.getItem('skinsync_user_id');
    } catch {
      userId = null;
    }

    if (userId) {
      try {
        const token = getAuthToken();
        const headers = token ? { Authorization: `Bearer ${token}` } : {};
        const response = await fetch(
          `/api/routines/${encodeURIComponent(userId)}?date=${encodeURIComponent(todayKey)}`,
          { headers }
        );

        if (response.ok) {
          const payload = await response.json();
          const rawData = payload?.data;
          const items = Array.isArray(rawData)
            ? rawData
            : Array.isArray(rawData?.routines)
              ? rawData.routines
              : Array.isArray(rawData?.items)
                ? rawData.items
                : null;

          if (payload?.success && items && items.length > 0) {
            isRemoteMode = true;
            listEl.textContent = '';
            items.forEach((item) => listEl.appendChild(createRoutineItemEl(item)));
            updateProgress();
            saveLocalState();
            return;
          }
        }
      } catch {
        // Lanjut ke fallback lokal jika server backend belum berjalan
      }
    }

    isRemoteMode = false;
    applyLocalState();
    updateProgress();
  };

  loadRoutines();
});