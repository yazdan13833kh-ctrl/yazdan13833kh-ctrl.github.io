import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../auth/data/auth_repository.dart';

class DeviceImportRow {
  const DeviceImportRow({
    required this.sourceRow,
    required this.deviceCode,
    required this.displayName,
    required this.modelName,
    required this.teamId,
    required this.errors,
    this.deviceId,
  });

  final int sourceRow;
  final String deviceCode;
  final String displayName;
  final String modelName;
  final int? teamId;
  final List<String> errors;
  final int? deviceId;

  factory DeviceImportRow.fromJson(Map<String, dynamic> json) =>
      DeviceImportRow(
        sourceRow: json['source_row'] as int,
        deviceCode: json['device_code'] as String,
        displayName: json['display_name'] as String,
        modelName: json['model_name'] as String,
        teamId: json['team_id'] as int?,
        errors: (json['errors'] as List<dynamic>? ?? const [])
            .map((error) => error.toString())
            .toList(),
        deviceId: json['device_id'] as int?,
      );

  Map<String, Object?> toImportJson() => {
    'source_row': sourceRow,
    'device_code': deviceCode,
    'display_name': displayName,
    'model_name': modelName,
    'team_id': teamId,
  };
}

class DeviceImportReport {
  const DeviceImportReport({
    required this.rows,
    required this.totalRows,
    required this.validRows,
    required this.errorRows,
    this.importedRows = 0,
  });

  final List<DeviceImportRow> rows;
  final int totalRows;
  final int validRows;
  final int errorRows;
  final int importedRows;

  factory DeviceImportReport.fromPreviewJson(Map<String, dynamic> json) =>
      DeviceImportReport(
        rows: _importRows(json),
        totalRows: json['total_rows'] as int,
        validRows: json['valid_rows'] as int,
        errorRows: json['error_rows'] as int,
      );

  factory DeviceImportReport.fromCommitJson(Map<String, dynamic> json) =>
      DeviceImportReport(
        rows: _importRows(json),
        totalRows: (json['imported_rows'] as int?) ?? 0,
        validRows: (json['imported_rows'] as int?) ?? 0,
        errorRows: (json['error_rows'] as int?) ?? 0,
        importedRows: (json['imported_rows'] as int?) ?? 0,
      );

  static List<DeviceImportRow> _importRows(Map<String, dynamic> json) =>
      (json['rows'] as List<dynamic>? ?? const [])
          .map((row) => DeviceImportRow.fromJson(row as Map<String, dynamic>))
          .toList();
}

class DeviceRecord {
  const DeviceRecord({
    required this.id,
    required this.tenantId,
    required this.teamId,
    required this.deviceCode,
    required this.displayName,
    required this.modelName,
    required this.status,
    required this.isSimulated,
  });

  final int id;
  final int tenantId;
  final int? teamId;
  final String deviceCode;
  final String displayName;
  final String modelName;
  final String status;
  final bool isSimulated;

  factory DeviceRecord.fromJson(Map<String, dynamic> json) => DeviceRecord(
    id: json['id'] as int,
    tenantId: json['tenant_id'] as int,
    teamId: json['team_id'] as int?,
    deviceCode: json['device_code'] as String,
    displayName: json['display_name'] as String,
    modelName: json['model_name'] as String,
    status: json['status'] as String,
    isSimulated: json['is_simulated'] as bool,
  );
}

abstract interface class DeviceRepository {
  Future<List<DeviceRecord>> list({String? query});
  Future<DeviceImportReport> previewImport({
    required String fileName,
    required List<int> bytes,
  });
  Future<DeviceImportReport> commitImport(List<DeviceImportRow> rows);
  Future<DeviceRecord> create({
    required String deviceCode,
    required String displayName,
    required String modelName,
    required int? teamId,
  });
  Future<DeviceRecord> update(int id, Map<String, Object?> changes);
}

class DioDeviceRepository implements DeviceRepository {
  DioDeviceRepository(this._dio);
  final Dio _dio;

  @override
  Future<List<DeviceRecord>> list({String? query}) async {
    final response = await _dio.get<List<dynamic>>(
      'devices',
      queryParameters: query == null || query.trim().isEmpty
          ? null
          : {'q': query.trim()},
    );
    return (response.data ?? const [])
        .map((json) => DeviceRecord.fromJson(json as Map<String, dynamic>))
        .toList();
  }

  @override
  Future<DeviceImportReport> previewImport({
    required String fileName,
    required List<int> bytes,
  }) async {
    final form = FormData.fromMap({
      'file': MultipartFile.fromBytes(bytes, filename: fileName),
    });
    final response = await _dio.post<Map<String, dynamic>>(
      'devices/import/preview',
      data: form,
    );
    return DeviceImportReport.fromPreviewJson(response.data!);
  }

  @override
  Future<DeviceImportReport> commitImport(List<DeviceImportRow> rows) async {
    final response = await _dio.post<Map<String, dynamic>>(
      'devices/import',
      data: {'rows': rows.map((row) => row.toImportJson()).toList()},
    );
    return DeviceImportReport.fromCommitJson(response.data!);
  }

  @override
  Future<DeviceRecord> create({
    required String deviceCode,
    required String displayName,
    required String modelName,
    required int? teamId,
  }) async {
    final response = await _dio.post<Map<String, dynamic>>(
      'devices',
      data: {
        'device_code': deviceCode,
        'display_name': displayName,
        'model_name': modelName,
        'team_id': teamId,
      },
    );
    return DeviceRecord.fromJson(response.data!);
  }

  @override
  Future<DeviceRecord> update(int id, Map<String, Object?> changes) async {
    final response = await _dio.patch<Map<String, dynamic>>(
      'devices/$id',
      data: changes,
    );
    return DeviceRecord.fromJson(response.data!);
  }
}

final deviceRepositoryProvider = Provider<DeviceRepository>((ref) {
  return DioDeviceRepository(ref.watch(authenticatedDioProvider).dio);
});

final devicesProvider = FutureProvider.family<List<DeviceRecord>, String?>(
  (ref, query) => ref.watch(deviceRepositoryProvider).list(query: query),
);
