import 'dart:async';

import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/theme/tactical_theme.dart';
import '../data/admin_repository.dart';
import 'team_members_screen.dart';

class AdminManagementScreen extends StatelessWidget {
  const AdminManagementScreen({
    required this.userId,
    required this.role,
    super.key,
  });

  final int userId;
  final String role;

  @override
  Widget build(BuildContext context) {
    final isOwner = role == 'owner';
    return DefaultTabController(
      length: 5,
      child: Scaffold(
        appBar: AppBar(
          title: const Text('مدیریت سازمان'),
          bottom: const TabBar(
            isScrollable: true,
            tabs: [
              Tab(text: 'نمای کلی'),
              Tab(text: 'کاربران'),
              Tab(text: 'تیم‌ها'),
              Tab(text: 'زون‌ها'),
              Tab(text: 'کانال‌ها'),
            ],
          ),
        ),
        body: TabBarView(
          children: [
            const _OverviewTab(),
            _UsersTab(currentUserId: userId, isOwner: isOwner),
            const _TeamsTab(),
            const _ZonesTab(),
            const _ChannelsTab(),
          ],
        ),
      ),
    );
  }
}

class _OverviewTab extends ConsumerStatefulWidget {
  const _OverviewTab();

  @override
  ConsumerState<_OverviewTab> createState() => _OverviewTabState();
}

class _OverviewTabState extends ConsumerState<_OverviewTab> {
  Timer? _refreshTimer;

  @override
  void initState() {
    super.initState();
    _refreshTimer = Timer.periodic(const Duration(seconds: 30), (_) {
      if (mounted) ref.invalidate(adminOverviewProvider);
    });
  }

  @override
  void dispose() {
    _refreshTimer?.cancel();
    super.dispose();
  }

  Future<void> _refresh() async {
    try {
      await ref.refresh(adminOverviewProvider.future);
    } catch (_) {
      // The provider renders the error state and offers an explicit retry.
    }
  }

