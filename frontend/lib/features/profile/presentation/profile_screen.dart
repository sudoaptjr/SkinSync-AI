import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:skinsync_ai/app/theme/app_spacing.dart';
import 'package:skinsync_ai/app/theme/app_theme.dart';
import 'package:skinsync_ai/core/constants/app_constants.dart';
import 'package:skinsync_ai/core/widgets/app_cards.dart';
import 'package:skinsync_ai/features/diary/presentation/diary_state.dart';
import 'package:skinsync_ai/features/profile/presentation/profile_state.dart';
import 'package:skinsync_ai/features/routine/presentation/routine_state.dart';
import 'package:skinsync_ai/features/scan/presentation/scan_state.dart';

class ProfileScreen extends ConsumerStatefulWidget {
  const ProfileScreen({super.key});

  @override
  ConsumerState<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends ConsumerState<ProfileScreen> {
  bool _consentAccepted = true;

  void _confirmPartialDelete(BuildContext context, String label, VoidCallback onConfirm) {
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('Hapus $label?'),
        content: const Text(
          'Tindakan ini menghapus data terpilih secara permanen dan tidak dapat dibatalkan.',
        ),
        actions: [
          TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Batal')),
          FilledButton(
            onPressed: () {
              onConfirm();
              Navigator.of(ctx).pop();
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(content: Text('$label berhasil dihapus.')),
              );
            },
            child: const Text('Hapus'),
          ),
        ],
      ),
    );
  }

  void _confirmDeleteAccount(BuildContext context) {
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Hapus Akun Permanen'),
        content: const Text(
          'Seluruh profil, riwayat scan, foto, catatan Skin Diary, dan pengaturan akan dihapus secara permanen. Lanjutkan?',
        ),
        actions: [
          TextButton(onPressed: () => Navigator.of(ctx).pop(), child: const Text('Batal')),
          FilledButton(
            onPressed: () {
              ref.read(scanMockProvider.notifier).clearHistory();
              ref.read(diaryMockProvider.notifier).clearEntries();
              Navigator.of(ctx).pop();
              context.go('/login');
            },
            child: const Text('Hapus Akun'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final tt = Theme.of(context).textTheme;
    final profile = ref.watch(profileMockProvider);
    final themeMode = ref.watch(themeModeProvider);
    final routine = ref.watch(routineMockProvider);
    final scans = ref.watch(scanMockProvider);
    final diary = ref.watch(diaryMockProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Profile & Settings')),
      body: ListView(
        padding: const EdgeInsets.all(AppSpacing.lg),
        children: [
          AppSectionCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Profil Pengguna', style: tt.titleLarge),
                const SizedBox(height: AppSpacing.xs),
                Text(
                  'Jenis kulit: ${profile.skinType} • Usia: ${profile.ageGroup}',
                  style: tt.bodyMedium,
                ),
                Text(
                  'Status keamanan: ${profile.isSafetyInfoComplete ? 'Lengkap' : 'Belum lengkap'}',
                  style: tt.bodySmall,
                ),
                const SizedBox(height: AppSpacing.md),
                OutlinedButton(
                  onPressed: () => context.push('/profile-setup'),
                  child: const Text('Edit Profil & Keamanan'),
                ),
              ],
            ),
          ),
          const SizedBox(height: AppSpacing.lg),
          Text('Tampilan Tema', style: tt.titleMedium),
          const SizedBox(height: AppSpacing.sm),
          SegmentedButton<ThemeMode>(
            segments: const [
              ButtonSegment(value: ThemeMode.system, label: Text('Sistem')),
              ButtonSegment(value: ThemeMode.light, label: Text('Light')),
              ButtonSegment(value: ThemeMode.dark, label: Text('Dark')),
            ],
            selected: {themeMode},
            onSelectionChanged: (s) => ref.read(themeModeProvider.notifier).state = s.first,
          ),
          const SizedBox(height: AppSpacing.lg),
          Text('Privasi & Persetujuan Data', style: tt.titleMedium),
          const SizedBox(height: AppSpacing.sm),
          AppSectionCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                SwitchListTile(
                  contentPadding: EdgeInsets.zero,
                  title: const Text('Persetujuan Pemrosesan Data'),
                  subtitle: const Text('Foto wajah & data kesehatan untuk pemantauan pribadi'),
                  value: _consentAccepted,
                  onChanged: (v) {
                    setState(() => _consentAccepted = v);
                    if (!v) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(
                          content: Text('Penarikan persetujuan membatasi pemrosesan data pemantauan.'),
                        ),
                      );
                    }
                  },
                ),
                const Divider(),
                Text(
                  'Ringkasan Pengingat: Pagi ${routine.morningReminderTime} • Malam ${routine.nightReminderTime}',
                  style: tt.bodySmall,
                ),
                const SizedBox(height: AppSpacing.xs),
                Text(AppConstants.nonMedicalDisclaimer, style: tt.bodySmall),
              ],
            ),
          ),
          const SizedBox(height: AppSpacing.lg),
          Text('Kelola & Hapus Data', style: tt.titleMedium),
          const SizedBox(height: AppSpacing.sm),
          AppSectionCard(
            child: Column(
              children: [
                ListTile(
                  contentPadding: EdgeInsets.zero,
                  title: const Text('Hapus Riwayat & Foto Scan'),
                  subtitle: Text('${scans.history.length} sesi tersimpan'),
                  trailing: const Icon(Icons.delete_outline),
                  onTap: () => _confirmPartialDelete(
                    context,
                    'Riwayat & Foto Scan',
                    () => ref.read(scanMockProvider.notifier).clearHistory(),
                  ),
                ),
                const Divider(height: 1),
                ListTile(
                  contentPadding: EdgeInsets.zero,
                  title: const Text('Hapus Catatan Skin Diary'),
                  subtitle: Text('${diary.length} catatan tersimpan'),
                  trailing: const Icon(Icons.delete_outline),
                  onTap: () => _confirmPartialDelete(
                    context,
                    'Catatan Skin Diary',
                    () => ref.read(diaryMockProvider.notifier).clearEntries(),
                  ),
                ),
                const Divider(height: 1),
                ListTile(
                  contentPadding: EdgeInsets.zero,
                  title: const Text('Hapus Akun Permanen'),
                  subtitle: const Text('Hapus seluruh data & akhiri sesi'),
                  trailing: const Icon(Icons.warning_amber_rounded),
                  onTap: () => _confirmDeleteAccount(context),
                ),
              ],
            ),
          ),
          const SizedBox(height: AppSpacing.md),
          OutlinedButton(
            onPressed: () => context.go('/login'),
            child: const Text('Logout'),
          ),
        ],
      ),
    );
  }
}
