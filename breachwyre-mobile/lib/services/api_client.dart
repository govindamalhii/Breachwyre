import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

class ApiException implements Exception {
  final int statusCode;
  final String message;
  final String? requestId;

  ApiException(this.statusCode, this.message, {this.requestId});

  bool get isForbidden => statusCode == 403;
  bool get isUnauthorized => statusCode == 401;

  @override
  String toString() =>
      requestId != null ? '[$statusCode] $message (req: $requestId)' : '[$statusCode] $message';
}

class ThreatFeedResult {
  final List<Map<String, dynamic>> items;
  final String status; // 'live' | 'stale-cache' | 'bootstrap-fallback' | 'offline-fallback'

  ThreatFeedResult({required this.items, required this.status});

  bool get isOfflineOrCached => status != 'live';
}

class ApiClient extends ChangeNotifier {
  static const String defaultApiBase = 'https://breachwyre-api.onrender.com/api';
  static const List<String> presetUrls = [
    'https://breachwyre-api.onrender.com/api',
    'http://10.0.2.2:3000/api',
    'http://127.0.0.1:3000/api',
  ];

  static const _prefBaseUrl = 'bw_api_base_url';
  static const _prefToken = 'bw_jwt_token';
  static const _prefUser = 'bw_user_json';

  final http.Client _http;
  SharedPreferences? _prefs;

  String _baseUrl = defaultApiBase;
  String? _token;
  Map<String, dynamic>? _user;
  bool _initialized = false;

  ApiClient({http.Client? httpClient}) : _http = httpClient ?? http.Client();

  String get baseUrl => _baseUrl;
  String? get token => _token;
  Map<String, dynamic>? get user => _user;
  bool get isAuthenticated => _token != null && _token!.isNotEmpty && _user != null;
  bool get isInitialized => _initialized;

  String get role => ((_user?['role'] as String?) ?? 'requester').toLowerCase();
  bool get isAdmin => role == 'admin';
  bool get isResponder => role == 'responder';
  bool get isAuditor => role == 'auditor';

  Future<void> init() async {
    if (_initialized) return;
    _prefs = await SharedPreferences.getInstance();
    final savedUrl = _prefs?.getString(_prefBaseUrl);
    if (savedUrl != null && savedUrl.trim().isNotEmpty) {
      _baseUrl = normalizeBaseUrl(savedUrl);
    }
    _token = _prefs?.getString(_prefToken);
    final rawUser = _prefs?.getString(_prefUser);
    if (rawUser != null && rawUser.isNotEmpty) {
      try {
        _user = Map<String, dynamic>.from(jsonDecode(rawUser) as Map);
      } catch (_) {
        _user = null;
      }
    }
    _initialized = true;
    notifyListeners();

    if (_token != null && _token!.isNotEmpty) {
      try {
        final refreshed = await getMe();
        await _saveSession(_token!, refreshed);
      } on ApiException catch (e) {
        if (e.isUnauthorized) {
          await logout();
        }
      } catch (_) {
        // Offline at launch: retain cached user session until reachable
      }
    }
  }

  static String normalizeBaseUrl(String raw) {
    var v = raw.trim().replaceAll(RegExp(r'/+$'), '');
    if (!v.startsWith('http://') && !v.startsWith('https://')) {
      v = 'http://$v';
    }
    if (!v.endsWith('/api')) {
      v = '$v/api';
    }
    return v;
  }

  Future<void> setBaseUrl(String url) async {
    _baseUrl = normalizeBaseUrl(url);
    _prefs ??= await SharedPreferences.getInstance();
    await _prefs?.setString(_prefBaseUrl, _baseUrl);
    notifyListeners();
  }

  Future<void> _saveSession(String token, Map<String, dynamic> user) async {
    _token = token;
    _user = user;
    _prefs ??= await SharedPreferences.getInstance();
    await _prefs?.setString(_prefToken, token);
    await _prefs?.setString(_prefUser, jsonEncode(user));
    notifyListeners();
  }

