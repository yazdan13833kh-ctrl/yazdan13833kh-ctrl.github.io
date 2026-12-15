import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/theme/tactical_theme.dart';
import '../../admin/data/admin_repository.dart';
import '../data/device_repository.dart';

class DeviceManagementScreen extends ConsumerStatefulWidget {
  const DeviceManagementScreen({required this.role, super.key});
  final String role;

  @override
  ConsumerState<DeviceManagementScreen> createState() =>
      _DeviceManagementScreenState();
}

class _DeviceManagementScreenState
    extends ConsumerState<DeviceManagementScreen> {
  final _search = TextEditingController();
  String? _query;
  bool get _isAdmin => widget.role == 'owner' || widget.role == 'admin';

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final devices = ref.watch(devicesProvider(_query));
    final teams = ref.watch(teamsProvider);
    return Scaffold(
      appBar: AppBar(title: const Text('دستگاه‌های بی‌سیم')),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _openEditor(teams.asData?.value ?? const [], null),
        icon: const Icon(Icons.add_rounded),
        label: const Text('ثبت دستگاه'),
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
            child: TextField(
              controller: _search,
              textDirection: TextDirection.rtl,
              decoration: InputDecoration(
                labelText: 'جست‌وجو با شناسه یا نام',
                prefixIcon: const Icon(Icons.search_rounded),
                suffixIcon: IconButton(
                  tooltip: 'جست‌وجو',
                  onPressed: () => setState(() => _query = _search.text.trim()),
                  icon: const Icon(Icons.arrow_forward_rounded),
                ),
              ),
              onSubmitted: (value) => setState(() => _query = value.trim()),
            ),
          ),
          Expanded(
            child: devices.when(
              loading: () => const Center(child: CircularProgressIndicator()),
              error: (error, _) => _LoadError(
                onRetry: () => ref.invalidate(devicesProvider(_query)),
              ),
              data: (rows) => RefreshIndicator(
                onRefresh: () async => ref.invalidate(devicesProvider(_query)),
                child: rows.isEmpty
                    ? ListView(
                        children: const [
                          SizedBox(height: 56),
                          Icon(
                            Icons.sensors_off_outlined,
                            size: 36,
                            color: TacticalColors.secondaryText,
                          ),
                          SizedBox(height: 12),
                          Center(child: Text('دستگاهی پیدا نشد.')),
                        ],
                      )
                    : ListView.separated(
                        padding: const EdgeInsets.fromLTRB(16, 8, 16, 100),
                        itemCount: rows.length,
                        separatorBuilder: (_, _) => const SizedBox(height: 8),
                        itemBuilder: (context, index) {
                          final device = rows[index];
                          final teamName = teams.asData?.value
                              .where((team) => team.id == device.teamId)
                              .firstOrNull
                              ?.name;
                          return Card(
                            child: ListTile(
                              leading: Icon(
                                Icons.settings_input_antenna_rounded,
                                color: device.status == 'active'
                                    ? TacticalColors.orange
                                    : TacticalColors.secondaryText,
                              ),
                              title: Text(device.displayName),
                              subtitle: Text(
                                '${device.deviceCode} • ${device.modelName}\n'
                                '${teamName ?? 'بدون تیم'} • '
                                '${device.status == 'active' ? 'فعال' : 'غیرفعال'}'
                                '${device.isSimulated ? ' • شبیه‌سازی' : ''}',
                              ),
                              isThreeLine: true,
                              trailing: PopupMenuButton<String>(
                                onSelected: (action) {
                                  if (action == 'edit') {
                                    _openEditor(
                                      teams.asData?.value ?? const [],
                                      device,
                                    );
                                  } else {
                                    _toggle(device);
                                  }
                                },
                                itemBuilder: (_) => [
                                  const PopupMenuItem(
                                    value: 'edit',
                                    child: Text('ویرایش مشخصات'),
                                  ),
                                  PopupMenuItem(
                                    value: 'toggle',
                                    child: Text(
                                      device.status == 'active'
                                          ? 'غیرفعال‌سازی نرم'
                                          : 'فعال‌سازی',
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          );
                        },
                      ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Future<void> _openEditor(List<TeamRow> teams, DeviceRecord? device) async {
    if (!_isAdmin && teams.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('برای ثبت دستگاه باید تیم مجازی داشته باشید.'),
        ),
      );
      return;
    }
    final saved = await showDialog<bool>(
      context: context,
      builder: (_) =>
          _DeviceEditorDialog(teams: teams, device: device, isAdmin: _isAdmin),
    );
    if (saved == true && mounted) {
      ref.invalidate(devicesProvider(_query));
    }
  }

  Future<void> _toggle(DeviceRecord device) async {
    try {
      await ref.read(deviceRepositoryProvider).update(device.id, {
        'status': device.status == 'active' ? 'disabled' : 'active',
      });
      if (mounted) ref.invalidate(devicesProvider(_query));
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('تغییر وضعیت انجام نشد: $error')),
        );
      }
    }
  }
}

class _DeviceEditorDialog extends ConsumerStatefulWidget {
  const _DeviceEditorDialog({
    required this.teams,
    required this.device,
    required this.isAdmin,
  });
  final List<TeamRow> teams;
  final DeviceRecord? device;
  final bool isAdmin;

  @override
  ConsumerState<_DeviceEditorDialog> createState() =>
      _DeviceEditorDialogState();
}

class _DeviceEditorDialogState extends ConsumerState<_DeviceEditorDialog> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _code;
  late final TextEditingController _name;
  late final TextEditingController _model;
  int? _teamId;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    _code = TextEditingController(text: widget.device?.deviceCode ?? '');
    _name = TextEditingController(text: widget.device?.displayName ?? '');
    _model = TextEditingController(
      text: widget.device?.modelName ?? 'RADIO-SIM',
    );
    _teamId =
        widget.device?.teamId ??
        (widget.isAdmin ? null : widget.teams.firstOrNull?.id);
  }

  @override
  void dispose() {
    _code.dispose();
    _name.dispose();
    _model.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AlertDialog(
    title: Text(
      widget.device == null ? 'ثبت دستگاه شبیه‌سازی' : 'ویرایش دستگاه',
    ),
    content: Form(
      key: _formKey,
      child: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextFormField(
              controller: _code,
              enabled: widget.device == null,
              textDirection: TextDirection.ltr,
              textCapitalization: TextCapitalization.characters,
              decoration: const InputDecoration(
                labelText: 'شناسه یکتای دستگاه',
              ),
              validator: (value) => value == null || value.trim().length < 2
                  ? 'حداقل دو نویسه وارد کنید.'
                  : null,
            ),
            const SizedBox(height: 10),
            TextFormField(
              controller: _name,
              decoration: const InputDecoration(labelText: 'نام نمایشی'),
              validator: (value) => value == null || value.trim().isEmpty
                  ? 'نام دستگاه را وارد کنید.'
                  : null,
            ),
            const SizedBox(height: 10),
            TextFormField(
              controller: _model,
              decoration: const InputDecoration(labelText: 'مدل (صرفاً برچسب)'),
              validator: (value) => value == null || value.trim().isEmpty
                  ? 'مدل را وارد کنید.'
                  : null,
            ),
            const SizedBox(height: 10),
            DropdownButtonFormField<int?>(
              initialValue: _teamId,
              decoration: const InputDecoration(labelText: 'تیم'),
              items: [
                if (widget.isAdmin)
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
            const SizedBox(height: 8),
            const Text(
              'این ثبت، ماکت نرم‌افزاری است و به سخت‌افزار رادیو متصل نمی‌شود.',
              style: TextStyle(color: TacticalColors.warning),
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
        onPressed: _saving ? null : _save,
        child: _saving
            ? const SizedBox.square(
                dimension: 18,
                child: CircularProgressIndicator(strokeWidth: 2),
              )
            : const Text('ذخیره'),
      ),
    ],
  );

  Future<void> _save() async {
    if (!(_formKey.currentState?.validate() ?? false)) return;
    setState(() => _saving = true);
    try {
      final repo = ref.read(deviceRepositoryProvider);
      if (widget.device == null) {
        await repo.create(
          deviceCode: _code.text.trim().toUpperCase(),
          displayName: _name.text.trim(),
          modelName: _model.text.trim(),
          teamId: _teamId,
        );
      } else {
        await repo.update(widget.device!.id, {
          'display_name': _name.text.trim(),
          'model_name': _model.text.trim(),
          'team_id': _teamId,
        });
      }
      if (mounted) Navigator.pop(context, true);
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('ذخیره دستگاه انجام نشد: $error')),
        );
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }
}

class _LoadError extends StatelessWidget {
  const _LoadError({required this.onRetry});
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) => Center(
    child: Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        const Text('دریافت دستگاه‌ها انجام نشد؛ دسترسی و شبکه را بررسی کنید.'),
        TextButton(onPressed: onRetry, child: const Text('تلاش دوباره')),
      ],
    ),
  );
}
