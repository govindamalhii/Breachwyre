import 'package:material_ui/material_ui.dart';
import '../services/api_client.dart';
import '../theme/app_theme.dart';
import '../widgets/animated_widgets.dart';
import '../widgets/wire_join_mark.dart';
import 'case_detail_screen.dart';

class HomeShell extends StatefulWidget {
  final ApiClient api;

  const HomeShell({super.key, required this.api});

  @override
  State<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends State<HomeShell> {
  int _tab = 0;

  // Workspace state
  bool _loadingWorkspace = true;
  String? _workspaceError;
  List<Map<String, dynamic>> _scopes = [];
  List<Map<String, dynamic>> _cases = [];
  List<Map<String, dynamic>> _teamRoster = [];
  List<Map<String, dynamic>> _pendingTeam = [];

  // Threat Intel & Awareness state
  bool _loadingIntel = false;
  ThreatFeedResult? _threatResult;
  Map<String, dynamic>? _awarenessData;
  final Map<String, Map<String, dynamic>> _quizResults = {};

  // Multilingual Guide Bot state
  String _guideLang = 'en';
  List<Map<String, dynamic>> _guideLangs = const [
    {'code': 'en', 'label': 'English', 'dir': 'ltr'},
    {'code': 'ur', 'label': 'اردو', 'dir': 'rtl'},
    {'code': 'hi', 'label': 'हिन्दी', 'dir': 'ltr'},
    {'code': 'ar', 'label': 'العربية', 'dir': 'rtl'},
    {'code': 'es', 'label': 'Español', 'dir': 'ltr'},
  ];
  List<String> _guideSuggestions = const [];
  final List<Map<String, dynamic>> _guideChat = [];
  final _guideCtrl = TextEditingController();
  final _guideScrollCtrl = ScrollController();
  late final TextEditingController _urlCtrl;
  bool _askingGuide = false;

  // System & Audit state
  String? _healthText;
  bool _checkingHealth = false;
  List<Map<String, dynamic>> _auditLogs = [];
  bool _auditForbidden = false;
  Map<String, dynamic>? _auditChainResult;

  @override
  void initState() {
    super.initState();
    _urlCtrl = TextEditingController(text: widget.api.baseUrl);
    _refreshWorkspace();
    if (!widget.api.isAdmin && !widget.api.isAuditor) {
      _refreshIntelAndAwareness();
      _loadGuideMeta();
    }
  }

  @override
  void dispose() {
    _guideCtrl.dispose();
    _guideScrollCtrl.dispose();
    _urlCtrl.dispose();
    super.dispose();
  }

  Future<void> _refreshWorkspace() async {
    setState(() {
      _loadingWorkspace = true;
      _workspaceError = null;
    });
    try {
      final results = await Future.wait([
        widget.api.getScopes(),
        widget.api.getCasesForRole(),
        if (widget.api.isAdmin || widget.api.isAuditor)
          widget.api.getAdminTeam()
        else
          Future.value(<Map<String, dynamic>>[]),
      ]);
      if (!mounted) return;
      setState(() {
        _scopes = results[0];
        _cases = results[1];
        _teamRoster = results[2];
        _pendingTeam = _teamRoster
            .where((u) => u['is_approved'] == false || u['approved'] == false)
            .toList();
        _loadingWorkspace = false;
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _loadingWorkspace = false;
        _workspaceError = e.message;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _loadingWorkspace = false;
        _workspaceError = 'Backend unreachable at ${widget.api.baseUrl}';
      });
    }
  }

  Future<void> _refreshIntelAndAwareness() async {
    setState(() => _loadingIntel = true);
    final feed = await widget.api.getThreatIntel(limit: 8);
    Map<String, dynamic>? awareness;
    try {
      awareness = await widget.api.getAwareness(sessionKey: 'bw-mobile');
    } catch (_) {
      awareness = {
        'modules': const [
          {
            'id': 'phish-1',
            'title': 'Scope & Authorization Verification',
            'question':
                'What must exist before running any live vulnerability scan against a domain?',
            'options': [
              'An informal chat message',
              'Written ownership attestation with allowlist, expiry, and operator approval',
              'A public WHOIS record alone',
            ],
          },
        ],
        'stats': const {
          'completed_count': 0,
          'correct_count': 0,
          'total_modules': 1,
          'readiness_score': 0,
        },
      };
    }
    if (!mounted) return;
    setState(() {
      _threatResult = feed;
      _awarenessData = awareness;
      _loadingIntel = false;
    });
  }

  Future<void> _loadGuideMeta() async {
    final meta = await widget.api.getGuideMeta(language: _guideLang);
    if (!mounted) return;
    final langs = (meta['supported_languages'] as List?)
        ?.map((e) => Map<String, dynamic>.from(e as Map))
        .toList();
    final sugs = (meta['suggestions'] as List?)?.map((e) => e.toString()).toList();
    setState(() {
      if (langs != null && langs.isNotEmpty) _guideLangs = langs;
      _guideSuggestions = sugs ?? const [];
    });
  }

  Future<void> _askGuide(String question) async {
    final q = question.trim();
    if (q.isEmpty || _askingGuide) return;
    _guideCtrl.clear();
    setState(() {
      _askingGuide = true;
      _guideChat.add({
        'from': 'user',
        'text': q,
        'dir': (_guideLang == 'ur' || _guideLang == 'ar') ? 'rtl' : 'ltr',
      });
    });

    final reply = await widget.api.askGuide(question: q, language: _guideLang);
    if (!mounted) return;
    setState(() {
      _askingGuide = false;
      _guideChat.add({
        'from': 'bot',
        'text': (reply['answer'] ?? '').toString(),
        'dir': (reply['direction'] ?? 'ltr').toString(),
        'mode': (reply['mode'] ?? 'guide').toString(),
        'topic': (reply['topic'] ?? '').toString(),
      });
    });
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_guideScrollCtrl.hasClients) {
        _guideScrollCtrl.animateTo(
          _guideScrollCtrl.position.maxScrollExtent,
          duration: const Duration(milliseconds: 240),
          curve: Curves.easeOut,
        );
      }
    });
  }

  Future<void> _checkSystemAndAudit() async {
    setState(() => _checkingHealth = true);
    try {
      final h = await widget.api.checkHealth();
      _healthText =
          'Healthy • DB: ${h['database']} • v${h['version']}';
    } catch (e) {
      _healthText = 'Unreachable ($e)';
    }

    if (widget.api.isAdmin || widget.api.isAuditor) {
      try {
        final logs = await widget.api.getAuditLogs(limit: 20);
        final verify = await widget.api.verifyAuditChain();
        if (mounted) {
          setState(() {
            _auditForbidden = false;
            _auditLogs = logs;
            _auditChainResult = verify;
          });
        }
      } on ApiException catch (e) {
        if (mounted) {
          setState(() => _auditForbidden = e.isForbidden);
        }
      } catch (_) {}
    } else {
      _auditForbidden = true;
    }

    if (mounted) setState(() => _checkingHealth = false);
  }

  void _openNewScopeSheet() {
    final targetCtrl = TextEditingController();
    final domainsCtrl = TextEditingController();
    final ipsCtrl = TextEditingController();
    final proofCtrl = TextEditingController(
      text: widget.api.isAdmin
          ? 'Administrator authorized security assessment scope'
          : '',
    );
    var attested = widget.api.isAdmin;
    var saving = false;
    String? modalError;

    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: BwColors.surface,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => Padding(
          padding: EdgeInsets.fromLTRB(
              20, 20, 20, 20 + MediaQuery.of(ctx).viewInsets.bottom),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Text('Create Scope Attestation',
                    style:
                        TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
                const SizedBox(height: 6),
                const Text(
                  'Explicit ownership authorization and allowlists are required before any live case or scan.',
                  style: TextStyle(fontSize: 12, color: BwColors.inkMuted),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: targetCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Target Identifier',
                    hintText: 'staging.example.org',
                  ),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: domainsCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Allowed Domains (comma separated)',
                    hintText: 'staging.example.org, api.example.org',
                  ),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: ipsCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Allowed IPs / CIDRs (optional)',
                    hintText: '203.0.113.10/32',
                  ),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: proofCtrl,
                  maxLines: 2,
                  decoration: const InputDecoration(
                    labelText: 'Authorization / Ownership Proof Note',
                    hintText: 'Signed lab authorization ref #BW-2026',
                  ),
                ),
                const SizedBox(height: 8),
                CheckboxListTile(
                  value: attested,
                  contentPadding: EdgeInsets.zero,
                  title: const Text(
                    'I attest written authorization to assess this target scope (expires in 14 days).',
                    style: TextStyle(fontSize: 12),
                  ),
                  onChanged: (v) => setModalState(() => attested = v ?? false),
                ),
                if (modalError != null) ...[
                  const SizedBox(height: 8),
                  Text(
                    modalError!,
                    style:
                        const TextStyle(color: BwColors.crimson, fontSize: 12),
                  ),
                ],
                const SizedBox(height: 10),
                FilledButton(
                  onPressed: (!attested || saving)
                      ? null
                      : () async {
                          final rawTarget = targetCtrl.text.trim();
                          final proofText = proofCtrl.text.trim();
                          if (rawTarget.length < 3) {
                            setModalState(() => modalError =
                                'Enter a valid target domain or IP.');
                            return;
                          }
                          if (proofText.length < 8) {
                            setModalState(() => modalError =
                                'Authorization note must be at least 8 characters.');
                            return;
                          }
                          setModalState(() {
                            saving = true;
                            modalError = null;
                          });
                          try {
                            final domains = domainsCtrl.text
                                .split(',')
                                .map((e) => e.trim())
                                .where((e) => e.isNotEmpty)
                                .toList();
                            final ips = ipsCtrl.text
                                .split(',')
                                .map((e) => e.trim())
                                .where((e) => e.isNotEmpty)
                                .toList();
                            final isIp = RegExp(r'^\d{1,3}(\.\d{1,3}){3}(/\d+)?$')
                                .hasMatch(rawTarget);
                            final finalDomains = domains.isEmpty && !isIp
                                ? [rawTarget]
                                : domains;
                            final finalIps =
                                ips.isEmpty && isIp ? [rawTarget] : ips;
                            await widget.api.createScope(
                              targetIdentifier: rawTarget,
                              allowedDomains: finalDomains,
                              allowedIps: finalIps,
                              ownershipProofNote: proofText,
                              expiresAt:
                                  DateTime.now().add(const Duration(days: 14)),
                            );
                            if (ctx.mounted) Navigator.pop(ctx);
                            await _refreshWorkspace();
                          } on ApiException catch (e) {
                            setModalState(() {
                              saving = false;
                              modalError = e.message;
                            });
                          }
                        },
                  child: const Text('Submit Scope Attestation'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  void _openNewCaseSheet() {
    final approvedScopes = _scopes
        .where((s) =>
            s['operator_approved'] == true &&
            s['revoked'] != true &&
            s['is_expired'] != true)
        .toList();

    final pendingScopes = _scopes
        .where((s) =>
            s['operator_approved'] != true &&
            s['revoked'] != true &&
            s['is_expired'] != true)
        .toList();

    // Non-admin requester without an approved scope gets a clear interactive guide instead of a dead-end toast.
    if (!widget.api.isAdmin && approvedScopes.isEmpty) {
      showModalBottomSheet<void>(
        context: context,
        backgroundColor: BwColors.surface,
        shape: const RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
        ),
        builder: (ctx) => Padding(
          padding: const EdgeInsets.all(20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                pendingScopes.isNotEmpty
                    ? 'Scope Awaiting Admin Approval'
                    : 'Target Ownership Required First',
                style:
                    const TextStyle(fontSize: 17, fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: 8),
              Text(
                pendingScopes.isNotEmpty
                    ? 'You have ${pendingScopes.length} pending scope attestation(s) (#${pendingScopes.first['id']} • ${pendingScopes.first['target_identifier']}). Once an administrator approves it, you can open cases targeting that scope.'
                    : 'Before opening a security case, submit a Scope Attestation naming the authorized domain or public IP you own.',
                style: const TextStyle(
                    fontSize: 13, color: BwColors.inkMuted, height: 1.4),
              ),
              const SizedBox(height: 16),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton(
                      onPressed: () {
                        Navigator.pop(ctx);
                        _openNewScopeSheet();
                      },
                      child: const Text('Submit New Scope'),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: FilledButton(
                      onPressed: () async {
                        Navigator.pop(ctx);
                        await _refreshWorkspace();
                      },
                      child: const Text('Refresh Status'),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      );
      return;
    }

    int selectedScopeId = approvedScopes.isNotEmpty
        ? (approvedScopes.first['id'] as num).toInt()
        : 0; // 0 = Admin 1-step direct target creation
    final directTargetCtrl = TextEditingController();
    final titleCtrl = TextEditingController();
    final descCtrl = TextEditingController();
    final evidenceNameCtrl = TextEditingController();
    final evidenceBodyCtrl = TextEditingController();
    var serviceType = 'Incident Triage';
    var saving = false;
    String? modalError;

    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: BwColors.surface,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => Padding(
          padding: EdgeInsets.fromLTRB(
              20, 20, 20, 20 + MediaQuery.of(ctx).viewInsets.bottom),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(
                    widget.api.isAdmin
                        ? 'Open Scoped Case (Admin)'
                        : 'Open Scoped Case',
                    style: const TextStyle(
                        fontSize: 17, fontWeight: FontWeight.w800)),
                const SizedBox(height: 12),
                if (widget.api.isAdmin) ...[
                  DropdownButtonFormField<int>(
                    initialValue: selectedScopeId,
                    isExpanded: true,
                    decoration: const InputDecoration(labelText: 'Target Scope'),
                    items: [
                      const DropdownMenuItem<int>(
                        value: 0,
                        child: Text('+ New Direct Target (Auto-Approved)'),
                      ),
                      ...approvedScopes.map((s) => DropdownMenuItem<int>(
                            value: (s['id'] as num).toInt(),
                            child: Text(
                              '#${s['id']} • ${s['target_identifier']}',
                              overflow: TextOverflow.ellipsis,
                            ),
                          )),
                    ],
                    onChanged: (v) {
                      if (v != null) setModalState(() => selectedScopeId = v);
                    },
                  ),
                  if (selectedScopeId == 0) ...[
                    const SizedBox(height: 10),
                    TextField(
                      controller: directTargetCtrl,
                      decoration: const InputDecoration(
                        labelText: 'Target Domain or Public IP',
                        hintText: 'staging.example.org',
                      ),
                    ),
                  ],
                ] else
                  DropdownButtonFormField<int>(
                    initialValue: selectedScopeId,
                    isExpanded: true,
                    decoration: const InputDecoration(
                        labelText: 'Approved Scope Attestation'),
                    items: approvedScopes
                        .map((s) => DropdownMenuItem<int>(
                              value: (s['id'] as num).toInt(),
                              child: Text(
                                '#${s['id']} • ${s['target_identifier']}',
                                overflow: TextOverflow.ellipsis,
                              ),
                            ))
                        .toList(),
                    onChanged: (v) {
                      if (v != null) setModalState(() => selectedScopeId = v);
                    },
                  ),
                const SizedBox(height: 10),
                DropdownButtonFormField<String>(
                  initialValue: serviceType,
                  isExpanded: true,
                  decoration: const InputDecoration(labelText: 'Workflow Type'),
                  items: const [
                    'Incident Triage',
                    'Web & App Pentest',
                    'Security Audit & Hardening',
                    'Team Awareness Workshop',
                  ]
                      .map((t) => DropdownMenuItem(value: t, child: Text(t)))
                      .toList(),
                  onChanged: (v) {
                    if (v != null) setModalState(() => serviceType = v);
                  },
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: titleCtrl,
                  decoration: const InputDecoration(labelText: 'Case Title'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: descCtrl,
                  maxLines: 3,
                  decoration: const InputDecoration(
                      labelText: 'Incident Summary & Objectives (min 5 chars)'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: evidenceNameCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Optional Evidence Filename (e.g. auth.log)',
                  ),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: evidenceBodyCtrl,
                  maxLines: 2,
                  decoration: const InputDecoration(
                    labelText: 'Optional Log Snippet (server hashes SHA-256)',
                  ),
                ),
                if (modalError != null) ...[
                  const SizedBox(height: 10),
                  Text(
                    modalError!,
                    style:
                        const TextStyle(color: BwColors.crimson, fontSize: 12),
                  ),
                ],
                const SizedBox(height: 14),
                FilledButton(
                  onPressed: saving
                      ? null
                      : () async {
                          if (descCtrl.text.trim().length < 5) {
                            setModalState(() => modalError =
                                'Please enter at least 5 characters in the summary.');
                            return;
                          }
                          if (selectedScopeId == 0 &&
                              directTargetCtrl.text.trim().length < 3) {
                            setModalState(() => modalError =
                                'Enter a valid target domain or IP address.');
                            return;
                          }
                          setModalState(() {
                            saving = true;
                            modalError = null;
                          });
                          try {
                            int scopeIdToUse = selectedScopeId;
                            String targetScopeStr;
                            if (scopeIdToUse == 0) {
                              final rawTarget = directTargetCtrl.text.trim();
                              final isIp = RegExp(r'^\d{1,3}(\.\d{1,3}){3}(/\d+)?$')
                                  .hasMatch(rawTarget);
                              final createdScope = await widget.api.createScope(
                                targetIdentifier: rawTarget,
                                allowedDomains: isIp ? const [] : [rawTarget],
                                allowedIps: isIp ? [rawTarget] : const [],
                                ownershipProofNote:
                                    'Direct administrator operational attestation',
                                expiresAt:
                                    DateTime.now().add(const Duration(days: 30)),
                              );
                              scopeIdToUse = (createdScope['id'] as num).toInt();
                              targetScopeStr = rawTarget;
                            } else {
                              final scopeObj = approvedScopes.firstWhere(
                                (s) => (s['id'] as num).toInt() == scopeIdToUse,
                              );
                              targetScopeStr =
                                  scopeObj['target_identifier'].toString();
                            }

                            await widget.api.createCase(
                              title: titleCtrl.text.trim().isEmpty
                                  ? '$serviceType: $targetScopeStr'
                                  : titleCtrl.text.trim(),
                              description: descCtrl.text,
                              serviceType: serviceType,
                              targetScope: targetScopeStr,
                              scopeAttestationId: scopeIdToUse,
                              fileName: evidenceNameCtrl.text,
                              evidenceContent: evidenceBodyCtrl.text,
                            );
                            if (ctx.mounted) Navigator.pop(ctx);
                            await _refreshWorkspace();
                          } on ApiException catch (e) {
                            setModalState(() {
                              saving = false;
                              modalError = e.message;
                            });
                          } catch (e) {
                            setModalState(() {
                              saving = false;
                              modalError = e.toString();
                            });
                          }
                        },
                  child: Text(saving ? 'Creating...' : 'Launch Case'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final user = widget.api.user ?? {};
    final name = (user['name'] ?? 'Operator').toString();
    final isGovRole = widget.api.isAdmin || widget.api.isAuditor;
    final activeTab = isGovRole ? _tab.clamp(0, 2) : _tab;

    return Scaffold(
      appBar: AppBar(
        title: Row(
          children: [
            const WireJoinMark(size: 34, animate: true),
            const SizedBox(width: 10),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(name,
                    style: const TextStyle(
                        fontSize: 15, fontWeight: FontWeight.w800)),
                Text(
                  isGovRole
                      ? '${widget.api.role.toUpperCase()} CONSOLE'
                      : widget.api.role.toUpperCase(),
                  style: BwTheme.mono.copyWith(
                    fontSize: 10,
                    color: BwColors.cyan,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ],
            ),
          ],
        ),
        actions: [
          IconButton(
            tooltip: 'Refresh',
            onPressed: () {
              if (isGovRole) {
                if (activeTab <= 1) _refreshWorkspace();
                if (activeTab == 2) _checkSystemAndAudit();
              } else {
                if (activeTab == 0) _refreshWorkspace();
                if (activeTab == 1) _refreshIntelAndAwareness();
                if (activeTab == 3) _checkSystemAndAudit();
              }
            },
            icon: const Icon(Icons.sync_rounded),
          ),
        ],
      ),
      body: AnimatedSwitcher(
        duration: const Duration(milliseconds: 240),
        switchInCurve: Curves.easeOutCubic,
        child: KeyedSubtree(
          key: ValueKey('${isGovRole ? 'gov' : 'std'}-$activeTab'),
          child: isGovRole
              ? switch (activeTab) {
                  0 => _buildWorkspaceTab(),
                  1 => _buildTeamTab(),
                  _ => _buildSystemTab(),
                }
              : switch (activeTab) {
                  0 => _buildWorkspaceTab(),
                  1 => _buildThreatAndLabTab(),
                  2 => _buildGuideTab(),
                  _ => _buildSystemTab(),
                },
        ),
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: activeTab,
        backgroundColor: BwColors.surface,
        indicatorColor: BwColors.cyan.withValues(alpha: 0.18),
        onDestinationSelected: (idx) {
          setState(() => _tab = idx);
          if ((isGovRole && idx == 2 && _healthText == null) ||
              (!isGovRole && idx == 3 && _healthText == null)) {
            _checkSystemAndAudit();
          }
        },
        destinations: isGovRole
            ? const [
                NavigationDestination(
                  icon: Icon(Icons.admin_panel_settings_outlined),
                  selectedIcon: Icon(Icons.admin_panel_settings_rounded,
                      color: BwColors.cyan),
                  label: 'Control',
                ),
                NavigationDestination(
                  icon: Icon(Icons.groups_outlined),
                  selectedIcon:
                      Icon(Icons.groups_rounded, color: BwColors.cyan),
                  label: 'Team',
                ),
                NavigationDestination(
                  icon: Icon(Icons.verified_user_outlined),
                  selectedIcon:
                      Icon(Icons.verified_user_rounded, color: BwColors.cyan),
                  label: 'Audit',
                ),
              ]
            : const [
                NavigationDestination(
                  icon: Icon(Icons.radar_outlined),
                  selectedIcon:
                      Icon(Icons.radar_rounded, color: BwColors.cyan),
                  label: 'Workspace',
                ),
                NavigationDestination(
                  icon: Icon(Icons.security_outlined),
                  selectedIcon:
                      Icon(Icons.security_rounded, color: BwColors.cyan),
                  label: 'Intel & Lab',
                ),
                NavigationDestination(
                  icon: Icon(Icons.auto_awesome_outlined),
                  selectedIcon:
                      Icon(Icons.auto_awesome_rounded, color: BwColors.cyan),
                  label: 'AI Guide',
                ),
                NavigationDestination(
                  icon: Icon(Icons.tune_outlined),
                  selectedIcon: Icon(Icons.tune_rounded, color: BwColors.cyan),
                  label: 'Account',
                ),
              ],
      ),
    );
  }

  Widget _buildTeamTab() {
    return RefreshIndicator(
      onRefresh: _refreshWorkspace,
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          if (_loadingWorkspace) const LinearProgressIndicator(minHeight: 2),
          const Text('Security Team & Responder Approvals',
              style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
          const SizedBox(height: 10),
          if (_teamRoster.isEmpty)
            const SystemStateCard(
              icon: Icons.groups_outlined,
              accent: BwColors.indigo,
              title: 'No Responders Registered Yet',
              subtitle:
                  'Approved and pending responder applications appear here for administrator review.',
            )
          else
            ..._teamRoster.asMap().entries.map((entry) {
              final m = entry.value;
              final id = (m['id'] as num).toInt();
              final approved = m['is_approved'] == true;
              return FadeSlideIn(
                index: entry.key,
                child: Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: GlowSurfaceCard(
                    highlighted: !approved,
                    accent: approved ? BwColors.emerald : BwColors.amber,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Expanded(
                              child: Text(
                                (m['name'] ?? '').toString(),
                                style: const TextStyle(
                                    fontWeight: FontWeight.w800, fontSize: 14),
                              ),
                            ),
                            StatusPill(
                              label: approved ? 'APPROVED' : 'PENDING',
                              color:
                                  approved ? BwColors.emerald : BwColors.amber,
                              monospace: true,
                            ),
                          ],
                        ),
                        const SizedBox(height: 4),
                        Text(
                          '${m['specialty'] ?? 'Responder'} • ${m['email'] ?? ''}',
                          style: const TextStyle(
                              color: BwColors.inkMuted, fontSize: 12),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          'Active: ${m['active_count'] ?? 0} • Resolved: ${m['resolved_count'] ?? 0}',
                          style: BwTheme.mono.copyWith(
                              fontSize: 11, color: BwColors.cyan),
                        ),
                        if (widget.api.isAdmin && !approved) ...[
                          const SizedBox(height: 10),
                          FilledButton(
                            onPressed: () async {
                              await widget.api.approveTeamMember(id);
                              await _refreshWorkspace();
                            },
                            child: const Text('Approve Responder',
                                style: TextStyle(fontSize: 12)),
                          ),
                        ],
                      ],
                    ),
                  ),
                ),
              );
            }),
        ],
      ),
    );
  }

  Widget _buildWorkspaceTab() {
    final activeCases = _cases.where((c) => c['status'] != 'Resolved').length;
    final approvedScopes = _scopes
        .where((s) =>
            s['operator_approved'] == true &&
            s['revoked'] != true &&
            s['is_expired'] != true)
        .length;
    final pendingScopesCount = _scopes
        .where((s) =>
            s['operator_approved'] != true &&
            s['revoked'] != true &&
            s['is_expired'] != true)
        .length;
    final pendingActionsCount = pendingScopesCount + _pendingTeam.length;
    final isGovRole = widget.api.isAdmin || widget.api.isAuditor;
    final readiness =
        ((_awarenessData?['stats']?['readiness_score'] as num?)?.toInt()) ?? 0;

    return RefreshIndicator(
      onRefresh: _refreshWorkspace,
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          if (_loadingWorkspace) const LinearProgressIndicator(minHeight: 2),
          if (_workspaceError != null) ...[
            SystemStateCard(
              icon: Icons.cloud_off_rounded,
              accent: BwColors.amber,
              title: 'Workspace Sync Issue',
              subtitle: _workspaceError!,
              actionLabel: 'Retry',
              onAction: _refreshWorkspace,
            ),
            const SizedBox(height: 14),
          ],
          FadeSlideIn(
            index: 0,
            child: GlowSurfaceCard(
              highlighted: true,
              accent: BwColors.cyan,
              child: isGovRole
                  ? Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            const Text(
                              'Operations Control Center',
                              style: TextStyle(
                                  fontWeight: FontWeight.w800, fontSize: 16),
                            ),
                            StatusPill(
                              label: pendingActionsCount > 0
                                  ? '$pendingActionsCount ACTION NEEDED'
                                  : 'ALL CLEAR',
                              color: pendingActionsCount > 0
                                  ? BwColors.amber
                                  : BwColors.emerald,
                              monospace: true,
                            ),
                          ],
                        ),
                        const SizedBox(height: 12),
                        Wrap(
                          spacing: 8,
                          runSpacing: 8,
                          children: [
                            StatusPill(
                              label: '${_cases.length} Total Cases',
                              color: BwColors.cyan,
                            ),
                            StatusPill(
                              label: '$activeCases Active',
                              color: BwColors.indigo,
                            ),
                            StatusPill(
                              label: '$approvedScopes Approved Scopes',
                              color: BwColors.emerald,
                            ),
                            if (pendingScopesCount > 0)
                              StatusPill(
                                label: '$pendingScopesCount Pending Scopes',
                                color: BwColors.amber,
                              ),
                          ],
                        ),
                      ],
                    )
                  : Row(
                      children: [
                        SecurityPostureGauge(
                          value: readiness,
                          label: 'Readiness',
                        ),
                        const SizedBox(width: 16),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text(
                                'Security Workspace',
                                style: TextStyle(
                                    fontWeight: FontWeight.w800, fontSize: 15),
                              ),
                              const SizedBox(height: 6),
                              Wrap(
                                spacing: 8,
                                runSpacing: 8,
                                children: [
                                  StatusPill(
                                    label: '$activeCases Active Cases',
                                    color: BwColors.cyan,
                                  ),
                                  StatusPill(
                                    label: '$approvedScopes Approved Scopes',
                                    color: BwColors.emerald,
                                  ),
                                ],
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
            ),
          ),
          const SizedBox(height: 18),

          // Scopes
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text('Scope Attestations',
                  style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800)),
              if (widget.api.role == 'requester' || widget.api.isAdmin)
                TextButton.icon(
                  onPressed: _openNewScopeSheet,
                  icon: const Icon(Icons.add_moderator_outlined, size: 17),
                  label: const Text('New Scope'),
                ),
            ],
          ),
          const SizedBox(height: 8),
          if (_scopes.isEmpty)
            const SystemStateCard(
              icon: Icons.verified_user_outlined,
              accent: BwColors.indigo,
              title: 'No Scope Attestations Found',
              subtitle:
                  'Submit an ownership attestation defining domain/IP allowlists and expiry before creating a case.',
            )
          else
            ..._scopes.asMap().entries.map((entry) {
              final s = entry.value;
              final id = (s['id'] as num).toInt();
              final approved = s['operator_approved'] == true;
              final revoked = s['revoked'] == true;
              final expired = s['is_expired'] == true;
              final statusLabel = revoked
                  ? 'REVOKED'
                  : (expired
                      ? 'EXPIRED'
                      : (approved ? 'APPROVED' : 'PENDING APPROVAL'));
              final statusColor = revoked || expired
                  ? BwColors.crimson
                  : (approved ? BwColors.emerald : BwColors.amber);

              return FadeSlideIn(
                index: entry.key + 1,
                child: Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: GlowSurfaceCard(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Expanded(
                              child: Text(
                                '#$id • ${s['target_identifier']}',
                                style: const TextStyle(
                                    fontWeight: FontWeight.w700, fontSize: 14),
                              ),
                            ),
                            StatusPill(
                              label: statusLabel,
                              color: statusColor,
                              monospace: true,
                            ),
                          ],
                        ),
                        const SizedBox(height: 6),
                        Text(
                          'Domains: ${(s['allowed_domains'] as List?)?.join(', ') ?? '-'}',
                          style: BwTheme.mono.copyWith(
                              fontSize: 11, color: BwColors.inkMuted),
                        ),
                        if (widget.api.isAdmin && !approved && !revoked) ...[
                          const SizedBox(height: 10),
                          Row(
                            children: [
                              FilledButton(
                                onPressed: () async {
                                  await widget.api.approveScope(id);
                                  await _refreshWorkspace();
                                },
                                child: const Text('Approve Scope',
                                    style: TextStyle(fontSize: 12)),
                              ),
                              const SizedBox(width: 8),
                              OutlinedButton(
                                onPressed: () async {
                                  await widget.api.revokeScope(id);
                                  await _refreshWorkspace();
                                },
                                child: const Text('Revoke',
                                    style: TextStyle(fontSize: 12)),
                              ),
                            ],
                          ),
                        ],
                      ],
                    ),
                  ),
                ),
              );
            }),

          const SizedBox(height: 18),

          // Admin pending responder approvals
          if (widget.api.isAdmin && _pendingTeam.isNotEmpty) ...[
            const Text('Pending Responder Approvals',
                style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800)),
            const SizedBox(height: 8),
            ..._pendingTeam.map((member) {
              final id = (member['id'] as num).toInt();
              return Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: GlowSurfaceCard(
                  accent: BwColors.amber,
                  highlighted: true,
                  child: Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              (member['name'] ?? '').toString(),
                              style:
                                  const TextStyle(fontWeight: FontWeight.w700),
                            ),
                            Text(
                              (member['specialty'] ?? 'Responder').toString(),
                              style: const TextStyle(
                                  fontSize: 12, color: BwColors.inkMuted),
                            ),
                          ],
                        ),
                      ),
                      FilledButton(
                        onPressed: () async {
                          await widget.api.approveTeamMember(id);
                          await _refreshWorkspace();
                        },
                        child: const Text('Approve',
                            style: TextStyle(fontSize: 12)),
                      ),
                    ],
                  ),
                ),
              );
            }),
            const SizedBox(height: 12),
          ],

          // Cases list
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text('Incident & Pentest Cases',
                  style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800)),
              if (widget.api.role == 'requester' || widget.api.isAdmin)
                TextButton.icon(
                  onPressed: _openNewCaseSheet,
                  icon: const Icon(Icons.add_circle_outline, size: 17),
                  label: const Text('Open Case'),
                ),
            ],
          ),
          const SizedBox(height: 8),
          if (_cases.isEmpty)
            const SystemStateCard(
              icon: Icons.folder_open_rounded,
              accent: BwColors.cyan,
              title: 'No Active Cases',
              subtitle:
                  'Once a scope attestation is approved, open a case to attach evidence logs and enter the War Room.',
            )
          else
            ..._cases.asMap().entries.map((entry) {
              final c = entry.value;
              final id = (c['id'] as num).toInt();
              final status = (c['status'] ?? 'Submitted').toString();
              return FadeSlideIn(
                index: entry.key + 2,
                child: Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: GlowSurfaceCard(
                    onTap: () async {
                      await Navigator.push(
                        context,
                        PageRouteBuilder<void>(
                          transitionDuration: const Duration(milliseconds: 300),
                          pageBuilder: (_, animation, _) => FadeTransition(
                            opacity: animation,
                            child: CaseDetailScreen(
                              api: widget.api,
                              caseId: id,
                              initialCase: c,
                            ),
                          ),
                        ),
                      );
                      await _refreshWorkspace();
                    },
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Hero(
                              tag: 'case-chip-$id',
                              child: StatusPill(
                                label: 'CASE #$id',
                                color: BwColors.cyan,
                                monospace: true,
                              ),
                            ),
                            StatusPill(
                              label: status,
                              color: BwTheme.severityColor(status),
                            ),
                          ],
                        ),
                        const SizedBox(height: 10),
                        Text(
                          (c['title'] ?? 'Scoped Incident Case').toString(),
                          style: const TextStyle(
                              fontWeight: FontWeight.w800, fontSize: 15),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          (c['description'] ?? '').toString(),
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                              color: BwColors.inkMuted, fontSize: 12),
                        ),
                        const SizedBox(height: 10),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              (c['target_scope'] ?? '-').toString(),
                              style: BwTheme.mono.copyWith(
                                  fontSize: 11, color: BwColors.emerald),
                            ),
                            const Icon(Icons.arrow_forward_ios_rounded,
                                size: 13, color: BwColors.inkMuted),
                          ],
                        ),
                      ],
                    ),
                  ),
                ),
              );
            }),
        ],
      ),
    );
  }

  Widget _buildThreatAndLabTab() {
    final feed = _threatResult;
    final items = feed?.items ?? const [];
    final modules = (_awarenessData?['modules'] as List?)
            ?.map((e) => Map<String, dynamic>.from(e as Map))
            .toList() ??
        const [];
    final readiness =
        ((_awarenessData?['stats']?['readiness_score'] as num?)?.toInt()) ?? 0;

    return RefreshIndicator(
      onRefresh: _refreshIntelAndAwareness,
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          if (_loadingIntel) const LinearProgressIndicator(minHeight: 2),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text('CISA KEV Advisories',
                  style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
              StatusPill(
                label: (feed?.isOfflineOrCached ?? false)
                    ? 'OFFLINE / FALLBACK CACHE'
                    : 'LIVE FEED',
                color: (feed?.isOfflineOrCached ?? false)
                    ? BwColors.amber
                    : BwColors.emerald,
                monospace: true,
              ),
            ],
          ),
          const SizedBox(height: 10),
          if (feed?.isOfflineOrCached ?? false) ...[
            const SystemStateCard(
              icon: Icons.cloud_off_rounded,
              accent: BwColors.amber,
              title: 'Offline / Fallback Cache Active',
              subtitle:
                  'Live CISA KEV upstream could not be reached. Displaying cached fallback advisories so offline triage continues cleanly.',
            ),
            const SizedBox(height: 10),
          ],
          ...items.take(6).toList().asMap().entries.map((entry) {
            final item = entry.value;
            return FadeSlideIn(
              index: entry.key,
              child: Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: GlowSurfaceCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          StatusPill(
                            label: (item['cve'] ?? 'CVE').toString(),
                            color: BwColors.crimson,
                            monospace: true,
                          ),
                          Text(
                            (item['date'] ?? '').toString(),
                            style: BwTheme.mono.copyWith(
                                fontSize: 11, color: BwColors.inkMuted),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      Text(
                        (item['name'] ?? '').toString(),
                        style: const TextStyle(
                            fontWeight: FontWeight.w700, fontSize: 14),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        (item['plain_advice'] ?? item['impact'] ?? '')
                            .toString(),
                        style: const TextStyle(
                            color: BwColors.inkMuted, fontSize: 12, height: 1.4),
                      ),
                    ],
                  ),
                ),
              ),
            );
          }),
          const SizedBox(height: 16),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text('Cyber Awareness Lab',
                  style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
              StatusPill(
                label: 'Score: $readiness%',
                color: BwColors.cyan,
                monospace: true,
              ),
            ],
          ),
          const SizedBox(height: 10),
          ...modules.map((mod) {
            final modId = (mod['id'] ?? '').toString();
            final options =
                (mod['options'] as List?)?.map((e) => e.toString()).toList() ??
                    const [];
            final result = _quizResults[modId];
            return Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: GlowSurfaceCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      (mod['title'] ?? 'Module').toString(),
                      style: const TextStyle(
                          color: BwColors.cyan,
                          fontSize: 12,
                          fontWeight: FontWeight.w700),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      (mod['question'] ?? '').toString(),
                      style: const TextStyle(
                          fontWeight: FontWeight.w700, fontSize: 14),
                    ),
                    const SizedBox(height: 10),
                    ...options.asMap().entries.map((opt) {
                      return Container(
                        width: double.infinity,
                        margin: const EdgeInsets.only(bottom: 6),
                        child: OutlinedButton(
                          onPressed: () async {
                            try {
                              final res = await widget.api.submitAwarenessQuiz(
                                moduleId: modId,
                                selectedOption: opt.key,
                                sessionKey: 'bw-mobile',
                              );
                              if (!mounted) return;
                              setState(() => _quizResults[modId] = res);
                              await _refreshIntelAndAwareness();
                            } catch (_) {}
                          },
                          style: OutlinedButton.styleFrom(
                            alignment: Alignment.centerLeft,
                          ),
                          child: Text(opt.value,
                              style: const TextStyle(fontSize: 12)),
                        ),
                      );
                    }),
                    if (result != null) ...[
                      const SizedBox(height: 8),
                      StatusPill(
                        label: result['is_correct'] == true
                            ? 'CORRECT'
                            : 'REVIEW ANSWER',
                        color: result['is_correct'] == true
                            ? BwColors.emerald
                            : BwColors.amber,
                      ),
                      const SizedBox(height: 6),
                      Text(
                        (result['explanation'] ?? result['takeaway'] ?? '')
                            .toString(),
                        style: const TextStyle(
                            color: BwColors.inkMuted, fontSize: 12),
                      ),
                    ],
                  ],
                ),
              ),
            );
          }),
        ],
      ),
    );
  }

  Widget _buildGuideTab() {
    final isRtl = _guideLang == 'ur' || _guideLang == 'ar';
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('Multilingual Security Guide Bot',
                  style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800)),
              const SizedBox(height: 8),
              SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: Row(
                  children: _guideLangs.map((lang) {
                    final code = (lang['code'] ?? 'en').toString();
                    final label = (lang['label'] ?? code).toString();
                    final selected = code == _guideLang;
                    return Padding(
                      padding: const EdgeInsets.only(right: 8),
                      child: ChoiceChip(
                        label: Text(label),
                        selected: selected,
                        onSelected: (_) {
                          setState(() => _guideLang = code);
                          _loadGuideMeta();
                        },
                      ),
                    );
                  }).toList(),
                ),
              ),
              if (_guideSuggestions.isNotEmpty) ...[
                const SizedBox(height: 8),
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: _guideSuggestions.map((s) {
                      return Padding(
                        padding: const EdgeInsets.only(right: 8),
                        child: ActionChip(
                          label: Text(s, style: const TextStyle(fontSize: 11)),
                          onPressed: () => _askGuide(s),
                        ),
                      );
                    }).toList(),
                  ),
                ),
              ],
            ],
          ),
        ),
        const Divider(height: 1, color: BwColors.border),
        Expanded(
          child: _guideChat.isEmpty
              ? const Padding(
                  padding: EdgeInsets.all(20),
                  child: SystemStateCard(
                    icon: Icons.translate_rounded,
                    accent: BwColors.indigo,
                    title: 'Ask in 5 Languages (EN / UR / HI / AR / ES)',
                    subtitle:
                        'Tap a suggestion chip or ask about scope attestations, SHA-256 post-upload integrity, RBAC, or War Room WebSockets.',
                  ),
                )
              : ListView.builder(
                  controller: _guideScrollCtrl,
                  padding: const EdgeInsets.all(16),
                  itemCount: _guideChat.length,
                  itemBuilder: (ctx, i) {
                    final msg = _guideChat[i];
                    final isUser = msg['from'] == 'user';
                    final dir = msg['dir'] == 'rtl'
                        ? TextDirection.rtl
                        : TextDirection.ltr;
                    return Align(
                      alignment: isUser
                          ? Alignment.centerRight
                          : Alignment.centerLeft,
                      child: Container(
                        margin: const EdgeInsets.only(bottom: 10),
                        padding: const EdgeInsets.all(12),
                        constraints: BoxConstraints(
                          maxWidth: MediaQuery.of(ctx).size.width * 0.82,
                        ),
                        decoration: BoxDecoration(
                          color: isUser
                              ? BwColors.cyan.withValues(alpha: 0.16)
                              : BwColors.surfaceElevated,
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(
                            color: isUser
                                ? BwColors.cyan.withValues(alpha: 0.45)
                                : BwColors.border,
                          ),
                        ),
                        child: Directionality(
                          textDirection: dir,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              if (!isUser && msg['mode'] != null)
                                Padding(
                                  padding: const EdgeInsets.only(bottom: 4),
                                  child: StatusPill(
                                    label: msg['mode'].toString(),
                                    color: BwColors.indigo,
                                    monospace: true,
                                  ),
                                ),
                              Text(
                                (msg['text'] ?? '').toString(),
                                style: const TextStyle(
                                    fontSize: 13, height: 1.45),
                              ),
                            ],
                          ),
                        ),
                      ),
                    );
                  },
                ),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
          child: Directionality(
            textDirection: isRtl ? TextDirection.rtl : TextDirection.ltr,
            child: Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _guideCtrl,
                    textInputAction: TextInputAction.send,
                    onSubmitted: _askGuide,
                    decoration: const InputDecoration(
                      hintText: 'Ask BreachWyre Guide AI...',
                      isDense: true,
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                IconButton.filled(
                  onPressed:
                      _askingGuide ? null : () => _askGuide(_guideCtrl.text),
                  icon: _askingGuide
                      ? const SizedBox(
                          width: 16,
                          height: 16,
                          child: CircularProgressIndicator(strokeWidth: 2),
                        )
                      : const Icon(Icons.send_rounded, size: 18),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildSystemTab() {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        GlowSurfaceCard(
          highlighted: true,
          accent: BwColors.cyan,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('Backend & Health Diagnostics',
                  style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800)),
              const SizedBox(height: 8),
              TextField(
                controller: _urlCtrl,
                style: BwTheme.mono.copyWith(fontSize: 12),
                decoration: const InputDecoration(labelText: 'API Base URL'),
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton(
                      onPressed: () async {
                        await widget.api.setBaseUrl(_urlCtrl.text);
                        await _checkSystemAndAudit();
                      },
                      child: _checkingHealth
                          ? const Text('Checking...')
                          : const Text('Save & Check /health'),
                    ),
                  ),
                  const SizedBox(width: 10),
                  FilledButton(
                    style: FilledButton.styleFrom(
                      backgroundColor: BwColors.crimson,
                      foregroundColor: Colors.white,
                    ),
                    onPressed: widget.api.logout,
                    child: const Text('Sign Out'),
                  ),
                ],
              ),
              if (_healthText != null) ...[
                const SizedBox(height: 8),
                Text(
                  _healthText!,
                  style: BwTheme.mono.copyWith(
                    fontSize: 11,
                    color: _healthText!.startsWith('Healthy')
                        ? BwColors.emerald
                        : BwColors.amber,
                  ),
                ),
              ],
            ],
          ),
        ),
        const SizedBox(height: 16),
        const Text('Append-Only Audit Logs',
            style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800)),
        const SizedBox(height: 8),
        if (_auditForbidden)
          const SystemStateCard(
            icon: Icons.admin_panel_settings_outlined,
            accent: BwColors.crimson,
            title: 'Auditor / Admin Role Required (HTTP 403)',
            subtitle:
                'Only Admin and Auditor accounts may inspect the tamper-evident append-only audit trail and hash chain verification.',
          )
        else ...[
          if (_auditChainResult != null) ...[
            SystemStateCard(
              icon: _auditChainResult!['valid'] == true
                  ? Icons.verified_rounded
                  : Icons.warning_rounded,
              accent: _auditChainResult!['valid'] == true
                  ? BwColors.emerald
                  : BwColors.crimson,
              title: _auditChainResult!['valid'] == true
                  ? 'Audit Hash Chain Valid (${_auditChainResult!['checked']} entries)'
                  : 'Audit Chain Mismatch',
              subtitle:
                  'Head Hash: ${_auditChainResult!['head_hash'] ?? 'none'}',
            ),
            const SizedBox(height: 10),
          ],
          ..._auditLogs.map((log) {
            return Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: GlowSurfaceCard(
                padding: const EdgeInsets.all(12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          (log['action'] ?? '').toString(),
                          style: BwTheme.mono.copyWith(
                              fontSize: 12,
                              fontWeight: FontWeight.w700,
                              color: BwColors.cyan),
                        ),
                        Text(
                          '#${log['id'] ?? ''}',
                          style: BwTheme.mono.copyWith(
                              fontSize: 11, color: BwColors.inkMuted),
                        ),
                      ],
                    ),
                    const SizedBox(height: 4),
                    Text(
                      'Actor: ${log['actor_email'] ?? log['actor_id'] ?? '-'} • Resource: ${log['resource_type'] ?? '-'}${log['resource_id'] != null ? ' #${log['resource_id']}' : ''}',
                      style: const TextStyle(
                          fontSize: 11, color: BwColors.inkMuted),
                    ),
                  ],
                ),
              ),
            );
          }),
        ],
        const SizedBox(height: 16),
        const SystemStateCard(
          icon: Icons.info_outline_rounded,
          accent: BwColors.indigo,
          title: 'Academic / Demo Scope & Integrity Notice',
          subtitle:
              'SHA-256 digests prove post-upload server integrity only (not pre-upload origin or device clock accuracy). Out of scope: payment escrow, malware sandboxing, ML SecBERT triage.',
        ),
      ],
    );
  }
}
