import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/theme/tactical_theme.dart';
import '../features/auth/application/auth_controller.dart';
import '../features/auth/presentation/login_screen.dart';
import '../features/home/presentation/home_screen.dart';

class TeamRasadApp extends ConsumerStatefulWidget {
  const TeamRasadApp({super.key});

  @override
  ConsumerState<TeamRasadApp> createState() => _TeamRasadAppState();
}

class _TeamRasadAppState extends ConsumerState<TeamRasadApp> {
  @override
  void initState() {
    super.initState();
    Future<void>.microtask(
      () => ref.read(authControllerProvider.notifier).restoreSession(),
    );
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'سامانه بی‌سیم تیم رصد',
      debugShowCheckedModeBanner: false,
      theme: buildTacticalTheme(),
      locale: const Locale('fa'),
      supportedLocales: const [Locale('fa'), Locale('en')],
      localizationsDelegates: GlobalMaterialLocalizations.delegates,
      home: const _AuthGate(),
    );
  }
}

class _AuthGate extends ConsumerWidget {
  const _AuthGate();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(authControllerProvider);
    if (state.isRestoring) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }
    final user = state.user;
    return user == null ? const LoginScreen() : HomeScreen(user: user);
  }
}
