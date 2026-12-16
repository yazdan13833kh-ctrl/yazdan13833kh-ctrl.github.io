import 'dart:async';
import 'dart:math';

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:livekit_client/livekit_client.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/network/retry_policy.dart';
import '../../../core/theme/tactical_theme.dart';
import '../data/call_foreground_service.dart';
import '../data/call_repository.dart';

class LiveCallScreen extends ConsumerStatefulWidget {
  const LiveCallScreen({
    required this.call,
    required this.token,
    required this.repository,
    required this.currentUserId,
    super.key,
  });

  final CallSession call;
  final CallJoinToken token;
  final CallRepository repository;
  final int currentUserId;

  @override
  ConsumerState<LiveCallScreen> createState() => _LiveCallScreenState();
}

class _LiveCallScreenState extends ConsumerState<LiveCallScreen>
    with WidgetsBindingObserver {
  late final Room _room;
  late final EventsListener<RoomEvent> _listener;
  Timer? _floorTimer;
  Timer? _callStateTimer;
  int? _floorHolderUserId;
  bool _connecting = true;
  bool _connected = false;
  bool _reconnecting = false;
  bool _backgroundServiceWarning = false;
  bool _muted = false;
  bool _floorGranted = false;
  bool _requestingFloor = false;
  bool _ending = false;
  bool _pttHeld = false;
  int _gestureVersion = 0;
  int _remoteCount = 0;
  String? _error;

  bool get _isPtt => widget.call.mode == 'ptt';

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _room = Room();
    _listener = _room.createListener();
    _floorHolderUserId = widget.call.floorHolderUserId;
    _listener
      ..on<ParticipantConnectedEvent>((_) => _updateRemoteCount())
      ..on<ParticipantDisconnectedEvent>((_) => _updateRemoteCount())
      ..on<RoomReconnectingEvent>((_) => _onRoomReconnecting())
      ..on<RoomResumingEvent>((_) => _onRoomReconnecting())
      ..on<RoomReconnectedEvent>((_) => _onRoomReconnected())
      ..on<RoomDisconnectedEvent>((_) {
        if (mounted && !_ending) {
          setState(() {
            _connected = false;
            _reconnecting = false;
            _muted = true;
          });
        }
      });
    unawaited(_connect());
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _floorTimer?.cancel();
    _callStateTimer?.cancel();
    unawaited(_listener.dispose());
    unawaited(_room.dispose());
    unawaited(CallForegroundService.stop());
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      if (_isPtt && _connected) _startCallStateTimer();
      return;
    }
    if (state == AppLifecycleState.paused ||
        state == AppLifecycleState.inactive ||
        state == AppLifecycleState.detached) {
      _callStateTimer?.cancel();
      _callStateTimer = null;
      if (_isPtt) {
        unawaited(_releasePtt());
      }
    }
  }

  Future<void> _connect() async {
    Object? lastError;
    var connected = false;
    try {
      if (!_isPtt) {
        var notificationsAllowed = false;
        try {
          notificationsAllowed =
              await CallForegroundService.requestNotificationPermission();
        } catch (_) {
          // The call can still be used in the foreground if notification access fails.
        }
        if (mounted && !notificationsAllowed) {
          setState(() => _backgroundServiceWarning = true);
        }
      }

      for (var attempt = 1; attempt <= 4; attempt++) {
        if (!mounted || _ending) return;
        try {
          await _room.connect(
            widget.token.serverUrl,
            widget.token.participantToken,
            connectOptions: const ConnectOptions(autoSubscribe: true),
          );
          connected = true;
          break;
        } catch (error) {
          lastError = error;
          try {
            await _room.disconnect();
          } catch (_) {}
          if (attempt < 4) {
            final jitter = 0.8 + Random().nextDouble() * 0.4;
            await Future<void>.delayed(
              exponentialRetryDelay(attempt, jitterFactor: jitter),
            );
          }
        }
      }
      if (!connected) {
        throw lastError ?? StateError('Could not connect to the media server.');
      }
      if (!mounted) return;
      setState(() {
        _connected = true;
        _reconnecting = false;
        _connecting = false;
        _remoteCount = _room.remoteParticipants.length;
      });
      if (_isPtt) {
        _startCallStateTimer();
      } else {
        await _room.localParticipant?.setMicrophoneEnabled(true);
        try {
          await CallForegroundService.start();
        } catch (_) {
          if (mounted) setState(() => _backgroundServiceWarning = true);
        }
      }
    } catch (error) {
      try {
        await _room.disconnect();
      } catch (_) {}
      await CallForegroundService.stop();
      if (!mounted) return;
      setState(() {
        _connecting = false;
        _connected = false;
        _reconnecting = false;
        _error = _friendlyError(error);
      });
    }
  }

  void _onRoomReconnecting() {
    if (!mounted || _ending) return;
    setState(() {
      _reconnecting = true;
      _connected = false;
    });
    if (_isPtt) unawaited(_releasePtt());
  }

  void _onRoomReconnected() {
    if (!mounted || _ending) return;
    setState(() {
      _reconnecting = false;
      _connected = true;
      _remoteCount = _room.remoteParticipants.length;
      _error = null;
    });
  }

  void _updateRemoteCount() {
    if (mounted) setState(() => _remoteCount = _room.remoteParticipants.length);
  }

  void _startCallStateTimer() {
    _callStateTimer?.cancel();
    _callStateTimer = Timer.periodic(const Duration(seconds: 3), (_) {
      unawaited(_refreshCallState());
    });
  }

  Future<void> _refreshCallState() async {
    if (!mounted || _ending) return;
    try {
      final call = await widget.repository.getCall(widget.call.id);
      if (mounted) setState(() => _floorHolderUserId = call.floorHolderUserId);
    } catch (_) {
      // Floor state is advisory; the server still authoritatively grants audio.
    }
  }

  Future<void> _toggleMute() async {
    if (!_connected || _ending || _isPtt) return;
    final nextMuted = !_muted;
    try {
      await _room.localParticipant?.setMicrophoneEnabled(!nextMuted);
      if (mounted) setState(() => _muted = nextMuted);
    } catch (error) {
      _showMessage(_friendlyError(error));
    }
  }

  Future<void> _pressPtt() async {
    if (!_isPtt ||
        !_connected ||
        _reconnecting ||
        _ending ||
        _pttHeld ||
        _requestingFloor) {
      return;
    }
    final version = ++_gestureVersion;
    setState(() {
      _pttHeld = true;
      _requestingFloor = true;
    });
    try {
      await widget.repository.requestFloor(widget.call.id);
      if (!mounted || version != _gestureVersion || !_pttHeld) {
        await widget.repository.releaseFloor(widget.call.id);
        return;
      }
      _floorGranted = true;
      _floorHolderUserId = widget.currentUserId;
      await _room.localParticipant?.setMicrophoneEnabled(true);
      if (!mounted || version != _gestureVersion || !_pttHeld) {
        await _releasePtt();
        return;
      }
      setState(() => _requestingFloor = false);
      _floorTimer?.cancel();
      _floorTimer = Timer.periodic(const Duration(seconds: 4), (_) async {
        try {
          await widget.repository.requestFloor(widget.call.id);
        } catch (error) {
          _showMessage(_friendlyError(error));
          await _releasePtt();
        }
      });
    } catch (error) {
      _showMessage(_friendlyError(error));
      await _releasePtt();
    }
  }

  Future<void> _releasePtt() async {
    if (!_isPtt) return;
    _gestureVersion++;
    _floorTimer?.cancel();
    _floorTimer = null;
    final hadFloor = _floorGranted;
    _floorGranted = false;
    if (hadFloor) _floorHolderUserId = null;
    try {
      await _room.localParticipant?.setMicrophoneEnabled(false);
    } catch (_) {
      // Continue with server-side floor revocation even if local audio failed.
    }
    if (hadFloor) {
      try {
        await widget.repository.releaseFloor(widget.call.id);
      } catch (error) {
        _showMessage(_friendlyError(error));
      }
    }
    if (mounted) {
      setState(() {
        _pttHeld = false;
        _requestingFloor = false;
      });
    }
  }

  Future<void> _hangUp() async {
    if (_ending) return;
    setState(() => _ending = true);
    _floorTimer?.cancel();
    if (_isPtt) {
      await _releasePtt();
    } else {
      try {
        await _room.localParticipant?.setMicrophoneEnabled(false);
      } catch (_) {}
    }
    try {
      await widget.repository.leave(widget.call.id);
    } catch (error) {
      _showMessage(_friendlyError(error));
    }
    try {
      await _room.disconnect();
    } catch (_) {}
    await CallForegroundService.stop();
    if (!mounted) return;
    Navigator.of(context).pop();
  }

  String _friendlyError(Object error) {
    if (error is DioException) {
      final data = error.response?.data;
      if (data is Map<String, dynamic> && data['detail'] != null) {
        return data['detail'].toString();
      }
      return 'ارتباط صوتی قطع شد؛ شبکه و سرویس تماس را بررسی کنید.';
    }
    return 'اتصال تماس انجام نشد؛ مجوز میکروفن و اتصال اینترنت را بررسی کنید.';
  }

  void _showMessage(String message) {
    if (!mounted) return;
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(message)));
  }

  @override
  Widget build(BuildContext context) {
    final participants = widget.call.participants;
    return PopScope<void>(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) unawaited(_hangUp());
      },
      child: Scaffold(
        appBar: AppBar(
          automaticallyImplyLeading: false,
          title: Text(_isPtt ? 'تماس با فشار برای صحبت' : 'تماس دوطرفه'),
          actions: [
            IconButton(
              tooltip: 'پایان تماس',
              onPressed: _ending ? null : _hangUp,
              icon: const Icon(
                Icons.call_end_rounded,
                color: TacticalColors.danger,
              ),
            ),
          ],
        ),
        body: SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Column(
              children: [
                const SizedBox(height: 10),
                Container(
                  width: 88,
                  height: 88,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: TacticalColors.orange.withValues(alpha: .12),
                    border: Border.all(
                      color: TacticalColors.orange.withValues(alpha: .45),
                    ),
                  ),
                  child: const Icon(
                    Icons.graphic_eq_rounded,
                    color: TacticalColors.orange,
                    size: 44,
                  ),
                ),
                const SizedBox(height: 16),
                Text(
                  _teamTitle(),
                  style: const TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  _connecting
                      ? 'در حال اتصال به سرور رسانه...'
                      : _reconnecting
                      ? 'اتصال ناپایدار است؛ تلاش برای اتصال مجدد...'
                      : _connected
                      ? 'متصل · $_remoteCount شرکت‌کنندهٔ دیگر'
                      : 'اتصال برقرار نیست',
                  style: TextStyle(
                    color: _connected
                        ? TacticalColors.success
                        : _reconnecting
                        ? TacticalColors.warning
                        : TacticalColors.secondaryText,
                    fontSize: 12,
                  ),
                ),
                if (_backgroundServiceWarning) ...[
                  const SizedBox(height: 10),
                  _messageCard(
                    'اعلان تماس فعال نشد. تماس در پیش‌زمینه ادامه دارد؛ برای پایداری پس‌زمینه، اعلان‌های برنامه را مجاز کنید.',
                  ),
                ],
                if (_isPtt) ...[
                  const SizedBox(height: 7),
                  Text(
                    _floorHolderUserId == null
                        ? 'نوبت صحبت آزاد است'
                        : 'نوبت صحبت: ${_participantName(_floorHolderUserId!)}',
                    style: const TextStyle(
                      fontSize: 11,
                      color: TacticalColors.orange,
                    ),
                  ),
                ],
                if (_muted && _connected) ...[
                  const SizedBox(height: 10),
                  const Text(
                    'میکروفن خاموش است؛ برای ارسال صدا آن را روشن کنید.',
                    style: TextStyle(
                      fontSize: 11,
                      color: TacticalColors.warning,
                    ),
                  ),
                ],
                if (_error != null) ...[
                  const SizedBox(height: 12),
                  _messageCard(_error!),
                  const SizedBox(height: 8),
                  OutlinedButton(
                    onPressed: _hangUp,
                    child: const Text('بازگشت'),
                  ),
                ],
                const SizedBox(height: 22),
                Expanded(
                  child: ListView(
                    children: [
                      for (final participant in participants)
                        Card(
                          child: ListTile(
                            leading: CircleAvatar(
                              backgroundColor: participant.state == 'joined'
                                  ? const Color(0xFF183B2B)
                                  : TacticalColors.raised,
                              child: Icon(
                                participant.state == 'joined'
                                    ? Icons.person_rounded
                                    : Icons.hourglass_empty_rounded,
                                color: participant.state == 'joined'
                                    ? TacticalColors.success
                                    : TacticalColors.secondaryText,
                              ),
                            ),
                            title: Text(participant.displayName),
                            subtitle: Text(
                              _participantState(participant.state),
                            ),
                            trailing: _isFloorHolder(participant.userId)
                                ? const Icon(
                                    Icons.mic_rounded,
                                    color: TacticalColors.orange,
                                  )
                                : null,
                          ),
                        ),
                    ],
                  ),
                ),
                if (_isPtt)
                  GestureDetector(
                    onTapDown: (_) => unawaited(_pressPtt()),
                    onTapUp: (_) => unawaited(_releasePtt()),
                    onTapCancel: () => unawaited(_releasePtt()),
                    child: AnimatedContainer(
                      duration: const Duration(milliseconds: 100),
                      width: double.infinity,
                      height: 78,
                      decoration: BoxDecoration(
                        color: _pttHeld
                            ? const Color(0xFFB74433)
                            : TacticalColors.orange,
                        borderRadius: BorderRadius.circular(17),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withValues(alpha: .25),
                            blurRadius: 12,
                            offset: const Offset(0, 5),
                          ),
                        ],
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(
                            _requestingFloor
                                ? Icons.hourglass_top_rounded
                                : Icons.mic_rounded,
                            size: 25,
                          ),
                          const SizedBox(width: 10),
                          Text(
                            !_connected
                                ? 'در انتظار اتصال'
                                : _requestingFloor
                                ? 'درخواست نوبت...'
                                : _floorGranted
                                ? 'در حال ارسال · برای پایان رها کنید'
                                : 'برای صحبت نگه‌دارید',
                            style: const TextStyle(
                              fontWeight: FontWeight.w900,
                              fontSize: 13,
                            ),
                          ),
                        ],
                      ),
                    ),
                  )
                else if (_error == null)
                  SizedBox(
                    width: double.infinity,
                    height: 58,
                    child: OutlinedButton.icon(
                      onPressed: _connected ? _toggleMute : null,
                      icon: Icon(
                        _muted ? Icons.mic_off_rounded : Icons.mic_rounded,
                      ),
                      label: Text(
                        _muted ? 'روشن‌کردن میکروفن' : 'خاموش‌کردن میکروفن',
                      ),
                    ),
                  ),
                const SizedBox(height: 11),
                const Text(
                  'تماس ضبط نمی‌شود. در حالت PTT با رفتن برنامه به پس‌زمینه نوبت آزاد می‌شود؛ تماس Duplex با مجوزهای سیستم ادامه می‌یابد.',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 10,
                    color: TacticalColors.secondaryText,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  bool _isFloorHolder(int userId) => _isPtt && _floorHolderUserId == userId;

  String _participantName(int userId) {
    for (final participant in widget.call.participants) {
      if (participant.userId == userId) return participant.displayName;
    }
    return 'عضو تیم';
  }

  String _teamTitle() => widget.call.kind == 'group'
      ? 'تماس گروهی · ${widget.call.participants.length} نفر'
      : widget.call.participants
            .firstWhere(
              (participant) =>
                  participant.userId != widget.call.createdByUserId,
              orElse: () => widget.call.participants.first,
            )
            .displayName;

  String _participantState(String state) => switch (state) {
    'joined' => 'در تماس',
    'left' => 'خارج شده',
    _ => 'در انتظار پیوستن',
  };

  Widget _messageCard(String message) => Container(
    padding: const EdgeInsets.all(12),
    decoration: BoxDecoration(
      color: TacticalColors.danger.withValues(alpha: .1),
      borderRadius: BorderRadius.circular(12),
      border: Border.all(color: TacticalColors.danger.withValues(alpha: .35)),
    ),
    child: Text(message, style: const TextStyle(fontSize: 11, height: 1.5)),
  );
}
