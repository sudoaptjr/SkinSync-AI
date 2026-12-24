const Database = require('better-sqlite3');
const path = require('path');

// Inisialisasi file database SQLite lokal di dalam folder Backend
const dbPath = path.join(__dirname, '..', 'skinsync.db');
const db = new Database(dbPath);

// Wajib aktifkan foreign key constraint pada SQLite
db.pragma('foreign_keys = ON');

// Eksekusi DDL otomatis untuk seluruh tabel inti SkinSync AI
db.exec(`
  -- 1. Tabel Akun & Pengaturan Pengguna
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT,
    username TEXT UNIQUE NOT NULL,
    nickname TEXT NOT NULL,
    avatar_url TEXT DEFAULT '/uploads/default-avatar.png',
    auth_provider TEXT NOT NULL DEFAULT 'local' CHECK (auth_provider IN ('local', 'google', 'apple')),
    notif_enabled INTEGER NOT NULL DEFAULT 1 CHECK (notif_enabled IN (0, 1)),
    language TEXT NOT NULL DEFAULT 'id' CHECK (language IN ('id', 'en')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- 2. Tabel Identitas Kulit (Onboarding)
  CREATE TABLE IF NOT EXISTS skin_profiles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER UNIQUE NOT NULL,
    skin_type TEXT NOT NULL CHECK (skin_type IN ('Kering', 'Berminyak', 'Kombinasi', 'Sensitif', 'Normal')),
    is_pregnant INTEGER NOT NULL DEFAULT 0 CHECK (is_pregnant IN (0, 1)),
    monthly_budget TEXT NOT NULL,
    age INTEGER NOT NULL CHECK (age >= 10 AND age <= 100),
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  -- 3. Tabel Riwayat Pemindaian Wajah & Skor Kesehatan Kulit
  CREATE TABLE IF NOT EXISTS scans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    image_path TEXT NOT NULL,
    detected_skin_type TEXT NOT NULL,
    acne_category TEXT NOT NULL,
    skin_issues TEXT NOT NULL,
    summary_text TEXT NOT NULL,
    primary_advice TEXT NOT NULL,
    health_score INTEGER NOT NULL CHECK (health_score >= 0 AND health_score <= 100),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  -- 4. Tabel Rekomendasi Kandungan Skincare per Scan
  CREATE TABLE IF NOT EXISTS ingredient_recommendations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    scan_id INTEGER NOT NULL,
    ingredient_name TEXT NOT NULL,
    benefit TEXT NOT NULL,
    usage_time TEXT NOT NULL,
    safety_note TEXT,
    FOREIGN KEY (scan_id) REFERENCES scans(id) ON DELETE CASCADE
  );

  -- 5. Tabel Checklist Rutinitas Harian
  CREATE TABLE IF NOT EXISTS daily_routines (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('skincare', 'lifestyle')),
    is_completed INTEGER NOT NULL DEFAULT 0 CHECK (is_completed IN (0, 1)),
    routine_date DATE NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  -- Indexing untuk performa query riwayat & rutinitas
  CREATE INDEX IF NOT EXISTS idx_scans_user_date ON scans(user_id, created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_routines_user_date ON daily_routines(user_id, routine_date);
`);

module.exports = db;
