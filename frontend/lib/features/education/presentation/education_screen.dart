import 'package:flutter/material.dart';
import 'package:skinsync_ai/app/theme/app_spacing.dart';
import 'package:skinsync_ai/core/constants/app_constants.dart';
import 'package:skinsync_ai/core/widgets/app_cards.dart';

class EducationArticle {
  const EducationArticle({
    required this.id,
    required this.title,
    required this.category,
    required this.summary,
    required this.keyPoints,
  });

  final String id;
  final String title;
  final String category;
  final String summary;
  final List<String> keyPoints;
}

class EducationScreen extends StatefulWidget {
  const EducationScreen({super.key});

  @override
  State<EducationScreen> createState() => _EducationScreenState();
}

class _EducationScreenState extends State<EducationScreen> {
  String _selectedCategory = 'Semua';
  EducationArticle? _activeArticle;

  static const _articles = <EducationArticle>[
    EducationArticle(
      id: 'edu_1',
      title: 'Mengenali Lesi Jerawat & Estimasi Keparahan',
      category: 'Pemahaman Kulit',
      summary:
          'Pemantauan jumlah lesi dan area wajah membantu melihat tren perubahan kulit dari waktu ke waktu tanpa menggantikan evaluasi dokter.',
      keyPoints: [
        'Hasil pemindaian merupakan estimasi pemantauan, bukan diagnosis medis.',
        'Perhatikan perubahan kemerahan, nyeri, atau lesi yang meluas.',
        'Bawa riwayat pemeriksaan dan catatan harian jika berkonsultasi ke dokter.',
      ],
    ),
    EducationArticle(
      id: 'edu_2',
      title: 'Dasar Rutinitas Pagi & Malam serta Patch Test',
      category: 'Rutinitas Aman',
      summary:
          'Rutinitas yang konsisten dan sederhana membantu menjaga kenyamanan kulit sebelum memperkenalkan produk baru.',
      keyPoints: [
        'Utamakan pembersih lembut, pelembap sesuai kebutuhan, dan perlindungan matahari di pagi hari.',
        'Lakukan patch test sebelum memakai produk baru secara penuh.',
        'Hentikan pemakaian produk jika muncul reaksi tidak nyaman dan catat di Skin Diary.',
      ],
    ),
    EducationArticle(
      id: 'edu_3',
      title: 'Kapan Perlu Memperhatikan Tanda Peringatan (Red Flag)?',
      category: 'Keamanan & Medis',
      summary:
          'Tanda tertentu seperti nyeri menonjol, lesi meradang luas, atau kondisi yang tidak membaik perlu mendapat perhatian tenaga kesehatan.',
      keyPoints: [
        'Jangan mengandalkan perawatan mandiri untuk keluhan berat atau nyeri.',
        'Tinjau halaman Red Flag Alert bila peringatan aktif.',
        'Konsultasikan ke dokter atau tenaga medis profesional untuk penilaian klinis.',
      ],
    ),
  ];

  @override
  Widget build(BuildContext context) {
    final tt = Theme.of(context).textTheme;
    final active = _activeArticle;

    if (active != null) {
      return Scaffold(
        appBar: AppBar(
          title: const Text('Detail Edukasi'),
          leading: IconButton(
            icon: const Icon(Icons.arrow_back),
            onPressed: () => setState(() => _activeArticle = null),
          ),
        ),
        body: ListView(
          padding: const EdgeInsets.all(AppSpacing.lg),
          children: [
            Text(active.category, style: tt.labelLarge),
            const SizedBox(height: AppSpacing.xs),
            Text(active.title, style: tt.headlineSmall),
            const SizedBox(height: AppSpacing.md),
            AppSectionCard(child: Text(active.summary)),
            const SizedBox(height: AppSpacing.md),
            Text('Poin Utama', style: tt.titleMedium),
            const SizedBox(height: AppSpacing.xs),
            ...active.keyPoints.map(
              (pt) => Padding(
                padding: const EdgeInsets.only(bottom: AppSpacing.xs),
                child: AppSectionCard(child: Text('• $pt')),
              ),
            ),
            const SizedBox(height: AppSpacing.md),
            const AppAlertBanner(
              title: 'Catatan Edukasi',
              message: AppConstants.nonMedicalDisclaimer,
              variant: AppAlertVariant.info,
            ),
          ],
        ),
      );
    }

    final categories = ['Semua', 'Pemahaman Kulit', 'Rutinitas Aman', 'Keamanan & Medis'];
    final filtered = _selectedCategory == 'Semua'
        ? _articles
        : _articles.where((a) => a.category == _selectedCategory).toList();

    return Scaffold(
      appBar: AppBar(title: const Text('Edukasi Kulit')),
      body: ListView(
        padding: const EdgeInsets.all(AppSpacing.lg),
        children: [
          const AppAlertBanner(
            title: 'Informasi Edukasi',
            message: AppConstants.nonMedicalDisclaimer,
            variant: AppAlertVariant.info,
          ),
          const SizedBox(height: AppSpacing.md),
          Wrap(
            spacing: AppSpacing.xs,
            runSpacing: AppSpacing.xs,
            children: categories
                .map(
                  (cat) => ChoiceChip(
                    label: Text(cat),
                    selected: _selectedCategory == cat,
                    onSelected: (_) => setState(() => _selectedCategory = cat),
                  ),
                )
                .toList(),
          ),
          const SizedBox(height: AppSpacing.md),
          ...filtered.map(
            (article) => Padding(
              padding: const EdgeInsets.only(bottom: AppSpacing.sm),
              child: InkWell(
                onTap: () => setState(() => _activeArticle = article),
                child: AppSectionCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(article.category, style: tt.labelMedium),
                      const SizedBox(height: AppSpacing.xs),
                      Text(article.title, style: tt.titleMedium),
                      const SizedBox(height: AppSpacing.xs),
                      Text(article.summary, style: tt.bodySmall),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
