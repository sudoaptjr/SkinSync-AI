import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:skinsync_ai/app/app.dart';
import 'package:skinsync_ai/core/constants/app_constants.dart';

void main() {
  testWidgets('SkinSyncApp renders 5-tab navigation shell', (tester) async {
    await tester.pumpWidget(const ProviderScope(child: SkinSyncApp()));
    await tester.pumpAndSettle();

    expect(find.text(AppConstants.appName), findsOneWidget);
    expect(find.text(AppConstants.tabHome), findsOneWidget);
    expect(find.text(AppConstants.tabScan), findsOneWidget);
    expect(find.text(AppConstants.tabProgress), findsOneWidget);
    expect(find.text(AppConstants.tabRoutine), findsOneWidget);
    expect(find.text(AppConstants.tabProfile), findsOneWidget);
  });
}