  @override
  Widget build(BuildContext context) {
    return ref
        .watch(adminOverviewProvider)
        .when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (error, _) => _LoadError(onRetry: _refresh),
          data: (overview) => RefreshIndicator(
            onRefresh: _refresh,
            child: ListView(
              physics: const AlwaysScrollableScrollPhysics(),
              padding: const EdgeInsetsDirectional.fromSTEB(16, 14, 16, 28),
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        'نمای کلی سازمان',
                        style: Theme.of(context).textTheme.titleLarge,
                      ),
                    ),
                    IconButton(
                      tooltip: 'به‌روزرسانی',
                      onPressed: _refresh,
                      icon: const Icon(Icons.refresh_rounded),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: TacticalColors.success.withValues(alpha: 0.09),
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(
                      color: TacticalColors.success.withValues(alpha: 0.35),
                    ),
                  ),
                  child: const Row(
                    children: [
                      Icon(Icons.check_circle_outline_rounded,
                          color: TacticalColors.success),
                      SizedBox(width: 10),
                      Expanded(
                        child: Text('اتصال API و پایگاه داده برقرار است'),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 10),
                Text(
                  'آخرین به‌روزرسانی: ${_formatAdminTime(overview.generatedAt)}',
                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    color: TacticalColors.secondaryText,
                  ),
                ),
                const SizedBox(height: 14),
                LayoutBuilder(
                  builder: (context, constraints) {
                    final cardWidth = (constraints.maxWidth - 12) / 2;
                    return Wrap(
                      spacing: 12,
                      runSpacing: 12,
                      children: [
                        _OverviewMetric(
                          width: cardWidth,
                          icon: Icons.wifi_rounded,
                          label: 'کاربران آنلاین',
                          value: overview.usersOnline,
                          accent: TacticalColors.success,
                        ),
                        _OverviewMetric(
                          width: cardWidth,
                          icon: Icons.people_alt_outlined,
                          label: 'کاربران فعال',
                          value: overview.usersActive,
                        ),
                        _OverviewMetric(
                          width: cardWidth,
                          icon: Icons.person_off_outlined,
                          label: 'حساب غیرفعال',
                          value: overview.usersDisabled,
                        ),
                        _OverviewMetric(
                          width: cardWidth,
                          icon: Icons.groups_2_outlined,
                          label: 'تیم‌های فعال',
                          value: overview.teamsActive,
                        ),
                        _OverviewMetric(
                          width: cardWidth,
                          icon: Icons.hub_outlined,
                          label: 'زون‌های فعال',
                          value: overview.zonesActive,
                        ),
                        _OverviewMetric(
                          width: cardWidth,
                          icon: Icons.forum_outlined,
                          label: 'کانال‌های فعال',
                          value: overview.channelsActive,
                        ),
                        _OverviewMetric(
                          width: cardWidth,
                          icon: Icons.devices_other_outlined,
                          label: 'دستگاه‌های ثبت‌شده',
                          value: overview.devicesTotal,
                        ),
                        _OverviewMetric(
                          width: cardWidth,
                          icon: Icons.call_outlined,
                          label: 'تماس‌های جاری',
                          value: overview.activeCalls,
                        ),
                      ],
                    );
                  },
                ),
                const SizedBox(height: 14),
                Card(
                  child: ListTile(
                    leading: const Icon(Icons.info_outline_rounded),
                    title: const Text('وضعیت داده‌ها'),
                    subtitle: Text(
                      '${overview.usersTotal} حساب • '
                      '${overview.devicesSimulated} دستگاه شبیه‌سازی‌شده • '
                      'حضور آنلاین بر اساس heartbeat در ۹۰ ثانیهٔ اخیر',
                    ),
                  ),
                ),
                if (overview.lastActivityAt != null)
                  Padding(
                    padding: const EdgeInsetsDirectional.only(top: 8, start: 4),
                    child: Text(
                      'آخرین رویداد مدیریتی: '
                      '${_formatAdminTime(overview.lastActivityAt!)}',
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        color: TacticalColors.secondaryText,
                      ),
                    ),
                  ),
              ],
            ),
          ),
        );
  }
}

class _OverviewMetric extends StatelessWidget {
  const _OverviewMetric({
    required this.width,
    required this.icon,
    required this.label,
    required this.value,
    this.accent = TacticalColors.orange,
  });

  final double width;
  final IconData icon;
  final String label;
  final int value;
  final Color accent;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: width,
      child: Card(
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Icon(icon, color: accent),
              const SizedBox(height: 12),
              Text('$value', style: Theme.of(context).textTheme.headlineSmall),
              const SizedBox(height: 4),
              Text(label, style: Theme.of(context).textTheme.bodySmall),
            ],
          ),
        ),
      ),
    );
  }
}

String _formatAdminTime(DateTime value) {
  final local = value.toLocal();
  final month = local.month.toString().padLeft(2, '0');
  final day = local.day.toString().padLeft(2, '0');
  final hour = local.hour.toString().padLeft(2, '0');
  final minute = local.minute.toString().padLeft(2, '0');
  return '${local.year}/$month/$day  $hour:$minute';
}

class _UsersTab extends ConsumerStatefulWidget {
  const _UsersTab({required this.currentUserId, required this.isOwner});
  final int currentUserId;
  final bool isOwner;

  @override
  ConsumerState<_UsersTab> createState() => _UsersTabState();
}

class _UsersTabState extends ConsumerState<_UsersTab> {
  Timer? _refreshTimer;

  @override
  void initState() {
    super.initState();
    _refreshTimer = Timer.periodic(const Duration(seconds: 30), (_) {
      if (mounted) ref.invalidate(usersProvider);
    });
  }

