import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../auth/data/auth_repository.dart';

class UserRow {
  const UserRow({
    required this.id,
    required this.login,
    required this.displayName,
    required this.role,
    required this.status,
  });

  final int id;
  final String login;
  final String displayName;
  final String role;
  final String status;

  factory UserRow.fromJson(Map<String, dynamic> json) => UserRow(
    id: json['id'] as int,
    login: json['login'] as String,
    displayName: json['display_name'] as String,
    role: json['role'] as String,
    status: json['status'] as String,
  );
}

class TeamMemberRow {
  const TeamMemberRow({
    required this.userId,
    required this.login,
    required this.displayName,
    required this.status,
    required this.teamRole,
  });

  final int userId;
  final String login;
  final String displayName;
  final String status;
  final String teamRole;

  factory TeamMemberRow.fromJson(Map<String, dynamic> json) => TeamMemberRow(
    userId: json['user_id'] as int,
    login: json['login'] as String,
    displayName: json['display_name'] as String,
    status: json['status'] as String,
    teamRole: json['team_role'] as String,
  );
}

class UserCandidateRow {
  const UserCandidateRow({
    required this.id,
    required this.login,
    required this.displayName,
  });
  final int id;
  final String login;
  final String displayName;

  factory UserCandidateRow.fromJson(Map<String, dynamic> json) =>
      UserCandidateRow(
        id: json['id'] as int,
        login: json['login'] as String,
        displayName: json['display_name'] as String,
      );
}

class TeamRow {
  const TeamRow({required this.id, required this.name, required this.status});
  final int id;
  final String name;
  final String status;

  factory TeamRow.fromJson(Map<String, dynamic> json) => TeamRow(
    id: json['id'] as int,
    name: json['name'] as String,
    status: json['status'] as String,
  );
}

class ZoneRow {
  const ZoneRow({required this.id, required this.name, required this.status});
  final int id;
  final String name;
  final String status;

  factory ZoneRow.fromJson(Map<String, dynamic> json) => ZoneRow(
    id: json['id'] as int,
    name: json['name'] as String,
    status: json['status'] as String,
  );
}

class ChannelRow {
  const ChannelRow({
    required this.id,
    required this.zoneId,
    required this.teamId,
    required this.name,
    required this.channelCode,
    required this.status,
  });

  final int id;
  final int zoneId;
  final int? teamId;
  final String name;
  final String channelCode;
  final String status;

  factory ChannelRow.fromJson(Map<String, dynamic> json) => ChannelRow(
    id: json['id'] as int,
    zoneId: json['zone_id'] as int,
    teamId: json['team_id'] as int?,
    name: json['name'] as String,
    channelCode: json['channel_code'] as String,
    status: json['status'] as String,
  );
}

abstract interface class AdminRepository {
  Future<List<UserRow>> listUsers();
  Future<UserRow> createUser({
    required String login,
    required String displayName,
    required String password,
    required String role,
  });
  Future<UserRow> updateUser(int id, Map<String, Object?> changes);

  Future<List<TeamRow>> listTeams();
  Future<List<TeamMemberRow>> listTeamMembers(int teamId);
  Future<List<UserCandidateRow>> searchEligibleUsers(int teamId, String query);
  Future<void> addTeamMember(int teamId, int userId, String teamRole);
  Future<void> removeTeamMember(int teamId, int userId);
  Future<TeamRow> createTeam(String name);
  Future<TeamRow> updateTeam(int id, Map<String, Object?> changes);

  Future<List<ZoneRow>> listZones();
  Future<ZoneRow> createZone(String name);
  Future<ZoneRow> updateZone(int id, Map<String, Object?> changes);

  Future<List<ChannelRow>> listChannels();
  Future<ChannelRow> createChannel({
    required int zoneId,
    required int? teamId,
    required String name,
    required String channelCode,
  });
  Future<ChannelRow> updateChannel(int id, Map<String, Object?> changes);
}

class DioAdminRepository implements AdminRepository {
  DioAdminRepository(this._dio);
  final Dio _dio;

  Future<List<T>> _list<T>(
    String path,
    T Function(Map<String, dynamic>) parse,
  ) async {
    final response = await _dio.get<List<dynamic>>(path);
    return (response.data ?? const [])
        .map((row) => parse(row as Map<String, dynamic>))
        .toList();
  }

  @override
  Future<List<UserRow>> listUsers() => _list('users', UserRow.fromJson);

