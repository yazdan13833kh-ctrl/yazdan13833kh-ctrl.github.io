import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../auth/data/auth_repository.dart';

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
