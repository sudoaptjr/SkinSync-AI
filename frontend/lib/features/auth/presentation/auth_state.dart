import 'package:flutter_riverpod/flutter_riverpod.dart';

class AuthMockState {
  const AuthMockState({
    this.isLoggedIn = false,
    this.hasSeenOnboarding = false,
    this.hasAcceptedConsent = false,
    this.consentAcceptedAt,
    this.userEmail,
    this.userName,
  });

  final bool isLoggedIn;
  final bool hasSeenOnboarding;
  final bool hasAcceptedConsent;
  final DateTime? consentAcceptedAt;
  final String? userEmail;
  final String? userName;

  AuthMockState copyWith({
    bool? isLoggedIn,
    bool? hasSeenOnboarding,
    bool? hasAcceptedConsent,
    DateTime? consentAcceptedAt,
    String? userEmail,
    String? userName,
  }) {
    return AuthMockState(
      isLoggedIn: isLoggedIn ?? this.isLoggedIn,
      hasSeenOnboarding: hasSeenOnboarding ?? this.hasSeenOnboarding,
      hasAcceptedConsent: hasAcceptedConsent ?? this.hasAcceptedConsent,
      consentAcceptedAt: consentAcceptedAt ?? this.consentAcceptedAt,
      userEmail: userEmail ?? this.userEmail,
      userName: userName ?? this.userName,
    );
  }
}

class AuthMockNotifier extends StateNotifier<AuthMockState> {
  AuthMockNotifier() : super(const AuthMockState());

  void completeOnboarding() {
    state = state.copyWith(hasSeenOnboarding: true);
  }

  void login({required String email, String? name}) {
    state = state.copyWith(
      isLoggedIn: true,
      userEmail: email,
      userName: name ?? email.split('@').first,
    );
  }

  void register({required String name, required String email}) {
    state = state.copyWith(
      isLoggedIn: true,
      hasAcceptedConsent: false,
      userName: name,
      userEmail: email,
    );
  }

  void acceptConsent() {
    state = state.copyWith(
      hasAcceptedConsent: true,
      consentAcceptedAt: DateTime.now(),
    );
  }

  void logout() {
    state = AuthMockState(hasSeenOnboarding: state.hasSeenOnboarding);
  }
}

final authMockProvider =
    StateNotifierProvider<AuthMockNotifier, AuthMockState>((ref) {
  return AuthMockNotifier();
});
