import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/theme/tactical_theme.dart';
import '../../admin/presentation/admin_management_screen.dart';
import '../../admin/presentation/team_lead_teams_screen.dart';
import '../../auth/application/auth_controller.dart';
import '../../chat/presentation/chat_screen.dart';
import '../../radio/presentation/device_management_screen.dart';
import '../../radio/presentation/radio_simulator_screen.dart';
import '../../auth/data/auth_repository.dart';

class HomeScreen extends ConsumerWidget {
  const HomeScreen({required this.user, super.key});
  final AuthUser user;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('مرکز فرماندهی'),
        actions: [
          IconButton(
            tooltip: 'خروج از حساب',
            onPressed: () => ref.read(authControllerProvider.notifier).logout(),
            icon: const Icon(Icons.logout_rounded),
          ),
        ],
      ),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsetsDirectional.fromSTEB(16, 12, 16, 28),
          children: [
            const _SessionBanner(),
            const SizedBox(height: 14),
            FilledButton.icon(
              onPressed: () => Navigator.of(context).push(
                MaterialPageRoute<void>(
                  builder: (_) => const RadioSimulatorScreen(),
                ),
              ),
              icon: const Icon(Icons.settings_input_antenna_rounded),
              label: const Text('بازکردن ماکت تعاملی بیسیم'),
            ),
            const SizedBox(height: 8),
            OutlinedButton.icon(
              onPressed: () => Navigator.of(context).push(
                MaterialPageRoute<void>(
                  builder: (_) => ChatScreen(currentUser: user),
                ),
              ),
              icon: const Icon(Icons.forum_outlined),
              label: const Text('پیام‌ها و گفت‌وگوها'),
            ),
            if (user.role == 'owner' ||
                user.role == 'admin' ||
                user.role == 'team_lead') ...[
              const SizedBox(height: 8),
              OutlinedButton.icon(
                onPressed: () => Navigator.of(context).push(
                  MaterialPageRoute<void>(
                    builder: (_) => DeviceManagementScreen(role: user.role),
                  ),
                ),
                icon: const Icon(Icons.devices_other_rounded),
                label: const Text('مدیریت دستگاه‌ها'),
              ),
            ],
            if (user.role == 'owner' ||
                user.role == 'admin' ||
                user.role == 'team_lead') ...[
              const SizedBox(height: 14),
              FilledButton.tonalIcon(
                onPressed: () => Navigator.of(context).push(
                  MaterialPageRoute<void>(
                    builder: (_) => user.role == 'team_lead'
                        ? const TeamLeadTeamsScreen()
                        : AdminManagementScreen(
                            userId: user.id,
                            role: user.role,
                          ),
                  ),
                ),
                icon: Icon(
                  user.role == 'team_lead'
                      ? Icons.groups_2_outlined
                      : Icons.admin_panel_settings_outlined,
                ),
                label: Text(
                  user.role == 'team_lead'
                      ? 'مدیریت اعضای تیم'
                      : 'مدیریت سازمان',
                ),
              ),
            ],
            const SizedBox(height: 16),
            Card(
              child: Padding(
                padding: const EdgeInsets.all(18),
                child: Row(
                  children: [
                    Container(
                      width: 52,
                      height: 52,
                      decoration: BoxDecoration(
                        color: TacticalColors.orange.withValues(alpha: 0.12),
                        borderRadius: BorderRadius.circular(16),
                      ),
                      child: const Icon(
                        Icons.person_rounded,
                        color: TacticalColors.orange,
                      ),
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            user.displayName,
                            style: Theme.of(context).textTheme.titleMedium,
                          ),
                          const SizedBox(height: 4),
                          Text(
                            'نقش: ${_roleName(user.role)}',
                            style: Theme.of(context).textTheme.bodyMedium
                                ?.copyWith(color: TacticalColors.secondaryText),
                          ),
                        ],
                      ),
                    ),
                    const Icon(
                      Icons.verified_user_outlined,
                      color: TacticalColors.success,
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 18),
            Text(
              'ماژول‌های سامانه',
              style: Theme.of(context).textTheme.titleLarge,
            ),
            const SizedBox(height: 10),
            const _ModuleRow(
              icon: Icons.groups_2_outlined,
              title: 'کاربران و تیم‌ها',
              subtitle:
                  'هسته دسترسی در API آماده است؛ رابط مدیریتی در حال ساخت است.',
              available: true,
            ),
            const SizedBox(height: 10),
            const _ModuleRow(
              icon: Icons.cell_tower_rounded,
              title: 'بیسیم و دستگاه‌ها',
              subtitle: 'ماکت تعاملی بیسیم و ثبت دستگاه شبیه‌سازی‌شده در این فاز فعال است.',
              available: true,
            ),
            const SizedBox(height: 10),
            const _ModuleRow(
              icon: Icons.forum_outlined,
              title: 'پیام و موقعیت',
              subtitle: 'در مرحله بعدی محصول',
            ),
            const SizedBox(height: 10),
            const _ModuleRow(
              icon: Icons.graphic_eq_rounded,
              title: 'تماس صوتی و PTT',
              subtitle: 'در مرحله بعدی محصول',
            ),
            const SizedBox(height: 20),
            Text(
              'این نسخه برای آزمون هسته ورود و مجوزهاست؛ تماس، چت، نقشه و ارتباط با رادیوی واقعی هنوز فعال نیستند.',
              style: Theme.of(context).textTheme.bodySmall
                  ?.copyWith(color: TacticalColors.secondaryText, height: 1.5),
            ),
          ],
        ),
      ),
    );
  }

  String _roleName(String role) => switch (role) {
    'owner' => 'مالک سازمان',
    'admin' => 'مدیر سازمان',
    'team_lead' => 'سرپرست تیم',
    'operator' => 'اپراتور',
    'viewer' => 'ناظر',
    _ => role,
  };
}

class _SessionBanner extends StatelessWidget {
  const _SessionBanner();

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsetsDirectional.fromSTEB(14, 12, 14, 12),
      decoration: BoxDecoration(
        color: TacticalColors.success.withValues(alpha: 0.08),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(
          color: TacticalColors.success.withValues(alpha: 0.3),
        ),
      ),
      child: const Row(
        children: [
          Icon(Icons.shield_outlined, color: TacticalColors.success, size: 19),
          SizedBox(width: 10),
          Expanded(child: Text('نشست کاربری احراز هویت شده است')),
          Icon(Icons.circle, color: TacticalColors.success, size: 9),
        ],
      ),
    );
  }
}

class _ModuleRow extends StatelessWidget {
  const _ModuleRow({
    required this.icon,
    required this.title,
    required this.subtitle,
    this.available = false,
  });

  final IconData icon;
  final String title;
  final String subtitle;
  final bool available;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: ListTile(
        contentPadding: const EdgeInsetsDirectional.fromSTEB(14, 8, 14, 8),
        leading: Icon(
          icon,
          size: 25,
          color: available
              ? TacticalColors.orange
              : TacticalColors.secondaryText,
        ),
        title: Text(title, style: Theme.of(context).textTheme.titleMedium),
        subtitle: Padding(
          padding: const EdgeInsets.only(top: 4),
          child: Text(subtitle, style: Theme.of(context).textTheme.bodySmall),
        ),
        trailing: Icon(
          available ? Icons.check_circle_outline : Icons.lock_outline,
          color: available
              ? TacticalColors.success
              : TacticalColors.secondaryText,
          size: 20,
        ),
      ),
    );
  }
}
