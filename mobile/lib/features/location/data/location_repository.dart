import 'dart:math';

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../auth/data/auth_repository.dart';

class LocationShift {
  const LocationShift({
    required this.id,
    required this.teamId,
    required this.startedAt,
    required this.consentedAt,
    this.endedAt,
  });

  final int id;
  final int teamId;
  final DateTime startedAt;
  final DateTime consentedAt;
  final DateTime? endedAt;

  factory LocationShift.fromJson(Map<String, dynamic> json) => LocationShift(
    id: json['id'] as int,
    teamId: json['team_id'] as int,
    startedAt: DateTime.parse(json['started_at'] as String),
    consentedAt: DateTime.parse(json['consented_at'] as String),
    endedAt: json['ended_at'] == null
        ? null
        : DateTime.parse(json['ended_at'] as String),
  );
}

class TeamLocationPoint {
  const TeamLocationPoint({
    required this.id,
    required this.teamId,
    required this.userId,
    required this.displayName,
    required this.latitude,
    required this.longitude,
    required this.accuracyMeters,
    required this.capturedAt,
    required this.expiresAt,
  });

  final int id;
  final int teamId;
  final int userId;
  final String displayName;
  final double latitude;
  final double longitude;
  final double accuracyMeters;
  final DateTime capturedAt;
  final DateTime expiresAt;

  factory TeamLocationPoint.fromJson(Map<String, dynamic> json) =>
      TeamLocationPoint(
        id: json['id'] as int,
        teamId: json['team_id'] as int,
        userId: json['user_id'] as int,
        displayName: json['display_name'] as String,
        latitude: (json['latitude'] as num).toDouble(),
        longitude: (json['longitude'] as num).toDouble(),
        accuracyMeters: (json['accuracy_m'] as num).toDouble(),
        capturedAt: DateTime.parse(json['captured_at'] as String),
        expiresAt: DateTime.parse(json['expires_at'] as String),
      );
}

abstract interface class LocationRepository {
  Future<LocationShift?> getActiveShift();
  Future<LocationShift> startShift(int teamId);
  Future<TeamLocationPoint> submitPoint({
    required int shiftId,
    required double latitude,
    required double longitude,
    required double accuracyMeters,
    required DateTime capturedAt,
  });
  Future<LocationShift> endShift(int shiftId);
  Future<List<TeamLocationPoint>> listTeamLocations(int teamId);
}

class DioLocationRepository implements LocationRepository {
  DioLocationRepository(this._dio);
  final Dio _dio;

  @override
  Future<LocationShift?> getActiveShift() async {
    final response = await _dio.get<Map<String, dynamic>?>(
      'locations/shifts/active',
    );
    return response.data == null
        ? null
        : LocationShift.fromJson(response.data!);
  }

  @override
  Future<LocationShift> startShift(int teamId) async {
    final response = await _dio.post<Map<String, dynamic>>(
      'locations/shifts',
      data: {'team_id': teamId, 'consent': true},
    );
    return LocationShift.fromJson(response.data!);
  }

  @override
  Future<TeamLocationPoint> submitPoint({
    required int shiftId,
    required double latitude,
    required double longitude,
    required double accuracyMeters,
    required DateTime capturedAt,
  }) async {
    final response = await _dio.post<Map<String, dynamic>>(
      'locations/shifts/$shiftId/points',
      data: {
        'client_point_id': _uuidV4(),
        'latitude': latitude,
        'longitude': longitude,
        'accuracy_m': accuracyMeters,
        'captured_at': capturedAt.toUtc().toIso8601String(),
      },
    );
    return TeamLocationPoint.fromJson(response.data!);
  }

  @override
  Future<LocationShift> endShift(int shiftId) async {
    final response = await _dio.post<Map<String, dynamic>>(
      'locations/shifts/$shiftId/end',
    );
    return LocationShift.fromJson(response.data!);
  }

  @override
  Future<List<TeamLocationPoint>> listTeamLocations(int teamId) async {
    final response = await _dio.get<List<dynamic>>('teams/$teamId/locations');
    return (response.data ?? const [])
        .map((row) => TeamLocationPoint.fromJson(row as Map<String, dynamic>))
        .toList();
  }
}

String _uuidV4() {
  final random = Random.secure();
  final bytes = List<int>.generate(16, (_) => random.nextInt(256));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  final hex = bytes
      .map((byte) => byte.toRadixString(16).padLeft(2, '0'))
      .join();
  return '${hex.substring(0, 8)}-${hex.substring(8, 12)}-${hex.substring(12, 16)}-${hex.substring(16, 20)}-${hex.substring(20)}';
}

final locationRepositoryProvider = Provider<LocationRepository>((ref) {
  return DioLocationRepository(ref.watch(authenticatedDioProvider).dio);
});
