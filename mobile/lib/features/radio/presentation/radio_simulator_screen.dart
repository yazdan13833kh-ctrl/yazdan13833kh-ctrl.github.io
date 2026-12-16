import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter/widgets.dart'
    show AppLifecycleState, WidgetsBinding, WidgetsBindingObserver;
import 'package:material_ui/material_ui.dart';

import '../../../core/theme/tactical_theme.dart';
import '../../admin/presentation/admin_management_screen.dart';
import '../../admin/presentation/team_lead_teams_screen.dart';
import '../../auth/application/auth_controller.dart';
import '../../auth/data/auth_repository.dart';
import '../../auth/data/presence_repository.dart';
import '../../chat/presentation/chat_screen.dart';
import '../../call/presentation/call_management_screen.dart';
import '../../location/presentation/team_location_screen.dart';
import 'device_management_screen.dart';

class RadioSimulatorScreen extends ConsumerStatefulWidget {
  const RadioSimulatorScreen({this.user, super.key});
  final AuthUser? user;

  @override
  ConsumerState<RadioSimulatorScreen> createState() =>
      _RadioSimulatorScreenState();
}

class _RadioSimulatorScreenState extends ConsumerState<RadioSimulatorScreen>
    with WidgetsBindingObserver {
  static const _channels = [
    ('عملیاتی', 'CH-01'),
    ('پشتیبانی', 'CH-02'),
    ('اضطراری', 'CH-03'),
  ];

  int _channelIndex = 0;
  bool _transmitting = false;
  Timer? _presenceTimer;
  bool _appResumed = true;
  bool _heartbeatInFlight = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    if (widget.user != null) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        unawaited(_sendHeartbeat());
      });
      _presenceTimer = Timer.periodic(const Duration(seconds: 30), (_) {
        unawaited(_sendHeartbeat());
      });
    }
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    _appResumed = state == AppLifecycleState.resumed;
    if (_appResumed) unawaited(_sendHeartbeat());
  }

  Future<void> _sendHeartbeat() async {
    if (!_appResumed || widget.user == null || _heartbeatInFlight || !mounted) {
      return;
    }
    _heartbeatInFlight = true;
    try {
      await ref.read(presenceRepositoryProvider).heartbeat();
    } catch (_) {
      // Presence is advisory; temporary network failure must not block field use.
    } finally {
      _heartbeatInFlight = false;
    }
  }

  @override
  void dispose() {
    _presenceTimer?.cancel();
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  void _changeChannel(int offset) {
    setState(() {
      _channelIndex =
          (_channelIndex + offset + _channels.length) % _channels.length;
    });
  }

  void _openRoute(BuildContext drawerContext, Widget page) {
    Navigator.of(drawerContext).pop();
    Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => page));
  }

  Widget _navigationDrawer() {
    final user = widget.user;
    return Drawer(
      width: 304,
      backgroundColor: TacticalColors.surface,
      child: SafeArea(
        child: Column(
          children: [
            Container(
              width: double.infinity,
              padding: const EdgeInsets.fromLTRB(20, 24, 20, 20),
              decoration: const BoxDecoration(
                gradient: LinearGradient(
                  begin: AlignmentDirectional.topStart,
                  end: AlignmentDirectional.bottomEnd,
                  colors: [Color(0xFF202B35), Color(0xFF10161D)],
                ),
                border: Border(
                  bottom: BorderSide(color: TacticalColors.outline),
                ),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    width: 52,
                    height: 52,
                    decoration: BoxDecoration(
                      color: TacticalColors.orange.withValues(alpha: 0.12),
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(
                        color: TacticalColors.orange.withValues(alpha: 0.38),
                      ),
                    ),
                    child: const Icon(
                      Icons.settings_input_antenna_rounded,
                      color: TacticalColors.orange,
                      size: 28,
                    ),
                  ),
                  const SizedBox(height: 14),
                  const Text(
                    'سامانهٔ بی‌سیم تیم رصد',
                    style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    user?.displayName ?? 'حالت پیش‌نمایش',
                    style: const TextStyle(
                      color: TacticalColors.secondaryText,
                      fontSize: 12,
                    ),
                  ),
                ],
              ),
            ),
            Expanded(
              child: ListView(
                padding: const EdgeInsets.symmetric(vertical: 10),
                children: [
                  _drawerItem(
                    icon: Icons.settings_input_antenna_rounded,
                    title: 'بیسیم و کانال فعال',
                    selected: true,
                    onTap: (drawerContext) => Navigator.of(drawerContext).pop(),
                  ),
                  if (user != null)
                    _drawerItem(
                      icon: Icons.forum_outlined,
                      title: 'گفت‌وگوها و پیام‌ها',
                      onTap: (drawerContext) => _openRoute(
                        drawerContext,
                        ChatScreen(currentUser: user),
                      ),
                    ),
                  if (user != null && user.role != 'viewer')
                    _drawerItem(
                      icon: Icons.call_outlined,
                      title: 'تماس صوتی تیم',
                      onTap: (drawerContext) => _openRoute(
                        drawerContext,
                        CallManagementScreen(currentUser: user),
                      ),
                    ),
                  if (user != null &&
                      (user.role == 'owner' ||
                          user.role == 'admin' ||
                          user.role == 'team_lead'))
                    _drawerItem(
                      icon: Icons.devices_other_rounded,
                      title: 'مدیریت دستگاه‌ها',
                      onTap: (drawerContext) => _openRoute(
                        drawerContext,
                        DeviceManagementScreen(role: user.role),
                      ),
                    ),
                  if (user != null &&
                      (user.role == 'owner' ||
                          user.role == 'admin' ||
                          user.role == 'team_lead'))
                    _drawerItem(
                      icon: Icons.groups_2_outlined,
                      title: user.role == 'team_lead'
                          ? 'مدیریت اعضای تیم'
                          : 'مدیریت سازمان',
                      onTap: (drawerContext) => _openRoute(
                        drawerContext,
                        user.role == 'team_lead'
                            ? const TeamLeadTeamsScreen()
                            : AdminManagementScreen(
                                userId: user.id,
                                role: user.role,
                              ),
                      ),
                    ),
                  if (user != null)
                    _drawerItem(
                      icon: Icons.map_outlined,
                      title: 'موقعیت تیم',
                      onTap: (drawerContext) => _openRoute(
                        drawerContext,
                        TeamLocationScreen(currentUserId: user.id),
                      ),
                    ),
                  _drawerItem(
                    icon: Icons.notifications_active_outlined,
                    title: 'اعلان‌ها و هشدارها',
                    onTap: (drawerContext) => _openRoute(
                      drawerContext,
                      const _PlaceholderPage(
                        title: 'اعلان‌ها و هشدارها',
                        icon: Icons.notifications_active_outlined,
                        message: 'هشدارهای عملیاتی در مرحلهٔ اعلان‌ها تکمیل می‌شوند.',
                      ),
                    ),
                  ),
                  const Padding(
                    padding: EdgeInsets.fromLTRB(18, 14, 18, 8),
                    child: Text(
                      'سامانه',
                      style: TextStyle(
                        color: TacticalColors.secondaryText,
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                  _drawerItem(
                    icon: Icons.settings_outlined,
                    title: 'تنظیمات',
                    onTap: (drawerContext) => _openRoute(
                      drawerContext,
                      const _PlaceholderPage(
                        title: 'تنظیمات',
                        icon: Icons.settings_outlined,
                        message: 'تنظیمات حساب و دستگاه در ادامهٔ توسعه اضافه می‌شود.',
                      ),
                    ),
                  ),
                  if (user != null)
                    _drawerItem(
                      icon: Icons.logout_rounded,
                      title: 'خروج از حساب',
                      danger: true,
                      onTap: (drawerContext) {
                        Navigator.of(drawerContext).pop();
                        ref.read(authControllerProvider.notifier).logout();
                      },
                    ),
                ],
              ),
            ),
            const Padding(
              padding: EdgeInsets.all(16),
              child: Text(
                'ماکت بیسیم · حالت شبیه‌سازی',
                style: TextStyle(
                  fontSize: 10,
                  color: TacticalColors.secondaryText,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _drawerItem({
    required IconData icon,
    required String title,
    bool selected = false,
    bool danger = false,
    required Function(BuildContext) onTap,
  }) => Builder(
    builder: (drawerContext) => Padding(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 2),
      child: ListTile(
        selected: selected,
        selectedTileColor: TacticalColors.orange.withValues(alpha: 0.10),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(13)),
        leading: Icon(
          icon,
          color: danger
              ? TacticalColors.danger
              : selected
              ? TacticalColors.orange
              : TacticalColors.secondaryText,
        ),
        title: Text(
          title,
          style: TextStyle(
            fontSize: 13,
            color: danger ? TacticalColors.danger : null,
            fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
          ),
        ),
        trailing: selected
            ? const Icon(
                Icons.chevron_left_rounded,
                color: TacticalColors.orange,
              )
            : null,
        onTap: () => onTap(drawerContext),
      ),
    ),
  );

  @override
  Widget build(BuildContext context) {
    final channel = _channels[_channelIndex];
    final status = _transmitting ? 'TRANSMIT' : 'READY';
    final user = widget.user;
    return Scaffold(
      drawer: _navigationDrawer(),
      appBar: AppBar(
        leadingWidth: 56,
        leading: Builder(
          builder: (context) => IconButton(
            key: const Key('main-menu-button'),
            tooltip: 'بازکردن منو',
            onPressed: () => Scaffold.of(context).openDrawer(),
            icon: const Icon(Icons.menu_rounded, size: 27),
          ),
        ),
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(user == null ? 'بیسیم رصد' : 'مرکز فرماندهی'),
            if (user != null)
              Text(
                user.displayName,
                style: const TextStyle(
                  fontSize: 10,
                  color: TacticalColors.secondaryText,
                  fontWeight: FontWeight.w400,
                ),
              ),
          ],
        ),
        actions: [
          Container(
            margin: const EdgeInsetsDirectional.only(end: 14),
            padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5),
            decoration: BoxDecoration(
              color: TacticalColors.success.withValues(alpha: 0.10),
              borderRadius: BorderRadius.circular(20),
              border: Border.all(
                color: TacticalColors.success.withValues(alpha: 0.32),
              ),
            ),
            child: const Row(
              children: [
                Icon(Icons.circle, color: TacticalColors.success, size: 7),
                SizedBox(width: 5),
                Text('آماده', style: TextStyle(fontSize: 10)),
              ],
            ),
          ),
        ],
      ),
      body: SafeArea(
        top: false,
        child: ListView(
          padding: const EdgeInsetsDirectional.fromSTEB(14, 10, 14, 18),
          children: [
            _simulationBanner(),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: _statusChip(
                    icon: Icons.wifi_rounded,
                    label: 'شبکه',
                    value: 'متصل',
                    color: TacticalColors.success,
                  ),
                ),
                const SizedBox(width: 7),
                Expanded(
                  child: _statusChip(
                    icon: Icons.location_on_outlined,
                    label: 'موقعیت',
                    value: 'نمایشی',
                    color: TacticalColors.info,
                  ),
                ),
                const SizedBox(width: 7),
                Expanded(
                  child: _statusChip(
                    icon: Icons.battery_5_bar_rounded,
                    label: 'باتری',
                    value: '۸۷٪',
                    color: TacticalColors.success,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 14),
            _radioChassis(channel: channel, status: status),
            const SizedBox(height: 12),
            const Row(
              children: [
                Icon(
                  Icons.info_outline_rounded,
                  color: TacticalColors.info,
                  size: 17,
                ),
                SizedBox(width: 6),
                Expanded(
                  child: Text(
                    'وضعیت صفحه، باتری و سیگنال نمونه است؛ هیچ اتصال سخت‌افزاری فعال نیست.',
                    style: TextStyle(
                      fontSize: 10,
                      color: TacticalColors.secondaryText,
                    ),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _simulationBanner() => Container(
    padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 8),
    decoration: BoxDecoration(
      color: TacticalColors.warning.withValues(alpha: 0.08),
      border: Border.all(color: TacticalColors.warning.withValues(alpha: 0.28)),
      borderRadius: BorderRadius.circular(10),
    ),
    child: const Row(
      children: [
        Icon(Icons.science_outlined, color: TacticalColors.warning, size: 17),
        SizedBox(width: 7),
        Expanded(
          child: Text(
            'حالت شبیه‌سازی — هیچ اتصال یا ارسال واقعی رادیویی وجود ندارد.',
            style: TextStyle(fontSize: 10, color: Color(0xFFE8D5A6)),
          ),
        ),
      ],
    ),
  );

  Widget _statusChip({
    required IconData icon,
    required String label,
    required String value,
    required Color color,
  }) => Container(
    padding: const EdgeInsetsDirectional.fromSTEB(8, 8, 8, 8),
    decoration: BoxDecoration(
      color: TacticalColors.surface,
      borderRadius: BorderRadius.circular(12),
      border: Border.all(color: TacticalColors.outline),
    ),
    child: Row(
      children: [
        Icon(icon, size: 15, color: color),
        const SizedBox(width: 5),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                label,
                style: const TextStyle(
                  fontSize: 9,
                  color: TacticalColors.secondaryText,
                ),
              ),
              Text(
                value,
                style: const TextStyle(
                  fontSize: 10,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ],
          ),
        ),
      ],
    ),
  );

  Widget _radioChassis({
    required (String, String) channel,
    required String status,
  }) => Container(
    padding: const EdgeInsets.all(5),
    decoration: BoxDecoration(
      borderRadius: BorderRadius.circular(30),
      gradient: const LinearGradient(
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
        colors: [
          Color(0xFF77818B),
          Color(0xFF2E3842),
          Color(0xFF10161D),
          Color(0xFF4A545E),
        ],
        stops: [0, .18, .72, 1],
      ),
      border: Border.all(color: const Color(0xFF79838B), width: 1.2),
      boxShadow: const [
        BoxShadow(color: Colors.black54, blurRadius: 23, offset: Offset(0, 12)),
        BoxShadow(color: Colors.white10, blurRadius: 1, offset: Offset(0, -1)),
      ],
    ),
    child: Container(
      padding: const EdgeInsets.fromLTRB(13, 9, 13, 14),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(26),
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF303A43), Color(0xFF171E25), Color(0xFF11171D)],
        ),
        border: Border.all(color: const Color(0xFF171D22), width: 2),
      ),
      child: Column(
        children: [
          Row(
            children: [
              _screw(),
              const SizedBox(width: 9),
              const Icon(
                Icons.settings_input_antenna_rounded,
                size: 17,
                color: Color(0xFFCF7C31),
              ),
              const SizedBox(width: 6),
              const Expanded(
                child: Text(
                  'RASAD  ·  RADIO SIM',
                  style: TextStyle(
                    color: Color(0xFFB8C0C8),
                    fontSize: 10,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 1.0,
                  ),
                ),
              ),
              const Text(
                'PD985G',
                style: TextStyle(
                  color: Color(0xFF71808C),
                  fontSize: 8,
                  letterSpacing: .7,
                ),
              ),
              const SizedBox(width: 9),
              _screw(),
            ],
          ),
          const SizedBox(height: 12),
          _lcd(channel: channel, status: status),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: _controlButton(
                  icon: Icons.menu_rounded,
                  label: 'منو',
                  onTap: () => _showDemoToast('منوی دستگاه نمایشی است'),
                ),
              ),
              const SizedBox(width: 7),
              Expanded(
                child: _controlButton(
                  icon: Icons.keyboard_arrow_up_rounded,
                  label: 'کانال قبل',
                  onTap: () => _changeChannel(-1),
                ),
              ),
              const SizedBox(width: 7),
              Expanded(
                child: _controlButton(
                  icon: Icons.keyboard_arrow_down_rounded,
                  label: 'کانال بعد',
                  onTap: () => _changeChannel(1),
                ),
              ),
              const SizedBox(width: 7),
              Expanded(
                child: _controlButton(
                  icon: Icons.reply_rounded,
                  label: 'بازگشت',
                  color: const Color(0xFF9C4540),
                  onTap: () => _showDemoToast('بازگشت در ماکت نمایشی است'),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          _numericKeypad(),
          const SizedBox(height: 11),
          Row(
            children: [
              const Expanded(
                child: _DeviceIndicator(
                  color: TacticalColors.success,
                  label: 'RADIO READY',
                ),
              ),
              Container(width: 1, height: 13, color: const Color(0xFF414B54)),
              const Expanded(
                child: _DeviceIndicator(
                  color: TacticalColors.warning,
                  label: 'GPS SAMPLE',
                ),
              ),
            ],
          ),
          const SizedBox(height: 11),
          Listener(
            key: const Key('radio-ptt'),
            behavior: HitTestBehavior.opaque,
            onPointerDown: (_) => setState(() => _transmitting = true),
            onPointerUp: (_) => setState(() => _transmitting = false),
            onPointerCancel: (_) => setState(() => _transmitting = false),
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 100),
              width: double.infinity,
              height: 53,
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(12),
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: _transmitting
                      ? const [Color(0xFFFA6B52), Color(0xFF9E2D23)]
                      : const [Color(0xFFFF9A2B), Color(0xFFCF5B00)],
                ),
                border: Border.all(
                  color: _transmitting
                      ? const Color(0xFFFFA18F)
                      : const Color(0xFFFFC074),
                ),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black54,
                    blurRadius: 4,
                    offset: Offset(0, _transmitting ? 1 : 4),
                  ),
                  BoxShadow(
                    color: TacticalColors.orange.withValues(alpha: .14),
                    blurRadius: 14,
                  ),
                ],
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(Icons.mic_rounded, color: Colors.white, size: 23),
                  const SizedBox(width: 9),
                  Text(
                    _transmitting
                        ? 'در حال ارسال نمایشی'
                        : 'برای ارسال نگه‌دارید',
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 13,
                      fontWeight: FontWeight.w900,
                      letterSpacing: .2,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    ),
  );

  Widget _lcd({required (String, String) channel, required String status}) =>
      Container(
        width: double.infinity,
        padding: const EdgeInsets.fromLTRB(13, 11, 13, 10),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(12),
          gradient: const LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [Color(0xFF07120B), Color(0xFF0C1A10), Color(0xFF071008)],
          ),
          border: Border.all(color: const Color(0xFF72856B), width: 2),
          boxShadow: const [
            BoxShadow(
              color: Colors.black87,
              blurRadius: 8,
              spreadRadius: 1,
              offset: Offset(0, 3),
            ),
            BoxShadow(
              color: Color(0x182ECC71),
              blurRadius: 12,
              spreadRadius: 2,
            ),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text(
                  'ZONE 01',
                  style: TextStyle(
                    color: Color(0xFF93C083),
                    fontSize: 10,
                    fontFamily: 'monospace',
                    fontWeight: FontWeight.w700,
                    letterSpacing: .7,
                  ),
                ),
                Row(
                  children: [
                    const Icon(
                      Icons.location_on_rounded,
                      size: 12,
                      color: Color(0xFF83BC71),
                    ),
                    const SizedBox(width: 3),
                    const Text(
                      'GPS',
                      style: TextStyle(
                        color: Color(0xFF93C083),
                        fontSize: 9,
                        fontFamily: 'monospace',
                      ),
                    ),
                    const SizedBox(width: 10),
                    const Icon(
                      Icons.battery_5_bar_rounded,
                      size: 13,
                      color: Color(0xFF83BC71),
                    ),
                    const Text(
                      ' 87%',
                      style: TextStyle(
                        color: Color(0xFF93C083),
                        fontSize: 9,
                        fontFamily: 'monospace',
                      ),
                    ),
                  ],
                ),
                const Text(
                  '۲۱:۰۴',
                  style: TextStyle(
                    color: Color(0xFF93C083),
                    fontSize: 10,
                    fontFamily: 'monospace',
                  ),
                ),
              ],
            ),
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 8),
              child: Divider(height: 1, color: Color(0xFF314638)),
            ),
            Text(
              channel.$2,
              textAlign: TextAlign.center,
              style: const TextStyle(
                color: Color(0xFF74D85E),
                fontSize: 37,
                fontFamily: 'monospace',
                fontWeight: FontWeight.w900,
                letterSpacing: 2.4,
                shadows: [Shadow(color: Color(0x7774D85E), blurRadius: 12)],
              ),
            ),
            Text(
              channel.$1,
              textAlign: TextAlign.center,
              style: const TextStyle(
                color: Color(0xFFA9D99B),
                fontSize: 14,
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: 7),
            const Divider(height: 1, color: Color(0xFF314638)),
            const SizedBox(height: 7),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  status,
                  style: TextStyle(
                    color: _transmitting
                        ? const Color(0xFFFF7B68)
                        : const Color(0xFF7DDA69),
                    fontSize: 11,
                    fontFamily: 'monospace',
                    fontWeight: FontWeight.w900,
                    letterSpacing: .5,
                  ),
                ),
                const Text(
                  'TEAM RASAD · SIM',
                  style: TextStyle(
                    color: Color(0xFF82B578),
                    fontSize: 8,
                    fontFamily: 'monospace',
                  ),
                ),
              ],
            ),
          ],
        ),
      );

  Widget _numericKeypad() {
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
    return GridView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      itemCount: keys.length,
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 3,
        mainAxisSpacing: 7,
        crossAxisSpacing: 8,
        childAspectRatio: 2.15,
      ),
      itemBuilder: (context, index) => _keypadButton(keys[index]),
    );
  }

  Widget _keypadButton(String key) => Material(
    color: Colors.transparent,
    child: InkWell(
      borderRadius: BorderRadius.circular(9),
      onTap: () => _showDemoToast('صفحه‌کلید نمایشی است'),
      child: Container(
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(9),
          gradient: const LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [Color(0xFF414B54), Color(0xFF252D35), Color(0xFF1A2128)],
          ),
          border: Border.all(color: const Color(0xFF58636C), width: .8),
          boxShadow: const [
            BoxShadow(
              color: Colors.black54,
              blurRadius: 2,
              offset: Offset(0, 3),
            ),
            BoxShadow(
              color: Colors.white10,
              blurRadius: 1,
              offset: Offset(0, -1),
            ),
          ],
        ),
        alignment: Alignment.center,
        child: Text(
          key,
          style: const TextStyle(
            color: Color(0xFFE1E6EA),
            fontSize: 15,
            fontWeight: FontWeight.w800,
            fontFamily: 'monospace',
          ),
        ),
      ),
    ),
  );

  Widget _controlButton({
    required IconData icon,
    required String label,
    required VoidCallback onTap,
    Color color = const Color(0xFFCFD5DA),
  }) => Material(
    color: Colors.transparent,
    child: InkWell(
      borderRadius: BorderRadius.circular(10),
      onTap: onTap,
      child: Container(
        height: 49,
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(10),
          gradient: const LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [Color(0xFF404A53), Color(0xFF20272E)],
          ),
          border: Border.all(color: const Color(0xFF59636B)),
          boxShadow: const [
            BoxShadow(
              color: Colors.black54,
              blurRadius: 2,
              offset: Offset(0, 3),
            ),
          ],
        ),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, size: 20, color: color),
            const SizedBox(height: 1),
            Text(
              label,
              style: const TextStyle(fontSize: 8, color: Color(0xFFB6C0C8)),
            ),
          ],
        ),
      ),
    ),
  );

  Widget _screw() => Container(
    width: 9,
    height: 9,
    decoration: BoxDecoration(
      shape: BoxShape.circle,
      gradient: const RadialGradient(
        colors: [Color(0xFF1C2227), Color(0xFF7D858B)],
      ),
      border: Border.all(color: const Color(0xFF899198), width: .6),
    ),
    child: const Center(
      child: SizedBox(
        width: 5,
        height: 1,
        child: ColoredBox(color: Color(0xFF252A2F)),
      ),
    ),
  );

  void _showDemoToast(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message), duration: const Duration(seconds: 2)),
    );
  }
}

class _DeviceIndicator extends StatelessWidget {
  const _DeviceIndicator({required this.color, required this.label});
  final Color color;
  final String label;

  @override
  Widget build(BuildContext context) => Row(
    mainAxisAlignment: MainAxisAlignment.center,
    children: [
      Icon(Icons.circle, size: 7, color: color),
      const SizedBox(width: 5),
      Text(
        label,
        style: const TextStyle(
          color: Color(0xFFB7C0C8),
          fontSize: 8,
          fontWeight: FontWeight.w700,
          letterSpacing: .3,
        ),
      ),
    ],
  );
}

class _PlaceholderPage extends StatelessWidget {
  const _PlaceholderPage({
    required this.title,
    required this.icon,
    required this.message,
  });
  final String title;
  final IconData icon;
  final String message;

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: Text(title)),
    body: Center(
      child: Padding(
        padding: const EdgeInsets.all(28),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, size: 52, color: TacticalColors.orange),
            const SizedBox(height: 14),
            Text(message, textAlign: TextAlign.center),
          ],
        ),
      ),
    ),
  );
}
