import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'package:breachwyre_mobile/main.dart';
import 'package:breachwyre_mobile/services/api_client.dart';
import 'package:breachwyre_mobile/theme/app_theme.dart';
import 'package:breachwyre_mobile/widgets/animated_widgets.dart';
import 'package:breachwyre_mobile/widgets/wire_join_mark.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  setUp(() {
    SharedPreferences.setMockInitialValues({});
  });

  testWidgets('renders AuthScreen with wire-join mark and academic scope note',
      (WidgetTester tester) async {
    final api = ApiClient(
      httpClient: MockClient((req) async => http.Response('{}', 200)),
    );
    await api.init();

    await tester.pumpWidget(BreachWyreApp(apiClient: api));
    await tester.pump(const Duration(milliseconds: 450));

    expect(find.byType(WireJoinMark), findsWidgets);
    expect(find.text('BREACHWYRE'), findsOneWidget);
    expect(find.text('ACADEMIC / DEMO SCOPE'), findsOneWidget);
    expect(find.text('Sign In to Workspace'), findsOneWidget);

    await tester.tap(find.text('Register'));
    await tester.pump(const Duration(milliseconds: 300));
    expect(find.text('Create Account'), findsOneWidget);
  });

  testWidgets('renders animated pipeline and gauge widgets cleanly',
      (WidgetTester tester) async {
    await tester.pumpWidget(
      MaterialApp(
        theme: BwTheme.build(),
        home: const Scaffold(
          body: Column(
            children: [
              SecurityPostureGauge(value: 80, label: 'Readiness'),
              AnimatedStagePipeline(currentStage: 'In Progress'),
              SystemStateCard(
                icon: Icons.cloud_off_rounded,
                accent: BwColors.amber,
                title: 'Offline / Fallback Cache Active',
                subtitle: 'Mocked offline state test.',
              ),
            ],
          ),
        ),
      ),
    );
    await tester.pump(const Duration(milliseconds: 950));

    expect(find.text('80%'), findsOneWidget);
    expect(find.text('In Progress'), findsOneWidget);
    expect(find.text('Offline / Fallback Cache Active'), findsOneWidget);
  });

  test('threat feed returns explicit offline-fallback when backend fails',
      () async {
    final api = ApiClient(
      httpClient: MockClient((_) async => throw Exception('offline')),
    );
    await api.init();

    final res = await api.getThreatIntel();
    expect(res.isOfflineOrCached, isTrue);
    expect(res.status, 'offline-fallback');
    expect(res.items, isNotEmpty);

    final guideReply = await api.askGuide(
      question: 'How does SHA-256 verification work?',
      language: 'ur',
    );
    expect(guideReply['direction'], 'rtl');
    expect(guideReply['mode'], 'offline-local-fallback');
  });
}
