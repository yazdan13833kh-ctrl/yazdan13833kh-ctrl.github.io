import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/theme/tactical_theme.dart';
import '../application/auth_controller.dart';

class LoginScreen extends ConsumerStatefulWidget {
  const LoginScreen({super.key});

  @override
  ConsumerState<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends ConsumerState<LoginScreen> {
  final _formKey = GlobalKey<FormState>();
  final _organizationController = TextEditingController();
  final _loginController = TextEditingController();
  final _passwordController = TextEditingController();
  bool _obscurePassword = true;

  @override
  void dispose() {
    _organizationController.dispose();
    _loginController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!(_formKey.currentState?.validate() ?? false)) return;
    await ref
        .read(authControllerProvider.notifier)
        .login(
          organizationCode: _organizationController.text,
          login: _loginController.text,
          password: _passwordController.text,
        );
  }

  @override
  Widget build(BuildContext context) {
    final authState = ref.watch(authControllerProvider);
    final isLoading = authState.isLoading;

    return Scaffold(
      body: Stack(
        children: [
          const Positioned.fill(
            child: CustomPaint(painter: _TacticalBackdropPainter()),
          ),
          SafeArea(
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 460),
                child: SingleChildScrollView(
                  padding: const EdgeInsetsDirectional.fromSTEB(22, 8, 22, 24),
                  child: AutofillGroup(
                    child: Form(
                      key: _formKey,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Align(
                            alignment: AlignmentDirectional.centerStart,
                            child: Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 10,
                                vertical: 7,
                              ),
                              decoration: BoxDecoration(
                                color: TacticalColors.surface.withValues(
                                  alpha: .9,
                                ),
                                borderRadius: BorderRadius.circular(20),
                                border: Border.all(
                                  color: TacticalColors.outline,
                                ),
                              ),
                              child: const Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Icon(
                                    Icons.circle,
                                    size: 7,
                                    color: TacticalColors.warning,
                                  ),
                                  SizedBox(width: 6),
                                  Text(
                                    'ورود امن سازمانی',
                                    style: TextStyle(
                                      fontSize: 10,
                                      color: TacticalColors.secondaryText,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                          const SizedBox(height: 14),
                          Center(
                            child: Container(
                              width: 82,
                              height: 82,
                              decoration: BoxDecoration(
                                shape: BoxShape.circle,
                                gradient: const RadialGradient(
                                  colors: [
                                    Color(0xFF32281D),
                                    Color(0xFF121920),
                                  ],
                                ),
                                border: Border.all(
                                  color: TacticalColors.orange.withValues(
                                    alpha: .55,
                                  ),
                                  width: 1.4,
                                ),
                                boxShadow: [
                                  BoxShadow(
                                    color: TacticalColors.orange.withValues(
                                      alpha: .13,
                                    ),
                                    blurRadius: 28,
                                    spreadRadius: 2,
                                  ),
                                ],
                              ),
                              child: const CustomPaint(
                                painter: _SignalTowerPainter(),
                              ),
                            ),
                          ),
                          const SizedBox(height: 12),
                          Text(
                            'سامانهٔ بی‌سیم تیم رصد',
                            textAlign: TextAlign.center,
                            style: Theme.of(context).textTheme.headlineMedium
                                ?.copyWith(fontSize: 23, letterSpacing: .1),
                          ),
                          const SizedBox(height: 7),
                          Text(
                            'ارتباطات میدانی و مدیریت هوشمند، در هر شرایط',
                            textAlign: TextAlign.center,
                            style: Theme.of(context).textTheme.bodyMedium
                                ?.copyWith(
                                  color: TacticalColors.secondaryText,
                                  fontSize: 12,
                                ),
                          ),
                          const SizedBox(height: 18),
                          Container(
                            padding: const EdgeInsets.all(14),
                            decoration: BoxDecoration(
                              color: const Color(0xE911171E),
                              borderRadius: BorderRadius.circular(22),
                              border: Border.all(
                                color: const Color(0xFF35414D),
                              ),
                              boxShadow: const [
                                BoxShadow(
                                  color: Colors.black45,
                                  blurRadius: 24,
                                  offset: Offset(0, 12),
                                ),
                                BoxShadow(
                                  color: Colors.white10,
                                  blurRadius: 1,
                                  offset: Offset(0, -1),
                                ),
                              ],
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.stretch,
                              children: [
                                Row(
                                  children: [
                                    const Icon(
                                      Icons.shield_outlined,
                                      color: TacticalColors.orange,
                                      size: 19,
                                    ),
                                    const SizedBox(width: 8),
                                    const Expanded(
                                      child: Text(
                                        'ورود به شبکهٔ عملیاتی',
                                        style: TextStyle(
                                          fontSize: 13,
                                          fontWeight: FontWeight.w800,
                                        ),
                                      ),
                                    ),
                                    Container(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 7,
                                        vertical: 4,
                                      ),
                                      decoration: BoxDecoration(
                                        color: TacticalColors.orange.withValues(
                                          alpha: .1,
                                        ),
                                        borderRadius: BorderRadius.circular(7),
                                        border: Border.all(
                                          color: TacticalColors.orange
                                              .withValues(alpha: .28),
                                        ),
                                      ),
                                      child: const Text(
                                        'تیم رصد',
                                        style: TextStyle(
                                          fontSize: 9,
                                          color: Color(0xFFFFB66F),
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 16),
                                TextFormField(
                                  controller: _organizationController,
                                  textDirection: TextDirection.ltr,
                                  textAlign: TextAlign.start,
                                  keyboardType: TextInputType.text,
                                  textInputAction: TextInputAction.next,
                                  autofillHints: const [
                                    AutofillHints.organizationName,
                                  ],
                                  decoration: const InputDecoration(
                                    labelText: 'کد سازمان',
                                    hintText: 'مثال: alpha-01',
                                    prefixIcon: Icon(Icons.apartment_rounded),
                                  ),
                                  validator: (value) =>
                                      (value == null || value.trim().isEmpty)
                                      ? 'کد سازمان را وارد کنید.'
                                      : null,
                                ),
                                const SizedBox(height: 8),
                                TextFormField(
                                  controller: _loginController,
                                  textDirection: TextDirection.ltr,
                                  textAlign: TextAlign.start,
                                  keyboardType: TextInputType.text,
                                  textInputAction: TextInputAction.next,
                                  autofillHints: const [AutofillHints.username],
                                  decoration: const InputDecoration(
                                    labelText: 'نام کاربری',
                                    prefixIcon: Icon(
                                      Icons.person_outline_rounded,
                                    ),
                                  ),
                                  validator: (value) =>
                                      (value == null || value.trim().isEmpty)
                                      ? 'نام کاربری را وارد کنید.'
                                      : null,
                                ),
                                const SizedBox(height: 8),
                                TextFormField(
                                  controller: _passwordController,
                                  obscureText: _obscurePassword,
                                  textInputAction: TextInputAction.done,
                                  autofillHints: const [AutofillHints.password],
                                  onFieldSubmitted: (_) => _submit(),
                                  decoration: InputDecoration(
                                    labelText: 'رمز عبور',
                                    prefixIcon: const Icon(
                                      Icons.lock_outline_rounded,
                                    ),
                                    suffixIcon: IconButton(
                                      tooltip: _obscurePassword
                                          ? 'نمایش رمز'
                                          : 'پنهان‌کردن رمز',
                                      onPressed: () => setState(
                                        () => _obscurePassword =
                                            !_obscurePassword,
                                      ),
                                      icon: Icon(
                                        _obscurePassword
                                            ? Icons.visibility_outlined
                                            : Icons.visibility_off_outlined,
                                      ),
                                    ),
                                  ),
                                  validator: (value) =>
                                      (value == null || value.isEmpty)
                                      ? 'رمز عبور را وارد کنید.'
                                      : null,
                                ),
                                if (authState.errorMessage != null) ...[
                                  const SizedBox(height: 14),
                                  _ErrorBanner(
                                    message: authState.errorMessage!,
                                  ),
                                ],
                                const SizedBox(height: 18),
                                FilledButton.icon(
                                  onPressed: isLoading ? null : _submit,
                                  icon: isLoading
                                      ? const SizedBox.square(
                                          dimension: 18,
                                          child: CircularProgressIndicator(
                                            strokeWidth: 2.2,
                                          ),
                                        )
                                      : const Icon(Icons.login_rounded),
                                  label: Text(
                                    isLoading
                                        ? 'در حال ورود...'
                                        : 'ورود به سامانه',
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(height: 18),
                          const _ConnectionStatus(),
                          const SizedBox(height: 18),
                          const Text(
                            'نسخهٔ آزمایشی · ارتباط سخت‌افزاری بیسیم در این نسخه فعال نیست',
                            textAlign: TextAlign.center,
                            style: TextStyle(
                              fontSize: 9,
                              color: Color(0xFF697681),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _SignalTowerPainter extends CustomPainter {
  const _SignalTowerPainter();

  @override
  void paint(Canvas canvas, Size size) {
    final orange = Paint()
      ..color = TacticalColors.orange
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.4
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;
    final center = Offset(size.width / 2, size.height * .68);
    final top = Offset(size.width / 2, size.height * .24);
    final left = Offset(size.width * .28, size.height * .82);
    final right = Offset(size.width * .72, size.height * .82);
    final tower = Path()
      ..moveTo(top.dx, top.dy)
      ..lineTo(left.dx, left.dy)
      ..moveTo(top.dx, top.dy)
      ..lineTo(right.dx, right.dy)
      ..moveTo(left.dx, left.dy)
      ..lineTo(right.dx, right.dy)
      ..moveTo(size.width * .39, size.height * .56)
      ..lineTo(size.width * .61, size.height * .56)
      ..moveTo(size.width * .34, size.height * .68)
      ..lineTo(size.width * .66, size.height * .68)
      ..moveTo(size.width * .29, size.height * .78)
      ..lineTo(size.width * .71, size.height * .78)
      ..moveTo(size.width * .5, size.height * .18)
      ..lineTo(size.width * .5, size.height * .1)
      ..moveTo(size.width * .43, size.height * .1)
      ..lineTo(size.width * .57, size.height * .1);
    canvas.drawPath(tower, orange);
    final waves = Paint()
      ..color = TacticalColors.orange.withValues(alpha: .88)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.0;
    for (final scale in [.18, .29, .4]) {
      canvas.drawArc(
        Rect.fromCenter(
          center: Offset(center.dx, size.height * .29),
          width: size.width * scale * 2,
          height: size.height * scale * 2,
        ),
        -2.35,
        1.55,
        false,
        waves,
      );
      canvas.drawArc(
        Rect.fromCenter(
          center: Offset(center.dx, size.height * .29),
          width: size.width * scale * 2,
          height: size.height * scale * 2,
        ),
        -.8,
        1.55,
        false,
        waves,
      );
    }
    canvas.drawLine(
      Offset(size.width * .26, size.height * .88),
      Offset(size.width * .74, size.height * .88),
      orange,
    );
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

class _TacticalBackdropPainter extends CustomPainter {
  const _TacticalBackdropPainter();

  @override
  void paint(Canvas canvas, Size size) {
    final background = Paint()..color = const Color(0xFF080D12);
    canvas.drawRect(Offset.zero & size, background);
    final glow = Paint()
      ..shader =
          RadialGradient(
            colors: [
              const Color(0xFF26313A).withValues(alpha: .75),
              const Color(0xFF080D12).withValues(alpha: 0),
            ],
          ).createShader(
            Rect.fromCircle(
              center: Offset(size.width * .55, size.height * .18),
              radius: size.width * .9,
            ),
          );
    canvas.drawRect(Offset.zero & size, glow);
    final line = Paint()
      ..color = const Color(0xFF6B7781).withValues(alpha: .08)
      ..strokeWidth = 1;
    for (var x = -size.height; x < size.width + size.height; x += 42) {
      canvas.drawLine(
        Offset(x.toDouble(), 0),
        Offset((x + size.height * .45).toDouble(), size.height),
        line,
      );
    }
    final ridge1 = Path()
      ..moveTo(0, size.height * .91)
      ..lineTo(size.width * .18, size.height * .83)
      ..lineTo(size.width * .28, size.height * .87)
      ..lineTo(size.width * .48, size.height * .79)
      ..lineTo(size.width * .7, size.height * .88)
      ..lineTo(size.width, size.height * .81)
      ..lineTo(size.width, size.height)
      ..lineTo(0, size.height)
      ..close();
    canvas.drawPath(
      ridge1,
      Paint()..color = const Color(0xFF10171D).withValues(alpha: .74),
    );
    final ridge2 = Path()
      ..moveTo(0, size.height * .95)
      ..lineTo(size.width * .19, size.height * .9)
      ..lineTo(size.width * .35, size.height * .94)
      ..lineTo(size.width * .62, size.height * .86)
      ..lineTo(size.width * .79, size.height * .93)
      ..lineTo(size.width, size.height * .89)
      ..lineTo(size.width, size.height)
      ..lineTo(0, size.height)
      ..close();
    canvas.drawPath(
      ridge2,
      Paint()..color = const Color(0xFF060A0E).withValues(alpha: .88),
    );
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

class _ErrorBanner extends StatelessWidget {
  const _ErrorBanner({required this.message});
  final String message;

  @override
  Widget build(BuildContext context) => Semantics(
    liveRegion: true,
    child: Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: TacticalColors.danger.withValues(alpha: 0.12),
        border: Border.all(
          color: TacticalColors.danger.withValues(alpha: 0.65),
        ),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Icon(
            Icons.error_outline_rounded,
            color: TacticalColors.danger,
            size: 20,
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              message,
              style: const TextStyle(color: TacticalColors.text),
            ),
          ),
        ],
      ),
    ),
  );
}

class _ConnectionStatus extends StatelessWidget {
  const _ConnectionStatus();

  @override
  Widget build(BuildContext context) => const Row(
    mainAxisAlignment: MainAxisAlignment.center,
    children: [
      Icon(Icons.circle, size: 8, color: TacticalColors.warning),
      SizedBox(width: 7),
      Text(
        'آمادهٔ اتصال به سرور',
        style: TextStyle(color: TacticalColors.secondaryText, fontSize: 11),
      ),
    ],
  );
}
