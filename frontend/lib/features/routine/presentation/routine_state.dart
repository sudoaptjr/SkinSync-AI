import 'package:flutter_riverpod/flutter_riverpod.dart';

class RoutineStepItem {
  const RoutineStepItem({
    required this.id,
    required this.title,
    required this.subtitle,
    required this.isMorning,
    this.isCompleted = false,
  });

  final String id;
  final String title;
  final String subtitle;
  final bool isMorning;
  final bool isCompleted;

  RoutineStepItem copyWith({bool? isCompleted}) => RoutineStepItem(
        id: id,
        title: title,
        subtitle: subtitle,
        isMorning: isMorning,
        isCompleted: isCompleted ?? this.isCompleted,
      );
}

class SkincareRecommendationItem {
  const SkincareRecommendationItem({
    required this.id,
    required this.name,
    required this.category,
    required this.periodLabel,
    required this.keyIngredients,
    required this.bpomStatus,
    required this.estimatedPriceLabel,
    required this.notes,
  });

  final String id;
  final String name;
  final String category;
  final String periodLabel;
  final List<String> keyIngredients;
  final String bpomStatus;
  final String estimatedPriceLabel;
  final String notes;
}

class RoutineMockState {
  const RoutineMockState({
    this.steps = const [
      RoutineStepItem(id: 'm1', title: 'Gentle Facial Cleanser', subtitle: 'Bersihkan wajah dengan air suam-suam kuku', isMorning: true),
      RoutineStepItem(id: 'm2', title: 'Soothing Moisturizer', subtitle: 'Jaga hidrasi skin barrier sebelum aktivitas', isMorning: true),
      RoutineStepItem(id: 'm3', title: 'Broad Spectrum Sunscreen', subtitle: 'Gunakan merata di wajah & leher', isMorning: true),
      RoutineStepItem(id: 'n1', title: 'First / Gentle Cleanser', subtitle: 'Angkat sisa sunscreen dan kotoran harian', isMorning: false),
      RoutineStepItem(id: 'n2', title: 'Calming Barrier Moisturizer', subtitle: 'Bantu menenangkan kulit saat malam hari', isMorning: false),
    ],
    this.recommendations = const [
      SkincareRecommendationItem(
        id: 'rec_1',
        name: 'Gentle Amino Cleanser',
        category: 'Pembersih Wajah',
        periodLabel: 'Pagi & Malam',
        keyIngredients: ['Amino Acid Surfactant', 'Panthenol'],
        bpomStatus: 'Terdaftar BPOM (Mock)',
        estimatedPriceLabel: 'Rp55.000',
        notes: 'Lakukan patch test 24 jam sebelum pemakaian rutin.',
      ),
      SkincareRecommendationItem(
        id: 'rec_2',
        name: 'Ceramide Barrier Gel',
        category: 'Pelembap',
        periodLabel: 'Pagi & Malam',
        keyIngredients: ['Ceramide NP', 'Centella Asiatica'],
        bpomStatus: 'Terdaftar BPOM (Mock)',
        estimatedPriceLabel: 'Rp78.000',
        notes: 'Cocok untuk mendampingi rutinitas perawatan kulit.',
      ),
    ],
    this.morningReminderTime = '07:00',
    this.nightReminderTime = '21:30',
    this.scanReminderEnabled = true,
    this.diaryReminderEnabled = true,
  });

  final List<RoutineStepItem> steps;
  final List<SkincareRecommendationItem> recommendations;
  final String morningReminderTime;
  final String nightReminderTime;
  final bool scanReminderEnabled;
  final bool diaryReminderEnabled;

  RoutineMockState copyWith({
    List<RoutineStepItem>? steps,
    String? morningReminderTime,
    String? nightReminderTime,
    bool? scanReminderEnabled,
    bool? diaryReminderEnabled,
  }) =>
      RoutineMockState(
        steps: steps ?? this.steps,
        recommendations: recommendations,
        morningReminderTime: morningReminderTime ?? this.morningReminderTime,
        nightReminderTime: nightReminderTime ?? this.nightReminderTime,
        scanReminderEnabled: scanReminderEnabled ?? this.scanReminderEnabled,
        diaryReminderEnabled: diaryReminderEnabled ?? this.diaryReminderEnabled,
      );
}

class RoutineMockNotifier extends StateNotifier<RoutineMockState> {
  RoutineMockNotifier() : super(const RoutineMockState());

  void toggleStep(String id) {
    state = state.copyWith(
      steps: state.steps.map((s) => s.id == id ? s.copyWith(isCompleted: !s.isCompleted) : s).toList(),
    );
  }

  void applyRecommendationsToRoutine() {
    final added = state.recommendations.map((r) => RoutineStepItem(
          id: 'applied_${r.id}_${DateTime.now().millisecondsSinceEpoch}',
          title: r.name,
          subtitle: '${r.category} •${r.bpomStatus}',
          isMorning: !r.periodLabel.toLowerCase().contains('malam saja'),
        ));
    state = state.copyWith(steps: [...state.steps, ...added]);
  }

  void updateReminderSettings({String? morning, String? night, bool? scan, bool? diary}) {
    state = state.copyWith(
      morningReminderTime: morning ?? state.morningReminderTime,
      nightReminderTime: night ?? state.nightReminderTime,
      scanReminderEnabled: scan ?? state.scanReminderEnabled,
      diaryReminderEnabled: diary ?? state.diaryReminderEnabled,
    );
  }
}

final routineMockProvider = StateNotifierProvider<RoutineMockNotifier, RoutineMockState>((ref) => RoutineMockNotifier());
