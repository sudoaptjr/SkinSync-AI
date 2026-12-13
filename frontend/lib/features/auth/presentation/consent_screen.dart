import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:skinsync_ai/app/theme/app_spacing.dart';
import 'package:skinsync_ai/core/constants/app_constants.dart';
import 'package:skinsync_ai/core/widgets/app_cards.dart';
import 'package:skinsync_ai/features/auth/presentation/auth_state.dart';

class ConsentScreen extends ConsumerStatefulWidget {
  const ConsentScreen({super.key});

  @override
  ConsumerState<ConsentScreen> createState() => _ConsentScreenState();
}

class _ConsentScreenState extends ConsumerState<ConsentScreen> {
  bool _accepted = false;

  void _onAccept() {
    ref.read(authMockProvider.notifier).acceptConsent();
    context.go('/home');
  }

  Future<void> _onReject() async {
    await showDialog<void>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Persetujuan Diperlukan'),
        content: const Text(
          'SkinSync AI memerlukan persetujuan pemrosesan foto wajah dan data profil '
          'untuk pemantauan kulit dan filter keamanan rekomendasi.',
        ),
        actions: [
          TextButton(
            onPressed: () {
              Navigator.of(dialogContext).pop();
              ref.read(authMockProvider.notifier).logout();
              context.go('/login');
            },
            child: const Text('Kembali ke Masuk'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(dialogContext).pop(),
            child: const Text('Tinjau Ulang'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Privasi & Persetujuan Data'),
        automaticallyImplyLeading: false,
      ),
      body: SafeArea(
        child: Column(
          children: [
            Expanded(
              child: ListView(
                padding: const EdgeInsets.all(AppSpacing.lg),
                children: [
                  Text(
                    'Bagaimana Data Anda Digunakan',
                    style: textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w700),
                  ),
                  const SizedBox(height: AppSpacing.md),
                  const _PrivacyPointCard(
                    icon: Icons.photo_camera_front_outlined,
                    title: 'Foto Wajah',
                    description: 'Digunakan untuk estimasi lokasi lesi dan riwayat pemantauan pribadi.',
                  ),
                  const SizedBox(height: AppSpacing.md),
                  const _PrivacyPointCard(
                    icon: Icons.health_and_safety_outlined,
                    title: 'Data Profil & Kesehatan',
                    description: 'Digunakan untuk menyaring keamanan alergi serta status kehamilan/menyusui.',
                  ),
                  const SizedBox(height: AppSpacing.md),
                  const _PrivacyPointCard(
                    icon: Icons.delete_sweep_outlined,
                    title: 'Hak Kontrol & Penghapusan',
                    description: 'Anda dapat menghapus foto, riwayat scan, Skin Diary, atau akun kapan saja.',
                  ),
                  const SizedBox(height: AppSpacing.md),
                  const AppAlertBanner(
                    title: 'Bukan Alat Diagnosis Medis',
                    message: AppConstants.nonMedicalDisclaimer,
                    variant: AppAlertVariant.info,
                  ),
                  const SizedBox(height: AppSpacing.md),
                  CheckboxListTile(
                    value: _accepted,
                    contentPadding: EdgeInsets.zero,
                    controlAffinity: ListTileControlAffinity.leading,
                    onChanged: (v) => setState(() => _accepted = v ?? false),
                    title: const Text('Saya memahami dan menyetujui pengelolaan data wajib di atas.'),
                  ),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(AppSpacing.lg, AppSpacing.sm, AppSpacing.lg, AppSpacing.lg),
              child: Column(
                children: [
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton(
                      onPressed: _accepted ? _onAccept : null,
                      child: const Text('Setujui & Lanjutkan'),
                    ),
                  ),
                  const SizedBox(height: AppSpacing.sm),
                  SizedBox(
                    width: double.infinity,
                    child: TextButton(
                      onPressed: _onReject,
                      child: const Text('Tolak Persetujuan'),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _PrivacyPointCard extends StatelessWidget {
  const _PrivacyPointCard({
    required this.icon,
    required this.title,
    required this.description,
  });

  final IconData icon;
  final String title;
  final String description;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;

    return AppSectionCard(
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: colorScheme.primaryContainer,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(icon, color: colorScheme.primary, size: 22),
          ),
          const SizedBox(width: AppSpacing.md),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w600)),
                const SizedBox(height: 4),
                Text(description, style: textTheme.bodySmall?.copyWith(color: colorScheme.onSurfaceVariant, height: 1.4)),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
