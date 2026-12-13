import 'package:flutter_riverpod/flutter_riverpod.dart';

class ProfileMockState {
  const ProfileMockState({
    this.fullName = '',
    this.ageGroup = '',
    this.skinType = '',
    this.hasAllergy,
    this.allergies = const [],
    this.pregnancyStatus = '',
    this.currentProducts = '',
    this.budgetRange = '',
  });

  final String fullName;
  final String ageGroup;
  final String skinType;
  final bool? hasAllergy;
  final List<String> allergies;
  final String pregnancyStatus;
  final String currentProducts;
  final String budgetRange;

  bool get isStep1Complete => fullName.trim().isNotEmpty && ageGroup.isNotEmpty;
  bool get isStep2Complete => skinType.isNotEmpty;
  bool get isSafetyInfoComplete =>
      hasAllergy != null && pregnancyStatus.isNotEmpty;
  bool get isStep4Complete => budgetRange.isNotEmpty;

  int get completedSteps {
    int count = 0;
    if (isStep1Complete) count++;
    if (isStep2Complete) count++;
    if (isSafetyInfoComplete) count++;
    if (isStep4Complete) count++;
    return count;
  }

  double get completionProgress => completedSteps / 4.0;
  bool get isProfileComplete => completedSteps == 4;

  ProfileMockState copyWith({
    String? fullName,
    String? ageGroup,
    String? skinType,
    bool? hasAllergy,
    List<String>? allergies,
    String? pregnancyStatus,
    String? currentProducts,
    String? budgetRange,
  }) {
    return ProfileMockState(
      fullName: fullName ?? this.fullName,
      ageGroup: ageGroup ?? this.ageGroup,
      skinType: skinType ?? this.skinType,
      hasAllergy: hasAllergy ?? this.hasAllergy,
      allergies: allergies ?? this.allergies,
      pregnancyStatus: pregnancyStatus ?? this.pregnancyStatus,
      currentProducts: currentProducts ?? this.currentProducts,
      budgetRange: budgetRange ?? this.budgetRange,
    );
  }
}

class ProfileMockNotifier extends StateNotifier<ProfileMockState> {
  ProfileMockNotifier() : super(const ProfileMockState());

  void saveStep1({required String fullName, required String ageGroup}) {
    state = state.copyWith(fullName: fullName, ageGroup: ageGroup);
  }

  void saveStep2({required String skinType}) {
    state = state.copyWith(skinType: skinType);
  }

  void saveStep3({
    required bool hasAllergy,
    required List<String> allergies,
    required String pregnancyStatus,
  }) {
    state = state.copyWith(
      hasAllergy: hasAllergy,
      allergies: hasAllergy ? allergies : const [],
      pregnancyStatus: pregnancyStatus,
    );
  }

  void saveStep4({
    required String currentProducts,
    required String budgetRange,
  }) {
    state = state.copyWith(
      currentProducts: currentProducts,
      budgetRange: budgetRange,
    );
  }
}

final profileMockProvider =
    StateNotifierProvider<ProfileMockNotifier, ProfileMockState>((ref) {
  return ProfileMockNotifier();
});
