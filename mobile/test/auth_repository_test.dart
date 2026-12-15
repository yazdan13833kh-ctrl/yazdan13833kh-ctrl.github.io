import 'dart:convert';
import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:team_rasad/core/network/authenticated_dio.dart';
import 'package:team_rasad/core/storage/token_store.dart';
import 'package:team_rasad/features/auth/data/auth_repository.dart';

class MemoryTokenStore implements TokenStore {
  String? accessToken;
  String? refreshToken;

  @override
  Future<void> clear() async {
    accessToken = null;
    refreshToken = null;
  }

  @override
  Future<String?> readAccessToken() async => accessToken;

  @override
  Future<String?> readRefreshToken() async => refreshToken;

  @override
  Future<void> saveTokens({
    required String accessToken,
    required String refreshToken,
  }) async {
    this.accessToken = accessToken;
    this.refreshToken = refreshToken;
  }
}

class ScriptedAdapter implements HttpClientAdapter {
  ScriptedAdapter(this.respond);
  final ResponseBody Function(RequestOptions options) respond;
  final List<RequestOptions> requests = [];

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    requests.add(options);
    return respond(options);
  }

  @override
  void close({bool force = false}) {}
}

ResponseBody jsonResponse(Map<String, Object?> body, {int statusCode = 200}) {
  return ResponseBody.fromString(
    jsonEncode(body),
    statusCode,
    headers: {
      Headers.contentTypeHeader: [Headers.jsonContentType],
    },
  );
}

void main() {
  test('repository exchanges credentials, verifies profile, and stores tokens securely', () async {
    final store = MemoryTokenStore();
    final adapter = ScriptedAdapter((request) {
      if (request.uri.path.endsWith('/auth/login')) {
        expect(request.data['organization_code'], 'alpha');
        expect(request.data['login'], 'field');
        return jsonResponse({
          'access_token': 'access-1',
          'refresh_token': 'refresh-1',
        });
      }
      if (request.uri.path.endsWith('/me')) {
        expect(request.headers['Authorization'], 'Bearer access-1');
        return jsonResponse({
          'id': 7,
          'tenant_id': 3,
          'display_name': 'اپراتور آزمایشی',
          'role': 'operator',
          'status': 'active',
          'login': 'field',
        });
      }
      throw StateError('Unexpected request: ${request.uri}');
    });
    final dio = Dio(BaseOptions(baseUrl: 'https://unit.test/api/v1/'))
      ..httpClientAdapter = adapter;
    final repository = DioAuthRepository(dio: dio, tokenStore: store);

    final user = await repository.login(
      organizationCode: ' Alpha ',
      login: ' Field ',
      password: 'secure-password',
    );

    expect(user.displayName, 'اپراتور آزمایشی');
    expect(user.tenantId, 3);
    expect(store.accessToken, 'access-1');
    expect(store.refreshToken, 'refresh-1');
    expect(adapter.requests, hasLength(2));
  });

  test(
    'session restoration rotates refresh token before reading profile',
    () async {
      final store = MemoryTokenStore()
        ..accessToken = 'old-access'
        ..refreshToken = 'old-refresh';
      final adapter = ScriptedAdapter((request) {
        if (request.uri.path.endsWith('/auth/refresh')) {
          expect(request.data['refresh_token'], 'old-refresh');
          return jsonResponse({
            'access_token': 'new-access',
            'refresh_token': 'new-refresh',
          });
        }
        if (request.uri.path.endsWith('/me')) {
          expect(request.headers['Authorization'], 'Bearer new-access');
          return jsonResponse({
            'id': 7,
            'tenant_id': 3,
            'display_name': 'اپراتور آزمایشی',
            'role': 'operator',
            'status': 'active',
            'login': 'field',
          });
        }
        throw StateError('Unexpected request: ${request.uri}');
      });
      final dio = Dio(BaseOptions(baseUrl: 'https://unit.test/api/v1/'))
        ..httpClientAdapter = adapter;
      final repository = DioAuthRepository(dio: dio, tokenStore: store);

      final user = await repository.restoreSession();

      expect(user?.id, 7);
      expect(store.accessToken, 'new-access');
      expect(store.refreshToken, 'new-refresh');
      expect(adapter.requests.map((request) => request.uri.path), [
        '/api/v1/auth/refresh',
        '/api/v1/me',
      ]);
    },
  );

  test('authenticated Dio rotates once after 401 and retries with the new access token', () async {
    final store = MemoryTokenStore()
      ..accessToken = 'expired-access'
      ..refreshToken = 'current-refresh';
    final apiAdapter = ScriptedAdapter((request) {
      final auth = request.headers['Authorization'];
      if (auth == 'Bearer expired-access') {
        return jsonResponse({'detail': 'expired'}, statusCode: 401);
      }
      if (auth == 'Bearer renewed-access') {
        return jsonResponse({'result': 'ok'});
      }
      throw StateError('Unexpected Authorization header: $auth');
    });
    final refreshAdapter = ScriptedAdapter((request) {
      expect(request.uri.path, '/api/v1/auth/refresh');
      expect(request.data['refresh_token'], 'current-refresh');
      return jsonResponse({
        'access_token': 'renewed-access',
        'refresh_token': 'rotated-refresh',
      });
    });
    final apiDio = Dio(BaseOptions(baseUrl: 'https://unit.test/api/v1/'))
      ..httpClientAdapter = apiAdapter;
    final refreshDio = Dio(BaseOptions(baseUrl: 'https://unit.test/api/v1/'))
      ..httpClientAdapter = refreshAdapter;
    final client = AuthenticatedDio(
      dio: apiDio,
      refreshDio: refreshDio,
      tokenStore: store,
    );

    final response = await client.dio.get<Map<String, dynamic>>(
      'protected/resource',
    );

    expect(response.data?['result'], 'ok');
    expect(apiAdapter.requests, hasLength(2));
    expect(refreshAdapter.requests, hasLength(1));
    expect(store.accessToken, 'renewed-access');
    expect(store.refreshToken, 'rotated-refresh');
    client.close();
  });
}
