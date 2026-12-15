import 'package:dio/dio.dart';

import '../storage/token_store.dart';

class AuthenticatedDio {
  AuthenticatedDio({
    required this.dio,
    required this.refreshDio,
    required this.tokenStore,
  }) {
    dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: _attachAccessToken,
        onError: _refreshAfterUnauthorized,
      ),
    );
  }

  final Dio dio;
  final Dio refreshDio;
  final TokenStore tokenStore;

  void close() {
    dio.close(force: true);
    refreshDio.close(force: true);
  }

  Future<String?>? _refreshInProgress;

  static bool _isAuthEndpoint(String path) =>
      path.endsWith('auth/login') ||
      path.endsWith('auth/refresh') ||
      path.endsWith('auth/logout');

  Future<void> _attachAccessToken(
    RequestOptions options,
    RequestInterceptorHandler handler,
  ) async {
    if (!_isAuthEndpoint(options.path) &&
        options.headers['Authorization'] == null) {
      final accessToken = await tokenStore.readAccessToken();
      if (accessToken != null && accessToken.isNotEmpty) {
        options.headers['Authorization'] = 'Bearer $accessToken';
      }
    }
    handler.next(options);
  }

  Future<void> _refreshAfterUnauthorized(
    DioException error,
    ErrorInterceptorHandler handler,
  ) async {
    final options = error.requestOptions;
    if (error.response?.statusCode != 401 ||
        options.extra['authRetry'] == true ||
        _isAuthEndpoint(options.path)) {
      handler.next(error);
      return;
    }

    final accessToken = await _refreshAccessToken();
    if (accessToken == null) {
      handler.next(error);
      return;
    }

    options.extra['authRetry'] = true;
    options.headers['Authorization'] = 'Bearer $accessToken';
    try {
      final response = await dio.fetch<dynamic>(options);
      handler.resolve(response);
    } on DioException catch (retryError) {
      handler.next(retryError);
    } catch (retryError) {
      handler.next(DioException(requestOptions: options, error: retryError));
    }
  }

  Future<String?> _refreshAccessToken() {
    final active = _refreshInProgress;
    if (active != null) return active;
    final refresh = _performRefresh();
    _refreshInProgress = refresh;
    return refresh.whenComplete(() {
      if (identical(_refreshInProgress, refresh)) _refreshInProgress = null;
    });
  }

  Future<String?> _performRefresh() async {
    final refreshToken = await tokenStore.readRefreshToken();
    if (refreshToken == null || refreshToken.isEmpty) return null;
    try {
      final response = await refreshDio.post<Map<String, dynamic>>(
        'auth/refresh',
        data: {'refresh_token': refreshToken},
      );
      final data = response.data!;
      final nextAccessToken = data['access_token'] as String;
      final nextRefreshToken = data['refresh_token'] as String;
      await tokenStore.saveTokens(
        accessToken: nextAccessToken,
        refreshToken: nextRefreshToken,
      );
      return nextAccessToken;
    } catch (_) {
      await tokenStore.clear();
      return null;
    }
  }
}
