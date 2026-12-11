import 'package:flutter/material.dart';
import 'package:skinsync_ai/core/constants/app_constants.dart';
import 'package:skinsync_ai/core/widgets/app_state_views.dart';

class ProgressScreen extends StatelessWidget {
  const ProgressScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text(AppConstants.tabProgress)),
      body: const AppEmptyStateView(
        icon: Icons.show_chart_rounded,
        title: 'Belum Ada Riwayat Pemeriksaan',
        description:
            'Lakukan pemeriksaan kulit pertama Anda untuk mulai melihat grafik perkembangan dan perbandingan foto.',
      ),
    );
  }
}