import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';

/// Starts the Android microphone foreground service while a voice call is live.
/// iOS background audio is configured through Runner's UIBackgroundModes.
class CallForegroundService {
  CallForegroundService._();

  static const _channel = MethodChannel('com.teamrasad/call_service');

  static Future<bool> requestNotificationPermission() async {
    if (defaultTargetPlatform != TargetPlatform.android) return true;
    return await _channel.invokeMethod<bool>('requestNotificationPermission') ??
        false;
  }

  static Future<void> start() async {
    if (defaultTargetPlatform != TargetPlatform.android) return;
    await _channel.invokeMethod<void>('start');
  }

  static Future<void> stop() async {
    if (defaultTargetPlatform != TargetPlatform.android) return;
    await _channel.invokeMethod<void>('stop');
  }
}
