import 'package:flutter/material.dart';
import 'package:skinsync_ai/core/constants/app_constants.dart';
import 'package:skinsync_ai/core/widgets/app_state_views.dart';

class RoutineScreen extends StatelessWidget {
  const RoutineScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text(AppConstants.tabRoutine)),
      body: const AppEmptyStateView(
        icon: Icons.spa_outlined,
        title: 'Rutinitas Pagi & Malam',
        description:
            'Lengkapi informasi alergi serta status kehamilan/menyusui di profil untuk membuka rekomendasi yang dipersonalisasi.',
      ),
    );
  }
}