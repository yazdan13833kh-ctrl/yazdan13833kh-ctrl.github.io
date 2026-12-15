import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_config.dart';
import '../../../core/network/authenticated_dio.dart';
import '../../../core/storage/token_store.dart';

class AuthUser {
  const AuthUser({
    required this.id,
    required this.displayName,
    required this.role,
    required this.tenantId,
  });

  final int id;
  final String displayName;
  final String role;
  final int tenantId;

  factory AuthUser.fromJson(Map<String, dynamic> json) => AuthUser(
    id: json['id'] as int,
    displayName: json['display_name'] as String,
    role: json['role'] as String,
    tenantId: json['tenant_id'] as int,
  );
}

class AuthFailure implements Exception {
  const AuthFailure(this.message);
  final String message;

  @override
  String toString() => message;
}

abstract interface class AuthRepository {
  Future<AuthUser> login({
    required String organizationCode,
    required String login,
    required String password,
  });

  Future<AuthUser?> restoreSession();
  Future<void> logout();
}

class DioAuthRepository implements AuthRepository {
  DioAuthRepository({required this.dio, required this.tokenStore});

  final Dio dio;
  final TokenStore tokenStore;

  @override
  Future<AuthUser> login({
    required String organizationCode,
    required String login,
    required String password,
  }) async {
    try {
      final response = await dio.post<Map<String, dynamic>>(
        'auth/login',
        data: {
          'organization_code': organizationCode.trim().toLowerCase(),
          'login': login.trim().toLowerCase(),
          'password': password,
        },
      );
      final tokens = response.data!;
      final user = await _fetchCurrentUser(tokens['access_token'] as String);
      await tokenStore.saveTokens(
        accessToken: tokens['access_token'] as String,
        refreshToken: tokens['refresh_token'] as String,
      );
      return user;
    } on DioException catch (error) {
      await tokenStore.clear();
      throw _mapError(error);
    } on AuthFailure {
      rethrow;
    } catch (_) {
      await tokenStore.clear();
      throw const AuthFailure('پاسخ سرور قابل‌خواندن نیست. دوباره تلاش کنید.');
    }
  }

  @override
  Future<AuthUser?> restoreSession() async {
    final refreshToken = await tokenStore.readRefreshToken();
    if (refreshToken == null || refreshToken.isEmpty) return null;
    try {
      final response = await dio.post<Map<String, dynamic>>(
        'auth/refresh',
        data: {'refresh_token': refreshToken},
      );
      final tokens = response.data!;
      final accessToken = tokens['access_token'] as String;
      final nextRefreshToken = tokens['refresh_token'] as String;
      final user = await _fetchCurrentUser(accessToken);
      await tokenStore.saveTokens(
        accessToken: accessToken,
        refreshToken: nextRefreshToken,
      );
      return user;
    } catch (_) {
      await tokenStore.clear();
      return null;
    }
  }

  @override
  Future<void> logout() async {
    final accessToken = await tokenStore.readAccessToken();
    final refreshToken = await tokenStore.readRefreshToken();
    try {
      if (accessToken != null && refreshToken != null) {
        await dio.post<void>(
          'auth/logout',
          data: {'refresh_token': refreshToken},
          options: Options(headers: {'Authorization': 'Bearer $accessToken'}),
        );
      }
    } on DioException {
      // Clear local credentials even when the device is offline. Server-side refresh
      // expiry/reuse detection remains the recovery path if the request did not arrive.
    } finally {
      await tokenStore.clear();
    }
  }

  Future<AuthUser> _fetchCurrentUser(String accessToken) async {
    final response = await dio.get<Map<String, dynamic>>(
      'me',
      options: Options(headers: {'Authorization': 'Bearer $accessToken'}),
    );
    return AuthUser.fromJson(response.data!);
  }

  AuthFailure _mapError(DioException error) {
    if (error.response?.statusCode == 401) {
      return const AuthFailure('کد سازمان، نام کاربری یا رمز عبور نادرست است.');
    }
    if (error.type == DioExceptionType.connectionTimeout ||
        error.type == DioExceptionType.receiveTimeout ||
        error.type == DioExceptionType.connectionError) {
      return const AuthFailure(
        'ارتباط با سرور برقرار نشد. اتصال شبکه را بررسی کنید.',
      );
    }
    return const AuthFailure('ورود انجام نشد. کمی بعد دوباره تلاش کنید.');
  }
}

final tokenStoreProvider = Provider<TokenStore>((ref) => SecureTokenStore());

final authenticatedDioProvider = Provider<AuthenticatedDio>((ref) {
  final client = AuthenticatedDio(
    dio: ApiConfig.createDio(),
    refreshDio: ApiConfig.createDio(),
    tokenStore: ref.read(tokenStoreProvider),
  );
  ref.onDispose(client.close);
  return client;
});

final authRepositoryProvider = Provider<AuthRepository>((ref) {
  return DioAuthRepository(
    dio: ref.watch(authenticatedDioProvider).dio,
    tokenStore: ref.read(tokenStoreProvider),
  );
});
