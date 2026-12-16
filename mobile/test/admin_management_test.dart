import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:team_rasad/features/admin/data/admin_repository.dart';
import 'package:team_rasad/features/admin/presentation/admin_management_screen.dart';
import 'package:team_rasad/features/admin/presentation/team_lead_teams_screen.dart';

class FakeAdminRepository implements AdminRepository {
  final members = <TeamMemberRow>[];
  final deactivatedUsers = <int>[];

  @override
  Future<AdminOverviewRow> getOverview() async => AdminOverviewRow(
    usersTotal: 1,
    usersActive: 1,
    usersDisabled: 0,
    usersOnline: 1,
    teamsActive: 1,
    zonesActive: 1,
    channelsActive: 1,
    devicesTotal: 1,
    devicesSimulated: 1,
    activeCalls: 0,
    generatedAt: DateTime.utc(2026, 12, 17),
  );

  @override
  Future<void> deactivateUser(int id) async {
    deactivatedUsers.add(id);
  }
  final candidates = <UserCandidateRow>[
    const UserCandidateRow(
      id: 9,
      login: 'operator9',
      displayName: 'اپراتور آزمایشی',
    ),
  ];
  @override
  Future<List<UserRow>> listUsers() async => const [
    UserRow(
      id: 1,
      login: 'owner',
      displayName: 'مالک آزمایشی',
      role: 'owner',
      status: 'active',
    ),
    UserRow(
      id: 2,
      login: 'operator',
      displayName: 'اپراتور آزمایشی',
      role: 'operator',
      status: 'active',
    ),
  ];

  @override
  Future<List<TeamRow>> listTeams() async => const [
    TeamRow(id: 2, name: 'تیم عملیات', status: 'active'),
  ];

  @override
  Future<List<ZoneRow>> listZones() async => const [
    ZoneRow(id: 3, name: 'ZONE 01', status: 'active'),
  ];

  @override
  Future<List<ChannelRow>> listChannels() async => const [
    ChannelRow(
      id: 4,
      zoneId: 3,
      teamId: 2,
      name: 'عملیاتی',
      channelCode: 'CH-01',
      status: 'active',
    ),
  ];

  @override
  Future<UserRow> createUser({
    required String login,
    required String displayName,
    required String password,
    required String role,
  }) async => UserRow(
    id: 5,
    login: login,
    displayName: displayName,
    role: role,
    status: 'active',
  );

  @override
  Future<UserRow> updateUser(int id, Map<String, Object?> changes) async =>
      const UserRow(
        id: 1,
        login: 'owner',
        displayName: 'مالک آزمایشی',
        role: 'owner',
        status: 'active',
      );

  @override
  Future<List<TeamMemberRow>> listTeamMembers(int teamId) async =>
      List.of(members);

  @override
  Future<List<UserCandidateRow>> searchEligibleUsers(
    int teamId,
    String query,
  ) async => candidates
      .where(
        (user) =>
            user.displayName.contains(query) || user.login.contains(query),
      )
      .toList();

  @override
  Future<void> addTeamMember(int teamId, int userId, String teamRole) async {
    final candidate = candidates.singleWhere((user) => user.id == userId);
    members.add(
      TeamMemberRow(
        userId: candidate.id,
        login: candidate.login,
        displayName: candidate.displayName,
        status: 'active',
        teamRole: teamRole,
      ),
    );
    candidates.remove(candidate);
  }

  @override
  Future<void> removeTeamMember(int teamId, int userId) async {
    members.removeWhere((member) => member.userId == userId);
  }

  @override
  Future<TeamRow> createTeam(String name) async =>
      TeamRow(id: 6, name: name, status: 'active');

  @override
  Future<TeamRow> updateTeam(int id, Map<String, Object?> changes) async =>
      const TeamRow(id: 2, name: 'تیم عملیات', status: 'active');

  @override
  Future<ZoneRow> createZone(String name) async =>
      ZoneRow(id: 7, name: name, status: 'active');

  @override
  Future<ZoneRow> updateZone(int id, Map<String, Object?> changes) async =>
      const ZoneRow(id: 3, name: 'ZONE 01', status: 'active');

