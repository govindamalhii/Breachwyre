import 'package:material_ui/material_ui.dart';

class BwColors {
  static const Color bg = Color(0xFF0A0E17);
  static const Color surface = Color(0xFF121926);
  static const Color surfaceElevated = Color(0xFF1A2334);
  static const Color border = Color(0xFF253248);

  static const Color ink = Color(0xFFF8FAFC);
  static const Color inkMuted = Color(0xFF94A3B8);

  static const Color cyan = Color(0xFF06B6D4);
  static const Color indigo = Color(0xFF6366F1);
  static const Color violet = Color(0xFF8B5CF6);
  static const Color emerald = Color(0xFF10B981);
  static const Color amber = Color(0xFFF59E0B);
  static const Color amberNode = Color(0xFFB45309);
  static const Color crimson = Color(0xFFF43F5E);
}

class BwTheme {
  static const TextStyle mono = TextStyle(
    fontFamily: 'monospace',
    letterSpacing: -0.2,
  );

  static ThemeData build() {
    const colorScheme = ColorScheme.dark(
      brightness: Brightness.dark,
      primary: BwColors.cyan,
      onPrimary: Color(0xFF04131B),
      secondary: BwColors.indigo,
      onSecondary: Colors.white,
      tertiary: BwColors.emerald,
      error: BwColors.crimson,
      surface: BwColors.surface,
      onSurface: BwColors.ink,
    );

    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.dark,
      colorScheme: colorScheme,
      scaffoldBackgroundColor: BwColors.bg,
      cardTheme: CardThemeData(
        color: BwColors.surface,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(18),
          side: const BorderSide(color: BwColors.border, width: 1),
        ),
      ),
      appBarTheme: const AppBarTheme(
        backgroundColor: Color(0xEE0A0E17),
        elevation: 0,
        scrolledUnderElevation: 0,
        surfaceTintColor: Colors.transparent,
        titleTextStyle: TextStyle(
          color: BwColors.ink,
          fontSize: 18,
          fontWeight: FontWeight.w700,
          letterSpacing: -0.3,
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: BwColors.surfaceElevated,
        contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: BwColors.border),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: BwColors.border),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: BwColors.cyan, width: 1.5),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: BwColors.crimson),
        ),
        labelStyle: const TextStyle(color: BwColors.inkMuted, fontSize: 13),
        hintStyle: const TextStyle(color: Color(0xFF64748B), fontSize: 13),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: BwColors.cyan,
          foregroundColor: const Color(0xFF04131B),
          textStyle: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14),
          padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 14),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: BwColors.ink,
          side: const BorderSide(color: BwColors.border),
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        ),
      ),
      snackBarTheme: SnackBarThemeData(
        backgroundColor: BwColors.surfaceElevated,
        contentTextStyle: const TextStyle(color: BwColors.ink, fontSize: 13),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
          side: const BorderSide(color: BwColors.border),
        ),
      ),
    );
  }

  static Color severityColor(String? severity) {
    switch ((severity ?? '').toLowerCase()) {
      case 'critical':
        return BwColors.crimson;
      case 'high':
        return const Color(0xFFFB7185);
      case 'medium':
      case 'elevated':
        return BwColors.amber;
      case 'low':
        return BwColors.cyan;
      case 'verified':
      case 'resolved':
      case 'fixed':
        return BwColors.emerald;
      default:
        return BwColors.indigo;
    }
  }
}
