import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:skinsync_ai/app/theme/app_spacing.dart';
import 'package:skinsync_ai/core/widgets/app_cards.dart';
import 'package:skinsync_ai/features/diary/presentation/diary_state.dart';

class DiaryScreen extends ConsumerWidget {
  const DiaryScreen({super.key});

  void _openEntryForm(BuildContext context, WidgetRef ref, {DiaryEntryItem? existing}) {
    final notesCtrl = TextEditingController(text: existing?.notes ?? '');
    var sleep = existing?.sleepHours ?? 7.0;
    var stress = existing?.stressLevel ?? 'Sedang';
    var water = existing?.waterIntakeGlasses ?? 7;
    var sun = existing?.sunExposure ?? 'Sedang (pakai sunscreen)';
    final availableTriggers = [
      'Begadang',
      'Makanan manis/berminyak',
      'Cuaca panas',
      'Produk baru',
      'Tidak ada',
    ];
    final selectedTriggers = <String>{...(existing?.triggers ?? ['Tidak ada'])};

    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModal) => Padding(
          padding: EdgeInsets.fromLTRB(
            AppSpacing.lg,
            AppSpacing.lg,
            AppSpacing.lg,
            MediaQuery.of(ctx).viewInsets.bottom + AppSpacing.lg,
          ),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  existing == null ? 'Tambah Catatan Diary' : 'Ubah Catatan Diary',
                  style: Theme.of(ctx).textTheme.titleLarge,
                ),
                const SizedBox(height: AppSpacing.md),
                Text('Durasi Tidur: ${sleep.toStringAsFixed(1)} jam'),
                Slider(
                  value: sleep,
                  min: 3,
                  max: 11,
                  divisions: 16,
                  onChanged: (v) => setModal(() => sleep = v),
                ),
                DropdownButtonFormField<String>(
                  initialValue: stress,
                  decoration: const InputDecoration(labelText: 'Tingkat Stres'),
                  items: const ['Rendah', 'Sedang', 'Tinggi']
                      .map((e) => DropdownMenuItem(value: e, child: Text(e)))
                      .toList(),
                  onChanged: (v) => setModal(() => stress = v ?? stress),
                ),
                const SizedBox(height: AppSpacing.sm),
                DropdownButtonFormField<String>(
                  initialValue: sun,
                  decoration: const InputDecoration(labelText: 'Paparan Sinar Matahari'),
                  items: const [
                    'Rendah (di dalam ruangan)',
                    'Sedang (pakai sunscreen)',
                    'Tinggi (aktivitas luar)',
                  ].map((e) => DropdownMenuItem(value: e, child: Text(e))).toList(),
                  onChanged: (v) => setModal(() => sun = v ?? sun),
                ),
                const SizedBox(height: AppSpacing.sm),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text('Asupan Air: $water gelas'),
                    Row(
                      children: [
                        IconButton(
                          onPressed: water > 1 ? () => setModal(() => water--) : null,
                          icon: const Icon(Icons.remove_circle_outline),
                        ),
                        IconButton(
                          onPressed: water < 15 ? () => setModal(() => water++) : null,
                          icon: const Icon(Icons.add_circle_outline),
                        ),
                      ],
                    ),
                  ],
                ),
                const SizedBox(height: AppSpacing.xs),
                const Text('Faktor Pemicu Harian'),
                const SizedBox(height: AppSpacing.xs),
                Wrap(
                  spacing: AppSpacing.xs,
                  children: availableTriggers.map((t) {
                    final selected = selectedTriggers.contains(t);
                    return FilterChip(
                      label: Text(t),
                      selected: selected,
                      onSelected: (val) => setModal(() {
                        if (val) {
                          if (t == 'Tidak ada') selectedTriggers.clear();
                          selectedTriggers.remove('Tidak ada');
                          selectedTriggers.add(t);
                        } else {
                          selectedTriggers.remove(t);
                        }
                      }),
                    );
                  }).toList(),
                ),
                const SizedBox(height: AppSpacing.sm),
                TextField(
                  controller: notesCtrl,
                  maxLines: 2,
                  decoration: const InputDecoration(
                    labelText: 'Catatan Kondisi Kulit',
                    hintText: 'Contoh: kulit terasa lebih tenang setelah tidur cukup',
                  ),
                ),
                const SizedBox(height: AppSpacing.md),
                SizedBox(
                  width: double.infinity,
                  child: FilledButton(
                    onPressed: () {
                      final entry = DiaryEntryItem(
                        id: existing?.id ?? 'd_${DateTime.now().millisecondsSinceEpoch}',
                        dateLabel: existing?.dateLabel ?? 'Hari Ini',
                        sleepHours: sleep,
                        stressLevel: stress,
                        waterIntakeGlasses: water,
                        sunExposure: sun,
                        triggers: selectedTriggers.isEmpty ? ['Tidak ada'] : selectedTriggers.toList(),
                        notes: notesCtrl.text.trim().isEmpty
                            ? 'Tidak ada catatan tambahan.'
                            : notesCtrl.text.trim(),
                      );
                      if (existing == null) {
                        ref.read(diaryMockProvider.notifier).addEntry(entry);
                      } else {
                        ref.read(diaryMockProvider.notifier).updateEntry(entry);
                      }
                      Navigator.of(ctx).pop();
                    },
                    child: Text(existing == null ? 'Simpan Catatan' : 'Perbarui Catatan'),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final tt = Theme.of(context).textTheme;
    final entries = ref.watch(diaryMockProvider);
    final avgSleep = entries.isEmpty
        ? 0.0
        : entries.map((e) => e.sleepHours).reduce((a, b) => a + b) / entries.length;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Skin Diary'),
        actions: [
          IconButton(
            tooltip: 'Tambah Catatan',
            icon: const Icon(Icons.add_circle_outline),
            onPressed: () => _openEntryForm(context, ref),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(AppSpacing.lg),
        children: [
          const AppAlertBanner(
            title: 'Pola Non-Kausal (Observasi Pribadi)',
            message:
                'Pada catatan Anda, hari dengan tidur < 6 jam dan stres tinggi cenderung beriringan dengan munculnya bruntusan ringan. Informasi ini bersifat observasi gaya hidup, bukan diagnosis medis.',
            variant: AppAlertVariant.info,
          ),
          const SizedBox(height: AppSpacing.md),
          AppSectionCard(
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceAround,
              children: [
                Column(
                  children: [
                    Text('${entries.length}', style: tt.headlineSmall),
                    Text('Total Catatan', style: tt.bodySmall),
                  ],
                ),
                Column(
                  children: [
                    Text('${avgSleep.toStringAsFixed(1)} jam', style: tt.headlineSmall),
                    Text('Rata-rata Tidur', style: tt.bodySmall),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: AppSpacing.lg),
          Text('Riwayat Catatan', style: tt.titleMedium),
          const SizedBox(height: AppSpacing.sm),
          ...entries.map(
            (e) => Padding(
              padding: const EdgeInsets.only(bottom: AppSpacing.sm),
              child: AppSectionCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(e.dateLabel, style: tt.titleSmall),
                        Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            IconButton(
                              visualDensity: VisualDensity.compact,
                              icon: const Icon(Icons.edit_outlined, size: 18),
                              onPressed: () => _openEntryForm(context, ref, existing: e),
                            ),
                            IconButton(
                              visualDensity: VisualDensity.compact,
                              icon: const Icon(Icons.delete_outline, size: 18),
                              onPressed: () => ref.read(diaryMockProvider.notifier).deleteEntry(e.id),
                            ),
                          ],
                        ),
                      ],
                    ),
                    Text(
                      'Tidur ${e.sleepHours.toStringAsFixed(1)} jam • Stres ${e.stressLevel} • Air ${e.waterIntakeGlasses} gelas',
                      style: tt.bodySmall,
                    ),
                    Text('Paparan matahari: ${e.sunExposure}', style: tt.bodySmall),
                    const SizedBox(height: AppSpacing.xs),
                    Text(e.notes),
                    const SizedBox(height: AppSpacing.xs),
                    Wrap(
                      spacing: AppSpacing.xs,
                      children: e.triggers.map((t) => Chip(label: Text(t))).toList(),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
