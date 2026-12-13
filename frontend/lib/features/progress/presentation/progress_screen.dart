import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:skinsync_ai/app/theme/app_spacing.dart';
import 'package:skinsync_ai/core/constants/app_constants.dart';
import 'package:skinsync_ai/core/widgets/app_cards.dart';
import 'package:skinsync_ai/features/scan/presentation/scan_state.dart';

class ProgressScreen extends ConsumerStatefulWidget {
  const ProgressScreen({super.key});
  @override
  ConsumerState<ProgressScreen> createState() => _ProgressScreenState();
}

class _ProgressScreenState extends ConsumerState<ProgressScreen> {
  String _period = '30 Hari';

  void _openPdf(BuildContext context, int count) {
    showModalBottomSheet<void>(
      context: context,
      builder: (ctx) => Padding(
        padding: const EdgeInsets.all(AppSpacing.lg),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Pratinjau Laporan PDF', style: Theme.of(ctx).textTheme.titleLarge),
            const SizedBox(height: AppSpacing.sm),
            Text('Periode: $_period • Total Sesi: $count scan'),
            const SizedBox(height: AppSpacing.md),
            const AppAlertBanner(title: 'Laporan Konsultasi', message: AppConstants.nonMedicalDisclaimer, variant: AppAlertVariant.info),
            const SizedBox(height: AppSpacing.md),
            SizedBox(
              width: double.infinity,
              child: FilledButton(
                onPressed: () {
                  Navigator.of(ctx).pop();
                  ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Simulasi ekspor PDF berhasil disimpan.')));
                },
                child: const Text('Ekspor & Simpan PDF'),
              ),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    final history = ref.watch(scanMockProvider).history;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Progress & Riwayat'),
        actions: [if (history.isNotEmpty) IconButton(icon: const Icon(Icons.picture_as_pdf_outlined), onPressed: () => _openPdf(context, history.length))],
      ),
      body: history.isEmpty
          ? Center(
              child: Padding(
                padding: const EdgeInsets.all(AppSpacing.xl),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Icon(Icons.show_chart_rounded, size: 52, color: cs.primary),
                    const SizedBox(height: AppSpacing.md),
                    Text('Belum Ada Riwayat Scan', style: tt.titleMedium),
                    const SizedBox(height: AppSpacing.sm),
                    const Text('Lakukan scan pertama untuk memantau tren kulit Anda.', textAlign: TextAlign.center),
                    const SizedBox(height: AppSpacing.lg),
                    FilledButton(onPressed: () => context.go('/scan'), child: const Text('Mulai Scan Pertama')),
                  ],
                ),
              ),
            )
          : ListView(
              padding: const EdgeInsets.all(AppSpacing.lg),
              children: [
                Wrap(
                  spacing: 8,
                  children: ['7 Hari', '30 Hari', '90 Hari'].map((p) => ChoiceChip(label: Text(p), selected: _period == p, onSelected: (_) => setState(() => _period = p))).toList(),
                ),
                const SizedBox(height: AppSpacing.md),
                AppSectionCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('Tren Estimasi Lesi', style: tt.titleSmall),
                      const SizedBox(height: AppSpacing.md),
                      SizedBox(
                        height: 95,
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.end,
                          mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                          children: history.take(6).toList().reversed.map((item) {
                            final h = 65 * (item.totalLesions / 20).clamp(0.15, 1.0);
                            return Column(
                              mainAxisAlignment: MainAxisAlignment.end,
                              children: [
                                Text('${item.totalLesions}', style: tt.labelSmall),
                                Container(width: 22, height: h, decoration: BoxDecoration(color: item.hasRedFlag ? cs.error : cs.primary, borderRadius: BorderRadius.circular(6))),
                              ],
                            );
                          }).toList(),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: AppSpacing.md),
                AppSectionCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('Perbandingan Foto', style: tt.titleSmall),
                      const SizedBox(height: AppSpacing.sm),
                      if (history.length < 2)
                        Text('Minimal butuh 2 riwayat scan untuk perbandingan foto.', style: tt.bodySmall)
                      else
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceAround,
                          children: [Text('Sebelumnya: ${history[1].totalLesions} lesi'), Text('Terbaru:${history[0].totalLesions} lesi')],
                        ),
                    ],
                  ),
                ),
                const SizedBox(height: AppSpacing.md),
                ...history.map(
                  (item) => Padding(
                    padding: const EdgeInsets.only(bottom: AppSpacing.sm),
                    child: AppSectionCard(
                      child: ListTile(
                        contentPadding: EdgeInsets.zero,
                        leading: Icon(item.hasRedFlag ? Icons.warning_amber_rounded : Icons.face_outlined, color: item.hasRedFlag ? cs.error : cs.primary),
                        title: Text('${item.totalLesions} Lesi • ${item.severityLabel}'),
                        subtitle: Text('${item.date.day}/${item.date.month}/${item.date.year} •${(item.confidenceScore * 100).round()}%'),
                        trailing: item.hasRedFlag ? TextButton(onPressed: () => context.push('/red-flag'), child: const Text('Detail')) : null,
                      ),
                    ),
                  ),
                ),
              ],
            ),
    );
  }
}