  Future<void> logout() async {
    _token = null;
    _user = null;
    _prefs ??= await SharedPreferences.getInstance();
    await _prefs?.remove(_prefToken);
    await _prefs?.remove(_prefUser);
    notifyListeners();
  }

  Map<String, String> _headers({bool json = true}) {
    final map = <String, String>{};
    if (json) {
      map['Content-Type'] = 'application/json';
      map['Accept'] = 'application/json';
    }
    if (_token != null && _token!.isNotEmpty) {
      map['Authorization'] = 'Bearer $_token';
    }
    return map;
  }

  Uri _uri(String path, [Map<String, String>? query]) {
    final cleanPath = path.startsWith('/') ? path : '/$path';
    final base = Uri.parse('$_baseUrl$cleanPath');
    if (query == null || query.isEmpty) return base;
    return base.replace(queryParameters: query);
  }

  dynamic _decodeResponse(http.Response res) {
    dynamic data;
    if (res.body.isNotEmpty) {
      try {
        data = jsonDecode(res.body);
      } catch (_) {
        data = {'detail': res.body};
      }
    }
    if (res.statusCode >= 200 && res.statusCode < 300) {
      return data;
    }

    String msg = 'Request failed with HTTP ${res.statusCode}';
    String? reqId;
    if (data is Map) {
      final errObj = data['error'];
      if (errObj is Map) {
        msg = (errObj['message'] ?? data['detail'] ?? msg).toString();
        reqId = errObj['request_id']?.toString();
      } else if (data['detail'] != null) {
        msg = data['detail'].toString();
      }
    }
    throw ApiException(res.statusCode, msg, requestId: reqId);
  }

  Future<dynamic> _get(String path, {Map<String, String>? query}) async {
    final res = await _http
        .get(_uri(path, query), headers: _headers())
        .timeout(const Duration(seconds: 45));
    return _decodeResponse(res);
  }

  Future<dynamic> _post(String path, Map<String, dynamic> body) async {
    final res = await _http
        .post(_uri(path), headers: _headers(), body: jsonEncode(body))
        .timeout(const Duration(seconds: 45));
    return _decodeResponse(res);
  }

  Future<dynamic> _patch(String path, Map<String, dynamic> body) async {
    final res = await _http
        .patch(_uri(path), headers: _headers(), body: jsonEncode(body))
        .timeout(const Duration(seconds: 45));
    return _decodeResponse(res);
  }

  // --- Health & Auth ---

  Future<Map<String, dynamic>> checkHealth() async {
    final data = await _get('/health');
    return Map<String, dynamic>.from(data as Map);
  }

  Future<Map<String, dynamic>> login(String email, String password) async {
    final data = await _post('/auth/login', {
      'email': email.trim(),
      'password': password,
    });
    final map = Map<String, dynamic>.from(data as Map);
    final token = map['token']?.toString();
    final user = map['user'] is Map
        ? Map<String, dynamic>.from(map['user'] as Map)
        : <String, dynamic>{};
    if (token != null && token.isNotEmpty) {
      await _saveSession(token, user);
    }
    return map;
  }

  Future<Map<String, dynamic>> register({
    required String name,
    required String email,
    required String password,
    required String role,
    String? specialty,
    String? bio,
  }) async {
    final data = await _post('/auth/register', {
      'name': name.trim(),
      'email': email.trim(),
      'password': password,
      'role': role,
      if (specialty != null && specialty.trim().isNotEmpty)
        'specialty': specialty.trim(),
      if (bio != null && bio.trim().isNotEmpty) 'bio': bio.trim(),
    });
    final map = Map<String, dynamic>.from(data as Map);
    final token = map['token']?.toString();
    final user = map['user'] is Map
        ? Map<String, dynamic>.from(map['user'] as Map)
        : null;
    if (token != null && token.isNotEmpty && user != null) {
      await _saveSession(token, user);
    }
    return map;
  }

  Future<Map<String, dynamic>> getMe() async {
    final data = await _get('/auth/me');
    return Map<String, dynamic>.from(data as Map);
  }

  // --- Scope Attestations ---

