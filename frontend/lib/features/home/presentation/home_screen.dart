import 'package:flutter/material.dart';
import 'package:skinsync_ai/app/theme/app_spacing.dart';
import 'package:skinsync_ai/core/constants/app_constants.dart';
import 'package:skinsync_ai/core/widgets/app_cards.dart';

class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text(AppConstants.appName)),
      body: ListView(
        padding: const EdgeInsets.all(AppSpacing.lg),
        children: const [
          AppSectionCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                AppStatusBadge(
                  label: 'Tahap 2 — Shell Aktif',
                  variant: AppAlertVariant.success,
                  icon: Icons.check_circle_outline_rounded,
                ),
                SizedBox(height: AppSpacing.md),
                Text('Halo! Selamat datang di SkinSync AI'),
              ],
            ),
          ),
          SizedBox(height: AppSpacing.lg),
          AppAlertBanner(
            title: 'Informasi Non-Medis',
            message: AppConstants.nonMedicalDisclaimer,
            variant: AppAlertVariant.info,
          ),
        ],
      ),
    );
  }
}