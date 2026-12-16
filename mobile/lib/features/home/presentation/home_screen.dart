import 'package:material_ui/material_ui.dart';

import '../../auth/data/auth_repository.dart';
import '../../radio/presentation/radio_simulator_screen.dart';

class HomeScreen extends StatelessWidget {
  const HomeScreen({required this.user, super.key});
  final AuthUser user;

  @override
  Widget build(BuildContext context) => RadioSimulatorScreen(user: user);
}
