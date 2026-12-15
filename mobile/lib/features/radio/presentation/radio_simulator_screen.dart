import 'package:material_ui/material_ui.dart';

import '../../../core/theme/tactical_theme.dart';

class RadioSimulatorScreen extends StatefulWidget {
  const RadioSimulatorScreen({super.key});

  @override
  State<RadioSimulatorScreen> createState() => _RadioSimulatorScreenState();
}

class _RadioSimulatorScreenState extends State<RadioSimulatorScreen> {
  static const _channels = [
    ('عملیاتی', 'CH-01'),
    ('پشتیبانی', 'CH-02'),
    ('اضطراری', 'CH-03'),
  ];

  int _channelIndex = 0;
  bool _transmitting = false;

  void _changeChannel(int offset) {
    setState(() {
      _channelIndex =
          (_channelIndex + offset + _channels.length) % _channels.length;
    });
  }

  @override
  Widget build(BuildContext context) {
    final channel = _channels[_channelIndex];
    final status = _transmitting ? 'TRANSMIT' : 'READY';
    return Scaffold(
      appBar: AppBar(title: const Text('بیسیم شبیه‌سازی‌شده')),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(18, 12, 18, 24),
          children: [
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
              decoration: BoxDecoration(
                color: TacticalColors.warning.withValues(alpha: 0.10),
                border: Border.all(
                  color: TacticalColors.warning.withValues(alpha: 0.45),
                ),
                borderRadius: BorderRadius.circular(12),
              ),
              child: const Row(
                children: [
                  Icon(
                    Icons.science_outlined,
                    color: TacticalColors.warning,
                    size: 19,
                  ),
                  SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      'حالت شبیه‌سازی — هیچ اتصال یا ارسال واقعی رادیویی وجود ندارد.',
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),
            Container(
              padding: const EdgeInsets.all(18),
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: [
                    Color(0xFF303B46),
                    Color(0xFF171E26),
                    Color(0xFF0E1319),
                  ],
                ),
                borderRadius: BorderRadius.circular(30),
                border: Border.all(color: const Color(0xFF536170), width: 2),
                boxShadow: const [
                  BoxShadow(
                    color: Colors.black54,
                    blurRadius: 18,
                    offset: Offset(0, 8),
                  ),
                ],
              ),
              child: Column(
                children: [
                  Row(
                    children: [
                      const Icon(
                        Icons.settings_input_antenna_rounded,
                        color: TacticalColors.orange,
                      ),
                      const SizedBox(width: 8),
                      const Expanded(
                        child: Text(
                          'TEAM RASAD • SIM',
                          style: TextStyle(fontWeight: FontWeight.w700),
                        ),
                      ),
                      _SignalBars(),
                    ],
                  ),
                  const SizedBox(height: 18),
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: const Color(0xFFB5C98A),
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(
                        color: const Color(0xFF75885D),
                        width: 3,
                      ),
                    ),
                    child: DefaultTextStyle(
                      style: const TextStyle(
                        color: Color(0xFF182312),
                        fontFamily: 'monospace',
                        fontWeight: FontWeight.w700,
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: const [
                              Text('ZONE 01'),
                              Text('GPS ●'),
                              Text('▰ 87%'),
                              Text('09:41'),
                            ],
                          ),
                          const SizedBox(height: 20),
                          Text(
                            channel.$2,
                            style: const TextStyle(
                              fontSize: 28,
                              letterSpacing: 2,
                            ),
                          ),
                          Text(
                            channel.$1,
                            style: const TextStyle(
                              fontFamily: 'sans-serif',
                              fontSize: 15,
                            ),
                          ),
                          const SizedBox(height: 18),
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(
                                status,
                                style: TextStyle(
                                  color: _transmitting
                                      ? const Color(0xFF7A1515)
                                      : const Color(0xFF24451D),
                                ),
                              ),
                              const Text('SIM-0001'),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 14),
                  Row(
                    children: [
                      Expanded(
                        child: OutlinedButton.icon(
                          onPressed: () => _changeChannel(-1),
                          icon: const Icon(Icons.chevron_left_rounded),
                          label: const Text('کانال قبل'),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: OutlinedButton.icon(
                          onPressed: () => _changeChannel(1),
                          icon: const Icon(Icons.chevron_right_rounded),
                          label: const Text('کانال بعد'),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),
                  Listener(
                    key: const Key('radio-ptt'),
                    behavior: HitTestBehavior.opaque,
                    onPointerDown: (_) => setState(() => _transmitting = true),
                    onPointerUp: (_) => setState(() => _transmitting = false),
                    onPointerCancel: (_) =>
                        setState(() => _transmitting = false),
                    child: Semantics(
                      button: true,
                      label: 'نگه‌دارید برای نمایش حالت ارسال شبیه‌سازی‌شده',
                      child: AnimatedContainer(
                        duration: const Duration(milliseconds: 120),
                        width: 104,
                        height: 104,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: _transmitting
                              ? TacticalColors.danger
                              : TacticalColors.orange,
                          border: Border.all(color: Colors.white24, width: 3),
                          boxShadow: [
                            BoxShadow(
                              color:
                                  (_transmitting
                                          ? TacticalColors.danger
                                          : TacticalColors.orange)
                                      .withValues(alpha: 0.35),
                              blurRadius: 20,
                            ),
                          ],
                        ),
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            const Icon(
                              Icons.mic_rounded,
                              size: 30,
                              color: Colors.white,
                            ),
                            const SizedBox(height: 3),
                            Text(
                              _transmitting ? 'ارسال' : 'PTT',
                              style: const TextStyle(
                                color: Colors.white,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 10),
                  Text(
                    _transmitting
                        ? 'حالت ارسال نمایشی'
                        : 'برای نمایش حالت ارسال نگه دارید',
                    style: Theme.of(context).textTheme.bodySmall
                        ?.copyWith(color: TacticalColors.secondaryText),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 14),
            const Card(
              child: ListTile(
                leading: Icon(
                  Icons.info_outline_rounded,
                  color: TacticalColors.info,
                ),
                title: Text('ماکت تعاملی'),
                subtitle: Text(
                  'کانال، باتری، سیگنال و حالت PTT نمایشی هستند؛ میکروفن، GPS و سخت‌افزار خوانده نمی‌شوند.',
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _SignalBars extends StatelessWidget {
  @override
  Widget build(BuildContext context) => Row(
    crossAxisAlignment: CrossAxisAlignment.end,
    children: [
      for (var i = 1; i <= 4; i++)
        Container(
          width: 5,
          height: 6 + i * 4,
          margin: const EdgeInsetsDirectional.only(start: 2),
          decoration: BoxDecoration(
            color: i <= 3
                ? TacticalColors.success
                : TacticalColors.secondaryText,
            borderRadius: BorderRadius.circular(2),
          ),
        ),
    ],
  );
}