  @override
  Future<ChannelRow> createChannel({
    required int zoneId,
    required int? teamId,
    required String name,
    required String channelCode,
  }) async => ChannelRow(
    id: 8,
    zoneId: zoneId,
    teamId: teamId,
    name: name,
    channelCode: channelCode,
    status: 'active',
  );

  @override
  Future<ChannelRow> updateChannel(
    int id,
    Map<String, Object?> changes,
  ) async => const ChannelRow(
    id: 4,
    zoneId: 3,
    teamId: 2,
    name: 'عملیاتی',
    channelCode: 'CH-01',
    status: 'active',
  );
}

void main() {
  testWidgets('admin console lists entities and manages team membership', (
    tester,
  ) async {
    final fakeRepository = FakeAdminRepository();
    await tester.pumpWidget(
      ProviderScope(
        overrides: [adminRepositoryProvider.overrideWithValue(fakeRepository)],
        child: const MaterialApp(
          home: AdminManagementScreen(userId: 1, role: 'owner'),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('نمای کلی سازمان'), findsOneWidget);
    expect(find.text('کاربران آنلاین'), findsOneWidget);
    await tester.tap(find.text('کاربران'));
    await tester.pumpAndSettle();
    expect(find.text('مالک آزمایشی'), findsOneWidget);
    await tester.tap(find.text('تیم‌ها'));
    await tester.pumpAndSettle();
    expect(find.text('تیم عملیات'), findsOneWidget);
    await tester.tap(find.text('تیم عملیات'));
    await tester.pumpAndSettle();
    expect(find.text('اعضای فعلی تیم'), findsOneWidget);
    await tester.enterText(find.byType(TextField), 'اپراتور');
    await tester.tap(find.byIcon(Icons.arrow_forward_rounded));
    await tester.pumpAndSettle();
    expect(find.text('اپراتور آزمایشی'), findsOneWidget);
    await tester.tap(find.byTooltip('افزودن به تیم'));
    await tester.pumpAndSettle();
    expect(fakeRepository.members, hasLength(1));
    expect(find.text('اپراتور آزمایشی'), findsOneWidget);
    await tester.pageBack();
    await tester.pumpAndSettle();
    await tester.tap(find.text('زون‌ها'));
    await tester.pumpAndSettle();
    expect(find.text('ZONE 01'), findsOneWidget);
    await tester.tap(find.text('کانال‌ها'));
    await tester.pumpAndSettle();
    expect(find.text('عملیاتی'), findsOneWidget);
  });

  testWidgets('admin can soft-remove a user after an explicit confirmation', (
    tester,
  ) async {
    final fakeRepository = FakeAdminRepository();
    await tester.pumpWidget(
      ProviderScope(
        overrides: [adminRepositoryProvider.overrideWithValue(fakeRepository)],
        child: const MaterialApp(
          home: AdminManagementScreen(userId: 1, role: 'owner'),
        ),
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.text('کاربران'));
    await tester.pumpAndSettle();
    await tester.tap(find.byTooltip('حذف دسترسی کاربر'));
    await tester.pumpAndSettle();
    expect(find.text('حذف دسترسی کاربر؟'), findsOneWidget);
    expect(find.textContaining('سوابق و گزارش ممیزی'), findsOneWidget);
    await tester.tap(find.text('غیرفعال‌سازی'));
    await tester.pumpAndSettle();
    expect(fakeRepository.deactivatedUsers, [2]);
  });

  testWidgets('team lead enters only assigned team membership management', (
    tester,
  ) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          adminRepositoryProvider.overrideWithValue(FakeAdminRepository()),
        ],
        child: const MaterialApp(home: TeamLeadTeamsScreen()),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('تیم عملیات'), findsOneWidget);
    await tester.tap(find.text('تیم عملیات'));
    await tester.pumpAndSettle();
    expect(find.text('اعضای فعلی تیم'), findsOneWidget);
    expect(find.text('جست‌وجوی کاربران واجد شرایط'), findsOneWidget);
  });
}