  @override
  void dispose() {
    _refreshTimer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return ref
        .watch(usersProvider)
        .when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (error, _) =>
              _LoadError(onRetry: () => ref.invalidate(usersProvider)),
          data: (users) => RefreshIndicator(
            onRefresh: () async => ref.invalidate(usersProvider),
            child: ListView(
              padding: const EdgeInsetsDirectional.fromSTEB(16, 14, 16, 28),
              children: [
                _SectionHeader(
                  title: 'کاربران سازمان',
                  count: users.length,
                  onAdd: () async {
                    final created = await showDialog<bool>(
                      context: context,
                      builder: (_) => _CreateUserDialog(isOwner: widget.isOwner),
                    );
                    if (created == true) {
                      ref.invalidate(usersProvider);
                      ref.invalidate(adminOverviewProvider);
                    }
                  },
                ),
                if (users.isEmpty)
                  const _EmptyState(message: 'هنوز کاربری ثبت نشده است.'),
                for (final user in users)
                  _EntityCard(
                    icon: Icons.person_outline_rounded,
                    title: user.displayName,
                    subtitle:
                        '${user.login}  •  ${_roleLabel(user.role)}  •  '
                        '${user.isOnline ? 'آنلاین' : 'آفلاین'}',
                    status: user.status,
                    activeActionLabel: 'حذف دسترسی کاربر',
                    inactiveActionLabel: 'فعال‌سازی کاربر',
                    onToggle: user.id == widget.currentUserId
                        ? null
                        : () => _toggleUser(context, ref, user),
                  ),
              ],
            ),
          ),
        );
  }
}

class _TeamsTab extends ConsumerWidget {
  const _TeamsTab();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return ref
        .watch(teamsProvider)
        .when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (error, _) =>
              _LoadError(onRetry: () => ref.invalidate(teamsProvider)),
          data: (teams) => RefreshIndicator(
            onRefresh: () async => ref.invalidate(teamsProvider),
            child: ListView(
              padding: const EdgeInsetsDirectional.fromSTEB(16, 14, 16, 28),
              children: [
                _SectionHeader(
                  title: 'تیم‌های سازمان',
                  count: teams.length,
                  onAdd: () async {
                    final name = await _askName(context, 'تیم جدید', 'نام تیم');
                    if (name == null || !context.mounted) return;
                    try {
                      await ref.read(adminRepositoryProvider).createTeam(name);
                      if (!context.mounted) return;
                      ref.invalidate(teamsProvider);
                    } catch (error) {
                      if (context.mounted) _showError(context, error);
                    }
                  },
                ),
                if (teams.isEmpty)
                  const _EmptyState(message: 'هنوز تیمی ثبت نشده است.'),
                for (final team in teams)
                  _EntityCard(
                    icon: Icons.groups_2_outlined,
                    title: team.name,
                    subtitle: 'شناسه ${team.id}  •  مدیریت اعضا',
                    status: team.status,
                    onToggle: () => _toggleTeam(context, ref, team),
                    onTap: () => Navigator.of(context).push(
                      MaterialPageRoute<void>(
                        builder: (_) => TeamMembersScreen(team: team),
                      ),
                    ),
                  ),
              ],
            ),
          ),
        );
  }
}

class _ZonesTab extends ConsumerWidget {
  const _ZonesTab();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return ref
        .watch(zonesProvider)
        .when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (error, _) =>
              _LoadError(onRetry: () => ref.invalidate(zonesProvider)),
          data: (zones) => RefreshIndicator(
            onRefresh: () async => ref.invalidate(zonesProvider),
            child: ListView(
              padding: const EdgeInsetsDirectional.fromSTEB(16, 14, 16, 28),
              children: [
                _SectionHeader(
                  title: 'زون‌های رادیویی',
                  count: zones.length,
                  onAdd: () async {
                    final name = await _askName(context, 'زون جدید', 'نام زون');
                    if (name == null || !context.mounted) return;
                    try {
                      await ref.read(adminRepositoryProvider).createZone(name);
                      if (!context.mounted) return;
                      ref.invalidate(zonesProvider);
                    } catch (error) {
                      if (context.mounted) _showError(context, error);
                    }
                  },
                ),
                if (zones.isEmpty)
                  const _EmptyState(message: 'هنوز زونی ثبت نشده است.'),
                for (final zone in zones)
                  _EntityCard(
                    icon: Icons.hub_outlined,
                    title: zone.name,
                    subtitle: 'شناسه ${zone.id}',
                    status: zone.status,
                    onToggle: () => _toggleZone(context, ref, zone),
                  ),
              ],
            ),
          ),
        );
  }
}

