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
  bool _isRegister = false;
  bool _loading = false;
  bool _obscure = true;
  String _selectedRole = 'requester';
  String? _error;

  final _nameCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _passwordCtrl = TextEditingController();
  final _specialtyCtrl = TextEditingController();
  final _bioCtrl = TextEditingController();

  @override
  void dispose() {
    _nameCtrl.dispose();
    _emailCtrl.dispose();
    _passwordCtrl.dispose();
    _specialtyCtrl.dispose();
    _bioCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final name = _nameCtrl.text.trim();
    final email = _emailCtrl.text.trim().toLowerCase();
    final pass = _passwordCtrl.text;
    if (email.isEmpty || pass.isEmpty) {
      setState(() => _error = 'Email and password are required.');
      return;
    }
    if (!RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(email)) {
      setState(() => _error = 'Please enter a valid email address.');
      return;
    }
    if (_isRegister) {
      if (name.length < 2) {
        setState(() => _error = 'Full name must be at least 2 characters.');
        return;
      }
      if (pass.length < 8) {
        setState(() => _error = 'Password must be at least 8 characters.');
        return;
      }
      if (_selectedRole == 'responder' && _specialtyCtrl.text.trim().isEmpty) {
        setState(() =>
            _error = 'Please enter your primary security specialty.');
        return;
      }
    }

    setState(() {
      _loading = true;
      _error = null;
    });

    try {
      if (_isRegister) {
        final res = await widget.api.register(
          name: name,
          email: email,
          password: pass,
          role: _selectedRole,
          specialty: _selectedRole == 'responder' ? _specialtyCtrl.text : null,
          bio: _selectedRole == 'responder' ? _bioCtrl.text : null,
        );
        if (!mounted) return;
        if (!widget.api.isAuthenticated) {
          setState(() {
            _isRegister = false;
            _error = null;
          });
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text(
                (res['message'] ?? 'Account registered. Awaiting admin approval before sign in.')
                    .toString(),
              ),
            ),
          );
        }
      } else {
        await widget.api.login(email, pass);
      }
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = e.message);
    } on TimeoutException {
      if (mounted) {
        setState(() => _error =
            'Server timed out waking up (${widget.api.baseUrl}). Please tap again.');
      }
    } catch (e) {
      if (mounted) {
        setState(() => _error =
            'Cannot reach backend at ${widget.api.baseUrl}. Tap the Server pill above to configure or check /health.');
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
      builder: (ctx) {
        return StatefulBuilder(
          builder: (ctx, setModalState) {
            return Padding(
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
                  Row(
                    children: [
                      const Icon(Icons.dns_rounded, color: BwColors.cyan, size: 20),
                      const SizedBox(width: 8),
                      const Text(
                        'Backend API Endpoint',
                        style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  const Text(
                    'Use 10.0.2.2:3000/api on Android Emulator, 127.0.0.1:3000/api via adb reverse, or your HTTPS deployment URL.',
                    style: TextStyle(fontSize: 12, color: BwColors.inkMuted),
                  ),
                  const SizedBox(height: 12),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: ApiClient.presetUrls.map((preset) {
                      return ActionChip(
                        label: Text(
                          preset.replaceFirst('https://', '').replaceFirst('http://', ''),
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
                      hintText: 'http://10.0.2.2:3000/api',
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
                        child: OutlinedButton.icon(
                          onPressed: probing
                              ? null
                              : () async {
                                  setModalState(() {
                                    probing = true;
                                    probeStatus = null;
                                  });
                                  await widget.api.setBaseUrl(urlCtrl.text);
                                  try {
                                    final health = await widget.api.checkHealth();
                                    setModalState(() {
                                      probeStatus =
                                          'OK ${health['status']} • DB: ${health['database']} • v${health['version']}';
                                    });
                                  } catch (e) {
                                    setModalState(() {
                                      probeStatus = 'Unreachable: $e';
                                    });
                                  } finally {
                                    setModalState(() => probing = false);
                                  }
                                },
                          icon: probing
                              ? const SizedBox(
                                  width: 14,
                                  height: 14,
                                  child: CircularProgressIndicator(strokeWidth: 2),
                                )
                              : const Icon(Icons.monitor_heart_outlined, size: 18),
                          label: const Text('Test /health'),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: FilledButton(
                          onPressed: () async {
                            await widget.api.setBaseUrl(urlCtrl.text);
                            if (ctx.mounted) Navigator.pop(ctx);
                            if (mounted) setState(() {});
                          },
                          child: const Text('Save Endpoint'),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            );
          },
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(
          gradient: RadialGradient(
            center: Alignment(-0.7, -0.85),
            radius: 1.2,
            colors: [
              Color(0xFF15223B),
              BwColors.bg,
            ],
          ),
        ),
        child: SafeArea(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(20, 16, 20, 28),
            children: [
              FadeSlideIn(
                index: 0,
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Row(
                      children: [
                        const WireJoinMark(size: 42),
                        const SizedBox(width: 12),
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              'BREACHWYRE',
                              style: TextStyle(
                                fontWeight: FontWeight.w800,
                                fontSize: 16,
                                letterSpacing: 1.4,
                              ),
                            ),
                            Text(
                              'Scoped Incident Triage',
                              style: TextStyle(
                                color: BwColors.inkMuted,
                                fontSize: 12,
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                    InkWell(
                      onTap: _openServerSheet,
                      borderRadius: BorderRadius.circular(999),
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                        decoration: BoxDecoration(
                          color: BwColors.surfaceElevated,
                          borderRadius: BorderRadius.circular(999),
                          border: Border.all(color: BwColors.border),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Container(
                              width: 7,
                              height: 7,
                              decoration: const BoxDecoration(
                                color: BwColors.cyan,
                                shape: BoxShape.circle,
                              ),
                            ),
                            const SizedBox(width: 6),
                            const Text(
                              'Server',
                              style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600),
                            ),
                          ],
                        ),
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
                  accent: BwColors.indigo,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const StatusPill(
                        label: 'ACADEMIC / DEMO SCOPE',
                        color: BwColors.cyan,
                        monospace: true,
                      ),
                      const SizedBox(height: 10),
                      const Text(
                        'Verified Scope.\nTamper-Evident Logs.',
                        style: TextStyle(
                          fontSize: 24,
                          fontWeight: FontWeight.w800,
                          height: 1.15,
                          letterSpacing: -0.5,
                        ),
                      ),
                      const SizedBox(height: 8),
                      const Text(
                        'Coordinate incident triage under explicit ownership attestation, server-side SHA-256 post-upload artifact digests, and War Room WebSockets.',
                        style: TextStyle(
                          color: BwColors.inkMuted,
                          fontSize: 13,
                          height: 1.4,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 18),
              FadeSlideIn(
                index: 2,
                child: GlowSurfaceCard(
                  padding: const EdgeInsets.all(18),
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
                                onTap: () => setState(() {
                                  _isRegister = false;
                                  _error = null;
                                }),
                              ),
                            ),
                            Expanded(
                              child: _ModeTab(
                                label: 'Register',
                                active: _isRegister,
                                onTap: () => setState(() {
                                  _isRegister = true;
                                  _error = null;
                                }),
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 16),
                      AnimatedSize(
                        duration: const Duration(milliseconds: 240),
                        curve: Curves.easeOutCubic,
                        child: Column(
                          children: [
                            if (_isRegister) ...[
                              TextField(
                                controller: _nameCtrl,
                                textInputAction: TextInputAction.next,
                                decoration: const InputDecoration(
                                  labelText: 'Full Name',
                                  prefixIcon: Icon(Icons.person_outline, size: 19),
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
                                prefixIcon: Icon(Icons.alternate_email, size: 19),
                              ),
                            ),
                            const SizedBox(height: 12),
                            TextField(
                              controller: _passwordCtrl,
                              obscureText: _obscure,
                              onSubmitted: (_) => _submit(),
                              decoration: InputDecoration(
                                labelText: 'Password',
                                helperText: _isRegister ? 'Minimum 8 characters' : null,
                                prefixIcon: const Icon(Icons.lock_outline, size: 19),
                                suffixIcon: IconButton(
                                  icon: Icon(
                                    _obscure
                                        ? Icons.visibility_outlined
                                        : Icons.visibility_off_outlined,
                                    size: 19,
                                  ),
                                  onPressed: () => setState(() => _obscure = !_obscure),
                                ),
                              ),
                            ),
                            if (_isRegister) ...[
                              const SizedBox(height: 12),
                              DropdownButtonFormField<String>(
                                initialValue: _selectedRole,
                                isExpanded: true,
                                decoration: const InputDecoration(
                                  labelText: 'Account Role',
                                  prefixIcon: Icon(Icons.badge_outlined, size: 19),
                                ),
                                items: const [
                                  DropdownMenuItem(
                                    value: 'requester',
                                    child: Text('Requester (Organization / Client)'),
                                  ),
                                  DropdownMenuItem(
                                    value: 'responder',
                                    child: Text('Responder (Pending Admin Approval)'),
                                  ),
                                ],
                                onChanged: (val) {
                                  if (val != null) {
                                    setState(() => _selectedRole = val);
                                  }
                                },
                              ),
                              if (_selectedRole == 'responder') ...[
                                const SizedBox(height: 12),
                                TextField(
                                  controller: _specialtyCtrl,
                                  decoration: const InputDecoration(
                                    labelText: 'Specialty (e.g., Network Triage / AppSec)',
                                  ),
                                ),
                                const SizedBox(height: 12),
                                TextField(
                                  controller: _bioCtrl,
                                  maxLines: 2,
                                  decoration: const InputDecoration(
                                    labelText: 'Short Operational Bio',
                                  ),
                                ),
                              ],
                            ],
                          ],
                        ),
                      ),
                      if (_error != null) ...[
                        const SizedBox(height: 12),
                        Container(
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: BwColors.crimson.withValues(alpha: 0.12),
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(
                              color: BwColors.crimson.withValues(alpha: 0.45),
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
                      const SizedBox(height: 16),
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
                            : Text(_isRegister ? 'Create Account' : 'Sign In to Workspace'),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 14),
              Center(
                child: Text(
                  'API: ${widget.api.baseUrl}',
                  style: BwTheme.mono.copyWith(fontSize: 11, color: BwColors.inkMuted),
                ),
              ),
            ],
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