  Future<List<Map<String, dynamic>>> getScopes() async {
    final data = await _get('/scopes');
    return (data as List).map((e) => Map<String, dynamic>.from(e as Map)).toList();
  }

  Future<Map<String, dynamic>> createScope({
    required String targetIdentifier,
    required List<String> allowedDomains,
    required List<String> allowedIps,
    required String ownershipProofNote,
    required DateTime expiresAt,
  }) async {
    final data = await _post('/scopes', {
      'target_identifier': targetIdentifier.trim(),
      'allowed_domains': allowedDomains,
      'allowed_ips': allowedIps,
      'ownership_proof_note': ownershipProofNote.trim(),
      'attested_by_requester': true,
      'expires_at': expiresAt.toUtc().toIso8601String(),
    });
    return Map<String, dynamic>.from(data as Map);
  }

  Future<Map<String, dynamic>> approveScope(int id) async {
    final data = await _post('/scopes/$id/approve', {});
    return Map<String, dynamic>.from(data as Map);
  }

  Future<Map<String, dynamic>> revokeScope(int id) async {
    final data = await _post('/scopes/$id/revoke', {});
    return Map<String, dynamic>.from(data as Map);
  }

  // --- Cases, Findings & Evidence ---

  Future<List<Map<String, dynamic>>> getCasesForRole() async {
    final path = isAdmin
        ? '/admin/cases'
        : (isResponder || isAuditor ? '/cases/assigned' : '/cases/my');
    final data = await _get(path);
    return (data as List).map((e) => Map<String, dynamic>.from(e as Map)).toList();
  }

  Future<Map<String, dynamic>> getCase(int id) async {
    final data = await _get('/cases/$id');
    return Map<String, dynamic>.from(data as Map);
  }

  Future<Map<String, dynamic>> createCase({
    required String title,
    required String description,
    required String serviceType,
    required String targetScope,
    required int scopeAttestationId,
    String? fileName,
    String? evidenceContent,
  }) async {
    final data = await _post('/cases', {
      'title': title.trim(),
      'description': description.trim(),
      'service_type': serviceType,
      'target_scope': targetScope.trim(),
      'scope_attestation_id': scopeAttestationId,
      if (fileName != null && fileName.trim().isNotEmpty)
        'fileName': fileName.trim(),
      if (evidenceContent != null && evidenceContent.trim().isNotEmpty)
        'evidenceContent': evidenceContent,
    });
    return Map<String, dynamic>.from(data as Map);
  }

  Future<Map<String, dynamic>> updateCaseStage(int caseId, String status,
      {String? note}) async {
    final data = await _patch('/cases/$caseId/stage', {
      'status': status,
      if (note != null && note.trim().isNotEmpty) 'note': note.trim(),
    });
    return Map<String, dynamic>.from(data as Map);
  }

  Future<Map<String, dynamic>> assignCase(int caseId, int responderId) async {
    final data =
        await _post('/cases/$caseId/assign', {'specialist_id': responderId});
    return Map<String, dynamic>.from(data as Map);
  }

  Future<Map<String, dynamic>> addFinding({
    required int caseId,
    required String title,
    required String severity,
    String? affectedAsset,
    required String description,
    required String recommendation,
  }) async {
    final data = await _post('/cases/$caseId/findings', {
      'title': title.trim(),
      'severity': severity,
      if (affectedAsset != null && affectedAsset.trim().isNotEmpty)
        'affected_asset': affectedAsset.trim(),
      'description': description.trim(),
      'recommendation': recommendation.trim(),
    });
    return Map<String, dynamic>.from(data as Map);
  }

  Future<Map<String, dynamic>> updateFindingStatus(
      int findingId, String status) async {
    final data = await _patch('/findings/$findingId', {'status': status});
    return Map<String, dynamic>.from(data as Map);
  }

  Future<Map<String, dynamic>> getAttachment(int attachmentId) async {
    final data = await _get('/attachments/$attachmentId');
    return Map<String, dynamic>.from(data as Map);
  }