class _ChannelsTab extends ConsumerWidget {
  const _ChannelsTab();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final channelsState = ref.watch(channelsProvider);
    final zonesState = ref.watch(zonesProvider);
    final teamsState = ref.watch(teamsProvider);
    if (channelsState.isLoading ||
        zonesState.isLoading ||
        teamsState.isLoading) {
      return const Center(child: CircularProgressIndicator());
    }
    final error = channelsState.error ?? zonesState.error ?? teamsState.error;
    if (error != null) {
      return _LoadError(
        onRetry: () {
          ref.invalidate(channelsProvider);
          ref.invalidate(zonesProvider);
          ref.invalidate(teamsProvider);
        },
      );
    }
    final channels = channelsState.value ?? const <ChannelRow>[];
    final zones = zonesState.value ?? const <ZoneRow>[];
    final teams = teamsState.value ?? const <TeamRow>[];
    return RefreshIndicator(
      onRefresh: () async {
        ref.invalidate(channelsProvider);
        ref.invalidate(zonesProvider);
        ref.invalidate(teamsProvider);
      },
      child: ListView(
        padding: const EdgeInsetsDirectional.fromSTEB(16, 14, 16, 28),
        children: [
          _SectionHeader(
            title: 'کانال‌های ارتباطی',
            count: channels.length,
            onAdd: zones.isEmpty
                ? null
                : () async {
                    final created = await showDialog<bool>(
                      context: context,
                      builder: (_) =>
                          _CreateChannelDialog(zones: zones, teams: teams),
                    );
                    if (created == true) ref.invalidate(channelsProvider);
                  },
          ),
          if (zones.isEmpty)
            const _EmptyState(message: 'برای ساخت کانال، ابتدا یک زون بسازید.'),
          if (channels.isEmpty && zones.isNotEmpty)
            const _EmptyState(message: 'هنوز کانالی ثبت نشده است.'),
          for (final channel in channels)
            _EntityCard(
              icon: Icons.settings_input_antenna_rounded,
              title: channel.name,
              subtitle: '${channel.channelCode}  •  زون ${channel.zoneId}',
              status: channel.status,
              onToggle: () async {
                try {
                  await ref.read(adminRepositoryProvider).updateChannel(
                    channel.id,
                    {
                      'status': channel.status == 'active'
                          ? 'disabled'
                          : 'active',
                    },
                  );
                  if (!context.mounted) return;
                  ref.invalidate(channelsProvider);
                } catch (error) {
                  if (context.mounted) _showError(context, error);
                }
              },
            ),
        ],
      ),
    );
  }
}

class _CreateUserDialog extends ConsumerStatefulWidget {
  const _CreateUserDialog({required this.isOwner});
  final bool isOwner;

  @override
  ConsumerState<_CreateUserDialog> createState() => _CreateUserDialogState();
}

class _CreateUserDialogState extends ConsumerState<_CreateUserDialog> {
  final _formKey = GlobalKey<FormState>();
  final _login = TextEditingController();
  final _name = TextEditingController();
  final _password = TextEditingController();
  String _role = 'operator';
  bool _saving = false;