  @override
  Future<UserRow> createUser({
    required String login,
    required String displayName,
    required String password,
    required String role,
  }) async {
    final response = await _dio.post<Map<String, dynamic>>(
      'users',
      data: {
        'login': login,
        'display_name': displayName,
        'password': password,
        'role': role,
      },
    );
    return UserRow.fromJson(response.data!);
  }

  @override
  Future<UserRow> updateUser(int id, Map<String, Object?> changes) async {
    final response = await _dio.patch<Map<String, dynamic>>(
      'users/$id',
      data: changes,
    );
    return UserRow.fromJson(response.data!);
  }

  @override
  Future<List<TeamRow>> listTeams() => _list('teams', TeamRow.fromJson);

  @override
  Future<List<TeamMemberRow>> listTeamMembers(int teamId) =>
      _list('teams/$teamId/members', TeamMemberRow.fromJson);

  @override
  Future<List<UserCandidateRow>> searchEligibleUsers(
    int teamId,
    String query,
  ) async {
    final response = await _dio.get<List<dynamic>>(
      'teams/$teamId/eligible-users',
      queryParameters: {'q': query},
    );
    return (response.data ?? const [])
        .map((row) => UserCandidateRow.fromJson(row as Map<String, dynamic>))
        .toList();
  }

  @override
  Future<void> addTeamMember(int teamId, int userId, String teamRole) async {
    await _dio.post<void>(
      'teams/$teamId/members',
      queryParameters: {'target_user_id': userId, 'team_role': teamRole},
    );
  }

  @override
  Future<void> removeTeamMember(int teamId, int userId) async {
    await _dio.delete<void>('teams/$teamId/members/$userId');
  }

  @override
  Future<TeamRow> createTeam(String name) async {
    final response = await _dio.post<Map<String, dynamic>>(
      'teams',
      data: {'name': name},
    );
    return TeamRow.fromJson(response.data!);
  }

  @override
  Future<TeamRow> updateTeam(int id, Map<String, Object?> changes) async {
    final response = await _dio.patch<Map<String, dynamic>>(
      'teams/$id',
      data: changes,
    );
    return TeamRow.fromJson(response.data!);
  }

  @override
  Future<List<ZoneRow>> listZones() => _list('zones', ZoneRow.fromJson);

  @override
  Future<ZoneRow> createZone(String name) async {
    final response = await _dio.post<Map<String, dynamic>>(
      'zones',
      data: {'name': name},
    );
    return ZoneRow.fromJson(response.data!);
  }

  @override
  Future<ZoneRow> updateZone(int id, Map<String, Object?> changes) async {
    final response = await _dio.patch<Map<String, dynamic>>(
      'zones/$id',
      data: changes,
    );
    return ZoneRow.fromJson(response.data!);
  }

  @override
  Future<List<ChannelRow>> listChannels() =>
      _list('channels', ChannelRow.fromJson);

  @override
  Future<ChannelRow> createChannel({
    required int zoneId,
    required int? teamId,
    required String name,
    required String channelCode,
  }) async {
    final response = await _dio.post<Map<String, dynamic>>(
      'channels',
      data: {
        'zone_id': zoneId,
        'team_id': teamId,
        'name': name,
        'channel_code': channelCode,
      },
    );
    return ChannelRow.fromJson(response.data!);
  }

  @override
  Future<ChannelRow> updateChannel(int id, Map<String, Object?> changes) async {
    final response = await _dio.patch<Map<String, dynamic>>(
      'channels/$id',
      data: changes,
    );
    return ChannelRow.fromJson(response.data!);
  }
}

final adminRepositoryProvider = Provider<AdminRepository>((ref) {
  return DioAdminRepository(ref.watch(authenticatedDioProvider).dio);
});

final usersProvider = FutureProvider<List<UserRow>>((ref) {
  return ref.watch(adminRepositoryProvider).listUsers();
});

final teamsProvider = FutureProvider<List<TeamRow>>((ref) {
  return ref.watch(adminRepositoryProvider).listTeams();
});

final teamMembersProvider = FutureProvider.family<List<TeamMemberRow>, int>((
  ref,
  teamId,
) {
  return ref.watch(adminRepositoryProvider).listTeamMembers(teamId);
});

final zonesProvider = FutureProvider<List<ZoneRow>>((ref) {
  return ref.watch(adminRepositoryProvider).listZones();
});

final channelsProvider = FutureProvider<List<ChannelRow>>((ref) {
  return ref.watch(adminRepositoryProvider).listChannels();
});
