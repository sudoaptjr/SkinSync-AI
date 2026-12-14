import 'package:flutter_riverpod/flutter_riverpod.dart';

enum ScanOutcome {
  normalDetected,
  validZeroLesion,
  lowConfidence,
  failed,
  redFlagTriggered,
}

class ScanSessionMock {
  const ScanSessionMock({
    required this.id,
    required this.date,
    required this.outcome,
    required this.totalLesions,
    required this.confidenceScore,
    required this.severityLabel,
    required this.areaBreakdown,
    this.hasRedFlag = false,
    this.redFlagReason,
  });

  final String id;
  final DateTime date;
  final ScanOutcome outcome;
  final int totalLesions;
  final double confidenceScore;
  final String severityLabel;
  final Map<String, int> areaBreakdown;
  final bool hasRedFlag;
  final String? redFlagReason;
}

class ScanMockState {
  const ScanMockState({
    this.history = const [],
    this.currentDraft,
    this.isAnalyzing = false,
  });

  final List<ScanSessionMock> history;
  final ScanSessionMock? currentDraft;
  final bool isAnalyzing;

  bool get hasActiveRedFlag =>
      history.any((item) => item.hasRedFlag) ||
      (currentDraft?.hasRedFlag ?? false);

  ScanMockState copyWith({
    List<ScanSessionMock>? history,
    ScanSessionMock? currentDraft,
    bool clearDraft = false,
    bool? isAnalyzing,
  }) {
    return ScanMockState(
      history: history ?? this.history,
      currentDraft: clearDraft ? null : (currentDraft ?? this.currentDraft),
      isAnalyzing: isAnalyzing ?? this.isAnalyzing,
    );
  }
}

class ScanMockNotifier extends StateNotifier<ScanMockState> {
  ScanMockNotifier() : super(const ScanMockState());

  Future<void> runMockAnalysis(ScanOutcome outcome) async {
    state = state.copyWith(isAnalyzing: true, clearDraft: true);
    await Future<void>.delayed(const Duration(milliseconds: 1200));

    final now = DateTime.now();
    final id = 'scan_${now.millisecondsSinceEpoch}';

    late final ScanSessionMock draft;
    switch (outcome) {
      case ScanOutcome.normalDetected:
        draft = ScanSessionMock(
          id: id,
          date: now,
          outcome: outcome,
          totalLesions: 6,
          confidenceScore: 0.87,
          severityLabel: 'Estimasi Ringan (Mild)',
          areaBreakdown: const {
            'Dahi': 2,
            'Pipi Kiri': 1,
            'Pipi Kanan': 2,
            'Hidung': 0,
            'Dagu': 1,
          },
        );
      case ScanOutcome.validZeroLesion:
        draft = ScanSessionMock(
          id: id,
          date: now,
          outcome: outcome,
          totalLesions: 0,
          confidenceScore: 0.91,
          severityLabel: 'Tidak Tampak Lesi Jerawat',
          areaBreakdown: const {
            'Dahi': 0,
            'Pipi Kiri': 0,
            'Pipi Kanan': 0,
            'Hidung': 0,
            'Dagu': 0,
          },
        );
      case ScanOutcome.lowConfidence:
        draft = ScanSessionMock(
          id: id,
          date: now,
          outcome: outcome,
          totalLesions: 0,
          confidenceScore: 0.41,
          severityLabel: 'Confidence Rendah',
          areaBreakdown: const {},
        );
      case ScanOutcome.failed:
        draft = ScanSessionMock(
          id: id,
          date: now,
          outcome: outcome,
          totalLesions: 0,
          confidenceScore: 0.0,
          severityLabel: 'Analisis Gagal',
          areaBreakdown: const {},
        );
      case ScanOutcome.redFlagTriggered:
        draft = ScanSessionMock(
          id: id,
          date: now,
          outcome: outcome,
          totalLesions: 18,
          confidenceScore: 0.89,
          severityLabel: 'Perlu Perhatian Dokter',
          areaBreakdown: const {
            'Dahi': 4,
            'Pipi Kiri': 5,
            'Pipi Kanan': 6,
            'Hidung': 1,
            'Dagu': 2,
          },
          hasRedFlag: true,
          redFlagReason:
              'Terdeteksi indikasi lesi meradang luas / nodul yang disarankan untuk dievaluasi langsung oleh dokter kulit.',
        );
    }

    state = state.copyWith(isAnalyzing: false, currentDraft: draft);
  }

  void saveCurrentDraft() {
    final draft = state.currentDraft;
    if (draft == null) return;
    if (draft.outcome == ScanOutcome.failed ||
        draft.outcome == ScanOutcome.lowConfidence) {
      return;
    }
    state = state.copyWith(
      history: [draft, ...state.history],
      clearDraft: true,
    );
  }

  void discardDraft() {
    state = state.copyWith(clearDraft: true);
  }

  void clearHistory() {
    state = state.copyWith(history: const [], clearDraft: true);
  }
}

final scanMockProvider =
    StateNotifierProvider<ScanMockNotifier, ScanMockState>((ref) {
  return ScanMockNotifier();
});
