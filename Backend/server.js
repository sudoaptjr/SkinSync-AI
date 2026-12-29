require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const bcrypt = require('bcryptjs');
const db = require('./db/database');
const { analyzeFace } = require('./services/geminiService');

const app = express();
const PORT = process.env.PORT || 3000;
const TOKEN_SECRET = process.env.TOKEN_SECRET || 'skinsync-local-secret';

// ==========================================
// 1. MIDDLEWARE GLOBAL & STATIC SERVING
// ==========================================
app.use(express.json());

app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});

// Melayani folder Frontend (sejajar dengan folder Backend) dan folder uploads
const frontendDir = path.join(__dirname, '..', 'Frontend');
app.use(express.static(frontendDir));
app.use(express.static(path.join(frontendDir, 'html')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Halaman awal langsung mengarah ke splash.html milik Frontend
app.get('/', (req, res) => {
  res.sendFile(path.join(frontendDir, 'html', 'splash.html'));
});

// ==========================================
// 2. HELPER TOKEN & KONFIGURASI MULTER
// ==========================================
function generateToken(userId, username) {
  const payload = Buffer.from(JSON.stringify({ userId, username, iat: Date.now() })).toString('base64url');
  const signature = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

function verifyToken(token) {
  if (!token || !token.includes('.')) return null;
  const [payload, signature] = token.split('.');
  const expected = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  if (signature !== expected) return null;
  try {
    return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7);
    const decoded = verifyToken(token);
    if (!decoded) {
      return res.status(401).json({ success: false, message: 'Sesi tidak valid atau kadaluarsa.' });
    }
    req.user = decoded;
  }
  next();
}

const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, 'uploads')),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    cb(null, `scan-${Date.now()}-${Math.round(Math.random() * 1e4)}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Format gambar harus JPG, PNG, atau WEBP.'));
  }
});

// Template 6 rutinitas harian default
const DEFAULT_ROUTINES = [
  { title: 'Cuci muka dengan gentle cleanser', category: 'skincare' },
  { title: 'Gunakan pelembap / moisturizer', category: 'skincare' },
  { title: 'Gunakan sunscreen', category: 'skincare' },
  { title: 'Tidur lebih awal (sebelum 22.00)', category: 'lifestyle' },
  { title: 'Minum air putih minimal 2L', category: 'lifestyle' },
  { title: 'Makan real food & perbanyak sayuran', category: 'lifestyle' }
];

// ==========================================
// 3. HEALTH CHECK
// ==========================================
app.get('/api/health', (req, res) => {
  try {
    const check = db.prepare('SELECT 1 AS ok').get();
    res.json({ success: true, data: { status: 'OK', database: check.ok === 1 } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==========================================
// 4. MODUL AUTHENTICATION (/api/auth)
// ==========================================
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, username, nickname, auth_provider = 'local' } = req.body;

    if (!email || !username) {
      return res.status(400).json({ success: false, message: 'Email dan username wajib diisi.' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ success: false, message: 'Format email tidak valid.' });
    }

    let passwordHash = null;
    if (auth_provider === 'local') {
      if (!password || password.length < 6) {
        return res.status(400).json({ success: false, message: 'Password minimal 6 karakter.' });
      }
      passwordHash = await bcrypt.hash(password, 10);
    }

    const stmt = db.prepare(`
      INSERT INTO users (email, password_hash, username, nickname, auth_provider)
      VALUES (?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      email.trim().toLowerCase(),
      passwordHash,
      username.trim(),
      (nickname || username).trim(),
      auth_provider
    );

    const userId = result.lastInsertRowid;
    const token = generateToken(userId, username.trim());

    res.status(201).json({
      success: true,
      data: { user_id: userId, username: username.trim(), token }
    });
  } catch (err) {
    if (err.message.includes('UNIQUE constraint failed')) {
      return res.status(409).json({ success: false, message: 'Email atau username sudah terdaftar.' });
    }
    res.status(500).json({ success: false, message: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Email wajib diisi.' });
    }

    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.trim().toLowerCase());
    if (!user) {
      return res.status(401).json({ success: false, message: 'Email atau password salah.' });
    }

    if (user.auth_provider === 'local') {
      if (!password) {
        return res.status(400).json({ success: false, message: 'Password wajib diisi.' });
      }
      const isMatch = await bcrypt.compare(password, user.password_hash || '');
      if (!isMatch) {
        return res.status(401).json({ success: false, message: 'Email atau password salah.' });
      }
    }

    const profile = db.prepare('SELECT id FROM skin_profiles WHERE user_id = ?').get(user.id);
    const token = generateToken(user.id, user.username);

    res.json({
      success: true,
      data: {
        user_id: user.id,
        username: user.username,
        has_identity: Boolean(profile),
        token
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==========================================
// 5. MODUL IDENTITY SKIN (/api/identity)
// ==========================================
app.post('/api/identity', authMiddleware, (req, res) => {
  try {
    const { user_id, skin_type, is_pregnant = 0, monthly_budget, age } = req.body;
    const uid = user_id || req.user?.userId;

    if (!uid || !skin_type || !monthly_budget || !age) {
      return res.status(400).json({ success: false, message: 'Semua data identitas kulit wajib diisi.' });
    }

    const stmt = db.prepare(`
      INSERT INTO skin_profiles (user_id, skin_type, is_pregnant, monthly_budget, age)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(user_id) DO UPDATE SET
        skin_type = excluded.skin_type,
        is_pregnant = excluded.is_pregnant,
        monthly_budget = excluded.monthly_budget,
        age = excluded.age,
        updated_at = CURRENT_TIMESTAMP
    `);

    stmt.run(uid, skin_type, Number(is_pregnant) ? 1 : 0, monthly_budget, Number(age));
    const saved = db.prepare('SELECT id FROM skin_profiles WHERE user_id = ?').get(uid);

    res.json({ success: true, data: { profile_id: saved.id } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.get('/api/identity/:userId', authMiddleware, (req, res) => {
  try {
    const profile = db.prepare('SELECT * FROM skin_profiles WHERE user_id = ?').get(req.params.userId);
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Profil kulit belum diisi.' });
    }
    res.json({ success: true, data: profile });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==========================================
// 6. MODUL AI SCAN & REKOMENDASI (/api/scan)
// ==========================================
app.post('/api/scan', authMiddleware, upload.single('image'), async (req, res) => {
  try {
    const userId = req.body.user_id || req.user?.userId;
    if (!userId) {
      return res.status(400).json({ success: false, message: 'user_id wajib disertakan.' });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Foto wajah wajib diunggah.' });
    }

    const skinProfile = db.prepare('SELECT * FROM skin_profiles WHERE user_id = ?').get(userId);
    if (!skinProfile) {
      return res.status(400).json({ success: false, message: 'Lengkapi Identitas Kulit sebelum melakukan scan.' });
    }

    const imagePublicPath = `/uploads/${req.file.filename}`;

    let aiResult;
    try {
      aiResult = await analyzeFace(req.file.path, req.file.mimetype, skinProfile);
    } catch (aiErr) {
      console.error('Gemini API Error:', aiErr);
      return res.status(502).json({
        success: false,
        message: 'Gagal menganalisis wajah dengan AI. Silakan coba analisis ulang.'
      });
    }

    const saveScanTx = db.transaction((data) => {
      const scanRes = db.prepare(`
        INSERT INTO scans (user_id, image_path, detected_skin_type, acne_category, skin_issues, summary_text, primary_advice, health_score)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        userId,
        imagePublicPath,
        data.detected_skin_type,
        data.acne_category,
        JSON.stringify(data.skin_issues),
        data.summary_text,
        data.primary_advice,
        Math.max(0, Math.min(100, Math.round(data.health_score)))
      );

      const scanId = scanRes.lastInsertRowid;
      const insertRec = db.prepare(`
        INSERT INTO ingredient_recommendations (scan_id, ingredient_name, benefit, usage_time, safety_note)
        VALUES (?, ?, ?, ?, ?)
      `);

      for (const rec of data.recommendations) {
        insertRec.run(
          scanId,
          rec.ingredient_name,
          rec.benefit,
          rec.usage_time || 'Pagi & Malam',
          rec.safety_note || ''
        );
      }

      return scanId;
    });

    const scanId = saveScanTx(aiResult);
    const recommendations = db.prepare('SELECT * FROM ingredient_recommendations WHERE scan_id = ?').all(scanId);

    res.json({
      success: true,
      data: {
        scan_id: scanId,
        image_path: imagePublicPath,
        health_score: Math.max(0, Math.min(100, Math.round(aiResult.health_score))),
        detected_skin_type: aiResult.detected_skin_type,
        acne_category: aiResult.acne_category,
        skin_issues: aiResult.skin_issues,
        summary_text: aiResult.summary_text,
        primary_advice: aiResult.primary_advice,
        recommendations
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.get('/api/scan/latest/:userId', authMiddleware, (req, res) => {
  try {
    const scan = db.prepare(`
      SELECT * FROM scans WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 1
    `).get(req.params.userId);

    if (!scan) {
      return res.status(404).json({ success: false, message: 'Belum ada riwayat scan.' });
    }

    const recommendations = db.prepare('SELECT * FROM ingredient_recommendations WHERE scan_id = ?').all(scan.id);
    res.json({
      success: true,
      data: {
        ...scan,
        scan_id: scan.id,
        skin_issues: JSON.parse(scan.skin_issues || '[]'),
        recommendations
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==========================================
// 7. MODUL DAILY ROUTINE (/api/routines)
// ==========================================
app.get('/api/routines/:userId', authMiddleware, (req, res) => {
  try {
    const { userId } = req.params;
    const date = req.query.date || new Date().toISOString().slice(0, 10);

    let items = db.prepare(`
      SELECT * FROM daily_routines WHERE user_id = ? AND routine_date = ? ORDER BY id ASC
    `).all(userId, date);

    if (items.length === 0) {
      const insertStmt = db.prepare(`
        INSERT INTO daily_routines (user_id, title, category, is_completed, routine_date)
        VALUES (?, ?, ?, 0, ?)
      `);
      const seedTx = db.transaction(() => {
        for (const item of DEFAULT_ROUTINES) {
          insertStmt.run(userId, item.title, item.category, date);
        }
      });
      seedTx();

      items = db.prepare(`
        SELECT * FROM daily_routines WHERE user_id = ? AND routine_date = ? ORDER BY id ASC
      `).all(userId, date);
    }

    const completedCount = items.filter((i) => i.is_completed === 1).length;
    const completionPercentage = items.length ? Math.round((completedCount / items.length) * 100) : 0;

    res.json({
      success: true,
      data: {
        date,
        completion_percentage: completionPercentage,
        completed_count: completedCount,
        total_count: items.length,
        items
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.patch('/api/routines/:routineId', authMiddleware, (req, res) => {
  try {
    const { is_completed } = req.body;
    const val = Number(is_completed) === 1 ? 1 : 0;

    const result = db.prepare('UPDATE daily_routines SET is_completed = ? WHERE id = ?').run(val, req.params.routineId);
    if (result.changes === 0) {
      return res.status(404).json({ success: false, message: 'Item rutinitas tidak ditemukan.' });
    }

    const updated = db.prepare('SELECT * FROM daily_routines WHERE id = ?').get(req.params.routineId);
    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==========================================
// 8. MODUL PROGRESS TRACKING (/api/progress)
// ==========================================
app.get('/api/progress/:userId', authMiddleware, (req, res) => {
  try {
    const rows = db.prepare(`
      SELECT * FROM scans WHERE user_id = ? ORDER BY created_at DESC, id DESC
    `).all(req.params.userId);

    const history = rows.map((r) => ({
      ...r,
      skin_issues: JSON.parse(r.skin_issues || '[]')
    }));

    let trendStatus = 'Belum Ada Data';
    let scoreDelta = 0;

    if (history.length === 1) {
      trendStatus = 'Baseline Awal';
    } else if (history.length >= 2) {
      scoreDelta = history[0].health_score - history[1].health_score;
      if (scoreDelta > 0) trendStatus = 'Membaik';
      else if (scoreDelta === 0) trendStatus = 'Stabil';
      else trendStatus = 'Perlu Perhatian';
    }

    res.json({
      success: true,
      data: {
        trend_status: trendStatus,
        score_delta: scoreDelta,
        history
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ==========================================
// 9. MODUL USER PROFILE (/api/profile)
// ==========================================
app.get('/api/profile/:userId', authMiddleware, (req, res) => {
  try {
    const user = db.prepare(`
      SELECT id, email, username, nickname, avatar_url, auth_provider, notif_enabled, language, created_at
      FROM users WHERE id = ?
    `).get(req.params.userId);

    if (!user) {
      return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });
    }
    res.json({ success: true, data: user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.put('/api/profile/:userId', authMiddleware, (req, res) => {
  try {
    const { nickname, username, avatar_url, notif_enabled, language } = req.body;
    const current = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.userId);

    if (!current) {
      return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });
    }

    db.prepare(`
      UPDATE users
      SET nickname = ?, username = ?, avatar_url = ?, notif_enabled = ?, language = ?
      WHERE id = ?
    `).run(
      nickname ?? current.nickname,
      username ?? current.username,
      avatar_url ?? current.avatar_url,
      notif_enabled !== undefined ? (Number(notif_enabled) ? 1 : 0) : current.notif_enabled,
      language ?? current.language,
      req.params.userId
    );

    const updated = db.prepare(`
      SELECT id, email, username, nickname, avatar_url, auth_provider, notif_enabled, language, created_at
      FROM users WHERE id = ?
    `).get(req.params.userId);

    res.json({ success: true, data: updated });
  } catch (err) {
    if (err.message.includes('UNIQUE constraint failed')) {
      return res.status(409).json({ success: false, message: 'Username sudah digunakan.' });
    }
    res.status(500).json({ success: false, message: err.message });
  }
});


app.patch('/api/profile/settings', authMiddleware, (req, res) => {
  try {
    const uid = req.body.user_id || req.user?.userId;
    const { notif_enabled, language } = req.body;
    const current = db.prepare('SELECT * FROM users WHERE id = ?').get(uid);

    if (!current) {
      return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });
    }

    const nextNotif = notif_enabled !== undefined ? (Number(notif_enabled) ? 1 : 0) : current.notif_enabled;
    const nextLang = language === 'en' || language === 'id' ? language : current.language;

    db.prepare('UPDATE users SET notif_enabled = ?, language = ? WHERE id = ?').run(nextNotif, nextLang, uid);
    const updated = db.prepare(
      'SELECT id, email, username, nickname, avatar_url, auth_provider, notif_enabled, language, created_at FROM users WHERE id = ?'
    ).get(uid);

    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.post('/api/profile/:userId/avatar', authMiddleware, upload.single('avatar'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'File foto profil wajib diunggah.' });
    }
    const uid = req.params.userId;
    const current = db.prepare('SELECT id FROM users WHERE id = ?').get(uid);
    if (!current) {
      return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });
    }

    const avatarUrl = `/uploads/${req.file.filename}`;
    db.prepare('UPDATE users SET avatar_url = ? WHERE id = ?').run(avatarUrl, uid);
    const updated = db.prepare(
      'SELECT id, email, username, nickname, avatar_url, auth_provider, notif_enabled, language, created_at FROM users WHERE id = ?'
    ).get(uid);

    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});


// Route khusus PWA & verifikasi APK (Digital Asset Links)
app.get('/manifest.json', (req, res) => res.sendFile(path.join(__dirname, '..', 'Frontend', 'manifest.json')));
app.get('/sw.js', (req, res) => {
  res.setHeader('Service-Worker-Allowed', '/');
  res.sendFile(path.join(__dirname, '..', 'Frontend', 'sw.js'));
});
app.get('/.well-known/assetlinks.json', (req, res) => {
  const file = path.join(__dirname, '..', 'Frontend', '.well-known', 'assetlinks.json');
  if (fs.existsSync(file)) return res.sendFile(file);
  res.status(404).json({ success: false, message: 'assetlinks.json belum dipasang.' });
});

// Error handler khusus Multer
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError || err.message.includes('Format gambar')) {
    return res.status(400).json({ success: false, message: err.message });
  }
  res.status(500).json({ success: false, message: err.message || 'Terjadi kesalahan server.' });
});

app.listen(PORT, () => {
  console.log(`SkinSync AI Backend aktif di http://localhost:${PORT}`);
});
