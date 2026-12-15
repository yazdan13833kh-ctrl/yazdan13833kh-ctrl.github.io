import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/theme/tactical_theme.dart';
import '../data/admin_repository.dart';
import 'team_members_screen.dart';

class TeamLeadTeamsScreen extends ConsumerWidget {
  const TeamLeadTeamsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Scaffold(
      appBar: AppBar(title: const Text('تیم‌های من')),
      body: ref
          .watch(teamsProvider)
          .when(
            loading: () => const Center(child: CircularProgressIndicator()),
            error: (error, _) => Center(
              child: OutlinedButton.icon(
                onPressed: () => ref.invalidate(teamsProvider),
                icon: const Icon(Icons.refresh_rounded),
                label: const Text('بارگذاری نشد؛ تلاش دوباره'),
              ),
            ),
            data: (teams) => teams.isEmpty
                ? const Center(
                    child: Text('تیمی برای حساب شما تخصیص داده نشده است.'),
                  )
                : ListView.builder(
                    padding: const EdgeInsets.all(16),
                    itemCount: teams.length,
                    itemBuilder: (context, index) {
                      final team = teams[index];
                      return Card(
                        child: ListTile(
                          leading: const Icon(
                            Icons.groups_2_outlined,
                            color: TacticalColors.orange,
                          ),
                          title: Text(team.name),
                          subtitle: const Text('نمایش و مدیریت اعضای همین تیم'),
                          trailing: const Icon(Icons.chevron_left_rounded),
                          onTap: () => Navigator.of(context).push(
                            MaterialPageRoute<void>(
                              builder: (_) => TeamMembersScreen(team: team),
                            ),
                          ),
                        ),
                      );
                    },
                  ),
          ),
    );
  }
}
