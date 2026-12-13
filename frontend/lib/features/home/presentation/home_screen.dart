import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:skinsync_ai/app/theme/app_spacing.dart';
import 'package:skinsync_ai/core/constants/app_constants.dart';
import 'package:skinsync_ai/core/widgets/app_cards.dart';
import 'package:skinsync_ai/features/auth/presentation/auth_state.dart';
import 'package:skinsync_ai/features/profile/presentation/profile_state.dart';

class HomeScreen extends ConsumerStatefulWidget {
  const HomeScreen({super.key});

  @override
  ConsumerState<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends ConsumerState<HomeScreen> {
  bool _simulateWithHistory = false;
  bool _simulateRedFlag = false;

  void _showModuleComingNext(String moduleName) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('Modul $moduleName akan dibuat pada langkah berikutnya.'),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final auth = ref.watch(authMockProvider);
    final profile = ref.watch(profileMockProvider);

    final displayName = profile.fullName.isNotEmpty
        ? profile.fullName
        : (auth.userName?.isNotEmpty == true ? auth.userName! : 'Pengguna');

    return Scaffold(
      appBar: AppBar(
        title: const Text(AppConstants.appName),
        actions: [
          PopupMenuButton<String>(
            tooltip: 'Simulasi State UI',
            icon: const Icon(Icons.tune_rounded),
            onSelected: (value) {
              setState(() {
                if (value == 'empty') {
                  _simulateWithHistory = false;
                  _simulateRedFlag = false;
                } else if (value == 'history') {
                  _simulateWithHistory = true;
                  _simulateRedFlag = false;
                } else if (value == 'redflag') {
                  _simulateWithHistory = true;
                  _simulateRedFlag = true;
                }
              });
            },
            itemBuilder: (context) => const [
              PopupMenuItem(
                value: 'empty',
                child: Text('Preview: Pengguna Baru (Empty)'),
              ),
              PopupMenuItem(
                value: 'history',
                child: Text('Preview: Dengan Riwayat Scan'),
              ),
              PopupMenuItem(
                value: 'redflag',
                child: Text('Preview: Red Flag Alert Aktif'),
              ),
            ],
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(AppSpacing.lg),
        children: [
          Text(
            'Halo, $displayName',
            style: textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 4),
          Text(
            'Pantau kondisi kulit dan rutinitas harian Anda dengan tenang.',
            style: textTheme.bodyMedium?.copyWith(color: colorScheme.onSurfaceVariant),
          ),
          const SizedBox(height: AppSpacing.lg),

          if (_simulateRedFlag) ...[
            _RedFlagHomeBanner(
              onTap: () => _showModuleComingNext('Red Flag Alert Detail'),
            ),
            const SizedBox(height: AppSpacing.md),
          ],

          if (!profile.isProfileComplete) ...[
            AppSectionCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Icon(Icons.verified_user_outlined, color: colorScheme.primary),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          'Lengkapi Profil Keamanan (${profile.completedSteps}/4)',
                          style: textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w600),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: AppSpacing.sm),
                  LinearProgressIndicator(
                    value: profile.completionProgress,
                    borderRadius: BorderRadius.circular(999),
                    minHeight: 6,
                    backgroundColor: colorScheme.primaryContainer,
                  ),
                  const SizedBox(height: AppSpacing.sm),
                  Text(
                    profile.isSafetyInfoComplete
                        ? 'Data keamanan wajib sudah terisi. Lengkapi sisa profil untuk personalisasi optimal.'
                        : 'Isi data alergi & status kehamilan/menyusui untuk membuka rekomendasi skincare yang aman.',
                    style: textTheme.bodySmall?.copyWith(
                      color: colorScheme.onSurfaceVariant,
                    ),
                  ),
                  const SizedBox(height: AppSpacing.md),
                  FilledButton.tonal(
                    onPressed: () => context.push('/profile-setup'),
                    child: const Text('Lanjutkan Isi Profil'),
                  ),
                ],
              ),
            ),
            const SizedBox(height: AppSpacing.md),
          ],

          AppSectionCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'Ringkasan Kondisi Kulit',
                      style: textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w600),
                    ),
                    if (_simulateWithHistory)
                      Chip(
                        label: Text(
                          _simulateRedFlag ? 'Perlu Perhatian Dokter' : 'Estimasi Ringan',
                        ),
                        visualDensity: VisualDensity.compact,
                      ),
                  ],
                ),
                const SizedBox(height: AppSpacing.sm),
                if (!_simulateWithHistory) ...[
                  Text(
                    'Belum ada riwayat pemeriksaan wajah. Mulai scan pertama untuk melihat estimasi jumlah lesi dan persebaran pada 5 area wajah.',
                    style: textTheme.bodyMedium?.copyWith(
                      color: colorScheme.onSurfaceVariant,
                    ),
                  ),
                ] else ...[
                  Text(
                    _simulateRedFlag
                        ? 'Scan terakhir: Hari ini • Estimasi 18 lesi • Ditemukan indikasi yang memerlukan evaluasi tenaga medis.'
                        : 'Scan terakhir: 2 hari lalu • Estimasi 6 lesi (turun 2 lesi dari minggu lalu).',
                    style: textTheme.bodyMedium?.copyWith(
                      color: colorScheme.onSurfaceVariant,
                    ),
                  ),
                  const SizedBox(height: AppSpacing.sm),
                  Text(
                    AppConstants.nonMedicalDisclaimer,
                    style: textTheme.bodySmall?.copyWith(
                      color: colorScheme.onSurfaceVariant,
                      fontStyle: FontStyle.italic,
                    ),
                  ),
                ],
                const SizedBox(height: AppSpacing.md),
                Row(
                  children: [
                    Expanded(
                      child: FilledButton.icon(
                        onPressed: () => context.go('/scan'),
                        icon: const Icon(Icons.center_focus_strong_rounded, size: 18),
                        label: const Text('Mulai Scan'),
                      ),
                    ),
                    if (_simulateWithHistory) ...[
                      const SizedBox(width: AppSpacing.sm),
                      OutlinedButton(
                        onPressed: () => context.go('/progress'),
                        child: const Text('Progress'),
                      ),
                    ],
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: AppSpacing.md),

          Row(
            children: [
              Expanded(
                child: _QuickSummaryTile(
                  icon: Icons.spa_outlined,
                  title: 'Rutinitas Hari Ini',
                  subtitle: _simulateWithHistory ? '2/4 langkah selesai' : 'Belum diatur',
                  onTap: () => context.go('/routine'),
                ),
              ),
              const SizedBox(width: AppSpacing.md),
              Expanded(
                child: _QuickSummaryTile(
                  icon: Icons.show_chart_rounded,
                  title: 'Perkembangan',
                  subtitle: _simulateWithHistory ? 'Lihat grafik tren' : 'Belum ada data',
                  onTap: () => context.go('/progress'),
                ),
              ),
            ],
          ),
          const SizedBox(height: AppSpacing.md),

          AppSectionCard(
            child: ListTile(
              contentPadding: EdgeInsets.zero,
              leading: CircleAvatar(
                backgroundColor: colorScheme.primaryContainer,
                child: Icon(Icons.book_outlined, color: colorScheme.primary),
              ),
              title: const Text('Skin Diary'),
              subtitle: Text(
                _simulateWithHistory
                    ? 'Catat tidur, stres, makanan, dan reaksi kulit hari ini.'
                    : 'Belum ada catatan harian. Mulai catat kebiasaan Anda.',
              ),
              trailing: const Icon(Icons.chevron_right_rounded),
              onTap: () => _showModuleComingNext('Skin Diary'),
            ),
          ),
          const SizedBox(height: AppSpacing.md),

          AppSectionCard(
            child: ListTile(
              contentPadding: EdgeInsets.zero,
              leading: CircleAvatar(
                backgroundColor: colorScheme.primaryContainer,
                child: Icon(Icons.menu_book_rounded, color: colorScheme.primary),
              ),
              title: const Text('Edukasi Kesehatan Kulit'),
              subtitle: const Text(
                'Panduan dasar merawat kulit berjerawat & mengenal jenis lesi.',
              ),
              trailing: const Icon(Icons.chevron_right_rounded),
              onTap: () => _showModuleComingNext('Education'),
            ),
          ),
        ],
      ),
    );
  }
}

