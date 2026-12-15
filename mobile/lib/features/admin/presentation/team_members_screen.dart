import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/theme/tactical_theme.dart';
import '../data/admin_repository.dart';

class TeamMembersScreen extends ConsumerStatefulWidget {
  const TeamMembersScreen({required this.team, super.key});
  final TeamRow team;

  @override
  ConsumerState<TeamMembersScreen> createState() => _TeamMembersScreenState();
}

class _TeamMembersScreenState extends ConsumerState<TeamMembersScreen> {
  final _search = TextEditingController();
  List<UserCandidateRow> _candidates = const [];
  bool _searching = false;
  bool _mutating = false;
  String? _searchError;

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  Future<void> _searchUsers() async {
    final query = _search.text.trim();
    if (query.length < 2) {
      setState(() {
        _candidates = const [];
        _searchError = query.isEmpty
            ? null
            : 'برای جست‌وجو حداقل دو نویسه وارد کنید.';
      });
      return;
    }
    setState(() {
      _searching = true;
      _searchError = null;
    });
    try {
      final result = await ref
          .read(adminRepositoryProvider)
          .searchEligibleUsers(widget.team.id, query);
      if (mounted) setState(() => _candidates = result);
    } catch (_) {
      if (mounted) {
        setState(
          () => _searchError =
              'جست‌وجو انجام نشد. دسترسی یا اتصال را بررسی کنید.',
        );
      }
    } finally {
      if (mounted) setState(() => _searching = false);
    }
  }

  Future<void> _add(UserCandidateRow candidate) async {
    setState(() => _mutating = true);
    try {
      await ref
          .read(adminRepositoryProvider)
          .addTeamMember(widget.team.id, candidate.id, 'member');
      if (!mounted) return;
      ref.invalidate(teamMembersProvider(widget.team.id));
      await _searchUsers();
      if (mounted) _message('عضو به تیم افزوده شد.');
    } catch (error) {
      if (mounted) _message('افزودن عضو انجام نشد: $error');
    } finally {
      if (mounted) setState(() => _mutating = false);
    }
  }

  Future<void> _remove(TeamMemberRow member) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('حذف از تیم'),
        content: Text('عضویت «${member.displayName}» از این تیم برداشته شود؟'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, false),
            child: const Text('انصراف'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(dialogContext, true),
            child: const Text('حذف عضویت'),
          ),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;
    setState(() => _mutating = true);
    try {
      await ref
          .read(adminRepositoryProvider)
          .removeTeamMember(widget.team.id, member.userId);
      if (mounted) {
        ref.invalidate(teamMembersProvider(widget.team.id));
        _message('عضویت از تیم برداشته شد.');
      }
    } catch (error) {
      if (mounted) _message('حذف عضویت انجام نشد: $error');
    } finally {
      if (mounted) setState(() => _mutating = false);
    }
  }

  void _message(String text) {
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(text)));
  }

  @override
  Widget build(BuildContext context) {
    final members = ref.watch(teamMembersProvider(widget.team.id));
    return Scaffold(
      appBar: AppBar(title: Text('اعضای ${widget.team.name}')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text(
            'جست‌وجوی کاربران واجد شرایط',
            style: Theme.of(context).textTheme.titleMedium,
          ),
          const SizedBox(height: 10),
          TextField(
            controller: _search,
            decoration: InputDecoration(
              labelText: 'نام یا نام کاربری',
              prefixIcon: const Icon(Icons.search_rounded),
              suffixIcon: IconButton(
                onPressed: _searchUsers,
                icon: const Icon(Icons.arrow_forward_rounded),
              ),
            ),
            onSubmitted: (_) => _searchUsers(),
          ),
          const SizedBox(height: 8),
          if (_searching) const LinearProgressIndicator(),
          if (_searchError != null)
            Text(
              _searchError!,
              style: const TextStyle(color: TacticalColors.warning),
            ),
          for (final candidate in _candidates)
            Card(
              child: ListTile(
                leading: const Icon(
                  Icons.person_add_alt_1_rounded,
                  color: TacticalColors.orange,
                ),
                title: Text(candidate.displayName),
                subtitle: Text(candidate.login),
                trailing: IconButton(
                  tooltip: 'افزودن به تیم',
                  onPressed: _mutating ? null : () => _add(candidate),
                  icon: const Icon(Icons.add_circle_outline_rounded),
                ),
              ),
            ),
          const Divider(height: 32),
          Text(
            'اعضای فعلی تیم',
            style: Theme.of(context).textTheme.titleMedium,
          ),
          const SizedBox(height: 10),
          members.when(
            loading: () => const Center(child: CircularProgressIndicator()),
            error: (error, _) => Column(
              children: [
                const Text('بارگذاری اعضا انجام نشد.'),
                TextButton(
                  onPressed: () =>
                      ref.invalidate(teamMembersProvider(widget.team.id)),
                  child: const Text('تلاش دوباره'),
                ),
              ],
            ),
            data: (rows) => rows.isEmpty
                ? const Padding(
                    padding: EdgeInsets.all(24),
                    child: Text(
                      'هنوز عضوی در این تیم نیست.',
                      textAlign: TextAlign.center,
                    ),
                  )
                : Column(
                    children: [
                      for (final member in rows)
                        Card(
                          child: ListTile(
                            leading: const Icon(Icons.person_outline_rounded),
                            title: Text(member.displayName),
                            subtitle: Text(
                              '${member.login}  •  ${member.teamRole}',
                            ),
                            trailing: IconButton(
                              tooltip: 'برداشتن عضویت',
                              onPressed: _mutating
                                  ? null
                                  : () => _remove(member),
                              icon: const Icon(Icons.person_remove_outlined),
                            ),
                          ),
                        ),
                    ],
                  ),
          ),
        ],
      ),
    );
  }
}
