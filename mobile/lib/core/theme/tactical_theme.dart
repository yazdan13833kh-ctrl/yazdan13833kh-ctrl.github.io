import 'package:material_ui/material_ui.dart';

abstract final class TacticalColors {
  static const background = Color(0xFF0B0F14);
  static const surface = Color(0xFF121821);
  static const card = Color(0xFF1A222D);
  static const raised = Color(0xFF222D39);
  static const orange = Color(0xFFFF7A00);
  static const success = Color(0xFF2ECC71);
  static const warning = Color(0xFFF1C40F);
  static const danger = Color(0xFFE74C3C);
  static const info = Color(0xFF2584E8);
  static const text = Color(0xFFE6EDF3);
  static const secondaryText = Color(0xFF8B98A8);
  static const outline = Color(0xFF34404D);
}

ThemeData buildTacticalTheme() {
  const scheme = ColorScheme.dark(
    primary: TacticalColors.orange,
    onPrimary: Color(0xFF17120C),
    secondary: TacticalColors.success,
    surface: TacticalColors.surface,
    onSurface: TacticalColors.text,
    error: TacticalColors.danger,
    onError: Colors.white,
  );

  return ThemeData(
    useMaterial3: true,
    brightness: Brightness.dark,
    colorScheme: scheme,
    scaffoldBackgroundColor: TacticalColors.background,
    dividerColor: TacticalColors.outline,
    textTheme: const TextTheme(
      headlineMedium: TextStyle(fontSize: 24, fontWeight: FontWeight.w700),
      titleLarge: TextStyle(fontSize: 20, fontWeight: FontWeight.w700),
      titleMedium: TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
      bodyLarge: TextStyle(fontSize: 16, height: 1.5),
      bodyMedium: TextStyle(fontSize: 14, height: 1.45),
      labelLarge: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
      labelMedium: TextStyle(fontSize: 12, color: TacticalColors.secondaryText),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: TacticalColors.card,
      hintStyle: const TextStyle(color: TacticalColors.secondaryText),
      labelStyle: const TextStyle(color: TacticalColors.secondaryText),
      contentPadding: const EdgeInsetsDirectional.fromSTEB(16, 17, 16, 17),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: TacticalColors.outline),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: TacticalColors.outline),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: TacticalColors.orange, width: 1.5),
      ),
      errorBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: TacticalColors.danger),
      ),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        minimumSize: const Size.fromHeight(56),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        textStyle: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        minimumSize: const Size.fromHeight(52),
        foregroundColor: TacticalColors.text,
        side: const BorderSide(color: TacticalColors.outline),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
      ),
    ),
    cardTheme: CardThemeData(
      color: TacticalColors.card,
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(18),
        side: const BorderSide(color: TacticalColors.outline),
      ),
    ),
  );
}