  @override
  void dispose() {
    _login.dispose();
    _name.dispose();
    _password.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final roles = [
      if (widget.isOwner) 'admin',
      'team_lead',
      'operator',
      'viewer',
    ];
    return AlertDialog(
      title: const Text('افزودن کاربر'),
      content: SingleChildScrollView(
        child: Form(
          key: _formKey,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextFormField(
                controller: _login,
                textDirection: TextDirection.ltr,
                decoration: const InputDecoration(labelText: 'نام کاربری'),
                validator: (value) => (value == null || value.trim().length < 2)
                    ? 'حداقل دو نویسه وارد کنید.'
                    : null,
              ),
              const SizedBox(height: 12),
              TextFormField(
                controller: _name,
                decoration: const InputDecoration(labelText: 'نام نمایشی'),
                validator: (value) => (value == null || value.trim().isEmpty)
                    ? 'نام نمایشی را وارد کنید.'
                    : null,
              ),
              const SizedBox(height: 12),
              DropdownButtonFormField<String>(
                initialValue: _role,
                decoration: const InputDecoration(labelText: 'نقش'),
                items: [
                  for (final role in roles)
                    DropdownMenuItem(
                      value: role,
                      child: Text(_roleLabel(role)),
                    ),
                ],
                onChanged: (value) =>
                    setState(() => _role = value ?? 'operator'),
              ),
              const SizedBox(height: 12),
              TextFormField(
                controller: _password,
                obscureText: true,
                decoration: const InputDecoration(
                  labelText: 'رمز اولیه (حداقل ۱۲ نویسه)',
                ),
                validator: (value) => (value == null || value.length < 12)
                    ? 'رمز باید حداقل ۱۲ نویسه داشته باشد.'
                    : null,
              ),
              const SizedBox(height: 10),
              Text(
                'رمز اولیه را از مسیر امن به کاربر برسانید؛ فرایند تغییر اجباری در اولین ورود هنوز فعال نیست.',
                style: Theme.of(context).textTheme.bodySmall
                    ?.copyWith(color: TacticalColors.warning),
              ),
            ],
          ),
        ),
      ),
      actions: [
        TextButton(
          onPressed: _saving ? null : () => Navigator.pop(context, false),
          child: const Text('انصراف'),
        ),
        FilledButton(
          onPressed: _saving ? null : _submit,
          child: _saving
              ? const SizedBox.square(
                  dimension: 18,
                  child: CircularProgressIndicator(strokeWidth: 2),
                )
              : const Text('ثبت کاربر'),
        ),
      ],
    );
  }

  Future<void> _submit() async {
    if (!(_formKey.currentState?.validate() ?? false)) return;
    setState(() => _saving = true);
    try {
      await ref
          .read(adminRepositoryProvider)
          .createUser(
            login: _login.text.trim(),
            displayName: _name.text.trim(),
            password: _password.text,
            role: _role,
          );
      if (mounted) Navigator.pop(context, true);
    } catch (error) {
      if (mounted) _showError(context, error);
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }
}

class _CreateChannelDialog extends ConsumerStatefulWidget {
  const _CreateChannelDialog({required this.zones, required this.teams});
  final List<ZoneRow> zones;
  final List<TeamRow> teams;

  @override
  ConsumerState<_CreateChannelDialog> createState() =>
      _CreateChannelDialogState();
}