  Future<Map<String, dynamic>> verifyAttachment(int attachmentId) async {
    final data = await _post('/attachments/$attachmentId/verify', {});
    return Map<String, dynamic>.from(data as Map);
  }

  Future<Map<String, dynamic>> uploadTextEvidence({
    required int caseId,
    required String fileName,
    required String content,
  }) async {
    final req = http.MultipartRequest('POST', _uri('/cases/$caseId/attachments'));
    if (_token != null && _token!.isNotEmpty) {
      req.headers['Authorization'] = 'Bearer $_token';
    }
    final cleanName = fileName.trim().isEmpty ? 'evidence.log' : fileName.trim();
    req.files.add(
      http.MultipartFile.fromBytes(
        'file',
        utf8.encode(content),
        filename: cleanName,
      ),
    );
    final streamed = await _http.send(req).timeout(const Duration(seconds: 45));
    final res = await http.Response.fromStream(streamed);
    final data = _decodeResponse(res);
    return Map<String, dynamic>.from(data as Map);
  }

  Future<List<Map<String, dynamic>>> getTeamResponders() async {
    final data = await _get('/team');
    return (data as List).map((e) => Map<String, dynamic>.from(e as Map)).toList();
  }

  // --- War Room Chat & WebSocket ---

  Future<List<Map<String, dynamic>>> getMessages(int caseId,
      {int afterSeq = 0}) async {
    final data = await _get('/cases/$caseId/messages',
        query: {'after_seq': afterSeq.toString()});
    return (data as List).map((e) => Map<String, dynamic>.from(e as Map)).toList();
  }

  Future<Map<String, dynamic>> sendMessage(int caseId, String content) async {
    final data = await _post('/cases/$caseId/messages', {
      'content': content.trim(),
      'message_type': 'text',
    });
    return Map<String, dynamic>.from(data as Map);
  }

  Future<WebSocket> connectWarRoomWs(int caseId, {int lastSeq = 0}) async {
    final httpUri = _uri('/cases/$caseId/ws', {
      'token': _token ?? '',
      'last_seq': lastSeq.toString(),
    });
    final wsScheme = httpUri.scheme == 'https' ? 'wss' : 'ws';
    final wsUri = httpUri.replace(scheme: wsScheme);
    return WebSocket.connect(wsUri.toString()).timeout(const Duration(seconds: 8));
  }

  // --- Cyber Awareness & CISA KEV ---

  Future<Map<String, dynamic>> getAwareness({String? sessionKey}) async {
    final data = await _get('/awareness/modules',
        query: sessionKey != null ? {'session_key': sessionKey} : null);
    return Map<String, dynamic>.from(data as Map);
  }

  Future<Map<String, dynamic>> submitAwarenessQuiz({
    required String moduleId,
    required int selectedOption,
    String? sessionKey,
  }) async {
    final data = await _post('/awareness/submit', {
      'module_id': moduleId,
      'selected_option': selectedOption,
      'session_key': ?sessionKey,
    });
    return Map<String, dynamic>.from(data as Map);
  }

  Future<ThreatFeedResult> getThreatIntel({int limit = 8}) async {
    try {
      final res = await _http
          .get(_uri('/threat-intel', {'limit': limit.toString()}),
              headers: _headers())
          .timeout(const Duration(seconds: 30));
      final list = _decodeResponse(res) as List;
      final statusHeader =
          res.headers['x-threat-feed-status']?.toLowerCase() ?? 'live';
      return ThreatFeedResult(
        items: list.map((e) => Map<String, dynamic>.from(e as Map)).toList(),
        status: statusHeader,
      );
    } catch (_) {
      return ThreatFeedResult(
        status: 'offline-fallback',
        items: const [
          {
            'cve': 'CVE-2024-3400',
            'name': 'PAN-OS GlobalProtect Command Injection',
            'date': '2024-04-12',
            'vendor': 'Palo Alto Networks',
            'impact': 'Unauthenticated remote code execution on gateway appliances.',
            'plain_advice':
                'Check gateway exposure, rotate firewall tokens, and enable threat prevention updates.',
          },
          {
            'cve': 'CVE-2024-21887',
            'name': 'Ivanti Connect Secure Command Injection',
            'date': '2024-01-10',
            'vendor': 'Ivanti',
            'impact': 'Authenticated web component exploitation allowing appliance takeover.',
            'plain_advice':
                'Apply vendor patches, run integrity checker tools, and reset LDAP/API credentials.',
          },
          {
            'cve': 'CVE-2023-4966',
            'name': 'Citrix Bleed Session Token Leakage',
            'date': '2023-10-10',
            'vendor': 'Citrix',
            'impact': 'Memory disclosure leaks active session cookies past MFA.',
            'plain_advice':
                'Patch NetScaler ADC and explicitly terminate all active user sessions.',
          },
        ],
      );
    }
  }

