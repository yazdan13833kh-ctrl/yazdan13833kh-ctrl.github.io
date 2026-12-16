import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/authenticated_dio.dart';

abstract interface class PresenceRepository {
  Future<void> heartbeat();
}

class DioPresenceRepository implements PresenceRepository {
  DioPresenceRepository(this._dio);

  final Dio _dio;

  @override
  Future<void> heartbeat() async {
    await _dio.post<void>('presence/heartbeat');
  }
}

final presenceRepositoryProvider = Provider<PresenceRepository>((ref) {
  return DioPresenceRepository(ref.watch(authenticatedDioProvider).dio);
});
