import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:material_ui/material_ui.dart';
import '../services/api_client.dart';
import '../theme/app_theme.dart';
import '../widgets/animated_widgets.dart';

class CaseDetailScreen extends StatefulWidget {
  final ApiClient api;
  final int caseId;
  final Map<String, dynamic>? initialCase;

  const CaseDetailScreen({
    super.key,
    required this.api,
    required this.caseId,
    this.initialCase,
  });

  @override
  State<CaseDetailScreen> createState() => _CaseDetailScreenState();
}

class _CaseDetailScreenState extends State<CaseDetailScreen> {
  Map<String, dynamic>? _caseData;
  List<Map<String, dynamic>> _messages = [];
  bool _loading = true;
  String? _error;
  bool _forbidden = false;

  WebSocket? _ws;
  StreamSubscription<dynamic>? _wsSub;
  bool _wsConnected = false;
  int _lastSeq = 0;

  final _msgCtrl = TextEditingController();
  bool _sendingMsg = false;

  @override
  void initState() {
    super.initState();
    _caseData = widget.initialCase;
    _loadAll();
  }

  @override
  void dispose() {
    _wsSub?.cancel();
    _ws?.close();
    _msgCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadAll() async {
    setState(() {
      _loading = true;
      _error = null;
      _forbidden = false;
    });

    try {
      final c = await widget.api.getCase(widget.caseId);
      final msgs = await widget.api.getMessages(widget.caseId);
      var maxSeq = 0;
      for (final m in msgs) {
        final s = (m['seq'] as num?)?.toInt() ?? 0;
        if (s > maxSeq) maxSeq = s;
      }
      if (!mounted) return;
      setState(() {
        _caseData = c;
        _messages = msgs;
        _lastSeq = maxSeq;
        _loading = false;
      });
      unawaited(_connectWs());
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _forbidden = e.isForbidden;
        _error = e.message;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _error = 'Failed to load case #${widget.caseId}: $e';
      });
    }
  }

  Future<void> _connectWs() async {
    await _wsSub?.cancel();
    await _ws?.close();
    try {
      final socket =
          await widget.api.connectWarRoomWs(widget.caseId, lastSeq: _lastSeq);
      if (!mounted) {
        await socket.close();
        return;
      }
      _ws = socket;
      setState(() => _wsConnected = true);
      _wsSub = socket.listen(
        (raw) {
          if (raw is! String || !mounted) return;
          try {
            final evt = Map<String, dynamic>.from(jsonDecode(raw) as Map);
            final type = evt['type']?.toString();
            if (type == 'chat') {
              final seq = (evt['seq'] as num?)?.toInt() ?? 0;
              final msgId = evt['id'];
              setState(() {
                final exists = _messages.any((m) => m['id'] == msgId);
                if (!exists) _messages.add(evt);
                if (seq > _lastSeq) _lastSeq = seq;
              });
            } else if (type == 'sync_complete') {
              final latest = (evt['latest_seq'] as num?)?.toInt() ?? _lastSeq;
              if (latest > _lastSeq) {
                setState(() => _lastSeq = latest);
              }
            }
          } catch (_) {}
        },
        onDone: () {
          if (mounted) setState(() => _wsConnected = false);
        },
        onError: (_) {
          if (mounted) setState(() => _wsConnected = false);
        },
      );
    } catch (_) {
      if (mounted) setState(() => _wsConnected = false);
    }
  }

  Future<void> _sendMessage() async {
    final text = _msgCtrl.text.trim();
    if (text.isEmpty || _sendingMsg) return;

    setState(() => _sendingMsg = true);
    try {
      if (_ws != null && _wsConnected) {
        _ws!.add(jsonEncode({'type': 'chat', 'content': text}));
        _msgCtrl.clear();
      } else {
        final msg = await widget.api.sendMessage(widget.caseId, text);
        _msgCtrl.clear();
        if (mounted) {
          setState(() {
            _messages.add(msg);
            final seq = (msg['seq'] as num?)?.toInt() ?? _lastSeq;
            if (seq > _lastSeq) _lastSeq = seq;
          });
        }
      }
    } on ApiException catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(e.message)));
      }
    } finally {
      if (mounted) setState(() => _sendingMsg = false);
    }
  }

  Future<void> _verifyEvidence(int attachmentId) async {
    try {
      final result = await widget.api.verifyAttachment(attachmentId);
      if (!mounted) return;
      final valid = result['integrity_valid'] == true;
      showDialog<void>(
        context: context,
        builder: (ctx) => AlertDialog(
          backgroundColor: BwColors.surface,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(20),
            side: BorderSide(
              color: valid ? BwColors.emerald : BwColors.crimson,
            ),
          ),
          title: Row(
            children: [
              Icon(
                valid ? Icons.verified_rounded : Icons.gpp_bad_rounded,
                color: valid ? BwColors.emerald : BwColors.crimson,
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  result['status']?.toString() ?? 'UNKNOWN',
                  style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
                ),
              ),
            ],
          ),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('File: ${result['file_name'] ?? ''}',
                  style: const TextStyle(fontSize: 13)),
              const SizedBox(height: 8),
              const Text('Expected SHA-256:',
                  style: TextStyle(fontSize: 11, color: BwColors.inkMuted)),
              SelectableText(
                result['expected_sha256']?.toString() ?? '-',
                style: BwTheme.mono.copyWith(fontSize: 11),
              ),
              const SizedBox(height: 8),
              const Text('Computed SHA-256:',
                  style: TextStyle(fontSize: 11, color: BwColors.inkMuted)),
              SelectableText(
                result['computed_sha256']?.toString() ?? '-',
                style: BwTheme.mono.copyWith(
                  fontSize: 11,
                  color: valid ? BwColors.emerald : BwColors.crimson,
                ),
              ),
              const SizedBox(height: 12),
              const Text(
                'Note: Server-side SHA-256 re-hashing verifies post-upload integrity only; it does not attest pre-upload origin or endpoint clock trust.',
                style: TextStyle(fontSize: 11, color: BwColors.inkMuted),
              ),
            ],
          ),
          actions: [
            FilledButton(
              onPressed: () => Navigator.pop(ctx),
              child: const Text('Close'),
            ),
          ],
        ),
      );
    } on ApiException catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(e.message)));
      }
    }
  }

  Future<void> _updateStage(String newStage) async {
    try {
      await widget.api.updateCaseStage(widget.caseId, newStage);
      await _loadAll();
    } on ApiException catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(e.message)));
      }
    }
  }

  void _openAddFindingModal() {
    final titleCtrl = TextEditingController();
    final assetCtrl = TextEditingController();
    final descCtrl = TextEditingController();
    final recCtrl = TextEditingController();
    var severity = 'High';
    var saving = false;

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
                const Text('Log Security Finding',
                    style:
                        TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
                const SizedBox(height: 12),
                TextField(
                  controller: titleCtrl,
                  decoration: const InputDecoration(labelText: 'Finding Title'),
                ),
                const SizedBox(height: 10),
                DropdownButtonFormField<String>(
                  initialValue: severity,
                  isExpanded: true,
                  decoration: const InputDecoration(labelText: 'Severity'),
                  items: const ['Critical', 'High', 'Medium', 'Low', 'Info']
                      .map((s) => DropdownMenuItem(value: s, child: Text(s)))
                      .toList(),
                  onChanged: (v) {
                    if (v != null) setModalState(() => severity = v);
                  },
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: assetCtrl,
                  decoration: const InputDecoration(
                      labelText: 'Affected Asset (Host / URL)'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: descCtrl,
                  maxLines: 2,
                  decoration: const InputDecoration(labelText: 'Description'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: recCtrl,
                  maxLines: 2,
                  decoration:
                      const InputDecoration(labelText: 'Remediation Advice'),
                ),
                const SizedBox(height: 14),
                FilledButton(
                  onPressed: saving
                      ? null
                      : () async {
                          if (titleCtrl.text.trim().isEmpty ||
                              descCtrl.text.trim().isEmpty) {
                            return;
                          }
                          setModalState(() => saving = true);
                          try {
                            await widget.api.addFinding(
                              caseId: widget.caseId,
                              title: titleCtrl.text,
                              severity: severity,
                              affectedAsset: assetCtrl.text,
                              description: descCtrl.text,
                              recommendation: recCtrl.text.isEmpty
                                  ? 'Patch and re-verify.'
                                  : recCtrl.text,
                            );
                            if (ctx.mounted) Navigator.pop(ctx);
                            await _loadAll();
                          } on ApiException catch (e) {
                            setModalState(() => saving = false);
                            if (mounted) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                  SnackBar(content: Text(e.message)));
                            }
                          }
                        },
                  child: const Text('Save Finding'),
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
    final c = _caseData;
    final status = (c?['status'] ?? 'Submitted').toString();
    final findings = (c?['findings'] as List?)
            ?.map((e) => Map<String, dynamic>.from(e as Map))
            .toList() ??
        const [];
    final attachments = (c?['attachments'] as List?)
            ?.map((e) => Map<String, dynamic>.from(e as Map))
            .toList() ??
        const [];
    final canManageStages = widget.api.isAdmin || widget.api.isResponder;

    return Scaffold(
      appBar: AppBar(
        title: Row(
          children: [
            Hero(
              tag: 'case-chip-${widget.caseId}',
              child: StatusPill(
                label: 'CASE #${widget.caseId}',
                color: BwColors.cyan,
                monospace: true,
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Text(
                (c?['title'] ?? 'Incident Case').toString(),
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(fontSize: 16),
              ),
            ),
          ],
        ),
        actions: [
          IconButton(
            onPressed: _loadAll,
            icon: const Icon(Icons.refresh_rounded),
          ),
        ],
      ),
      body: _forbidden
          ? Padding(
              padding: const EdgeInsets.all(20),
              child: SystemStateCard(
                icon: Icons.lock_person_rounded,
                accent: BwColors.crimson,
                title: 'HTTP 403 • Access Denied',
                subtitle: _error ??
                    'RBAC guardrails rejected access to this case. Only the requester, assigned responder, auditor, or admin can view it.',
              ),
            )
          : RefreshIndicator(
              onRefresh: _loadAll,
              child: ListView(
                padding: const EdgeInsets.all(16),
                children: [
                  if (_loading)
                    const LinearProgressIndicator(minHeight: 2),
                  if (_error != null && !_forbidden) ...[
                    SystemStateCard(
                      icon: Icons.warning_amber_rounded,
                      accent: BwColors.amber,
                      title: 'Sync Warning',
                      subtitle: _error!,
                      actionLabel: 'Retry',
                      onAction: _loadAll,
                    ),
                    const SizedBox(height: 14),
                  ],
                  GlowSurfaceCard(
                    highlighted: true,
                    accent: BwTheme.severityColor(status),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              (c?['service_type'] ?? 'Incident Triage').toString(),
                              style: const TextStyle(
                                color: BwColors.cyan,
                                fontWeight: FontWeight.w700,
                                fontSize: 12,
                              ),
                            ),
                            StatusPill(
                              label: status,
                              color: BwTheme.severityColor(status),
                            ),
                          ],
                        ),
                        const SizedBox(height: 8),
                        Text(
                          (c?['description'] ?? 'Loading details...').toString(),
                          style: const TextStyle(fontSize: 13, height: 1.45),
                        ),
                        const SizedBox(height: 10),
                        Text(
                          'Target Scope: ${c?['target_scope'] ?? '-'}',
                          style: BwTheme.mono.copyWith(
                            fontSize: 12,
                            color: BwColors.inkMuted,
                          ),
                        ),
                        const SizedBox(height: 16),
                        AnimatedStagePipeline(currentStage: status),
                        if (canManageStages) ...[
                          const SizedBox(height: 14),
                          Wrap(
                            spacing: 6,
                            runSpacing: 6,
                            children: AnimatedStagePipeline.stages.map((s) {
                              final active =
                                  s.toLowerCase() == status.toLowerCase();
                              return ChoiceChip(
                                label: Text(s, style: const TextStyle(fontSize: 11)),
                                selected: active,
                                onSelected: active ? null : (_) => _updateStage(s),
                              );
                            }).toList(),
                          ),
                        ],
                      ],
                    ),
                  ),
                  const SizedBox(height: 18),

                  // Findings section
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('Security Findings',
                          style: TextStyle(
                              fontSize: 15, fontWeight: FontWeight.w800)),
                      if (canManageStages)
                        TextButton.icon(
                          onPressed: _openAddFindingModal,
                          icon: const Icon(Icons.add_circle_outline, size: 17),
                          label: const Text('Add Finding'),
                        ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  if (findings.isEmpty)
                    const SystemStateCard(
                      icon: Icons.fact_check_outlined,
                      accent: BwColors.indigo,
                      title: 'No Findings Logged Yet',
                      subtitle:
                          'Assigned responders or admins can add findings once assessment begins.',
                    )
                  else
                    ...findings.map((f) {
                      final sev = (f['severity'] ?? 'Info').toString();
                      final fStatus = (f['status'] ?? 'Open').toString();
                      return Padding(
                        padding: const EdgeInsets.only(bottom: 10),
                        child: GlowSurfaceCard(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  StatusPill(
                                    label: sev.toUpperCase(),
                                    color: BwTheme.severityColor(sev),
                                    monospace: true,
                                  ),
                                  const SizedBox(width: 8),
                                  StatusPill(
                                    label: fStatus,
                                    color: BwTheme.severityColor(fStatus),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 8),
                              Text(
                                (f['title'] ?? '').toString(),
                                style: const TextStyle(
                                    fontWeight: FontWeight.w700, fontSize: 14),
                              ),
                              const SizedBox(height: 4),
                              Text(
                                (f['description'] ?? '').toString(),
                                style: const TextStyle(
                                    color: BwColors.inkMuted, fontSize: 12),
                              ),
                            ],
                          ),
                        ),
                      );
                    }),

                  const SizedBox(height: 18),
                  // Evidence SHA-256 section
                  const Text('Evidence Vault (Post-Upload SHA-256)',
                      style:
                          TextStyle(fontSize: 15, fontWeight: FontWeight.w800)),
                  const SizedBox(height: 8),
                  if (attachments.isEmpty)
                    const SystemStateCard(
                      icon: Icons.shield_outlined,
                      accent: BwColors.cyan,
                      title: 'No Evidence Artifacts Attached',
                      subtitle:
                          'Text or log evidence submitted with a case receives a server-side SHA-256 digest and PII/secret redaction count.',
                    )
                  else
                    ...attachments.map((att) {
                      final attId = (att['id'] as num?)?.toInt() ?? 0;
                      return Padding(
                        padding: const EdgeInsets.only(bottom: 10),
                        child: GlowSurfaceCard(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  const Icon(Icons.description_outlined,
                                      color: BwColors.cyan, size: 18),
                                  const SizedBox(width: 8),
                                  Expanded(
                                    child: Text(
                                      (att['file_name'] ?? 'artifact').toString(),
                                      style: const TextStyle(
                                          fontWeight: FontWeight.w700),
                                    ),
                                  ),
                                  OutlinedButton(
                                    onPressed: attId == 0
                                        ? null
                                        : () => _verifyEvidence(attId),
                                    child: const Text('Verify SHA-256',
                                        style: TextStyle(fontSize: 11)),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 6),
                              Text(
                                'SHA-256: ${att['sha256_hash'] ?? '-'}',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: BwTheme.mono.copyWith(
                                  fontSize: 11,
                                  color: BwColors.emerald,
                                ),
                              ),
                            ],
                          ),
                        ),
                      );
                    }),

                  const SizedBox(height: 18),
                  // War Room Live Chat
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('War Room Communications',
                          style: TextStyle(
                              fontSize: 15, fontWeight: FontWeight.w800)),
                      StatusPill(
                        label: _wsConnected ? 'WS LIVE' : 'REST SYNC',
                        color: _wsConnected ? BwColors.emerald : BwColors.amber,
                        monospace: true,
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  GlowSurfaceCard(
                    child: Column(
                      children: [
                        if (_messages.isEmpty)
                          const Padding(
                            padding: EdgeInsets.symmetric(vertical: 16),
                            child: Text(
                              'No War Room messages yet. Send an update below.',
                              style: TextStyle(
                                  color: BwColors.inkMuted, fontSize: 12),
                            ),
                          )
                        else
                          ..._messages.take(30).map((m) {
                            final sender = m['sender'] is Map
                                ? (m['sender']['name'] ?? 'User').toString()
                                : 'Member';
                            final role = m['sender'] is Map
                                ? (m['sender']['role'] ?? '').toString()
                                : '';
                            final isMe = m['sender'] is Map &&
                                m['sender']['id'] == widget.api.user?['id'];
                            return Container(
                              margin: const EdgeInsets.only(bottom: 8),
                              padding: const EdgeInsets.all(10),
                              decoration: BoxDecoration(
                                color: isMe
                                    ? BwColors.cyan.withValues(alpha: 0.11)
                                    : BwColors.surfaceElevated,
                                borderRadius: BorderRadius.circular(12),
                                border: Border.all(
                                  color: isMe
                                      ? BwColors.cyan.withValues(alpha: 0.35)
                                      : BwColors.border,
                                ),
                              ),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    mainAxisAlignment:
                                        MainAxisAlignment.spaceBetween,
                                    children: [
                                      Text(
                                        '$sender ${role.isNotEmpty ? '($role)' : ''}',
                                        style: const TextStyle(
                                          fontSize: 11,
                                          fontWeight: FontWeight.w700,
                                          color: BwColors.cyan,
                                        ),
                                      ),
                                      Text(
                                        'seq #${m['seq'] ?? 0}',
                                        style: BwTheme.mono.copyWith(
                                            fontSize: 10,
                                            color: BwColors.inkMuted),
                                      ),
                                    ],
                                  ),
                                  const SizedBox(height: 4),
                                  Text(
                                    (m['content'] ?? '').toString(),
                                    style: const TextStyle(fontSize: 13),
                                  ),
                                ],
                              ),
                            );
                          }),
                        const SizedBox(height: 8),
                        Row(
                          children: [
                            Expanded(
                              child: TextField(
                                controller: _msgCtrl,
                                textInputAction: TextInputAction.send,
                                onSubmitted: (_) => _sendMessage(),
                                decoration: const InputDecoration(
                                  hintText: 'Message War Room...',
                                  isDense: true,
                                ),
                              ),
                            ),
                            const SizedBox(width: 8),
                            IconButton.filled(
                              onPressed: _sendingMsg ? null : _sendMessage,
                              icon: const Icon(Icons.send_rounded, size: 18),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
    );
  }
}
