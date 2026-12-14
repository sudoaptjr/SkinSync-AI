import 'package:flutter/material.dart';
import 'package:skinsync_ai/features/red_flag/presentation/red_flag_detail_screen.dart';
import 'package:skinsync_ai/features/education/presentation/education_screen.dart';
import 'package:go_router/go_router.dart';
import 'package:skinsync_ai/core/constants/app_constants.dart';
import 'package:skinsync_ai/features/auth/presentation/consent_screen.dart';
import 'package:skinsync_ai/features/auth/presentation/login_screen.dart';
import 'package:skinsync_ai/features/diary/presentation/diary_screen.dart';
import 'package:skinsync_ai/features/auth/presentation/onboarding_screen.dart';
import 'package:skinsync_ai/features/auth/presentation/register_screen.dart';
import 'package:skinsync_ai/features/auth/presentation/splash_screen.dart';
import 'package:skinsync_ai/features/home/presentation/home_screen.dart';
import 'package:skinsync_ai/features/profile/presentation/initial_profile_setup_screen.dart';
import 'package:skinsync_ai/features/profile/presentation/profile_screen.dart';
import 'package:skinsync_ai/features/progress/presentation/progress_screen.dart';
import 'package:skinsync_ai/features/routine/presentation/routine_screen.dart';
import 'package:skinsync_ai/features/scan/presentation/scan_screen.dart';

abstract final class AppRoutes {
  static const String splash = '/splash';
  static const String onboarding = '/onboarding';
  static const String login = '/login';
  static const String register = '/register';
  static const String consent = '/consent';
  static const String profileSetup = '/profile-setup';
  static const String home = '/home';
  static const String scan = '/scan';
  static const String progress = '/progress';
  static const String routine = '/routine';
  static const String profile = '/profile';
}

final GoRouter appRouter = GoRouter(
  initialLocation: AppRoutes.splash,
  routes: [
    GoRoute(path: '/red-flag', builder: (context, state) => const RedFlagDetailScreen()),
          GoRoute(
            path: '/education',
            builder: (context, state) => const EducationScreen(),
          ),
          GoRoute(
            path: '/diary',
            builder: (context, state) => const DiaryScreen(),
          ),
    GoRoute(path: AppRoutes.splash, builder: (context, state) => const SplashScreen()),
    GoRoute(path: AppRoutes.onboarding, builder: (context, state) => const OnboardingScreen()),
    GoRoute(path: AppRoutes.login, builder: (context, state) => const LoginScreen()),
    GoRoute(path: AppRoutes.register, builder: (context, state) => const RegisterScreen()),
    GoRoute(path: AppRoutes.consent, builder: (context, state) => const ConsentScreen()),
    GoRoute(path: AppRoutes.profileSetup, builder: (context, state) => const InitialProfileSetupScreen()),
    StatefulShellRoute.indexedStack(
      builder: (context, state, navigationShell) => _MainShellScaffold(navigationShell: navigationShell),
      branches: [
        StatefulShellBranch(routes: [GoRoute(path: AppRoutes.home, builder: (context, state) => const HomeScreen())]),
        StatefulShellBranch(routes: [GoRoute(path: AppRoutes.scan, builder: (context, state) => const ScanScreen())]),
        StatefulShellBranch(routes: [GoRoute(path: AppRoutes.progress, builder: (context, state) => const ProgressScreen())]),
        StatefulShellBranch(routes: [GoRoute(path: AppRoutes.routine, builder: (context, state) => const RoutineScreen())]),
        StatefulShellBranch(routes: [GoRoute(path: AppRoutes.profile, builder: (context, state) => const ProfileScreen())]),
      ],
    ),
  ],
);

class _MainShellScaffold extends StatelessWidget {
  const _MainShellScaffold({required this.navigationShell});
  final StatefulNavigationShell navigationShell;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    return Scaffold(
      body: navigationShell,
      bottomNavigationBar: NavigationBar(
        selectedIndex: navigationShell.currentIndex,
        onDestinationSelected: (i) => navigationShell.goBranch(i, initialLocation: i == navigationShell.currentIndex),
        backgroundColor: colorScheme.surface,
        indicatorColor: colorScheme.primaryContainer,
        destinations: const [
          NavigationDestination(icon: Icon(Icons.home_outlined), selectedIcon: Icon(Icons.home_rounded), label: AppConstants.tabHome),
          NavigationDestination(icon: Icon(Icons.center_focus_strong_outlined), selectedIcon: Icon(Icons.center_focus_strong_rounded), label: AppConstants.tabScan),
          NavigationDestination(icon: Icon(Icons.show_chart_rounded), selectedIcon: Icon(Icons.auto_graph_rounded), label: AppConstants.tabProgress),
          NavigationDestination(icon: Icon(Icons.spa_outlined), selectedIcon: Icon(Icons.spa_rounded), label: AppConstants.tabRoutine),
          NavigationDestination(icon: Icon(Icons.person_outline_rounded), selectedIcon: Icon(Icons.person_rounded), label: AppConstants.tabProfile),
        ],
      ),
    );
  }
}
