import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:skinsync_ai/app/theme/app_spacing.dart';
import 'package:skinsync_ai/core/constants/app_constants.dart';
import 'package:skinsync_ai/core/widgets/app_cards.dart';
import 'package:skinsync_ai/features/scan/presentation/scan_state.dart';

class RedFlagDetailScreen extends ConsumerWidget {
  const RedFlagDetailScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final colorScheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final scanState = ref.watch(scanMockProvider);

    final latestRedFlag = scanState.history
        .where((e) => e.hasRedFlag)
        .cast<ScanSessionMock?>()
        .firstWhere((_) => true, orElse: () => scanState.currentDraft);

    final reason = latestRedFlag?.redFlagReason ??
        'Ditemukan indikasi kondisi kulit yang memerlukan evaluasi lebih lanjut oleh tenaga medis profesional.';

    return Scaffold(
      appBar: AppBar(
        title: const Text('Detail Peringatan (Red Flag)'),
      ),
      body: ListView(
        padding: const EdgeInsets.all(AppSpacing.lg),
        children: [
          Container(
            padding: const EdgeInsets.all(AppSpacing.md),
            decoration: BoxDecoration(
              color: colorScheme.errorContainer,
              borderRadius: BorderRadius.circular(16),
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Icon(
                  Icons.warning_amber_rounded,
                  color: colorScheme.onErrorContainer,
                  size: 28,
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Disarankan Konsultasi Dokter Kulit',
                        style: textTheme.titleMedium?.copyWith(
                          fontWeight: FontWeight.w700,
                          color: colorScheme.onErrorContainer,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        'Peringatan ini bukan diagnosis medis, melainkan penanda agar Anda mempertimbangkan pemeriksaan langsung oleh tenaga medis.',
                        style: textTheme.bodySmall?.copyWith(
                          color: colorScheme.onErrorContainer,
                        ),
                      ),
                    ],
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
                Text(
                  'Alasan Munculnya Peringatan',
                  style: textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w600),
                ),
                const SizedBox(height: AppSpacing.sm),
                Text(
                  reason,
                  style: textTheme.bodyMedium?.copyWith(
                    color: colorScheme.onSurfaceVariant,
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
                Text(
                  'Saran Tindak Lanjut',
                  style: textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w600),
                ),
                const SizedBox(height: AppSpacing.sm),
                Text(
                  '• Hindari memencet atau mencoba bahan aktif keras secara mandiri.\n'
                  '• Bawa ringkasan hasil pemeriksaan saat berkonsultasi dengan dokter kulit.\n'
                  '• Rekomendasi produk perawatan jerawat berisiko akan dibatasi sementara demi keamanan Anda.',
                  style: textTheme.bodyMedium?.copyWith(
                    color: colorScheme.onSurfaceVariant,
                    height: 1.5,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: AppSpacing.md),
          const AppAlertBanner(
            title: 'Bukan Diagnosis Medis',
            message: AppConstants.nonMedicalDisclaimer,
            variant: AppAlertVariant.info,
          ),
          const SizedBox(height: AppSpacing.lg),
          SizedBox(
            width: double.infinity,
            child: FilledButton.icon(
              onPressed: () => context.go('/progress'),
              icon: const Icon(Icons.picture_as_pdf_outlined, size: 18),
              label: const Text('Lihat Ringkasan & Laporan Progress'),
            ),
          ),
        ],
      ),
    );
  }
}
