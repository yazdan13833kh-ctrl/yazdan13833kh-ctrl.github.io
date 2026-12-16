import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

import 'package:team_rasad/features/admin/data/admin_repository.dart';
import 'package:team_rasad/features/radio/data/device_repository.dart';
import 'package:team_rasad/features/radio/presentation/device_management_screen.dart';

class FakeDeviceRepository implements DeviceRepository {
  final records = <DeviceRecord>[
    const DeviceRecord(
      id: 1,
      tenantId: 4,
      teamId: 2,
      deviceCode: 'SIM-001',
      displayName: 'رادیوی گشت',
      modelName: 'RADIO-SIM',
      status: 'active',
      isSimulated: true,
    ),
  ];

  @override
  Future<List<DeviceRecord>> list({String? query}) async => records
      .where((device) => query == null || device.deviceCode.contains(query))
      .toList();

  @override
  Future<DeviceImportReport> previewImport({
    required String fileName,
    required List<int> bytes,
  }) async => const DeviceImportReport(
    rows: [],
    totalRows: 0,
    validRows: 0,
    errorRows: 0,
  );

  @override
  Future<DeviceImportReport> commitImport(List<DeviceImportRow> rows) async =>
      DeviceImportReport(
        rows: rows,
        totalRows: rows.length,
        validRows: rows.length,
        errorRows: 0,
        importedRows: rows.length,
      );

  @override
  Future<DeviceRecord> create({
    required String deviceCode,
    required String displayName,
    required String modelName,
    required int? teamId,
  }) async {
    final device = DeviceRecord(
      id: 2,
      tenantId: 4,
      teamId: teamId,
      deviceCode: deviceCode,
      displayName: displayName,
      modelName: modelName,
      status: 'active',
      isSimulated: true,
    );
    records.add(device);
    return device;
  }

  @override
  Future<DeviceRecord> update(int id, Map<String, Object?> changes) async {
    final index = records.indexWhere((device) => device.id == id);
    final old = records[index];
    final updated = DeviceRecord(
      id: old.id,
      tenantId: old.tenantId,
      teamId: changes.containsKey('team_id')
          ? changes['team_id'] as int?
          : old.teamId,
      deviceCode: old.deviceCode,
      displayName: changes['display_name'] as String? ?? old.displayName,
      modelName: changes['model_name'] as String? ?? old.modelName,
      status: changes['status'] as String? ?? old.status,
      isSimulated: old.isSimulated,
    );
    records[index] = updated;
    return updated;
  }
}

void main() {
  testWidgets('device list labels simulator and can soft-disable a record', (
    tester,
  ) async {
    final repository = FakeDeviceRepository();
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          deviceRepositoryProvider.overrideWithValue(repository),
          devicesProvider(
            null,
          ).overrideWith((ref) => ref.watch(deviceRepositoryProvider).list()),
          teamsProvider.overrideWith(
            (ref) async => const [
              TeamRow(id: 2, name: 'تیم گشت', status: 'active'),
            ],
          ),
        ],
        child: const MaterialApp(home: DeviceManagementScreen(role: 'owner')),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('رادیوی گشت'), findsOneWidget);
    expect(find.textContaining('شبیه‌سازی'), findsOneWidget);
    await tester.tap(find.byType(PopupMenuButton<String>));
    await tester.pumpAndSettle();
    await tester.tap(find.text('غیرفعال‌سازی نرم'));
    await tester.pumpAndSettle();
    expect(repository.records.single.status, 'disabled');
  });
}
