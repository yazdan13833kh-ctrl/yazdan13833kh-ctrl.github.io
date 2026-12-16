import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';
import 'package:latlong2/latlong.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/theme/tactical_theme.dart';
import '../../admin/data/admin_repository.dart';
import '../data/location_repository.dart';

class TeamLocationScreen extends ConsumerStatefulWidget {
  const TeamLocationScreen({this.currentUserId, super.key});

  final int? currentUserId;

  @override
  ConsumerState<TeamLocationScreen> createState() => _TeamLocationScreenState();
}

class _TeamLocationScreenState extends ConsumerState<TeamLocationScreen>
    with WidgetsBindingObserver {
  List<TeamRow> _teams = const [];
  List<TeamLocationPoint> _points = const [];
  int? _selectedTeamId;
  LocationShift? _activeShift;
  Timer? _refreshTimer;
  bool _loading = true;
  bool _busy = false;
  bool _consentChecked = false;
  bool _sharingOnThisScreen = false;
  String? _error;

  LocationRepository get _repository => ref.read(locationRepositoryProvider);

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    unawaited(_load());
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _refreshTimer?.cancel();
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      if (_sharingOnThisScreen) _startRefreshTimer();
      unawaited(_refreshPoints());
    } else if (state == AppLifecycleState.paused ||
        state == AppLifecycleState.inactive ||
        state == AppLifecycleState.detached) {
      _refreshTimer?.cancel();
      _refreshTimer = null;
    }
  }

  Future<void> _load() async {
    try {
      final teams = (await ref.read(adminRepositoryProvider).listTeams())
          .where((team) => team.status == 'active')
          .toList();
      final shift = await _repository.getActiveShift();
      if (!mounted) return;
      setState(() {
        _teams = teams;
        _activeShift = shift;
        _selectedTeamId =
            shift?.teamId ?? (teams.isEmpty ? null : teams.first.id);
        _loading = false;
      });
      await _refreshPoints();
    } catch (error) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _error = 'بارگیری اطلاعات موقعیت انجام نشد. اتصال شبکه را بررسی کنید.';
      });
    }
  }

  Future<bool> _ensureLocationPermission() async {
    if (!await Geolocator.isLocationServiceEnabled()) {
      _showMessage('مکان‌یابی گوشی خاموش است؛ ابتدا آن را روشن کنید.');
      return false;
    }
    var permission = await Geolocator.checkPermission();
    if (permission == LocationPermission.denied) {
      permission = await Geolocator.requestPermission();
    }
    if (permission == LocationPermission.deniedForever) {
      _showMessage(
        'مجوز مکان‌یابی برای برنامه بسته است؛ از تنظیمات گوشی آن را فعال کنید.',
      );
      await Geolocator.openAppSettings();
      return false;
    }
    if (permission == LocationPermission.denied ||
        permission == LocationPermission.unableToDetermine) {
      _showMessage('بدون مجوز مکان‌یابی، ارسال موقعیت ممکن نیست.');
      return false;
    }
    return true;
  }

  Future<void> _startShift() async {
    if (_selectedTeamId == null || !_consentChecked || _busy) return;
    setState(() => _busy = true);
    try {
      if (!await _ensureLocationPermission()) return;
      final position = await _readPosition();
      final shift = await _repository.startShift(_selectedTeamId!);
      if (!mounted) return;
      setState(() {
        _activeShift = shift;
        _sharingOnThisScreen = false;
      });
      await _submitPosition(position, shift);
      if (!mounted) return;
      setState(() => _sharingOnThisScreen = true);
      _startRefreshTimer();
      await _refreshPoints();
      _showMessage('اشتراک موقعیت در شیفت آغاز شد.');
    } catch (error) {
      _showMessage(_friendlyError(error));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _resumeSharing() async {
    final shift = _activeShift;
    if (shift == null || _busy) return;
    setState(() => _busy = true);
    try {
      if (!await _ensureLocationPermission()) return;
      final position = await _readPosition();
      if (!mounted) return;
      await _submitPosition(position, shift);
      if (!mounted) return;
      setState(() => _sharingOnThisScreen = true);
      _startRefreshTimer();
      await _refreshPoints();
      _showMessage('اشتراک موقعیت این شیفت از سر گرفته شد.');
    } catch (error) {
      _showMessage(_friendlyError(error));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<Position> _readPosition() => Geolocator.getCurrentPosition(
    locationSettings: const LocationSettings(
      accuracy: LocationAccuracy.high,
      timeLimit: Duration(seconds: 25),
    ),
  );

  Future<void> _submitPosition(Position position, LocationShift shift) async {
    await _repository.submitPoint(
      shiftId: shift.id,
      latitude: position.latitude,
      longitude: position.longitude,
      accuracyMeters: position.accuracy,
      capturedAt: position.timestamp,
    );
  }

  void _startRefreshTimer() {
    _refreshTimer?.cancel();
    var ticks = 0;
    _refreshTimer = Timer.periodic(const Duration(minutes: 1), (_) async {
      final shift = _activeShift;
      if (!mounted || shift == null || !_sharingOnThisScreen) return;
      ticks++;
      if (ticks % 5 == 0) {
        try {
          final position = await _readPosition();
          await _submitPosition(position, shift);
        } catch (error) {
          if (mounted) _showMessage(_friendlyError(error));
        }
      }
      await _refreshPoints();
    });
  }

  Future<void> _endShift() async {
    final shift = _activeShift;
    if (shift == null || _busy) return;
    setState(() => _busy = true);
    try {
      await _repository.endShift(shift.id);
      _refreshTimer?.cancel();
      if (!mounted) return;
      setState(() {
        _activeShift = null;
        _sharingOnThisScreen = false;
        _consentChecked = false;
      });
      await _refreshPoints();
      _showMessage('شیفت پایان یافت؛ ارسال موقعیت متوقف شد.');
    } catch (error) {
      _showMessage(_friendlyError(error));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _refreshPoints() async {
    final teamId = _selectedTeamId ?? _activeShift?.teamId;
    if (teamId == null) return;
    try {
      final points = await _repository.listTeamLocations(teamId);
      if (mounted) setState(() => _points = points);
    } catch (_) {
      if (mounted && _points.isEmpty) {
        setState(
          () => _error = 'نقشه به سرور دسترسی ندارد. برای تلاش دوباره، تازه‌سازی را بزنید.',
        );
      }
    }
  }

  String _friendlyError(Object error) {
    if (error is DioException) {
      return error.response?.data is Map<String, dynamic>
          ? ((error.response!.data as Map<String, dynamic>)['detail']
                    ?.toString() ??
                'ارتباط با سرور ناموفق بود.')
          : 'ارتباط با سرور ناموفق بود؛ دوباره تلاش کنید.';
    }
    return 'گرفتن موقعیت ناموفق بود؛ مجوز و روشن‌بودن مکان‌یابی گوشی را بررسی کنید.';
  }

  void _showMessage(String message) {
    if (!mounted) return;
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(message)));
  }

  @override
  Widget build(BuildContext context) {
    final hasActiveShift = _activeShift != null;
    final canStart = _selectedTeamId != null && _teams.isNotEmpty;
    return Scaffold(
      appBar: AppBar(
        title: const Text('موقعیت تیم'),
        actions: [
          IconButton(
            tooltip: 'تازه‌سازی موقعیت‌ها',
            onPressed: _refreshPoints,
            icon: const Icon(Icons.refresh_rounded),
          ),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: _load,
              child: ListView(
                padding: const EdgeInsetsDirectional.fromSTEB(16, 12, 16, 28),
                children: [
                  _statusCard(hasActiveShift),
                  if (!hasActiveShift && _teams.isEmpty) ...[
                    const SizedBox(height: 10),
                    _messageCard(
                      'برای شروع شیفت باید عضو یک تیم فعال باشید؛ از سرپرست سازمان بخواهید عضویت را بررسی کند.',
                      isWarning: true,
                    ),
                  ],
                  if (_error != null) ...[
                    const SizedBox(height: 10),
                    _messageCard(_error!, isWarning: true),
                  ],
                  const SizedBox(height: 14),
                  if (!hasActiveShift) ...[
                    DropdownButtonFormField<int>(
                      initialValue: _selectedTeamId,
                      decoration: const InputDecoration(
                        labelText: 'تیم شیفت',
                        prefixIcon: Icon(Icons.groups_2_outlined),
                      ),
                      items: _teams
                          .map(
                            (team) => DropdownMenuItem<int>(
                              value: team.id,
                              child: Text(team.name),
                            ),
                          )
                          .toList(),
                      onChanged: _busy
                          ? null
                          : (value) => setState(() => _selectedTeamId = value),
                    ),
                    const SizedBox(height: 12),
                    CheckboxListTile(
                      value: _consentChecked,
                      onChanged: _busy
                          ? null
                          : (value) => setState(
                              () => _consentChecked = value ?? false,
                            ),
                      contentPadding: const EdgeInsets.symmetric(horizontal: 8),
                      controlAffinity: ListTileControlAffinity.leading,
                      title: const Text('موافقت با اشتراک موقعیت در شیفت'),
                      subtitle: const Text(
                        'با شروع شیفت، موقعیت دستگاه هر ۵ دقیقه هنگام بازبودن این صفحه برای اعضای تیم و سرپرست آن فرستاده می‌شود. با پایان شیفت ارسال متوقف می‌شود و نقاط حداکثر ۲۴ ساعت نگهداری می‌شوند.',
                        style: TextStyle(fontSize: 11, height: 1.5),
                      ),
                    ),
                    const SizedBox(height: 4),
                    FilledButton.icon(
                      onPressed: canStart && _consentChecked && !_busy
                          ? _startShift
                          : null,
                      icon: _busy
                          ? const SizedBox.square(
                              dimension: 18,
                              child: CircularProgressIndicator(strokeWidth: 2),
                            )
                          : const Icon(Icons.play_arrow_rounded),
                      label: const Text('شروع شیفت و اشتراک موقعیت'),
                    ),
                  ] else ...[
                    if (!_sharingOnThisScreen)
                      FilledButton.icon(
                        onPressed: _busy ? null : _resumeSharing,
                        icon: const Icon(Icons.my_location_rounded),
                        label: const Text('ادامهٔ اشتراک موقعیت'),
                      )
                    else
                      _messageCard(
                        'اشتراک موقعیت فعال است؛ به‌روزرسانی هر ۵ دقیقه انجام می‌شود.',
                        isWarning: false,
                      ),
                    const SizedBox(height: 9),
                    OutlinedButton.icon(
                      onPressed: _busy ? null : _endShift,
                      icon: const Icon(
                        Icons.stop_circle_outlined,
                        color: TacticalColors.danger,
                      ),
                      label: const Text('پایان شیفت و توقف ارسال'),
                    ),
                  ],
                  const SizedBox(height: 16),
                  _sectionHeader(),
                  const SizedBox(height: 10),
                  _mapCard(),
                  const SizedBox(height: 10),
                  if (_points.isEmpty)
                    _messageCard(
                      'در حال حاضر نقطهٔ مکانی فعالی برای این تیم ثبت نشده است.',
                      isWarning: false,
                    )
                  else
                    ..._points.map(_pointTile),
                  const SizedBox(height: 12),
                  const Text(
                    'نقشه از OpenStreetMap (نقشهٔ آزاد خیابانی) استفاده می‌کند؛ برای نمایش کاشی‌های نقشه اتصال اینترنت لازم است. موقعیت دقیق فقط در مدت شیفت و با اقدام آگاهانهٔ کاربر ارسال می‌شود.',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 10,
                      height: 1.5,
                      color: TacticalColors.secondaryText,
                    ),
                  ),
                ],
              ),
            ),
    );
  }

  Widget _statusCard(bool active) => Container(
    padding: const EdgeInsets.all(14),
    decoration: BoxDecoration(
      color: TacticalColors.card,
      borderRadius: BorderRadius.circular(16),
      border: Border.all(
        color: active
            ? TacticalColors.success.withValues(alpha: .5)
            : TacticalColors.outline,
      ),
    ),
    child: Row(
      children: [
        Icon(
          active ? Icons.location_on_rounded : Icons.location_off_rounded,
          color: active ? TacticalColors.success : TacticalColors.secondaryText,
        ),
        const SizedBox(width: 10),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                active ? 'شیفت موقعیت فعال' : 'اشتراک موقعیت خاموش',
                style: const TextStyle(fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: 3),
              Text(
                active
                    ? 'تیم: ${_teamName(_activeShift!.teamId)} · شروع ${_clock(_activeShift!.startedAt)}'
                    : 'موقعیت تا زمان شروع آگاهانهٔ شیفت ارسال نمی‌شود.',
                style: const TextStyle(
                  fontSize: 11,
                  color: TacticalColors.secondaryText,
                ),
              ),
            ],
          ),
        ),
      ],
    ),
  );

  Widget _sectionHeader() => Row(
    children: [
      const Expanded(
        child: Text(
          'آخرین موقعیت‌های فعال',
          style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800),
        ),
      ),
      Text(
        '${_points.length} نفر',
        style: const TextStyle(
          color: TacticalColors.secondaryText,
          fontSize: 11,
        ),
      ),
    ],
  );

  Widget _mapCard() {
    if (_points.isEmpty) {
      return Container(
        height: 190,
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: const Color(0xFF101820),
          borderRadius: BorderRadius.circular(17),
          border: Border.all(color: TacticalColors.outline),
        ),
        child: const Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              Icons.map_outlined,
              size: 42,
              color: TacticalColors.secondaryText,
            ),
            SizedBox(height: 9),
            Text(
              'نقشه پس از دریافت موقعیت اعضا نمایش داده می‌شود.',
              style: TextStyle(
                fontSize: 11,
                color: TacticalColors.secondaryText,
              ),
            ),
          ],
        ),
      );
    }
    final markers = _points
        .map(
          (point) => Marker(
            point: LatLng(point.latitude, point.longitude),
            width: 112,
            height: 64,
            child: Column(
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 7,
                    vertical: 4,
                  ),
                  decoration: BoxDecoration(
                    color: const Color(0xE9141C24),
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(
                      color: point.userId == widget.currentUserId
                          ? TacticalColors.orange
                          : TacticalColors.info,
                    ),
                  ),
                  child: Text(
                    point.displayName,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(fontSize: 9),
                  ),
                ),
                Icon(
                  Icons.location_on,
                  color: point.userId == widget.currentUserId
                      ? TacticalColors.orange
                      : TacticalColors.info,
                  size: 26,
                ),
              ],
            ),
          ),
        )
        .toList();
    final center = _points.isEmpty
        ? const LatLng(35.6892, 51.3890)
        : LatLng(_points.first.latitude, _points.first.longitude);
    return Container(
      height: 290,
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(17),
        border: Border.all(color: TacticalColors.outline),
      ),
      child: FlutterMap(
        key: ValueKey('location-map-${center.latitude}-${center.longitude}'),
        options: MapOptions(
          initialCenter: center,
          initialZoom: _points.isEmpty ? 5 : 12,
        ),
        children: [
          TileLayer(
            urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
            userAgentPackageName: 'com.example.team_rasad',
            maxZoom: 19,
          ),
          MarkerLayer(markers: markers),
          SimpleAttributionLayer.singleLink(
            text: '© OpenStreetMap contributors',
            backgroundColor: const Color(0xCC111820),
            foregroundColor: TacticalColors.text,
            alignment: Alignment.bottomLeft,
          ),
        ],
      ),
    );
  }

  String _teamName(int id) {
    for (final team in _teams) {
      if (team.id == id) return team.name;
    }
    return 'تیم';
  }

  Widget _pointTile(TeamLocationPoint point) => Card(
    margin: const EdgeInsets.only(bottom: 8),
    child: ListTile(
      leading: const CircleAvatar(
        backgroundColor: Color(0xFF1D3447),
        child: Icon(
          Icons.person_pin_circle_outlined,
          color: TacticalColors.info,
        ),
      ),
      title: Text(point.displayName),
      subtitle: Text(
        'دقت حدود ${point.accuracyMeters.round()} متر · ${_clock(point.capturedAt)}',
      ),
      trailing: IconButton(
        tooltip: 'نمایش روی نقشه',
        onPressed: () => _showMessage(
          'مختصات: ${point.latitude.toStringAsFixed(5)}, ${point.longitude.toStringAsFixed(5)}',
        ),
        icon: const Icon(Icons.map_outlined),
      ),
    ),
  );

  Widget _messageCard(String message, {required bool isWarning}) => Container(
    padding: const EdgeInsets.all(12),
    decoration: BoxDecoration(
      color: (isWarning ? TacticalColors.warning : TacticalColors.info)
          .withValues(alpha: .1),
      borderRadius: BorderRadius.circular(12),
      border: Border.all(
        color: (isWarning ? TacticalColors.warning : TacticalColors.info)
            .withValues(alpha: .3),
      ),
    ),
    child: Text(message, style: const TextStyle(fontSize: 11, height: 1.5)),
  );

  String _clock(DateTime value) {
    final local = value.toLocal();
    final hour = local.hour.toString().padLeft(2, '0');
    final minute = local.minute.toString().padLeft(2, '0');
    return '$hour:$minute';
  }
}
