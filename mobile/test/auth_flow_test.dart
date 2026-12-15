import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:team_rasad/app/team_rasad_app.dart';
import 'package:team_rasad/features/auth/data/auth_repository.dart';

class FakeAuthRepository implements AuthRepository {
  FakeAuthRepository({this.failure});

  final AuthFailure? failure;
  int loginCalls = 0;

  @override
  Future<AuthUser> login({
    required String organizationCode,
    required String login,
    required String password,
  }) async {
    loginCalls++;
    if (failure case final error?) throw error;
    return const AuthUser(
      id: 7,
      displayName: 'اپراتور آزمایشی',
      role: 'operator',
      tenantId: 1,
    );
  }

  @override
  Future<void> logout() async {}

  @override
  Future<AuthUser?> restoreSession() async => null;
}

void main() {
  testWidgets('login form validates required fields before API call', (
    tester,
  ) async {
    final repository = FakeAuthRepository();
    await tester.pumpWidget(
      ProviderScope(
        overrides: [authRepositoryProvider.overrideWithValue(repository)],
        child: const TeamRasadApp(),
      ),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.text('ورود به سامانه'));
    await tester.pumpAndSettle();

    expect(find.text('کد سازمان را وارد کنید.'), findsOneWidget);
    expect(find.text('نام کاربری را وارد کنید.'), findsOneWidget);
    expect(repository.loginCalls, 0);
  });

  testWidgets('successful login opens authenticated home', (tester) async {
    final repository = FakeAuthRepository();
    await tester.pumpWidget(
      ProviderScope(
        overrides: [authRepositoryProvider.overrideWithValue(repository)],
        child: const TeamRasadApp(),
      ),
    );
    await tester.pumpAndSettle();

    final fields = find.byType(TextFormField);
    await tester.enterText(fields.at(0), 'alpha');
    await tester.enterText(fields.at(1), 'field-user');
    await tester.enterText(fields.at(2), 'correct-horse-battery');
    await tester.tap(find.text('ورود به سامانه'));
    await tester.pumpAndSettle();

    expect(repository.loginCalls, 1);
    expect(find.text('مرکز فرماندهی'), findsOneWidget);
    expect(find.text('اپراتور آزمایشی'), findsOneWidget);
  });

  testWidgets('login failure is shown accessibly and leaves the form open', (
    tester,
  ) async {
    final repository = FakeAuthRepository(
      failure: const AuthFailure('دسترسی رد شد.'),
    );
    await tester.pumpWidget(
      ProviderScope(
        overrides: [authRepositoryProvider.overrideWithValue(repository)],
        child: const TeamRasadApp(),
      ),
    );
    await tester.pumpAndSettle();

    final fields = find.byType(TextFormField);
    await tester.enterText(fields.at(0), 'alpha');
    await tester.enterText(fields.at(1), 'field-user');
    await tester.enterText(fields.at(2), 'wrong-password');
    await tester.tap(find.text('ورود به سامانه'));
    await tester.pumpAndSettle();

    expect(find.text('دسترسی رد شد.'), findsOneWidget);
    expect(find.byType(TextFormField), findsNWidgets(3));
  });
}