  // --- Multilingual Guide Bot ---

  Future<Map<String, dynamic>> getGuideMeta({String language = 'en'}) async {
    try {
      final data =
          await _get('/guide/meta', query: {'language': language});
      return Map<String, dynamic>.from(data as Map);
    } catch (_) {
      return {
        'supported_languages': const [
          {'code': 'en', 'label': 'English', 'dir': 'ltr'},
          {'code': 'ur', 'label': 'اردو', 'dir': 'rtl'},
          {'code': 'hi', 'label': 'हिन्दी', 'dir': 'ltr'},
          {'code': 'ar', 'label': 'العربية', 'dir': 'rtl'},
          {'code': 'es', 'label': 'Español', 'dir': 'ltr'},
        ],
        'active_language': language,
        'suggestions': _localSuggestions(language),
      };
    }
  }

  Future<Map<String, dynamic>> askGuide({
    required String question,
    String language = 'en',
  }) async {
    try {
      final data = await _post('/guide/ask', {
        'question': question.trim(),
        'language': language,
      });
      return Map<String, dynamic>.from(data as Map);
    } catch (_) {
      return _localGuideFallback(question, language);
    }
  }

  static List<String> _localSuggestions(String lang) {
    switch (lang) {
      case 'ur':
        return [
          'Requester اور Responder رجسٹریشن میں کیا فرق ہے؟',
          'اسکوپ کی تصدیق کیسے جمع کرائیں؟',
          'SHA-256 ثبوت کی جانچ کیسے کام کرتی ہے؟',
          'وار روم چیٹ کیسے استعمال کریں؟',
        ];
      case 'hi':
        return [
          'Requester और Responder पंजीकरण में क्या अंतर है?',
          'स्कोप अटेस्टेशन कैसे सबमिट करें?',
          'SHA-256 एविडेंस वेरिफिकेशन क्या साबित करता है?',
          'वॉर रूम चैट कैसे काम करता है?',
        ];
      case 'ar':
        return [
          'ما الفرق بين تسجيل Requester وResponder؟',
          'كيف أرسل إقرار النطاق؟',
          'ماذا يثبت التحقق من SHA-256 للأدلة؟',
          'كيف أستخدم غرفة العمليات؟',
        ];
      case 'es':
        return [
          '¿En qué se diferencian Requester y Responder?',
          '¿Cómo envío una certificación de alcance?',
          '¿Qué demuestra la verificación SHA-256?',
          '¿Cómo funciona el chat de sala de crisis?',
        ];
      default:
        return [
          'How do Requester and Responder registration differ?',
          'How do I submit a scope attestation?',
          'What does SHA-256 verification prove?',
          'How does the War Room WebSocket work?',
        ];
    }
  }

