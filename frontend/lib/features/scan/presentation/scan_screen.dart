import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:skinsync_ai/app/theme/app_spacing.dart';
import 'package:skinsync_ai/core/constants/app_constants.dart';
import 'package:skinsync_ai/core/widgets/app_cards.dart';
import 'package:skinsync_ai/features/scan/presentation/scan_state.dart';

class ScanScreen extends ConsumerStatefulWidget {
  const ScanScreen({super.key});
  @override
  ConsumerState<ScanScreen> createState() => _ScanScreenState();
}

class _ScanScreenState extends ConsumerState<ScanScreen> {
  bool _showOverlay = true;
  ScanOutcome _sim = ScanOutcome.normalDetected;

  void _run() => ref.read(scanMockProvider.notifier).runMockAnalysis(_sim);

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    final state = ref.watch(scanMockProvider);

    if (state.isAnalyzing) {
      return Scaffold(
        body: Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              CircularProgressIndicator(color: cs.primary),
              const SizedBox(height: AppSpacing.lg),
              Text('Menganalisis Kondisi Kulit...', style: tt.titleMedium),
            ],
          ),
        ),
      );
    }

    final draft = state.currentDraft;
    if (draft != null) {
      final isErr = draft.outcome == ScanOutcome.failed || draft.outcome == ScanOutcome.lowConfidence;
      return Scaffold(
        appBar: AppBar(
          title: const Text('Hasil Pemeriksaan'),
          leading: IconButton(
            icon: const Icon(Icons.close_rounded),
            onPressed: () => ref.read(scanMockProvider.notifier).discardDraft(),
          ),
        ),
        body: ListView(
          padding: const EdgeInsets.all(AppSpacing.lg),
          children: [
            if (draft.hasRedFlag) ...[
              InkWell(
                onTap: () => context.push('/red-flag'),
                child: const AppAlertBanner(
                  title: 'Red Flag Terdeteksi',
                  message: 'Disarankan evaluasi dokter kulit. Ketuk untuk detail.',
                  variant: AppAlertVariant.danger,
                ),
              ),
              const SizedBox(height: AppSpacing.md),
            ],
            if (isErr)
              AppSectionCard(
                child: Column(
                  children: [
                    Icon(Icons.error_outline_rounded, size: 44, color: cs.error),
                    const SizedBox(height: AppSpacing.sm),
                    Text(draft.severityLabel, style: tt.titleMedium),
                    const SizedBox(height: AppSpacing.sm),
                    Text(
                      draft.outcome == ScanOutcome.failed
                          ? 'Analisis tidak dapat diselesaikan. Silakan coba lagi.'
                          : 'Confidence rendah (${(draft.confidenceScore * 100).round()}%). Ambil foto ulang.',
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: AppSpacing.md),
                    FilledButton(onPressed: _run, child: const Text('Coba Lagi')),
                  ],
                ),
              )
            else ...[
              AppSectionCard(
                child: Column(
                  children: [
                    Container(
                      height: 150,
                      width: double.infinity,
                      decoration: BoxDecoration(
                        color: cs.surfaceContainerHighest,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Center(
                        child: Icon(
                          _showOverlay && draft.totalLesions > 0
                              ? Icons.center_focus_strong_rounded
                              : Icons.face_retouching_natural_rounded,
                          size: 64,
                          color: _showOverlay ? cs.primary : cs.onSurfaceVariant,
                        ),
                      ),
                    ),
                    SwitchListTile(
                      contentPadding: EdgeInsets.zero,
                      title: const Text('Tampilkan Overlay Deteksi'),
                      value: _showOverlay,
                      onChanged: (v) => setState(() => _showOverlay = v),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: AppSpacing.md),
              AppSectionCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('${draft.totalLesions} Lesi • ${draft.severityLabel}', style: tt.titleMedium),
                    Text('Confidence: ${(draft.confidenceScore * 100).round()}%', style: tt.bodySmall),
                    const SizedBox(height: AppSpacing.sm),
                    ...draft.areaBreakdown.entries.map(
                      (e) => Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [Text(e.key), Text('${e.value} lesi')],
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: AppSpacing.md),
              const AppAlertBanner(
                title: 'Estimasi Pemantauan',
                message: AppConstants.nonMedicalDisclaimer,
                variant: AppAlertVariant.info,
              ),
              const SizedBox(height: AppSpacing.md),
              FilledButton(
                onPressed: () {
                  final rf = draft.hasRedFlag;
                  ref.read(scanMockProvider.notifier).saveCurrentDraft();
                  context.go(rf ? '/red-flag' : '/progress');
                },
                child: const Text('Simpan ke Riwayat Progress'),
              ),
            ],
          ],
        ),
      );
    }

    return Scaffold(
      appBar: AppBar(title: const Text('Skin Scan')),
      body: ListView(
        padding: const EdgeInsets.all(AppSpacing.lg),
        children: [
          Text('Persiapan Foto Wajah', style: tt.headlineSmall),
          const SizedBox(height: AppSpacing.sm),
          const AppSectionCard(
            child: Text('• Cahaya merata, hindari backlight.\n• Wajah frontal tanpa masker/kacamata.\n• Fokus tajam dan tidak buram.'),
          ),
          const SizedBox(height: AppSpacing.md),
          DropdownButtonFormField<ScanOutcome>(
            initialValue: _sim,
            decoration: const InputDecoration(labelText: 'Simulasi Hasil AI'),
            items: const [
              DropdownMenuItem(value: ScanOutcome.normalDetected, child: Text('Normal (6 Lesi • Mild)')),
              DropdownMenuItem(value: ScanOutcome.validZeroLesion, child: Text('0 Lesi Valid')),
              DropdownMenuItem(value: ScanOutcome.lowConfidence, child: Text('Confidence Rendah')),
              DropdownMenuItem(value: ScanOutcome.failed, child: Text('Analisis Gagal')),
              DropdownMenuItem(value: ScanOutcome.redFlagTriggered, child: Text('Red Flag (18 Lesi)')),
            ],
            onChanged: (v) => setState(() => _sim = v ?? _sim),
          ),
          const SizedBox(height: AppSpacing.lg),
          Row(
            children: [
              Expanded(child: FilledButton.icon(onPressed: _run, icon: const Icon(Icons.camera_alt_outlined), label: const Text('Kamera'))),
              const SizedBox(width: AppSpacing.md),
              Expanded(child: OutlinedButton.icon(onPressed: _run, icon: const Icon(Icons.photo_library_outlined), label: const Text('Galeri'))),
            ],
          ),
        ],
      ),
    );
  }
}
