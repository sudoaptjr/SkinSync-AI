# SkinSync AI

Aplikasi web *mobile-first* analisis kondisi kulit wajah, rekomendasi kandungan skincare personal, pelacakan rutinitas harian (*Daily Routine*), dan pemantauan progres kesehatan kulit berbasis **Google Gemini AI**.

## Teknologi Utama
- **Frontend:** HTML5, CSS3, Vanilla JavaScript (ES6+, *Zero-Build*, *Mobile-First* `max-width: 430px`)
- **Backend:** Node.js (v18+) + Express.js + Multer (upload maks 5 MB)
- **Database:** SQLite (`better-sqlite3`) dengan 5 tabel relasional & auto-seed 6 item *Daily Routine*
- **AI Engine:** Google Gemini API (`@google/genai`, *JSON Mode* + *Mandatory Pregnancy Safety Guardrail*)

## Cara Menjalankan di Lokal
1. Masuk ke folder backend dan instal dependensi:
   ```bash
   cd Backend
   npm install
   ```
2. Salin `.env.example` menjadi `Backend/.env` lalu isi API Key Gemini:
   ```env
   GEMINI_API_KEY=your_gemini_api_key
   GEMINI_MODEL=gemini-3.5-flash-lite
   PORT=3000
   ```
3. Jalankan server:
   ```bash
   npm start
   ```
4. Buka di browser: `http://localhost:3000`

## Menjalankan di Chrome HP Android via USB Bridge (ADB)
1. Aktifkan **Developer Options** & **USB Debugging** pada HP Android lalu sambungkan via kabel data USB.
2. Pastikan perangkat terbaca:
   ```bash
   adb devices
   ```
3. Aktifkan *port forwarding*:
   ```bash
   adb reverse tcp:3000 tcp:3000
   ```
4. Buka **Google Chrome** di HP Android dan akses `http://localhost:3000`.
