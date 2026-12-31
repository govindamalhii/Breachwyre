import 'package:material_ui/material_ui.dart';
import 'screens/auth_screen.dart';
import 'screens/home_shell.dart';
import 'services/api_client.dart';
import 'theme/app_theme.dart';
import 'widgets/wire_join_mark.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const BreachWyreApp());
}

class BreachWyreApp extends StatefulWidget {
  final ApiClient? apiClient;

  const BreachWyreApp({super.key, this.apiClient});

  @override
  State<BreachWyreApp> createState() => _BreachWyreAppState();
}

class _BreachWyreAppState extends State<BreachWyreApp> {
  late final ApiClient _api;

  @override
  void initState() {
    super.initState();
    _api = widget.apiClient ?? ApiClient();
    _api.addListener(_onApiChanged);
    _api.init();
  }

  void _onApiChanged() {
    if (mounted) setState(() {});
  }

  @override
  void dispose() {
    _api.removeListener(_onApiChanged);
    if (widget.apiClient == null) {
      _api.dispose();
    }
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'BreachWyre',
      debugShowCheckedModeBanner: false,
      theme: BwTheme.build(),
      home: AnimatedSwitcher(
        duration: const Duration(milliseconds: 360),
        switchInCurve: Curves.easeOutCubic,
        switchOutCurve: Curves.easeInCubic,
        child: !_api.isInitialized
            ? const _SplashView(key: ValueKey('splash'))
            : (_api.isAuthenticated
                ? HomeShell(key: const ValueKey('home'), api: _api)
                : AuthScreen(key: const ValueKey('auth'), api: _api)),
      ),
    );
  }
}

class _SplashView extends StatelessWidget {
  const _SplashView({super.key});

  @override
  Widget build(BuildContext context) {
    return const Scaffold(
      body: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            WireJoinMark(size: 72, animate: true),
            SizedBox(height: 18),
            Text(
              'BREACHWYRE',
              style: TextStyle(
                fontWeight: FontWeight.w800,
                fontSize: 18,
                letterSpacing: 2.2,
              ),
            ),
            SizedBox(height: 14),
            SizedBox(
              width: 28,
              height: 28,
              child: CircularProgressIndicator(strokeWidth: 2.5),
            ),
          ],
        ),
      ),
    );
  }
}