  static Map<String, dynamic> _localGuideFallback(String q, String lang) {
    final lower = q.toLowerCase();
    final isRtl = lang == 'ur' || lang == 'ar';
    String answer;

    if (lower.contains('requester') || lower.contains('responder') || lower.contains('role') || lower.contains('register')) {
      answer = lang == 'ur'
          ? 'Requester اکاؤنٹ فوری فعال ہو جاتا ہے (نام، ای میل اور 8+ حروف کا پاس ورڈ)۔ Responder کے لیے سیکیورٹی اسپیشلٹی منتخب کر کے ایڈمن کی منظوری ضروری ہوتی ہے۔'
          : lang == 'hi'
              ? 'Requester खाता तुरंत सक्रिय हो जाता है (नाम, ईमेल और 8+ अक्षर का पासवर्ड)। Responder को अपनी सुरक्षा विशेषज्ञता चुननी होती है और लॉगिन से पहले एडमिन की स्वीकृति आवश्यक होती है।'
              : lang == 'ar'
                  ? 'يُفعّل حساب Requester فورياً، بينما يختار حساب Responder تخصصه الأمني وينتظر موافقة المسؤول قبل تسجيل الدخول.'
                  : 'Requester accounts activate immediately so you can submit scope attestations, open cases, and chat. Responder accounts select a primary security specialty and wait for admin approval before signing in.';
    } else if (lower.contains('sha') || lower.contains('hash') || lower.contains('evidence')) {
      answer = lang == 'ur'
          ? 'سرور اپ لوڈ کے بعد ہر ثبوت کا SHA-256 ہیش محفوظ کرتا ہے اور تصدیق کے وقت دوبارہ جانچتا ہے۔ یہ صرف اپ لوڈ کے بعد تبدیلی نہ ہونے کی تصدیق کرتا ہے۔'
          : lang == 'ar'
              ? 'يحفظ الخادم بصمة SHA-256 بعد الرفع ويعيد فحصها عند التحقق؛ وهذا يثبت سلامة الملف بعد الرفع فقط.'
              : 'The server computes a SHA-256 digest on upload and re-hashes stored artifacts on demand. This verifies post-upload integrity only (not pre-upload authenticity or client clock trust).';
    } else if (lower.contains('scope') || lower.contains('attest')) {
      answer = lang == 'ur'
          ? 'کسی بھی کیس سے پہلے مالک کی اسکوپ تصدیق (ڈومین/آئی پی، میعاد ختم ہونے کی تاریخ، اور ایڈمن منظوری) لازمی ہے۔'
          : 'Every incident triage or assessment requires a requester ownership attestation with explicit domains/IPs, an expiration timestamp, and admin approval.';
    } else {
      answer = lang == 'ur'
          ? 'آف لائن لوکل گائیڈ: Requester کے طور پر سائن اپ کریں، اسکوپ جمع کرائیں، ایڈمن منظوری کے بعد کیس کھولیں اور SHA-256 ثبوت و وار روم چیٹ استعمال کریں۔'
          : 'Offline fallback guide active: 1) Sign up as Requester (instant) or Responder (admin-approved), 2) Approve a Scope Attestation, 3) Open a case to attach redacted logs, 4) Verify SHA-256 digests and coordinate in War Room.';
    }

    return {
      'language': lang,
      'direction': isRtl ? 'rtl' : 'ltr',
      'mode': 'offline-local-fallback',
      'topic': 'BreachWyre Mobile Guide',
      'answer': answer,
      'suggestions': _localSuggestions(lang),
    };
  }

  // --- Admin & Append-Only Audit Logs ---

  Future<Map<String, dynamic>> getAdminStats() async {
    final data = await _get('/admin/stats');
    return Map<String, dynamic>.from(data as Map);
  }

  Future<List<Map<String, dynamic>>> getAdminTeam() async {
    final data = await _get('/admin/team');
    return (data as List).map((e) => Map<String, dynamic>.from(e as Map)).toList();
  }

  Future<Map<String, dynamic>> approveTeamMember(int id) async {
    final data = await _post('/admin/team/$id/approve', {});
    return Map<String, dynamic>.from(data as Map);
  }

  Future<List<Map<String, dynamic>>> getAuditLogs({int limit = 40}) async {
    final data =
        await _get('/audit-logs', query: {'limit': limit.toString()});
    return (data as List).map((e) => Map<String, dynamic>.from(e as Map)).toList();
  }

  Future<Map<String, dynamic>> verifyAuditChain() async {
    final data = await _get('/audit-logs/verify');
    return Map<String, dynamic>.from(data as Map);
  }
}