class _CreateChannelDialogState extends ConsumerState<_CreateChannelDialog> {
  final _formKey = GlobalKey<FormState>();
  final _name = TextEditingController();
  final _code = TextEditingController();
  int? _zoneId;
  int? _teamId;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    _zoneId = widget.zones.first.id;
  }

  @override
  void dispose() {
    _name.dispose();
    _code.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: const Text('کانال جدید'),
      content: Form(
        key: _formKey,
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextFormField(
                controller: _name,
                decoration: const InputDecoration(labelText: 'نام کانال'),
                validator: (value) => (value == null || value.trim().isEmpty)
                    ? 'نام کانال را وارد کنید.'
                    : null,
              ),
              const SizedBox(height: 12),
              TextFormField(
                controller: _code,
                textDirection: TextDirection.ltr,
                textCapitalization: TextCapitalization.characters,
                decoration: const InputDecoration(labelText: 'کد کانال'),
                validator: (value) => (value == null || value.trim().isEmpty)
                    ? 'کد کانال را وارد کنید.'
                    : null,
              ),
              const SizedBox(height: 12),
              DropdownButtonFormField<int>(
                initialValue: _zoneId,
                decoration: const InputDecoration(labelText: 'زون'),
                items: [
                  for (final zone in widget.zones)
                    DropdownMenuItem(value: zone.id, child: Text(zone.name)),
                ],
                onChanged: (value) => setState(() => _zoneId = value),
              ),
              const SizedBox(height: 12),
              DropdownButtonFormField<int?>(
                initialValue: _teamId,
                decoration: const InputDecoration(labelText: 'تیم (اختیاری)'),
                items: [
                  const DropdownMenuItem<int?>(
                    value: null,
                    child: Text('بدون تیم'),
                  ),
                  for (final team in widget.teams)
                    DropdownMenuItem<int?>(
                      value: team.id,
                      child: Text(team.name),
                    ),
                ],
                onChanged: (value) => setState(() => _teamId = value),
              ),
            ],
          ),
        ),
      ),
      actions: [
        TextButton(
          onPressed: _saving ? null : () => Navigator.pop(context, false),
          child: const Text('انصراف'),
        ),
        FilledButton(
          onPressed: _saving ? null : _submit,
          child: _saving
              ? const SizedBox.square(
                  dimension: 18,
                  child: CircularProgressIndicator(strokeWidth: 2),
                )
              : const Text('ثبت کانال'),
        ),
      ],
    );
  }

  Future<void> _submit() async {
    if (!(_formKey.currentState?.validate() ?? false) || _zoneId == null) {
      return;
    }
    setState(() => _saving = true);
    try {
      await ref
          .read(adminRepositoryProvider)
          .createChannel(
            zoneId: _zoneId!,
            teamId: _teamId,
            name: _name.text.trim(),
            channelCode: _code.text.trim().toUpperCase(),
          );
      if (mounted) Navigator.pop(context, true);
    } catch (error) {
      if (mounted) _showError(context, error);
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }
}

class _SectionHeader extends StatelessWidget {
  const _SectionHeader({
    required this.title,
    required this.count,
    required this.onAdd,
  });
  final String title;
  final int count;
  final VoidCallback? onAdd;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Row(
        children: [
          Expanded(
            child: Text(
              '$title ($count)',
              style: Theme.of(context).textTheme.titleMedium,
            ),
          ),
          FilledButton.tonalIcon(
            onPressed: onAdd,
            icon: const Icon(Icons.add_rounded),
            label: const Text('افزودن'),
          ),
        ],
      ),
    );
  }
}

class _EntityCard extends StatelessWidget {
  const _EntityCard({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.status,
    required this.onToggle,
    this.onTap,
    this.activeActionLabel = 'غیرفعال‌کردن',
    this.inactiveActionLabel = 'فعال‌کردن',
  });

  final IconData icon;
  final String title;
  final String subtitle;
  final String status;
  final VoidCallback? onToggle;
  final VoidCallback? onTap;
  final String activeActionLabel;
  final String inactiveActionLabel;

  @override
  Widget build(BuildContext context) {
    final active = status == 'active';
    return Card(
      margin: const EdgeInsets.only(bottom: 9),
      child: ListTile(
        leading: Icon(
          icon,
          color: active ? TacticalColors.orange : TacticalColors.secondaryText,
        ),
        title: Text(title),
        subtitle: Text('$subtitle  •  ${active ? 'فعال' : 'غیرفعال'}'),
        onTap: onTap,
        trailing: onToggle == null
            ? const Icon(
                Icons.lock_outline_rounded,
                color: TacticalColors.secondaryText,
              )
            : IconButton(
                tooltip: active ? activeActionLabel : inactiveActionLabel,
                onPressed: onToggle,
                icon: Icon(
                  active ? Icons.toggle_on_rounded : Icons.toggle_off_rounded,
                  size: 30,
                  color: active
                      ? TacticalColors.success
                      : TacticalColors.secondaryText,
                ),
              ),
      ),
    );
  }
}

class _EmptyState extends StatelessWidget {
  const _EmptyState({required this.message});
  final String message;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 44),
    child: Text(
      message,
      textAlign: TextAlign.center,
      style: Theme.of(context).textTheme.bodyMedium
          ?.copyWith(color: TacticalColors.secondaryText),
    ),
  );
}

