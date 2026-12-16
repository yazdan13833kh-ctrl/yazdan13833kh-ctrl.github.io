import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

import 'package:team_rasad/features/admin/data/admin_repository.dart';
import 'package:team_rasad/features/auth/data/auth_repository.dart';
import 'package:team_rasad/features/call/data/call_repository.dart';
import 'package:team_rasad/features/call/presentation/call_management_screen.dart';

class _FakeAdminRepository extends DioAdminRepository {
  _FakeAdminRepository() : super(Dio());

  @override
  Future<List<TeamRow>> listTeams() async => const [
    TeamRow(id: 2, name: 'تیم عملیات', status: 'active'),
  ];

  @override
  Future<List<TeamMemberRow>> listTeamMembers(int teamId) async => const [
    TeamMemberRow(
      userId: 1,
      login: 'current',
      displayName: 'کاربر فعلی',
      status: 'active',
      teamRole: 'operator',
    ),
    TeamMemberRow(
      userId: 2,
      login: 'other',
      displayName: 'مریم رضایی',
      status: 'active',
      teamRole: 'operator',
    ),
  ];
}

class _FakeCallRepository implements CallRepository {
  @override
  Future<CallSession> create({
    required int teamId,
    required List<int> participantIds,
    required String mode,
  }) async => CallSession(
    id: 4,
    teamId: teamId,
    kind: participantIds.length == 1 ? 'direct' : 'group',
    mode: mode,
    status: 'ringing',
    createdByUserId: 1,
    participants: const [],
  );

  @override
  Future<List<CallSession>> invitations() async => const [];

  @override
  Future<CallSession> getCall(int callId) async => throw UnimplementedError();

  @override
  Future<CallJoinToken> join(int callId) async => throw UnimplementedError();

  @override
  Future<CallSession> leave(int callId) async => throw UnimplementedError();

  @override
  Future<void> requestFloor(int callId) async => throw UnimplementedError();

  @override
  Future<void> releaseFloor(int callId) async => throw UnimplementedError();
}

void main() {
  Widget buildScreen(String role) => ProviderScope(
    overrides: [
      adminRepositoryProvider.overrideWithValue(_FakeAdminRepository()),
      callRepositoryProvider.overrideWithValue(_FakeCallRepository()),
    ],
    child: MaterialApp(
      home: CallManagementScreen(
        currentUser: AuthUser(
          id: 1,
          displayName: 'کاربر فعلی',
          role: role,
          tenantId: 1,
        ),
      ),
    ),
  );

  testWidgets('operator can choose both call modes and team participants', (
    tester,
  ) async {
    await tester.pumpWidget(buildScreen('operator'));
    await tester.pumpAndSettle();

    expect(find.text('صدای هم‌زمان دوطرفه'), findsOneWidget);
    expect(find.text('فشار برای صحبت'), findsOneWidget);
    expect(find.text('مریم رضایی'), findsOneWidget);
    expect(find.text('دعوت و شروع تماس (0)'), findsOneWidget);

    await tester.tap(find.text('فشار برای صحبت'));
    await tester.tap(find.text('مریم رضایی'));
    await tester.pumpAndSettle();
    expect(find.text('دعوت و شروع تماس (1)'), findsOneWidget);
    final button = tester.widget<FilledButton>(
      find.widgetWithText(FilledButton, 'دعوت و شروع تماس (1)'),
    );
    expect(button.onPressed, isNotNull);
  });

  testWidgets('read-only viewer cannot start calls', (tester) async {
    await tester.pumpWidget(buildScreen('viewer'));
    await tester.pumpAndSettle();
    expect(find.textContaining('فقط‌خواندنی'), findsOneWidget);
    expect(find.text('دعوت و شروع تماس (0)'), findsNothing);
  });
}
