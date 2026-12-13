import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:skinsync_ai/app/theme/app_spacing.dart';
import 'package:skinsync_ai/core/widgets/app_cards.dart';
import 'package:skinsync_ai/features/auth/presentation/auth_state.dart';
import 'package:skinsync_ai/features/profile/presentation/profile_state.dart';

class InitialProfileSetupScreen extends ConsumerStatefulWidget {
  const InitialProfileSetupScreen({super.key});

  @override
  ConsumerState<InitialProfileSetupScreen> createState() =>
      _InitialProfileSetupScreenState();
}

class _InitialProfileSetupScreenState
    extends ConsumerState<InitialProfileSetupScreen> {
  int _currentStep = 0;

  late final TextEditingController _nameController;
  late final TextEditingController _productsController;
  late final TextEditingController _customAllergyController;

  String _ageGroup = '';
  String _skinType = '';
  bool _hasAllergy = false;
  final Set<String> _selectedAllergies = {};
  String _pregnancyStatus = '';
  String _budgetRange = '';

  static const _ageGroups = [
    'Di bawah 18 tahun',
    '18 – 24 tahun',
    '25 – 34 tahun',
    '35 tahun ke atas',
  ];

  static const _skinTypes = [
    'Berminyak',
    'Kering',
    'Kombinasi',
    'Normal',
    'Sensitif',
  ];

  static const _commonAllergies = [
    'Fragrance / Parfum',
    'Alcohol',
    'Retinoid',
    'Salicylic Acid (BHA)',
    'Benzoyl Peroxide',
    'Niacinamide',
    'Essential Oil',
  ];

  static const _pregnancyOptions = [
    'Tidak hamil / tidak menyusui',
    'Sedang hamil',
    'Sedang menyusui',
  ];

  static const _budgetOptions = [
    'Di bawah Rp150.000 / bulan',
    'Rp150.000 – Rp300.000 / bulan',
    'Rp300.000 – Rp500.000 / bulan',
    'Di atas Rp500.000 / bulan',
  ];

  @override
  void initState() {
    super.initState();
    final profile = ref.read(profileMockProvider);
    final auth = ref.read(authMockProvider);

    _nameController = TextEditingController(
      text: profile.fullName.isNotEmpty
          ? profile.fullName
          : (auth.userName ?? ''),
    );
    _productsController = TextEditingController(text: profile.currentProducts);
    _customAllergyController = TextEditingController();

    _ageGroup = profile.ageGroup;
    _skinType = profile.skinType;
    _hasAllergy = profile.hasAllergy ?? false;
    _selectedAllergies.addAll(profile.allergies);
    _pregnancyStatus = profile.pregnancyStatus;
    _budgetRange = profile.budgetRange;
  }

  @override
  void dispose() {
    _nameController.dispose();
    _productsController.dispose();
    _customAllergyController.dispose();
    super.dispose();
  }

  void _saveCurrentStep() {
    final notifier = ref.read(profileMockProvider.notifier);
    if (_currentStep == 0 &&
        _nameController.text.trim().isNotEmpty &&
        _ageGroup.isNotEmpty) {
      notifier.saveStep1(
        fullName: _nameController.text.trim(),
        ageGroup: _ageGroup,
      );
    } else if (_currentStep == 1 && _skinType.isNotEmpty) {
      notifier.saveStep2(skinType: _skinType);
    } else if (_currentStep == 2 && _pregnancyStatus.isNotEmpty) {
      final allergies = List<String>.from(_selectedAllergies);
      final custom = _customAllergyController.text.trim();
      if (_hasAllergy && custom.isNotEmpty && !allergies.contains(custom)) {
        allergies.add(custom);
      }
      notifier.saveStep3(
        hasAllergy: _hasAllergy,
        allergies: allergies,
        pregnancyStatus: _pregnancyStatus,
      );
    } else if (_currentStep == 3 && _budgetRange.isNotEmpty) {
      notifier.saveStep4(
        currentProducts: _productsController.text.trim(),
        budgetRange: _budgetRange,
      );
    }
  }

  void _nextOrFinish() {
    if (_currentStep == 0 &&
        (_nameController.text.trim().isEmpty || _ageGroup.isEmpty)) {
      _showSnack('Lengkapi nama dan kelompok usia terlebih dahulu.');
      return;
    }
    if (_currentStep == 1 && _skinType.isEmpty) {
      _showSnack('Pilih jenis kulit Anda terlebih dahulu.');
      return;
    }
    if (_currentStep == 2 && _pregnancyStatus.isEmpty) {
      _showSnack('Pilih status kehamilan/menyusui untuk keamanan rekomendasi.');
      return;
    }
    if (_currentStep == 3 && _budgetRange.isEmpty) {
      _showSnack('Pilih kisaran anggaran perawatan terlebih dahulu.');
      return;
    }

    _saveCurrentStep();

    if (_currentStep < 3) {
      setState(() => _currentStep++);
    } else {
      _showSnack('Profil kulit & keamanan berhasil disimpan.');
      context.go('/home');
    }
  }

  void _defer() {
    _saveCurrentStep();
    context.go('/home');
  }

  void _showSnack(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message)),
    );
  }

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final progress = (_currentStep + 1) / 4;

    return Scaffold(
      appBar: AppBar(
        title: Text('Lengkapi Profil (${_currentStep + 1}/4)'),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_rounded),
          onPressed: () {
            if (_currentStep > 0) {
              setState(() => _currentStep--);
            } else {
              _defer();
            }
          },
        ),
        actions: [
          TextButton(
            onPressed: _defer,
            child: const Text('Tunda'),
          ),
        ],
      ),
      body: SafeArea(
        child: Column(
          children: [
            LinearProgressIndicator(
              value: progress,
              minHeight: 4,
              backgroundColor: colorScheme.primaryContainer,
            ),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(AppSpacing.lg),
                child: _buildStepBody(context, colorScheme, textTheme),
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(
                AppSpacing.lg,
                AppSpacing.sm,
                AppSpacing.lg,
                AppSpacing.lg,
              ),
              child: Row(
                children: [
                  if (_currentStep > 0) ...[
                    Expanded(
                      child: OutlinedButton(
                        onPressed: () => setState(() => _currentStep--),
                        child: const Text('Sebelumnya'),
                      ),
                    ),
                    const SizedBox(width: AppSpacing.md),
                  ],
                  Expanded(
                    flex: 2,
                    child: FilledButton(
                      onPressed: _nextOrFinish,
                      child: Text(
                        _currentStep == 3
                            ? 'Simpan & Selesai'
                            : 'Simpan & Lanjut',
                      ),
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

  Widget _buildStepBody(
    BuildContext context,
    ColorScheme colorScheme,
    TextTheme textTheme,
  ) {
    switch (_currentStep) {
      case 0:
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Informasi Dasar',
              style: textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: AppSpacing.sm),
            Text(
              'Digunakan untuk menyapa Anda dan menyesuaikan konteks pemantauan kulit.',
              style: textTheme.bodyMedium?.copyWith(color: colorScheme.onSurfaceVariant),
            ),
            const SizedBox(height: 24),
            TextField(
              controller: _nameController,
              textCapitalization: TextCapitalization.words,
              decoration: const InputDecoration(
                labelText: 'Nama Panggilan / Lengkap',
                prefixIcon: Icon(Icons.person_outline_rounded),
              ),
            ),
            const SizedBox(height: 24),
            Text(
              'Kelompok Usia',
              style: textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w600),
            ),
            const SizedBox(height: AppSpacing.sm),
            ..._ageGroups.map(
              (group) => _SelectableOptionTile(
                label: group,
                selected: _ageGroup == group,
                onTap: () => setState(() => _ageGroup = group),
              ),
            ),
          ],
        );

      case 1:
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Jenis Kulit Anda',
              style: textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: AppSpacing.sm),
            Text(
              'Membantu menyusun rutinitas pagi dan malam yang sesuai dengan kebutuhan kulit.',
              style: textTheme.bodyMedium?.copyWith(color: colorScheme.onSurfaceVariant),
            ),
            const SizedBox(height: 24),
            ..._skinTypes.map(
              (type) => _SelectableOptionTile(
                label: type,
                selected: _skinType == type,
                onTap: () => setState(() => _skinType = type),
              ),
            ),
          ],
        );

      case 2:
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Informasi Keamanan Wajib',
              style: textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: AppSpacing.sm),
            Text(
              'Diperlukan sebelum rekomendasi skincare yang aman dapat ditampilkan.',
              style: textTheme.bodyMedium?.copyWith(color: colorScheme.onSurfaceVariant),
            ),
            const SizedBox(height: 20),
            Text(
              '1. Alergi / Sensitivitas Bahan *',
              style: textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w600),
            ),
            const SizedBox(height: AppSpacing.sm),
            _SelectableOptionTile(
              label: 'Tidak ada alergi bahan yang diketahui',
              selected: !_hasAllergy,
              onTap: () => setState(() => _hasAllergy = false),
            ),
            _SelectableOptionTile(
              label: 'Ya, saya memiliki alergi / sensitivitas bahan',
              selected: _hasAllergy,
              onTap: () => setState(() => _hasAllergy = true),
            ),
            if (_hasAllergy) ...[
              const SizedBox(height: AppSpacing.md),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: _commonAllergies.map((item) {
                  final isSelected = _selectedAllergies.contains(item);
                  return FilterChip(
                    label: Text(item),
                    selected: isSelected,
                    onSelected: (selected) {
                      setState(() {
                        if (selected) {
                          _selectedAllergies.add(item);
                        } else {
                          _selectedAllergies.remove(item);
                        }
                      });
                    },
                  );
                }).toList(),
              ),
              const SizedBox(height: AppSpacing.md),
              TextField(
                controller: _customAllergyController,
                decoration: const InputDecoration(
                  labelText: 'Bahan alergi lainnya (opsional)',
                  hintText: 'Contoh: Lanolin, Propolis',
                ),
              ),
            ],
            const SizedBox(height: 24),
            Text(
              '2. Status Kehamilan / Menyusui *',
              style: textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w600),
            ),
            const SizedBox(height: AppSpacing.sm),
            ..._pregnancyOptions.map(
              (option) => _SelectableOptionTile(
                label: option,
                selected: _pregnancyStatus == option,
                onTap: () => setState(() => _pregnancyStatus = option),
              ),
            ),
            const SizedBox(height: AppSpacing.md),
            const AppAlertBanner(
              title: 'Dapat Diubah Kapan Saja',
              message:
                  'Perubahan alergi atau status kehamilan/menyusui di menu Profile akan otomatis menyesuaikan ulang rekomendasi Anda.',
              variant: AppAlertVariant.info,
            ),
          ],
        );

      default:
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Riwayat Produk & Anggaran',
              style: textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: AppSpacing.sm),
            Text(
              'Bantu kami memahami produk yang sedang dipakai serta kisaran anggaran Anda.',
              style: textTheme.bodyMedium?.copyWith(color: colorScheme.onSurfaceVariant),
            ),
            const SizedBox(height: 24),
            TextField(
              controller: _productsController,
              maxLines: 3,
              decoration: const InputDecoration(
                labelText: 'Produk / perawatan yang sedang digunakan (opsional)',
                hintText: 'Contoh: Facial wash lembut, pelembap gel, sunscreen SPF 30',
                alignLabelWithHint: true,
              ),
            ),
            const SizedBox(height: 24),
            Text(
              'Kisaran Anggaran Perawatan Kulit',
              style: textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w600),
            ),
            const SizedBox(height: AppSpacing.sm),
            ..._budgetOptions.map(
              (budget) => _SelectableOptionTile(
                label: budget,
                selected: _budgetRange == budget,
                onTap: () => setState(() => _budgetRange = budget),
              ),
            ),
          ],
        );
    }
  }
}

class _SelectableOptionTile extends StatelessWidget {
  const _SelectableOptionTile({
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: InkWell(
        borderRadius: BorderRadius.circular(14),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
          decoration: BoxDecoration(
            color: selected
                ? colorScheme.primaryContainer.withValues(alpha: 0.45)
                : colorScheme.surface,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(
              color: selected ? colorScheme.primary : colorScheme.outlineVariant,
              width: selected ? 1.5 : 1,
            ),
          ),
          child: Row(
            children: [
              Icon(
                selected
                    ? Icons.radio_button_checked_rounded
                    : Icons.radio_button_off_rounded,
                color: selected
                    ? colorScheme.primary
                    : colorScheme.onSurfaceVariant,
                size: 20,
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Text(
                  label,
                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                        fontWeight:
                            selected ? FontWeight.w600 : FontWeight.w400,
                      ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
