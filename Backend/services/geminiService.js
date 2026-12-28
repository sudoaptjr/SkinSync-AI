const fs = require('fs');
const { GoogleGenAI } = require('@google/genai');

// Daftar bahan kontraindikasi untuk ibu hamil / menyusui (Guardrail Lapis 2)
const PREGNANCY_BANNED_REGEX =
  /\b(retinol|retinoid|tretinoin|adapalene|isotretinoin|tazarotene|hydroquinone|salicylic\s*acid|bha)\b/i;

const PREGNANCY_SAFE_FALLBACKS = [
  {
    ingredient_name: 'Niacinamide',
    benefit: 'Membantu mencerahkan kulit, mengontrol sebum, dan memperkuat skin barrier.',
    usage_time: 'Pagi & Malam',
    safety_note: 'Aman untuk kulit sensitif & ibu hamil/menyusui'
  },
  {
    ingredient_name: 'Ceramide',
    benefit: 'Mengunci kelembapan dan memperbaiki lapisan pelindung kulit secara lembut.',
    usage_time: 'Pagi & Malam',
    safety_note: 'Aman untuk semua jenis kulit & ibu hamil/menyusui'
  },
  {
    ingredient_name: 'Hyaluronic Acid',
    benefit: 'Menghidrasi kulit secara mendalam agar tetap kenyal tanpa menyumbat pori.',
    usage_time: 'Pagi & Malam',
    safety_note: 'Aman untuk ibu hamil & menyusui'
  },
  {
    ingredient_name: 'Centella Asiatica',
    benefit: 'Menenangkan kemerahan dan membantu meredakan iritasi atau jerawat ringan.',
    usage_time: 'Pagi & Malam',
    safety_note: 'Aman untuk kulit sensitif & ibu hamil/menyusui'
  },
  {
    ingredient_name: 'Azelaic Acid',
    benefit: 'Membantu merawat jerawat ringan dan menyamarkan noda bekas jerawat secara lembut.',
    usage_time: 'Malam',
    safety_note: 'Aman untuk ibu hamil & menyusui'
  }
];

/**
 * Sanitasi & validasi hasil analisis Gemini agar selalu mematuhi skema DB
 * serta Mandatory Pregnancy Safety Guardrail lapis ke-2.
 */
