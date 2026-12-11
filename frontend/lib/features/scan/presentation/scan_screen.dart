import 'package:flutter/material.dart';
import 'package:skinsync_ai/core/constants/app_constants.dart';
import 'package:skinsync_ai/core/widgets/app_state_views.dart';

class ScanScreen extends StatelessWidget {
  const ScanScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text(AppConstants.tabScan)),
      body: AppEmptyStateView(
        icon: Icons.center_focus_strong_rounded,
        title: 'Siap Memindai Kondisi Kulit',
        description:
            'Gunakan kamera depan dengan pencahayaan terang dan merata, atau pilih foto wajah dari galeri.',
        primaryActionLabel: 'Mulai Scan',
        onPrimaryAction: () {},
      ),
    );
  }
}