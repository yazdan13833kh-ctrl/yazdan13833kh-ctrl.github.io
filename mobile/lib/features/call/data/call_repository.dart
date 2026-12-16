import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../auth/data/auth_repository.dart';

class CallParticipant {
  const CallParticipant({
    required this.userId,
    required this.displayName,
    required this.state,
  });

  final int userId;
  final String displayName;
  final String state;

  factory CallParticipant.fromJson(Map<String, dynamic> json) =>
      CallParticipant(
        userId: json['user_id'] as int,
        displayName: json['display_name'] as String,
        state: json['state'] as String,
      );
}

class CallSession {
  const CallSession({
    required this.id,
    required this.teamId,
    required this.kind,
    required this.mode,
    required this.status,
    required this.createdByUserId,
    required this.participants,
    this.floorHolderUserId,
  });

  final int id;
  final int teamId;
  final String kind;
  final String mode;
  final String status;
  final int createdByUserId;
  final List<CallParticipant> participants;
  final int? floorHolderUserId;

  factory CallSession.fromJson(Map<String, dynamic> json) => CallSession(
    id: json['id'] as int,
    teamId: json['team_id'] as int,
    kind: json['kind'] as String,
    mode: json['mode'] as String,
    status: json['status'] as String,
    createdByUserId: json['created_by_user_id'] as int,
    participants: (json['participants'] as List<dynamic>)
        .map((row) => CallParticipant.fromJson(row as Map<String, dynamic>))
        .toList(),
    floorHolderUserId: json['floor_holder_user_id'] as int?,
  );
}

class CallJoinToken {
  const CallJoinToken({
    required this.callId,
    required this.serverUrl,
    required this.participantToken,
    required this.mode,
    required this.canPublish,
  });

  final int callId;
  final String serverUrl;
  final String participantToken;
  final String mode;
  final bool canPublish;

  factory CallJoinToken.fromJson(Map<String, dynamic> json) => CallJoinToken(
    callId: json['call_id'] as int,
    serverUrl: json['server_url'] as String,
    participantToken: json['participant_token'] as String,
    mode: json['mode'] as String,
    canPublish: json['can_publish'] as bool,
  );
}

abstract interface class CallRepository {
  Future<CallSession> create({
    required int teamId,
    required List<int> participantIds,
    required String mode,
  });
  Future<List<CallSession>> invitations();
  Future<CallSession> getCall(int callId);
  Future<CallJoinToken> join(int callId);
  Future<CallSession> leave(int callId);
  Future<void> requestFloor(int callId);
  Future<void> releaseFloor(int callId);
}

class DioCallRepository implements CallRepository {
  DioCallRepository(this._dio);
  final Dio _dio;

  @override
  Future<CallSession> create({
    required int teamId,
    required List<int> participantIds,
    required String mode,
  }) async {
    final response = await _dio.post<Map<String, dynamic>>(
      'calls',
      data: {
        'team_id': teamId,
        'participant_user_ids': participantIds,
        'mode': mode,
      },
    );
    return CallSession.fromJson(response.data!);
  }

  @override
  Future<List<CallSession>> invitations() async {
    final response = await _dio.get<List<dynamic>>('calls/invitations');
    return (response.data ?? const [])
        .map((row) => CallSession.fromJson(row as Map<String, dynamic>))
        .toList();
  }

  @override
  Future<CallSession> getCall(int callId) async {
    final response = await _dio.get<Map<String, dynamic>>('calls/$callId');
    return CallSession.fromJson(response.data!);
  }

  @override
  Future<CallJoinToken> join(int callId) async {
    final response = await _dio.post<Map<String, dynamic>>(
      'calls/$callId/join-token',
    );
    return CallJoinToken.fromJson(response.data!);
  }

  @override
  Future<CallSession> leave(int callId) async {
    final response = await _dio.post<Map<String, dynamic>>(
      'calls/$callId/leave',
    );
    return CallSession.fromJson(response.data!);
  }

  @override
  Future<void> requestFloor(int callId) async {
    await _dio.post<void>('calls/$callId/floor/request');
  }

  @override
  Future<void> releaseFloor(int callId) async {
    await _dio.post<void>('calls/$callId/floor/release');
  }
}

final callRepositoryProvider = Provider<CallRepository>((ref) {
  return DioCallRepository(ref.watch(authenticatedDioProvider).dio);
});