class _LoadError extends StatelessWidget {
  const _LoadError({required this.onRetry});
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) => Center(
    child: Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Icon(
            Icons.cloud_off_rounded,
            color: TacticalColors.warning,
            size: 32,
          ),
          const SizedBox(height: 12),
          const Text('بارگذاری انجام نشد. دسترسی و اتصال را بررسی کنید.'),
          const SizedBox(height: 12),
          OutlinedButton.icon(
            onPressed: onRetry,
            icon: const Icon(Icons.refresh_rounded),
            label: const Text('تلاش دوباره'),
          ),
        ],
      ),
    ),
  );
}

Future<String?> _askName(
  BuildContext context,
  String title,
  String label,
) async {
  final controller = TextEditingController();
  final result = await showDialog<String>(
    context: context,
    builder: (dialogContext) => AlertDialog(
      title: Text(title),
      content: TextField(
        controller: controller,
        autofocus: true,
        decoration: InputDecoration(labelText: label),
        onSubmitted: (value) => Navigator.pop(dialogContext, value.trim()),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(dialogContext),
          child: const Text('انصراف'),
        ),
        FilledButton(
          onPressed: () => Navigator.pop(dialogContext, controller.text.trim()),
          child: const Text('ثبت'),
        ),
      ],
    ),
  );
  controller.dispose();
  if (result == null || result.isEmpty) return null;
  return result;
}

Future<void> _toggleUser(
  BuildContext context,
  WidgetRef ref,
  UserRow user,
) async {
  final deactivate = user.status == 'active';
  if (deactivate) {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('حذف دسترسی کاربر؟'),
        content: const Text(
          'حساب غیرفعال می‌شود و نشست‌های ورودش باطل خواهند شد. '
          'سوابق و گزارش ممیزی برای حفظ یکپارچگی داده‌ها باقی می‌مانند؛ '
          'مالک سازمان را نمی‌توان از این مسیر حذف کرد.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, false),
            child: const Text('انصراف'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(dialogContext, true),
            child: const Text('غیرفعال‌سازی'),
          ),
        ],
      ),
    );
    if (confirmed != true) return;
  }
  try {
    final repository = ref.read(adminRepositoryProvider);
    if (deactivate) {
      await repository.deactivateUser(user.id);
    } else {
      await repository.updateUser(user.id, {'status': 'active'});
    }
    if (!context.mounted) return;
    ref.invalidate(usersProvider);
    ref.invalidate(adminOverviewProvider);
  } catch (error) {
    if (context.mounted) _showError(context, error);
  }
}

Future<void> _toggleTeam(
  BuildContext context,
  WidgetRef ref,
  TeamRow team,
) async {
  try {
    await ref.read(adminRepositoryProvider).updateTeam(team.id, {
      'status': team.status == 'active' ? 'disabled' : 'active',
    });
    if (!context.mounted) return;
    ref.invalidate(teamsProvider);
  } catch (error) {
    if (context.mounted) _showError(context, error);
  }
}

Future<void> _toggleZone(
  BuildContext context,
  WidgetRef ref,
  ZoneRow zone,
) async {
  try {
    await ref.read(adminRepositoryProvider).updateZone(zone.id, {
      'status': zone.status == 'active' ? 'disabled' : 'active',
    });
    if (!context.mounted) return;
    ref.invalidate(zonesProvider);
  } catch (error) {
    if (context.mounted) _showError(context, error);
  }
}

void _showError(BuildContext context, Object error) {
  ScaffoldMessenger.of(context)
      .showSnackBar(SnackBar(content: Text('عملیات انجام نشد: $error')));
}

String _roleLabel(String role) => switch (role) {
  'owner' => 'مالک',
  'admin' => 'مدیر',
  'team_lead' => 'سرپرست تیم',
  'operator' => 'اپراتور',
  'viewer' => 'ناظر',
  _ => role,
};
