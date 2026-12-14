import 'package:flutter_riverpod/flutter_riverpod.dart';

class DiaryEntryItem {
  const DiaryEntryItem({
    required this.id,
    required this.dateLabel,
    required this.sleepHours,
    required this.stressLevel,
    required this.waterIntakeGlasses,
    required this.sunExposure,
    required this.triggers,
    required this.notes,
  });

  final String id;
  final String dateLabel;
  final double sleepHours;
  final String stressLevel;
  final int waterIntakeGlasses;
  final String sunExposure;
  final List<String> triggers;
  final String notes;

  DiaryEntryItem copyWith({
    String? dateLabel,
    double? sleepHours,
    String? stressLevel,
    int? waterIntakeGlasses,
    String? sunExposure,
    List<String>? triggers,
    String? notes,
  }) {
    return DiaryEntryItem(
      id: id,
      dateLabel: dateLabel ?? this.dateLabel,
      sleepHours: sleepHours ?? this.sleepHours,
      stressLevel: stressLevel ?? this.stressLevel,
      waterIntakeGlasses: waterIntakeGlasses ?? this.waterIntakeGlasses,
      sunExposure: sunExposure ?? this.sunExposure,
      triggers: triggers ?? this.triggers,
      notes: notes ?? this.notes,
    );
  }
}

class DiaryMockNotifier extends StateNotifier<List<DiaryEntryItem>> {
  DiaryMockNotifier()
      : super(const [
          DiaryEntryItem(
            id: 'd1',
            dateLabel: '15 Des 2026',
            sleepHours: 7.5,
            stressLevel: 'Rendah',
            waterIntakeGlasses: 8,
            sunExposure: 'Sedang (pakai sunscreen)',
            triggers: ['Tidak ada'],
            notes: 'Kulit terasa lembap dan kemerahan tampak mereda.',
          ),
          DiaryEntryItem(
            id: 'd2',
            dateLabel: '13 Des 2026',
            sleepHours: 5.5,
            stressLevel: 'Tinggi',
            waterIntakeGlasses: 5,
            sunExposure: 'Tinggi (aktivitas luar)',
            triggers: ['Begadang', 'Cuaca panas'],
            notes: 'Muncul bruntusan ringan di area dahi setelah kurang tidur.',
          ),
        ]);

  void addEntry(DiaryEntryItem entry) {
    state = [entry, ...state];
  }

  void updateEntry(DiaryEntryItem updated) {
    state = state.map((e) => e.id == updated.id ? updated : e).toList();
  }

  void deleteEntry(String id) {
    state = state.where((e) => e.id != id).toList();
  }

  void clearEntries() {
    state = const [];
  }
}

final diaryMockProvider =
    StateNotifierProvider<DiaryMockNotifier, List<DiaryEntryItem>>((ref) {
  return DiaryMockNotifier();
});
