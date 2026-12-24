const fs = require('fs');
const { GoogleGenAI } = require('@google/genai');

/**
 * Menganalisis foto wajah menggunakan Gemini Vision berdasarkan profil kulit user.
 * Menerapkan Mandatory Pregnancy Safety Guardrail jika is_pregnant === 1.
 */
async function analyzeFace(imagePath, mimeType, skinProfile) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY belum dikonfigurasi di file .env');
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const imageBase64 = fs.readFileSync(imagePath).toString('base64');

  // Aturan keamanan wajib untuk ibu hamil / menyusui
  const pregnancyGuardrail =
    Number(skinProfile.is_pregnant) === 1
      ? 'PENGGUNA SEDANG HAMIL/MENYUSUI. DILARANG KERAS merekomendasikan Retinol, Retinoid, Tretinoin, Hydroquinone, atau Salicylic Acid dosis tinggi. Hanya rekomendasikan bahan yang 100% aman untuk kehamilan seperti Niacinamide, Ceramide, Hyaluronic Acid, Centella Asiatica, atau Azelaic Acid.'
      : 'Rekomendasikan bahan aktif skincare yang aman, efektif, dan sesuai dengan anggaran bulanan pengguna.';

  const systemInstruction = `
Anda adalah asisten analisis dermatologi visual untuk aplikasi SkinSync AI.
${pregnancyGuardrail}

Kembalikan HANYA JSON valid (tanpa markdown) dengan struktur persis berikut:
{
  "detected_skin_type": "Kering | Berminyak | Kombinasi | Sensitif | Normal",
  "acne_category": "Tidak Ada | Komedo | Papula | Pustula | Nodul/Kistik | Campuran",
  "skin_issues": ["Kulit Kering", "Acne Ringan"],
  "summary_text": "Penjelasan ramah 2-3 kalimat dalam Bahasa Indonesia mengenai kondisi kulit pengguna.",
  "primary_advice": "Saran utama maksimal 4 kata",
  "health_score": 85,
  "recommendations": [
    {
      "ingredient_name": "Niacinamide",
      "benefit": "Membantu mencerahkan dan memperkuat skin barrier.",
      "usage_time": "Pagi & Malam",
      "safety_note": "Aman untuk kulit sensitif & ibu hamil"
    }
  ]
}
`;

  const userPrompt = `Analisis kondisi kulit wajah pada foto ini.
Profil Pengguna:
- Tipe Kulit Awal: ${skinProfile.skin_type}
- Status Hamil/Menyusui: ${Number(skinProfile.is_pregnant) === 1 ? 'Ya' : 'Tidak'}
- Anggaran Skincare Bulanan: ${skinProfile.monthly_budget}
- Umur: ${skinProfile.age} tahun

Berikan minimal 3 rekomendasi bahan aktif yang relevan.`;

  const response = await ai.models.generateContent({
    model: 'gemini-3.5-flash-lite',
    contents: [
      {
        inlineData: {
          data: imageBase64,
          mimeType
        }
      },
      userPrompt
    ],
    config: {
      systemInstruction,
      responseMimeType: 'application/json'
    }
  });

  const parsed = JSON.parse(response.text);

  // Validasi struktur respons wajib agar tidak terjadi halusinasi skema
  if (
    !parsed.detected_skin_type ||
    !parsed.acne_category ||
    !Array.isArray(parsed.skin_issues) ||
    !parsed.summary_text ||
    !parsed.primary_advice ||
    typeof parsed.health_score !== 'number' ||
    !Array.isArray(parsed.recommendations)
  ) {
    throw new Error('Format respons AI tidak sesuai kontrak JSON SkinSync AI');
  }

  return parsed;
}

module.exports = { analyzeFace };