class _QuickSummaryTile extends StatelessWidget {
  const _QuickSummaryTile({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.onTap,
  });

  final IconData icon;
  final String title;
  final String subtitle;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;

    return InkWell(
      borderRadius: BorderRadius.circular(16),
      onTap: onTap,
      child: AppSectionCard(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(icon, color: colorScheme.primary),
            const SizedBox(height: AppSpacing.sm),
            Text(
              title,
              style: textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w600),
            ),
            const SizedBox(height: 2),
            Text(
              subtitle,
              style: textTheme.bodySmall?.copyWith(color: colorScheme.onSurfaceVariant),
            ),
          ],
        ),
      ),
    );
  }
}

class _RedFlagHomeBanner extends StatelessWidget {
  const _RedFlagHomeBanner({required this.onTap});
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;

    return InkWell(
      borderRadius: BorderRadius.circular(16),
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.all(AppSpacing.md),
        decoration: BoxDecoration(
          color: colorScheme.errorContainer,
          borderRadius: BorderRadius.circular(16),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(Icons.warning_amber_rounded, color: colorScheme.onErrorContainer),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Perlu Perhatian Dokter (Red Flag)',
                    style: textTheme.titleSmall?.copyWith(
                      fontWeight: FontWeight.w700,
                      color: colorScheme.onErrorContainer,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    'Terdeteksi kondisi yang disarankan untuk dievaluasi oleh dokter kulit. Ketuk untuk melihat detail.',
                    style: textTheme.bodySmall?.copyWith(
                      color: colorScheme.onErrorContainer,
                    ),
                  ),
                ],
              ),
            ),
            Icon(Icons.chevron_right_rounded, color: colorScheme.onErrorContainer),
          ],
        ),
      ),
    );
  }
}
