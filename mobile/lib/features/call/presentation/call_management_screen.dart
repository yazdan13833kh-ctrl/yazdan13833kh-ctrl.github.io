import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/theme/tactical_theme.dart';
import '../../admin/data/admin_repository.dart';
import '../../auth/data/auth_repository.dart';
import '../data/call_repository.dart';
import 'live_call_screen.dart';

class CallManagementScreen extends ConsumerStatefulWidget {
  const CallManagementScreen({required this.currentUser, super.key});

  final AuthUser currentUser;

  @override
  ConsumerState<CallManagementScreen> createState() =>
      _CallManagementScreenState();
}

class _CallManagementScreenState extends ConsumerState<CallManagementScreen> {
  List<TeamRow> _teams = const [];
  List<TeamMemberRow> _members = const [];
  List<CallSession> _invitations = const [];
  final Set<int> _selectedUsers = {};
  int? _teamId;
  String _mode = 'duplex';
  bool _loading = true;
  bool _busy = false;
  String? _error;
  Timer? _pollTimer;

  @override
  void initState() {
    super.initState();
    unawaited(_load());
    _pollTimer = Timer.periodic(const Duration(seconds: 10), (_) {
      unawaited(_loadInvitations());
    });
  }

  @override
  void dispose() {
    _pollTimer?.cancel();
    super.dispose();
  }

