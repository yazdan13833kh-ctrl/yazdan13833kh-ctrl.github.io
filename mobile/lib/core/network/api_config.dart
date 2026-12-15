import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';

abstract final class ApiConfig {
  static const baseUrl = String.fromEnvironment('API_BASE_URL');

  static Dio createDio() {
    final configured = baseUrl.trim();
    if (configured.isEmpty) {
      throw StateError(
        'API_BASE_URL is not configured. Use --dart-define=API_BASE_URL=... for the target device.',
      );
    }
    final uri = Uri.tryParse(configured);
    if (uri == null || !uri.hasScheme || uri.host.isEmpty) {
      throw StateError('API_BASE_URL must be a valid absolute URL.');
    }
    if (!kDebugMode && uri.scheme != 'https') {
      throw StateError('Production API_BASE_URL must use HTTPS.');
    }
    return Dio(
      BaseOptions(
        baseUrl: configured.endsWith('/') ? configured : '$configured/',
        connectTimeout: const Duration(seconds: 8),
        receiveTimeout: const Duration(seconds: 12),
        sendTimeout: const Duration(seconds: 12),
        headers: const {'Accept': 'application/json'},
      ),
    );
  }
}
