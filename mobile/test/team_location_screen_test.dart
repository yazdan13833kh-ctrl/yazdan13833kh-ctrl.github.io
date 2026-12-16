import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

import 'package:team_rasad/features/admin/data/admin_repository.dart';
import 'package:team_rasad/features/location/data/location_repository.dart';
import 'package:team_rasad/features/location/presentation/team_location_screen.dart';

class _FakeAdminRepository extends DioAdminRepository {
  _FakeAdminRepository() : super(Dio());

  @override
  Future<List<TeamRow>> listTeams() async => const [
    TeamRow(id: 7, name: 'گشت شمال', status: 'active'),
  ];
}

class _FakeLocationRepository implements LocationRepository {
  _FakeLocationRepository({this.activeShift});

  final LocationShift? activeShift;

  @override
  Future<LocationShift?> getActiveShift() async => activeShift;

  @override
  Future<LocationShift> startShift(int teamId) async => LocationShift(
    id: 8,
    teamId: teamId,
    startedAt: DateTime.now(),
    consentedAt: DateTime.now(),
  );

  @override
  Future<TeamLocationPoint> submitPoint({
    required int shiftId,
    required double latitude,
    required double longitude,
    required double accuracyMeters,
    required DateTime capturedAt,
  }) async => TeamLocationPoint(
    id: 1,
    teamId: 7,
    userId: 2,
    displayName: 'اپراتور',
    latitude: latitude,
    longitude: longitude,
    accuracyMeters: accuracyMeters,
    capturedAt: capturedAt,
    expiresAt: DateTime.now().add(const Duration(hours: 24)),
  );

  @override
  Future<LocationShift> endShift(int shiftId) async => activeShift!;

  @override
  Future<List<TeamLocationPoint>> listTeamLocations(int teamId) async =>
      const [];
}

void main() {
  Widget buildScreen({LocationShift? activeShift}) => ProviderScope(
    overrides: [
      adminRepositoryProvider.overrideWithValue(_FakeAdminRepository()),
      locationRepositoryProvider.overrideWithValue(
        _FakeLocationRepository(activeShift: activeShift),
      ),
    ],
    child: const MaterialApp(home: TeamLocationScreen(currentUserId: 2)),
  );

  testWidgets('sharing consent must be checked before shift can start', (
    tester,
  ) async {
    await tester.pumpWidget(buildScreen());
    await tester.pumpAndSettle();

    expect(find.text('شروع شیفت و اشتراک موقعیت'), findsOneWidget);
    expect(find.textContaining('هر ۵ دقیقه'), findsOneWidget);
    final startButton = tester.widget<FilledButton>(
      find.widgetWithText(FilledButton, 'شروع شیفت و اشتراک موقعیت'),
    );
    expect(startButton.onPressed, isNull);

    await tester.tap(find.text('موافقت با اشتراک موقعیت در شیفت'));
    await tester.pumpAndSettle();
    final enabledButton = tester.widget<FilledButton>(
      find.widgetWithText(FilledButton, 'شروع شیفت و اشتراک موقعیت'),
    );
    expect(enabledButton.onPressed, isNotNull);
    expect(find.textContaining('۲۴ ساعت'), findsOneWidget);
  });

  testWidgets('restored shift asks user to resume or stop sharing', (
    tester,
  ) async {
    final active = LocationShift(
      id: 42,
      teamId: 7,
      startedAt: DateTime.now(),
      consentedAt: DateTime.now(),
    );
    await tester.pumpWidget(buildScreen(activeShift: active));
    await tester.pumpAndSettle();

    expect(find.text('ادامهٔ اشتراک موقعیت'), findsOneWidget);
    expect(find.text('پایان شیفت و توقف ارسال'), findsOneWidget);
    expect(find.text('اشتراک موقعیت خاموش'), findsNothing);
  });
}