  Future<void> _load() async {
    try {
      final teamsFuture = ref.read(adminRepositoryProvider).listTeams();
      final invitationsFuture = ref.read(callRepositoryProvider).invitations();
      final results = await Future.wait<Object>([
        teamsFuture,
        invitationsFuture,
      ]);
      final teams = (results[0] as List<TeamRow>)
          .where((team) => team.status == 'active')
          .toList();
      final invitations = results[1] as List<CallSession>;
      if (!mounted) return;
      setState(() {
        _teams = teams;
        _teamId = _teamId ?? (teams.isEmpty ? null : teams.first.id);
        _invitations = invitations;
        _loading = false;
      });
      if (_teamId != null && _members.isEmpty) await _loadMembers(_teamId!);
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _error = 'تماس‌ها بارگیری نشدند؛ اتصال سرور را بررسی کنید.';
      });
    }
  }

  Future<void> _loadMembers(int teamId) async {
    try {
      final members = await ref
          .read(adminRepositoryProvider)
          .listTeamMembers(teamId);
      if (!mounted) return;
      setState(() {
        _members = members
            .where(
              (member) =>
                  member.status == 'active' &&
                  member.userId != widget.currentUser.id,
            )
            .toList();
        _selectedUsers.clear();
      });
    } catch (_) {
      if (mounted) setState(() => _error = 'فهرست اعضای تیم دریافت نشد.');
    }
  }

  Future<void> _loadInvitations() async {
    if (!mounted) return;
    try {
      final calls = await ref.read(callRepositoryProvider).invitations();
      if (mounted) setState(() => _invitations = calls);
    } catch (_) {
      // The screen shows a manual retry; polling errors should not interrupt audio.
    }
  }

  Future<void> _startCall() async {
    if (_teamId == null || _selectedUsers.isEmpty || _busy) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final repository = ref.read(callRepositoryProvider);
      final call = await repository.create(
        teamId: _teamId!,
        participantIds: _selectedUsers.toList(),
        mode: _mode,
      );
      await _join(call);
    } catch (error) {
      if (mounted) setState(() => _error = _friendlyError(error));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _accept(CallSession call) async {
    if (_busy) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await _join(call);
      await _loadInvitations();
    } catch (error) {
      if (mounted) setState(() => _error = _friendlyError(error));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _join(CallSession call) async {
    final repository = ref.read(callRepositoryProvider);
    final token = await repository.join(call.id);
    final updatedCall = await repository.getCall(call.id);
    if (!mounted) return;
    await Navigator.of(context).push<void>(
      MaterialPageRoute<void>(
        builder: (_) => LiveCallScreen(
          call: updatedCall,
          token: token,
          repository: repository,
          currentUserId: widget.currentUser.id,
        ),
      ),
    );
    await _loadInvitations();
  }

  Future<void> _decline(CallSession call) async {
    try {
      await ref.read(callRepositoryProvider).leave(call.id);
      await _loadInvitations();
    } catch (error) {
      if (mounted) setState(() => _error = _friendlyError(error));
    }
  }

  String _friendlyError(Object error) {
    if (error is DioException) {
      final data = error.response?.data;
      if (data is Map<String, dynamic> && data['detail'] != null) {
        return data['detail'].toString();
      }
      return 'تماس برقرار نشد؛ سرویس صوتی یا اتصال اینترنت در دسترس نیست.';
    }
    return 'عملیات تماس انجام نشد؛ دوباره تلاش کنید.';
  }

  @override
  Widget build(BuildContext context) {
    final canStart = widget.currentUser.role != 'viewer';
    return Scaffold(
      appBar: AppBar(
        title: const Text('تماس صوتی تیم'),
        actions: [
          IconButton(
            tooltip: 'تازه‌سازی',
            onPressed: _load,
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
                  _statusCard(),
                  if (_error != null) ...[
                    const SizedBox(height: 10),
                    _messageCard(_error!, isWarning: true),
                  ],
                  const SizedBox(height: 15),
                  _sectionTitle('دعوت‌نامه‌های دریافتی'),
                  const SizedBox(height: 8),
                  if (_invitations.isEmpty)
                    _messageCard(
                      'دعوت فعال ندارید. صفحه برای دعوت تازه هر ۱۰ ثانیه بررسی می‌شود.',
                      isWarning: false,
                    )
                  else
                    ..._invitations.map(_invitationCard),
                  const SizedBox(height: 20),
                  _sectionTitle('شروع تماس جدید'),
                  const SizedBox(height: 9),
                  if (!canStart)
                    _messageCard(
                      'حساب فقط‌خواندنی اجازهٔ شروع یا پیوستن به تماس صوتی ندارد.',
                      isWarning: true,
                    )
                  else ...[
                    DropdownButtonFormField<int>(
                      initialValue: _teamId,
                      decoration: const InputDecoration(
                        labelText: 'تیم',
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
                          : (value) {
                              if (value == null) return;
                              setState(() {
                                _teamId = value;
                                _members = const [];
                                _selectedUsers.clear();
                              });
                              unawaited(_loadMembers(value));
                            },
                    ),
                    const SizedBox(height: 12),
                    const Text(
                      'حالت تماس',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 7),
                    Row(
                      children: [
                        Expanded(
                          child: _modeButton(
                            'duplex',
                            'صدای هم‌زمان دوطرفه',
                            Icons.headphones_rounded,
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: _modeButton(
                            'ptt',
                            'فشار برای صحبت',
                            Icons.record_voice_over_rounded,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 13),
                    _sectionTitle('انتخاب اعضا'),
                    if (_members.isEmpty)
                      _messageCard(
                        'عضو دیگری در این تیم پیدا نشد.',
                        isWarning: false,
                      )
                    else
                      Container(
                        decoration: BoxDecoration(
                          borderRadius: BorderRadius.circular(15),
                          border: Border.all(color: TacticalColors.outline),
                        ),
                        child: Material(
                          color: TacticalColors.card,
                          borderRadius: BorderRadius.circular(15),
                          clipBehavior: Clip.antiAlias,
                          child: Column(
                            children: _members.map((member) {
                              final selected = _selectedUsers.contains(
                                member.userId,
                              );
                              return CheckboxListTile(
                                value: selected,
                                onChanged: _busy
                                    ? null
                                    : (value) => setState(() {
                                        if (value == true) {
                                          _selectedUsers.add(member.userId);
                                        } else {
                                          _selectedUsers.remove(member.userId);
                                        }
                                      }),
                                controlAffinity:
                                    ListTileControlAffinity.leading,
                                secondary: CircleAvatar(
                                  backgroundColor: TacticalColors.raised,
                                  child: Text(
                                    member.displayName.isEmpty
                                        ? '؟'
                                        : member.displayName[0],
                                  ),
                                ),
                                title: Text(member.displayName),
                                subtitle: Text(
                                  member.teamRole == 'team_lead'
                                      ? 'سرپرست تیم'
                                      : 'عضو تیم',
                                ),
                                dense: true,
                              );
                            }).toList(),
                          ),
                        ),
                      ),
                    const SizedBox(height: 12),
                    FilledButton.icon(
                      onPressed: _selectedUsers.isNotEmpty && !_busy
                          ? _startCall
                          : null,
                      icon: _busy
                          ? const SizedBox.square(
                              dimension: 18,
                              child: CircularProgressIndicator(strokeWidth: 2),
                            )
                          : const Icon(Icons.call_rounded),
                      label: Text(
                        _busy
                            ? 'در حال آماده‌سازی تماس...'
                            : 'دعوت و شروع تماس (${_selectedUsers.length})',
                      ),
                    ),
                  ],
                  const SizedBox(height: 14),
                  const Text(
                    'تماس‌ها صوتی‌اند و در این صفحه ضبط نمی‌شوند. برای تماس واقعی، سرویس رسانهٔ سازمان باید فعال باشد؛ در نبود آن دعوت ساخته می‌شود اما اتصال برقرار نخواهد شد.',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 10,
                      height: 1.55,
                      color: TacticalColors.secondaryText,
                    ),
                  ),
                ],
              ),
            ),
    );
  }

  Widget _invitationCard(CallSession call) {
    final names = call.participants
        .map((participant) => participant.displayName)
        .take(4)
        .join('، ');
    return Card(
      margin: const EdgeInsets.only(bottom: 8),
      child: Padding(
        padding: const EdgeInsets.all(10),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              call.mode == 'ptt'
                  ? 'دعوت تماس با فشار برای صحبت'
                  : 'دعوت تماس دوطرفه',
              style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 12),
            ),
            const SizedBox(height: 4),
            Text(
              names,
              style: const TextStyle(
                fontSize: 10,
                color: TacticalColors.secondaryText,
              ),
            ),
            const SizedBox(height: 8),
            Row(
              children: [
                Expanded(
                  child: FilledButton(
                    onPressed: _busy ? null : () => _accept(call),
                    child: const Text('پیوستن'),
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: OutlinedButton(
                    onPressed: _busy ? null : () => _decline(call),
                    child: const Text('رد دعوت'),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _modeButton(String mode, String title, IconData icon) {
    final selected = _mode == mode;
    return OutlinedButton.icon(
      onPressed: _busy ? null : () => setState(() => _mode = mode),
      icon: Icon(icon, size: 17),
      label: Text(
        title,
        textAlign: TextAlign.center,
        style: const TextStyle(fontSize: 9),
      ),
      style: OutlinedButton.styleFrom(
        foregroundColor: selected ? TacticalColors.orange : TacticalColors.text,
        side: BorderSide(
          color: selected ? TacticalColors.orange : TacticalColors.outline,
        ),
        backgroundColor: selected
            ? TacticalColors.orange.withValues(alpha: .08)
            : null,
        padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 11),
      ),
    );
  }

  Widget _statusCard() => Container(
    padding: const EdgeInsets.all(13),
    decoration: BoxDecoration(
      color: TacticalColors.card,
      borderRadius: BorderRadius.circular(15),
      border: Border.all(color: TacticalColors.outline),
    ),
    child: const Row(
      children: [
        Icon(Icons.graphic_eq_rounded, color: TacticalColors.orange),
        SizedBox(width: 10),
        Expanded(
          child: Text(
            'صدا مستقیم و رمزگذاری‌شده به سرور رسانه می‌رود؛ ضبط در برنامه خاموش است.',
            style: TextStyle(fontSize: 11, height: 1.45),
          ),
        ),
      ],
    ),
  );

  Widget _sectionTitle(String text) => Text(
    text,
    style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w800),
  );

  Widget _messageCard(String text, {required bool isWarning}) => Container(
    padding: const EdgeInsets.all(11),
    decoration: BoxDecoration(
      color: (isWarning ? TacticalColors.warning : TacticalColors.info)
          .withValues(alpha: .1),
      borderRadius: BorderRadius.circular(12),
      border: Border.all(
        color: (isWarning ? TacticalColors.warning : TacticalColors.info)
            .withValues(alpha: .3),
      ),
    ),
    child: Text(text, style: const TextStyle(fontSize: 11, height: 1.5)),
  );
}
