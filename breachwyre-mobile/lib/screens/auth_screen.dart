import 'dart:async';
import 'package:material_ui/material_ui.dart';
import '../services/api_client.dart';
import '../theme/app_theme.dart';
import '../widgets/animated_widgets.dart';
import '../widgets/wire_join_mark.dart';

class AuthScreen extends StatefulWidget {
  final ApiClient api;

  const AuthScreen({super.key, required this.api});

  @override
  State<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends State<AuthScreen> {
  static const List<String> _responderSpecialties = [
    'Web & API Penetration Testing',
    'Incident Response & Malware Triage',
    'Network & Server Hardening',
    'Cyber Awareness & Phishing Defense',
    'Cloud & Identity Security',
  ];

  bool _isRegister = false;
  bool _loading = false;
  bool _obscure = true;
  String _selectedRole = 'requester';
  String _selectedSpecialty = _responderSpecialties.first;
  String? _error;
  String? _infoMessage;

  final _nameCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _passwordCtrl = TextEditingController();
  final _bioCtrl = TextEditingController();

  @override
  void dispose() {
    _nameCtrl.dispose();
    _emailCtrl.dispose();
    _passwordCtrl.dispose();
    _bioCtrl.dispose();
    super.dispose();
  }

  void _switchMode(bool register) {
    setState(() {
      _isRegister = register;
      _error = null;
      _infoMessage = null;
    });
  }

  void _selectRole(String role) {
    setState(() {
      _selectedRole = role;
      _error = null;
      if (role == 'requester') {
        _bioCtrl.clear();
      }
    });
  }

  Future<void> _submit() async {
    final name = _nameCtrl.text.trim();
    final email = _emailCtrl.text.trim().toLowerCase();
    final pass = _passwordCtrl.text;

    if (email.isEmpty || pass.isEmpty) {
      setState(() {
        _error = 'Email and password are required.';
        _infoMessage = null;
      });
      return;
    }
    if (!RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(email)) {
      setState(() {
        _error = 'Please enter a valid email address.';
        _infoMessage = null;
      });
      return;
    }
    if (_isRegister) {
      if (name.length < 2) {
        setState(() {
          _error = 'Full name must be at least 2 characters.';
          _infoMessage = null;
        });
        return;
      }
      if (pass.length < 8) {
        setState(() {
          _error = 'Password must be at least 8 characters.';
          _infoMessage = null;
        });
        return;
      }
    }

    setState(() {
      _loading = true;
      _error = null;
      _infoMessage = null;
    });

    try {
      if (_isRegister) {
        final res = await widget.api.register(
          name: name,
          email: email,
          password: pass,
          role: _selectedRole,
          specialty: _selectedRole == 'responder' ? _selectedSpecialty : null,
          bio: _selectedRole == 'responder' && _bioCtrl.text.trim().isNotEmpty
              ? _bioCtrl.text.trim()
              : null,
        );
        if (!mounted) return;
        if (!widget.api.isAuthenticated) {
          setState(() {
            _isRegister = false;
            _passwordCtrl.clear();
            _error = null;
            _infoMessage = (res['message'] ??
                    'Responder application submitted for administrator approval. Sign in once approved.')
                .toString();
          });
        }
      } else {
        await widget.api.login(email, pass);
      }
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = e.message);
    } on TimeoutException {
      if (mounted) {
        setState(() => _error =
            'Server took too long to respond while waking up. Please tap again.');
      }
    } catch (_) {
      if (mounted) {
        setState(() => _error =
            'Unable to reach server. Check your internet connection or tap the settings icon above.');
      }
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  void _openServerSheet() {
    final urlCtrl = TextEditingController(text: widget.api.baseUrl);
    String? probeStatus;
    bool probing = false;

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
            20,
            20,
            20,
            20 + MediaQuery.of(ctx).viewInsets.bottom,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Row(
                children: [
                  Icon(Icons.tune_rounded, color: BwColors.cyan, size: 20),
                  SizedBox(width: 8),
                  Text(
                    'Connection Endpoint',
                    style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: ApiClient.presetUrls.map((preset) {
                  return ActionChip(
                    label: Text(
                      preset
                          .replaceFirst('https://', '')
                          .replaceFirst('http://', ''),
                      style: BwTheme.mono.copyWith(fontSize: 11),
                    ),
                    backgroundColor: BwColors.surfaceElevated,
                    side: const BorderSide(color: BwColors.border),
                    onPressed: () => urlCtrl.text = preset,
                  );
                }).toList(),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: urlCtrl,
                style: BwTheme.mono.copyWith(fontSize: 13),
                decoration: const InputDecoration(
                  labelText: 'API Base URL',
                ),
              ),
              if (probeStatus != null) ...[
                const SizedBox(height: 10),
                Text(
                  probeStatus!,
                  style: BwTheme.mono.copyWith(
                    fontSize: 11,
                    color: probeStatus!.startsWith('OK')
                        ? BwColors.emerald
                        : BwColors.amber,
                  ),
                ),
              ],
              const SizedBox(height: 16),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton(
                      onPressed: probing
                          ? null
                          : () async {
                              setModalState(() {
                                probing = true;
                                probeStatus = null;
                              });
                              await widget.api.setBaseUrl(urlCtrl.text);
                              try {
                                final h = await widget.api.checkHealth();
                                setModalState(() {
                                  probeStatus =
                                      'OK • DB: ${h['database']} • v${h['version']}';
                                });
                              } catch (e) {
                                setModalState(() {
                                  probeStatus = 'Unreachable: $e';
                                });
                              } finally {
                                setModalState(() => probing = false);
                              }
                            },
                      child: Text(probing ? 'Testing...' : 'Test /health'),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: FilledButton(
                      onPressed: () async {
                        await widget.api.setBaseUrl(urlCtrl.text);
                        if (ctx.mounted) Navigator.pop(ctx);
                      },
                      child: const Text('Save'),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(
          gradient: RadialGradient(
            center: Alignment(-0.75, -0.9),
            radius: 1.25,
            colors: [
              Color(0xFF172542),
              BwColors.bg,
            ],
          ),
        ),
        child: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.fromLTRB(20, 14, 20, 28),
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 460),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    FadeSlideIn(
                      index: 0,
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Row(
                            children: [
                              const WireJoinMark(size: 46),
                              const SizedBox(width: 12),
                              Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  const Text(
                                    'BREACHWYRE',
                                    style: TextStyle(
                                      fontWeight: FontWeight.w800,
                                      fontSize: 18,
                                      letterSpacing: 1.5,
                                    ),
                                  ),
                                  Text(
                                    'Incident Triage & War Room',
                                    style: TextStyle(
                                      color: BwColors.inkMuted,
                                      fontSize: 12,
                                    ),
                                  ),
                                ],
                              ),
                            ],
                          ),
                          IconButton(
                            tooltip: 'Connection Settings',
                            onPressed: _openServerSheet,
                            icon: const Icon(
                              Icons.tune_rounded,
                              color: BwColors.inkMuted,
                              size: 21,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 22),
                    FadeSlideIn(
                      index: 1,
                      child: GlowSurfaceCard(
                        highlighted: true,
                        accent: BwColors.cyan,
                        padding: const EdgeInsets.all(20),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            Container(
                              padding: const EdgeInsets.all(4),
                              decoration: BoxDecoration(
                                color: BwColors.bg,
                                borderRadius: BorderRadius.circular(14),
                                border: Border.all(color: BwColors.border),
                              ),
                              child: Row(
                                children: [
                                  Expanded(
                                    child: _ModeTab(
                                      label: 'Sign In',
                                      active: !_isRegister,
                                      onTap: () => _switchMode(false),
                                    ),
                                  ),
                                  Expanded(
                                    child: _ModeTab(
                                      label: 'Create Account',
                                      active: _isRegister,
                                      onTap: () => _switchMode(true),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            const SizedBox(height: 18),
                            if (_infoMessage != null) ...[
                              Container(
                                margin: const EdgeInsets.only(bottom: 14),
                                padding: const EdgeInsets.all(12),
                                decoration: BoxDecoration(
                                  color:
                                      BwColors.emerald.withValues(alpha: 0.12),
                                  borderRadius: BorderRadius.circular(12),
                                  border: Border.all(
                                    color:
                                        BwColors.emerald.withValues(alpha: 0.45),
                                  ),
                                ),
                                child: Row(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    const Icon(
                                      Icons.check_circle_outline_rounded,
                                      color: BwColors.emerald,
                                      size: 18,
                                    ),
                                    const SizedBox(width: 8),
                                    Expanded(
                                      child: Text(
                                        _infoMessage!,
                                        style: const TextStyle(
                                          color: BwColors.emerald,
                                          fontSize: 12,
                                          height: 1.35,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                            AnimatedSize(
                              duration: const Duration(milliseconds: 240),
                              curve: Curves.easeOutCubic,
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.stretch,
                                children: [
                                  if (_isRegister) ...[
                                    Row(
                                      children: [
                                        Expanded(
                                          child: _RoleOptionCard(
                                            title: 'Requester',
                                            subtitle: 'Instant access',
                                            icon: Icons.shield_outlined,
                                            selected:
                                                _selectedRole == 'requester',
                                            accent: BwColors.cyan,
                                            onTap: () =>
                                                _selectRole('requester'),
                                          ),
                                        ),
                                        const SizedBox(width: 10),
                                        Expanded(
                                          child: _RoleOptionCard(
                                            title: 'Responder',
                                            subtitle: 'Admin approval',
                                            icon: Icons.security_rounded,
                                            selected:
                                                _selectedRole == 'responder',
                                            accent: BwColors.indigo,
                                            onTap: () =>
                                                _selectRole('responder'),
                                          ),
                                        ),
                                      ],
                                    ),
                                    const SizedBox(height: 14),
                                    TextField(
                                      controller: _nameCtrl,
                                      textInputAction: TextInputAction.next,
                                      textCapitalization:
                                          TextCapitalization.words,
                                      decoration: const InputDecoration(
                                        labelText: 'Full Name or Organization',
                                        prefixIcon: Icon(Icons.person_outline,
                                            size: 19),
                                      ),
                                    ),
                                    const SizedBox(height: 12),
                                  ],
                                  TextField(
                                    controller: _emailCtrl,
                                    keyboardType: TextInputType.emailAddress,
                                    textInputAction: TextInputAction.next,
                                    decoration: const InputDecoration(
                                      labelText: 'Email Address',
                                      prefixIcon: Icon(Icons.alternate_email,
                                          size: 19),
                                    ),
                                  ),
                                  const SizedBox(height: 12),
                                  TextField(
                                    controller: _passwordCtrl,
                                    obscureText: _obscure,
                                    onSubmitted: (_) => _submit(),
                                    decoration: InputDecoration(
                                      labelText: 'Password',
                                      helperText: _isRegister
                                          ? 'Minimum 8 characters'
                                          : null,
                                      prefixIcon: const Icon(Icons.lock_outline,
                                          size: 19),
                                      suffixIcon: IconButton(
                                        icon: Icon(
                                          _obscure
                                              ? Icons.visibility_outlined
                                              : Icons.visibility_off_outlined,
                                          size: 19,
                                        ),
                                        onPressed: () => setState(
                                            () => _obscure = !_obscure),
                                      ),
                                    ),
                                  ),
                                  if (_isRegister &&
                                      _selectedRole == 'responder') ...[
                                    const SizedBox(height: 12),
                                    DropdownButtonFormField<String>(
                                      initialValue: _selectedSpecialty,
                                      isExpanded: true,
                                      decoration: const InputDecoration(
                                        labelText: 'Primary Security Focus',
                                        prefixIcon: Icon(Icons.work_outline,
                                            size: 19),
                                      ),
                                      items: _responderSpecialties
                                          .map((s) => DropdownMenuItem(
                                                value: s,
                                                child: Text(
                                                  s,
                                                  overflow:
                                                      TextOverflow.ellipsis,
                                                ),
                                              ))
                                          .toList(),
                                      onChanged: (val) {
                                        if (val != null) {
                                          setState(
                                              () => _selectedSpecialty = val);
                                        }
                                      },
                                    ),
                                    const SizedBox(height: 12),
                                    TextField(
                                      controller: _bioCtrl,
                                      maxLines: 2,
                                      decoration: const InputDecoration(
                                        labelText:
                                            'Background Note (Optional)',
                                      ),
                                    ),
                                  ],
                                ],
                              ),
                            ),
                            if (_error != null) ...[
                              const SizedBox(height: 12),
                              Container(
                                padding: const EdgeInsets.all(12),
                                decoration: BoxDecoration(
                                  color:
                                      BwColors.crimson.withValues(alpha: 0.12),
                                  borderRadius: BorderRadius.circular(12),
                                  border: Border.all(
                                    color:
                                        BwColors.crimson.withValues(alpha: 0.45),
                                  ),
                                ),
                                child: Row(
                                  children: [
                                    const Icon(
                                      Icons.error_outline,
                                      color: BwColors.crimson,
                                      size: 18,
                                    ),
                                    const SizedBox(width: 8),
                                    Expanded(
                                      child: Text(
                                        _error!,
                                        style: const TextStyle(
                                          color: BwColors.crimson,
                                          fontSize: 12,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                            const SizedBox(height: 18),
                            FilledButton(
                              onPressed: _loading ? null : _submit,
                              child: _loading
                                  ? const SizedBox(
                                      width: 18,
                                      height: 18,
                                      child: CircularProgressIndicator(
                                        strokeWidth: 2.2,
                                        color: Color(0xFF04131B),
                                      ),
                                    )
                                  : Text(_isRegister
                                      ? (_selectedRole == 'responder'
                                          ? 'Submit Responder Application'
                                          : 'Create Requester Account')
                                      : 'Sign In'),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _ModeTab extends StatelessWidget {
  final String label;
  final bool active;
  final VoidCallback onTap;

  const _ModeTab({
    required this.label,
    required this.active,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 200),
        padding: const EdgeInsets.symmetric(vertical: 10),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(10),
          gradient: active
              ? const LinearGradient(colors: [BwColors.cyan, BwColors.indigo])
              : null,
        ),
        child: Center(
          child: Text(
            label,
            style: TextStyle(
              fontWeight: FontWeight.w700,
              fontSize: 13,
              color: active ? Colors.white : BwColors.inkMuted,
            ),
          ),
        ),
      ),
    );
  }
}

class _RoleOptionCard extends StatelessWidget {
  final String title;
  final String subtitle;
  final IconData icon;
  final bool selected;
  final Color accent;
  final VoidCallback onTap;

  const _RoleOptionCard({
    required this.title,
    required this.subtitle,
    required this.icon,
    required this.selected,
    required this.accent,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 180),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(14),
          color: selected
              ? accent.withValues(alpha: 0.16)
              : BwColors.surfaceElevated,
          border: Border.all(
            color: selected ? accent : BwColors.border,
            width: selected ? 1.5 : 1,
          ),
        ),
        child: Row(
          children: [
            Icon(icon, size: 18, color: selected ? accent : BwColors.inkMuted),
            const SizedBox(width: 8),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: TextStyle(
                      fontWeight: FontWeight.w700,
                      fontSize: 12,
                      color: selected ? BwColors.ink : BwColors.inkMuted,
                    ),
                  ),
                  Text(
                    subtitle,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 10,
                      color: selected ? accent : BwColors.inkMuted,
                    ),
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