function sanitizeAnalysisResult(parsed, skinProfile = {}) {
  if (
    !parsed ||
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

  const isPregnant = Number(skinProfile.is_pregnant) === 1;
  const clampedScore = Math.min(100, Math.max(0, Math.round(parsed.health_score)));

  let recs = parsed.recommendations
    .filter((item) => item && item.ingredient_name && item.benefit)
    .map((item) => ({
      ingredient_name: String(item.ingredient_name).trim(),
      benefit: String(item.benefit).trim(),
      usage_time: String(item.usage_time || 'Pagi & Malam').trim(),
      safety_note: String(
        item.safety_note || (isPregnant ? 'Aman untuk ibu hamil & menyusui' : 'Gunakan sesuai petunjuk')
      ).trim()
    }));

  let primaryAdvice = String(parsed.primary_advice).trim();

  // Filter ulang bahan kontraindikasi jika pengguna hamil/menyusui
  if (isPregnant) {
    recs = recs.filter((item) => !PREGNANCY_BANNED_REGEX.test(item.ingredient_name));
    const existingNames = new Set(recs.map((r) => r.ingredient_name.toLowerCase()));

    for (const safeItem of PREGNANCY_SAFE_FALLBACKS) {
      if (recs.length >= 3) break;
      if (!existingNames.has(safeItem.ingredient_name.toLowerCase())) {
        recs.push(safeItem);
        existingNames.add(safeItem.ingredient_name.toLowerCase());
      }
    }

    if (PREGNANCY_BANNED_REGEX.test(primaryAdvice)) {
      primaryAdvice = 'Hidrasi & Perawatan Lembut';
    }
  }

  return {
    detected_skin_type: String(parsed.detected_skin_type).trim(),
    acne_category: String(parsed.acne_category).trim(),
    skin_issues: parsed.skin_issues.map((s) => String(s).trim()).filter(Boolean),
    summary_text: String(parsed.summary_text).trim(),
    primary_advice: primaryAdvice,
    health_score: clampedScore,
    recommendations: recs
  };
}

/**
 * Menganalisis foto wajah menggunakan Gemini Vision berdasarkan profil kulit user.
 * Menerapkan Mandatory Pregnancy Safety Guardrail 2 lapis jika is_pregnant === 1.
 */
async function analyzeFace(imagePath, mimeType, skinProfile) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY belum dikonfigurasi di file .env');
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const imageBase64 = fs.readFileSync(imagePath).toString('base64');

  // Guardrail Lapis 1: Instruksi keras pada System Prompt
  const pregnancyGuardrail =
    Number(skinProfile.is_pregnant) === 1
      ? 'PENGGUNA SEDANG HAMIL/MENYUSUI. DILARANG KERAS merekomendasikan Retinol, Retinoid, Tretinoin, Adapalene, Hydroquinone, atau Salicylic Acid dosis tinggi. Hanya rekomendasikan bahan yang 100% aman untuk kehamilan seperti Niacinamide, Ceramide, Hyaluronic Acid, Centella Asiatica, atau Azelaic Acid.'
      : 'Rekomendasikan bahan aktif skincare yang aman, efektif, dan sesuai dengan anggaran bulanan pengguna.';

  const styles=[
    'Amati area T-zone & pipi, gunakan nada hangat dan suportif.',
    'Amati tekstur, pori, dan kilau alami, gunakan gaya seperti teman skincare yang ramah.',
    'Amati kelembapan dan tanda kemerahan, gunakan gaya edukatif yang ringkas.',
    'Amati kecerahan dan kesegaran wajah, gunakan pembukaan kalimat yang segar dan positif.',
    'Amati keseimbangan minyak-air dan skin barrier, gunakan bahasa santai namun informatif.'
  ];
  const styleHint=styles[Math.floor(Math.random()*styles.length)];
  const systemInstruction=`Kamu asisten analisis kulit visual SkinSync AI. ${pregnancyGuardrail}
ATURAN WAJIB AGAR HASIL AKURAT & BERAGAM:
1. Nilai kondisi LANGSUNG dari foto (minyak, kering, kemerahan, komedo, jerawat, pori, tekstur, kecerahan). Jangan sekadar menyalin "Tipe Kulit Awal" bila foto tampak berbeda.
2. Variasikan kalimat summary_text (2-3 kalimat Bahasa Indonesia natural) & benefit. HINDARI memulai dengan "Kulit Anda terlihat..." atau "Kulit Anda tampak...". Sebut detail visual spesifik yang terlihat.
3. Gunakan health_score objektif & bervariasi (JANGAN selalu 82/85): 90-96 (sangat bersih & merata), 76-89 (sehat, keluhan ringan), 58-75 (jerawat ringan-sedang/kemerahan/kering atau berminyak nyata), 35-57 (jerawat meradang/iritasi kuat).
4. primary_advice maksimal 4 kata, spesifik & tidak monoton.
Kembalikan HANYA JSON valid:
{"detected_skin_type":"Kering | Berminyak | Kombinasi | Sensitif | Normal","acne_category":"Tidak Ada | Komedo | Papula | Pustula | Nodul/Kistik | Campuran","skin_issues":["masalah spesifik 1","masalah spesifik 2"],"summary_text":"2-3 kalimat ramah & variatif","primary_advice":"Maksimal 4 kata","health_score":74,"recommendations":[{"ingredient_name":"Nama Bahan","benefit":"Manfaat spesifik 1 kalimat","usage_time":"Pagi | Malam | Pagi & Malam","safety_note":"Catatan keamanan"}]}`;
  const userPrompt=`Analisis foto wajah ini. Gaya ulasan: ${styleHint}
Profil: Tipe awal=${skinProfile.skin_type}, Hamil/Menyusui=${Number(skinProfile.is_pregnant)===1?'Ya':'Tidak'}, Budget=${skinProfile.monthly_budget}, Umur=${skinProfile.age} thn.
Berikan 3-4 rekomendasi bahan aktif yang relevan & tidak monoton.`;
  const response=await ai.models.generateContent({
    model:process.env.GEMINI_MODEL||'gemini-3.5-flash-lite',
    contents:[{inlineData:{data:imageBase64,mimeType}},userPrompt],
    config:{systemInstruction,responseMimeType:'application/json',temperature:0.8,topP:0.95}
  });

  // Bersihkan kemungkinan pembungkus markdown sebelum parsing JSON
  const cleanText = String(response.text || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '');

  const parsed = JSON.parse(cleanText);
  return sanitizeAnalysisResult(parsed, skinProfile);
}

module.exports = { analyzeFace, sanitizeAnalysisResult };
