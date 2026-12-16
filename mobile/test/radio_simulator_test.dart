import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

import 'package:team_rasad/features/auth/data/auth_repository.dart';
import 'package:team_rasad/features/radio/presentation/radio_simulator_screen.dart';

void main() {
  testWidgets(
    'simulator labels hardware as unavailable and advances channels',
    (tester) async {
      await tester.pumpWidget(const MaterialApp(home: RadioSimulatorScreen()));

      expect(find.textContaining('هیچ اتصال یا ارسال واقعی'), findsOneWidget);
      expect(find.text('CH-01'), findsOneWidget);
      await tester.tap(find.text('کانال بعد'));
      await tester.pumpAndSettle();
      expect(find.text('CH-02'), findsOneWidget);
    },
  );

  testWidgets('radio screen is the first view and menu slides from the right', (
    tester,
  ) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: RadioSimulatorScreen(
          user: AuthUser(
            id: 1,
            displayName: 'اپراتور',
            role: 'owner',
            tenantId: 1,
          ),
        ),
      ),
    );

    expect(find.text('CH-01'), findsOneWidget);
    expect(find.byKey(const Key('main-menu-button')), findsOneWidget);
    await tester.tap(find.byKey(const Key('main-menu-button')));
    await tester.pumpAndSettle();
    expect(find.text('گفت‌وگوها و پیام‌ها'), findsOneWidget);
    expect(find.text('مدیریت دستگاه‌ها'), findsOneWidget);
  });

  testWidgets('PTT press only changes the simulated display state', (
    tester,
  ) async {
    await tester.pumpWidget(const MaterialApp(home: RadioSimulatorScreen()));

    final ptt = find.byKey(const Key('radio-ptt'));
    await tester.ensureVisible(ptt);
    await tester.pumpAndSettle();
    final gesture = await tester.startGesture(tester.getCenter(ptt));
    await tester.pump();
    expect(find.text('TRANSMIT'), findsOneWidget);
    await gesture.up();
    await tester.pump();
    expect(find.text('READY'), findsOneWidget);
  });
}
