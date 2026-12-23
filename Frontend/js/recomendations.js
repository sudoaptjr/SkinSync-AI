document.addEventListener('DOMContentLoaded', () => {
  // Lapisan pengaman tambahan di sisi UI (penegakan utama tetap di backend)
  const PREGNANCY_RESTRICTED_KEYWORDS = [
    'retinol',
    'retinoid',
    'tretinoin',
    'hydroquinone',
    'salicylic acid'
  ];

  // Fallback data sesuai tampilan awal jika backend belum berjalan
  const DEFAULT_DATA = {
    detected_skin_type: 'Kulit Kering',
    skin_issues: ['Acne', 'Chicken Skin'],
    recommendations: [
      {
        ingredient_name: 'Niacinamide',
        benefit: 'Meredakan kemerahan jerawat dan memperkuat skin barrier.',
        usage_time: 'Pagi & Malam',
        safety_note: 'Umumnya ramah untuk kulit sensitif & ibu hamil'
      },
      {
        ingredient_name: 'Ceramide',
        benefit: 'Mengunci kelembapan untuk kulit kering agar tetap kenyal.',
        usage_time: 'Pagi & Malam',
        safety_note: 'Umumnya ramah untuk kulit sensitif & ibu hamil'
      },
      {
        ingredient_name: 'Salicylic Acid',
        benefit: 'Membersihkan pori-pori tersumbat dan menghaluskan chicken skin.',
        usage_time: 'Malam',
        safety_note: 'Gunakan bertahap; umumnya dihindari saat hamil/menyusui'
      },
      {
        ingredient_name: 'Hyaluronic Acid',
        benefit: 'Menarik hidrasi ke lapisan kulit agar tampak lebih plumpy.',
        usage_time: 'Pagi',
        safety_note: 'Umumnya ramah untuk kulit sensitif & ibu hamil'
      }
    ]
  };

  // Kunci huruf kecil agar tahan terhadap variasi kapitalisasi dari AI/database
  const CARE_STEPS_BY_SKIN_TYPE = {
    kering: [
      'Cuci muka dengan gentle cleanser pH seimbang',
      'Gunakan hydrating toner & serum Niacinamide',
      'Kunci dengan moisturizer kaya Ceramide',
      'Lindungi kulit dengan sunscreen SPF 50 di pagi hari'
    ],
    berminyak: [
      'Cuci muka dengan pembersih wajah lembut non-comedogenic',
      'Aplikasikan serum Niacinamide untuk membantu mengontrol sebum',
      'Gunakan pelembap tekstur gel ringan agar tetap terhidrasi',
      'Gunakan sunscreen ringan di pagi hari'
    ],
    kombinasi: [
      'Gunakan pembersih wajah lembut yang tidak membuat pipi terasa kering',
      'Fokuskan serum penyeimbang di area T-zone dan hidrasi di area pipi',
      'Oleskan pelembap ringan secara merata',
      'Lindungi wajah dengan sunscreen setiap pagi'
    ],
    sensitif: [
      'Pilih pembersih wajah tanpa pewangi dan alkohol keras',
      'Gunakan bahan penenang seperti Centella Asiatica atau Ceramide',
      'Lakukan patch test di area kecil sebelum memakai produk baru',
      'Gunakan sunscreen lembut setiap pagi'
    ],
    normal: [
      'Bersihkan wajah pagi dan malam dengan gentle cleanser',
      'Gunakan serum hidrasi atau antioksidan ringan',
      'Pertahankan kelembapan dengan moisturizer harian',
      'Aplikasikan sunscreen SPF 30–50 setiap pagi'
    ]
  };

  const tabKandungan = document.getElementById('tab-kandungan');
  const tabPerawatan = document.getElementById('tab-perawatan');
  const panelKandungan = document.getElementById('panel-kandungan');
  const panelPerawatan = document.getElementById('panel-perawatan');
  const ingredientList = document.getElementById('ingredient-list');
  const careStepsList = document.getElementById('care-steps-list');
  const contextBadge = document.getElementById('context-badge');
  const pregnancyBanner = document.getElementById('pregnancy-banner');

  if (!tabKandungan || !tabPerawatan || !panelKandungan || !panelPerawatan) return;

  // 1. Perpindahan Tab (menggunakan classList + roving tabindex + arrow keys)
  const setTab = (isPerawatan) => {
    tabKandungan.setAttribute('aria-selected', String(!isPerawatan));
    tabPerawatan.setAttribute('aria-selected', String(isPerawatan));
    tabKandungan.setAttribute('tabindex', isPerawatan ? '-1' : '0');
    tabPerawatan.setAttribute('tabindex', isPerawatan ? '0' : '-1');
    tabKandungan.classList.toggle('is-active', !isPerawatan);
    tabPerawatan.classList.toggle('is-active', isPerawatan);
    panelKandungan.hidden = isPerawatan;
    panelPerawatan.hidden = !isPerawatan;
  };

  tabKandungan.addEventListener('click', () => setTab(false));
  tabPerawatan.addEventListener('click', () => setTab(true));

  [tabKandungan, tabPerawatan].forEach((tab) => {
    tab.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        const nextIsPerawatan = tab === tabKandungan;
        setTab(nextIsPerawatan);
        (nextIsPerawatan ? tabPerawatan : tabKandungan).focus();
      }
    });
  });

  // 2. Helper Format & Sanitasi Data
  const parseSkinIssues = (raw) => {
    if (Array.isArray(raw)) {
      return raw.map((item) => String(item).trim()).filter(Boolean);
    }
    if (typeof raw === 'string' && raw.trim()) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.map((item) => String(item).trim()).filter(Boolean);
        }
      } catch {
        return [raw.trim()];
      }
    }
    return [];
  };

  const formatList = (items) => {
    if (items.length === 0) return '';
    if (items.length === 1) return items[0];
    if (items.length === 2) return `${items[0]} & ${items[1]}`;
    return `${items.slice(0, -1).join(', ')} & ${items[items.length - 1]}`;
  };

  const getIsPregnant = () => {
    try {
      const raw = localStorage.getItem('skinsync_identity');
      if (!raw) return false;
      const identity = JSON.parse(raw);
      return (
        identity?.is_pregnant === 1 ||
        identity?.is_pregnant === true ||
        identity?.is_pregnant === '1'
      );
    } catch {
      return false;
    }
  };

  const isNightOnly = (usageTime) => {
    const normalized = String(usageTime || '').toLowerCase();
    return normalized.includes('malam') && !normalized.includes('pagi');
  };

  const isCautionNote = (note) => {
    const normalized = String(note || '').toLowerCase();
    return (
      normalized.includes('hindari') ||
      normalized.includes('hati-hati') ||
      normalized.includes('dosis tinggi') ||
      normalized.includes('konsultasi')
    );
  };

  const pickIngredientIcon = (name) => {
    const normalized = String(name || '').toLowerCase();
    if (normalized.includes('ceramide') || normalized.includes('hyaluronic')) {
      return 'water_drop';
    }
    if (normalized.includes('salicylic') || normalized.includes('centella')) {
      return 'spa';
    }
    if (normalized.includes('azelaic')) {
      return 'opacity';
    }
    return 'science';
  };

  const el = (tag, className, textContent) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (textContent !== undefined) node.textContent = textContent;
    return node;
  };

  // 3. Render Kartu Kandungan & Urutan Perawatan (aman via textContent)
  const renderIngredientCard = (item) => {
    const name = String(item.ingredient_name || 'Bahan Aktif').trim();
    const benefit = String(
      item.benefit || 'Mendukung perawatan harian sesuai kebutuhan kulit.'
    ).trim();
    const usageTime = String(item.usage_time || 'Pagi & Malam').trim();
    const safetyNote = String(item.safety_note || '').trim();
    const nightOnly = isNightOnly(usageTime);

    const card = el('article', 'ingredient-card');

    const media = el(
      'div',
      `ingredient-card__media ${
        nightOnly
          ? 'ingredient-card__media--pink'
          : 'ingredient-card__media--mint'
      }`
    );
    media.setAttribute('aria-hidden', 'true');
    media.appendChild(
      el('span', 'material-symbols-outlined ingredient-card__icon', pickIngredientIcon(name))
    );

    const body = el('div', 'ingredient-card__body');
    const head = el('div', 'ingredient-card__head');
    head.appendChild(el('h2', 'ingredient-card__name', name));
    head.appendChild(
      el(
        'span',
        `usage-badge ${nightOnly ? 'usage-badge--pink' : 'usage-badge--mint'}`,
        usageTime
      )
    );

    body.appendChild(head);
    body.appendChild(el('p', 'ingredient-card__benefit', benefit));

    if (safetyNote) {
      const caution = isCautionNote(safetyNote);
      const noteEl = el('div', `safety-note${caution ? ' is-caution' : ''}`);
      const noteIcon = el(
        'span',
        'material-symbols-outlined safety-note__icon',
        caution ? 'info' : 'verified_user'
      );
      noteIcon.setAttribute('aria-hidden', 'true');
      noteEl.appendChild(noteIcon);
      noteEl.appendChild(el('span', '', safetyNote));
      body.appendChild(noteEl);
    }

    card.appendChild(media);
    card.appendChild(body);
    return card;
  };

  const renderRecommendations = (data) => {
    const isPregnant = getIsPregnant();
    const skinType = String(data.detected_skin_type || 'Kulit Kering').trim();
    const normalizedSkinKey = skinType.replace(/^kulit\s+/i, '').toLowerCase();
    const issues = parseSkinIssues(data.skin_issues).filter(
      (issue) => issue.toLowerCase() !== skinType.toLowerCase()
    );

    if (contextBadge) {
      const parts = issues.length > 0 ? [skinType, ...issues] : [skinType];
      contextBadge.textContent = `Disesuaikan untuk: ${formatList(parts)}`;
    }

    if (pregnancyBanner) {
      pregnancyBanner.hidden = !isPregnant;
    }

    const rawList =
      Array.isArray(data.recommendations) && data.recommendations.length > 0
        ? data.recommendations
        : DEFAULT_DATA.recommendations;

    const filteredList = isPregnant
      ? rawList.filter((item) => {
          const lowerName = String(item.ingredient_name || '').toLowerCase();
          return !PREGNANCY_RESTRICTED_KEYWORDS.some((kw) =>
            lowerName.includes(kw)
          );
        })
      : rawList;

    if (ingredientList) {
      ingredientList.textContent = '';
      if (filteredList.length === 0) {
        ingredientList.appendChild(
          el(
            'p',
            'empty-state',
            'Belum ada rekomendasi yang sesuai profil keamanan saat ini. Silakan konsultasikan ke dokter kulit.'
          )
        );
      } else {
        filteredList.forEach((item) =>
          ingredientList.appendChild(renderIngredientCard(item))
        );
      }
    }

    if (careStepsList) {
      const steps =
        CARE_STEPS_BY_SKIN_TYPE[normalizedSkinKey] ||
        CARE_STEPS_BY_SKIN_TYPE.kering;
      careStepsList.textContent = '';
      steps.forEach((stepText) => {
        const li = el('li', 'care-list__item');
        const check = el(
          'span',
          'material-symbols-outlined care-list__icon',
          'check_circle'
        );
        check.setAttribute('aria-hidden', 'true');
        li.appendChild(check);
        li.appendChild(el('span', '', stepText));
        careStepsList.appendChild(li);
      });
    }
  };

  // 4. Muat Data (sessionStorage -> REST API -> Fallback Default)
  const loadData = async () => {
    try {
      const cached = sessionStorage.getItem('skinsync_last_scan');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && typeof parsed === 'object') {
          renderRecommendations(parsed);
          return;
        }
      }
    } catch {
      // Lanjutkan ke fetch API
    }

    let userId = null;
    let token = null;
    try {
      userId = localStorage.getItem('skinsync_user_id');
      token = localStorage.getItem('skinsync_token');
    } catch {
      // Abaikan bila storage tidak tersedia
    }

    if (userId) {
      try {
        const headers = token ? { Authorization: `Bearer ${token}` } : {};
        const response = await fetch(
          `/api/scan/latest/${encodeURIComponent(userId)}`,
          { headers }
        );
        if (response.ok) {
          const payload = await response.json();
          if (payload?.success && payload.data) {
            try {
              sessionStorage.setItem(
                'skinsync_last_scan',
                JSON.stringify(payload.data)
              );
            } catch {
              // Abaikan jika kapasitas storage penuh
            }
            renderRecommendations(payload.data);
            return;
          }
        }
      } catch {
        // Fallback ke data default jika server backend belum aktif
      }
    }

    renderRecommendations(DEFAULT_DATA);
  };

  loadData();
});