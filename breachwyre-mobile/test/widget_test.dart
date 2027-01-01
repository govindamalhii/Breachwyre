import 'dart:convert';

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

  testWidgets('renders clean AuthScreen and toggles requester/responder',
      (WidgetTester tester) async {
    final api = ApiClient(
      httpClient: MockClient((req) async => http.Response('{}', 200)),
    );
    await api.init();

    await tester.pumpWidget(BreachWyreApp(apiClient: api));
    await tester.pump(const Duration(milliseconds: 600));

    expect(find.byType(WireJoinMark), findsWidgets);
    expect(find.text('BREACHWYRE'), findsOneWidget);
    expect(find.text('Create Account'), findsOneWidget);

    await tester.ensureVisible(find.text('Create Account'));
    await tester.tap(find.text('Create Account'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 400));
    expect(find.text('Requester'), findsOneWidget);
    expect(find.text('Responder'), findsOneWidget);
    expect(find.text('Create Requester Account'), findsOneWidget);

    await tester.ensureVisible(find.text('Responder'));
    await tester.tap(find.text('Responder'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 400));
    expect(find.text('Primary Security Focus'), findsOneWidget);
    expect(find.text('Submit Responder Application'), findsOneWidget);
  });

  testWidgets('requester email registration saves session and enters HomeShell',
      (WidgetTester tester) async {
    final api = ApiClient(
      httpClient: MockClient((req) async {
        if (req.url.path.endsWith('/auth/register')) {
          return http.Response(
            jsonEncode({
              'message': 'Account created!',
              'token': 'jwt_test_token',
              'user': {
                'id': 99,
                'name': 'Jane Tester',
                'email': 'jane@example.com',
                'role': 'requester',
              },
            }),
            200,
          );
        }
        if (req.url.path.endsWith('/scopes') ||
            req.url.path.endsWith('/cases/my') ||
            req.url.path.endsWith('/threat-intel')) {
          return http.Response('[]', 200);
        }
        if (req.url.path.endsWith('/awareness/modules')) {
          return http.Response(
            jsonEncode({
              'modules': [],
              'stats': {'readiness_score': 0},
            }),
            200,
          );
        }
        if (req.url.path.endsWith('/guide/meta')) {
          return http.Response(
            jsonEncode({'supported_languages': [], 'suggestions': []}),
            200,
          );
        }
        return http.Response('{}', 200);
      }),
    );
    await api.init();

    await tester.pumpWidget(BreachWyreApp(apiClient: api));
    await tester.pump(const Duration(milliseconds: 450));

    await tester.tap(find.text('Create Account'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 400));

    final fields = find.byType(TextField);
    await tester.enterText(fields.at(0), 'Jane Tester');
    await tester.enterText(fields.at(1), 'jane@example.com');
    await tester.enterText(fields.at(2), 'StrongPass#123');
    await tester.ensureVisible(find.text('Create Requester Account'));
    await tester.tap(find.text('Create Requester Account'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 600));

    expect(api.isAuthenticated, isTrue);
    expect(find.text('Jane Tester'), findsOneWidget);
  });

  testWidgets('responder registration awaits admin approval cleanly',
      (WidgetTester tester) async {
    String? sentSpecialty;
    final api = ApiClient(
      httpClient: MockClient((req) async {
        if (req.url.path.endsWith('/auth/register')) {
          final body = jsonDecode(req.body) as Map<String, dynamic>;
          sentSpecialty = body['specialty']?.toString();
          return http.Response(
            jsonEncode({
              'message': 'Responder application submitted for administrator approval.',
              'token': null,
              'user': {
                'id': 100,
                'name': 'Alex Responder',
                'email': 'alex@example.com',
                'role': 'responder',
                'specialty': sentSpecialty,
              },
            }),
            200,
          );
        }
        return http.Response('{}', 200);
      }),
    );
    await api.init();

    await tester.pumpWidget(BreachWyreApp(apiClient: api));
    await tester.pump(const Duration(milliseconds: 600));

    await tester.ensureVisible(find.text('Create Account'));
    await tester.tap(find.text('Create Account'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 400));
    await tester.ensureVisible(find.text('Responder'));
    await tester.tap(find.text('Responder'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 400));

    final fields = find.byType(TextField);
    await tester.enterText(fields.at(0), 'Alex Responder');
    await tester.enterText(fields.at(1), 'alex@example.com');
    await tester.enterText(fields.at(2), 'StrongPass#123');
    await tester.ensureVisible(find.text('Submit Responder Application'));
    await tester.tap(find.text('Submit Responder Application'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));

    expect(api.isAuthenticated, isFalse);
    expect(sentSpecialty, 'Web & API Penetration Testing');
    expect(
      find.text('Responder application submitted for administrator approval.'),
      findsOneWidget,
    );
  });

  testWidgets('admin signs into 3-tab Control/Team/Audit console without AI Guide',
      (WidgetTester tester) async {
    SharedPreferences.setMockInitialValues({
      'bw_jwt_token': 'admin_jwt_token',
      'bw_user_json': jsonEncode({
        'id': 1,
        'name': 'Govinda Admin',
        'email': 'admin@breachwyre.com',
        'role': 'admin',
      }),
    });

    final api = ApiClient(
      httpClient: MockClient((req) async {
        if (req.url.path.endsWith('/auth/me')) {
          return http.Response(
            jsonEncode({
              'id': 1,
              'name': 'Govinda Admin',
              'email': 'admin@breachwyre.com',
              'role': 'admin',
            }),
            200,
          );
        }
        return http.Response('[]', 200);
      }),
    );
    await api.init();

    await tester.pumpWidget(BreachWyreApp(apiClient: api));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));

    expect(find.text('Operations Control Center'), findsOneWidget);
    expect(find.text('Control'), findsOneWidget);
    expect(find.text('Team'), findsOneWidget);
    expect(find.text('Audit'), findsOneWidget);
    expect(find.text('AI Guide'), findsNothing);
    expect(find.text('Intel & Lab'), findsNothing);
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
