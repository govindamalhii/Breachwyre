import 'dart:math' as math;
import 'package:material_ui/material_ui.dart';
import '../theme/app_theme.dart';

/// Staggered slide + fade entrance animation with zero external dependencies.
class FadeSlideIn extends StatefulWidget {
  final Widget child;
  final int index;
  final Duration duration;
  final double offsetY;

  const FadeSlideIn({
    super.key,
    required this.child,
    this.index = 0,
    this.duration = const Duration(milliseconds: 420),
    this.offsetY = 18,
  });

  @override
  State<FadeSlideIn> createState() => _FadeSlideInState();
}

class _FadeSlideInState extends State<FadeSlideIn>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;
  late final Animation<double> _opacity;
  late final Animation<double> _slide;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(vsync: this, duration: widget.duration);
    final curve = CurvedAnimation(parent: _controller, curve: Curves.easeOutCubic);
    _opacity = curve;
    _slide = Tween<double>(begin: widget.offsetY, end: 0).animate(curve);

    final delayMs = (widget.index.clamp(0, 8)) * 55;
    if (delayMs == 0) {
      _controller.forward();
    } else {
      Future<void>.delayed(Duration(milliseconds: delayMs), () {
        if (mounted) _controller.forward();
      });
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _controller,
      builder: (context, child) {
        return Opacity(
          opacity: _opacity.value,
          child: Transform.translate(
            offset: Offset(0, _slide.value),
            child: child,
          ),
        );
      },
      child: widget.child,
    );
  }
}

/// Interactive press-scale card with vibrant subtle gradient accent rim.
class GlowSurfaceCard extends StatefulWidget {
  final Widget child;
  final VoidCallback? onTap;
  final EdgeInsetsGeometry padding;
  final Color accent;
  final bool highlighted;

  const GlowSurfaceCard({
    super.key,
    required this.child,
    this.onTap,
    this.padding = const EdgeInsets.all(16),
    this.accent = BwColors.cyan,
    this.highlighted = false,
  });

  @override
  State<GlowSurfaceCard> createState() => _GlowSurfaceCardState();
}

class _GlowSurfaceCardState extends State<GlowSurfaceCard> {
  bool _pressed = false;

  @override
  Widget build(BuildContext context) {
    return AnimatedScale(
      scale: _pressed ? 0.985 : 1.0,
      duration: const Duration(milliseconds: 120),
      curve: Curves.easeOut,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 220),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(18),
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: widget.highlighted
                ? [
                    widget.accent.withValues(alpha: 0.16),
                    BwColors.surface,
                  ]
                : [
                    BwColors.surfaceElevated.withValues(alpha: 0.9),
                    BwColors.surface,
                  ],
          ),
          border: Border.all(
            color: widget.highlighted
                ? widget.accent.withValues(alpha: 0.65)
                : BwColors.border,
            width: 1,
          ),
          boxShadow: widget.highlighted
              ? [
                  BoxShadow(
                    color: widget.accent.withValues(alpha: 0.12),
                    blurRadius: 18,
                    offset: const Offset(0, 6),
                  ),
                ]
              : null,
        ),
        child: Material(
          color: Colors.transparent,
          borderRadius: BorderRadius.circular(18),
          child: InkWell(
            borderRadius: BorderRadius.circular(18),
            onTap: widget.onTap,
            onHighlightChanged: (v) {
              if (widget.onTap != null && mounted) {
                setState(() => _pressed = v);
              }
            },
            child: Padding(
              padding: widget.padding,
              child: widget.child,
            ),
          ),
        ),
      ),
    );
  }
}

/// Smooth animated radial arc gauge for awareness readiness or integrity ratios.
class SecurityPostureGauge extends StatelessWidget {
  final int value;
  final String label;
  final Color accent;
  final double size;

  const SecurityPostureGauge({
    super.key,
    required this.value,
    this.label = 'Readiness',
    this.accent = BwColors.cyan,
    this.size = 92,
  });

  @override
  Widget build(BuildContext context) {
    final target = (value.clamp(0, 100)) / 100.0;
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 0, end: target),
      duration: const Duration(milliseconds: 900),
      curve: Curves.easeOutCubic,
      builder: (context, progress, _) {
        final pct = (progress * 100).round();
        return SizedBox(
          width: size,
          height: size,
          child: CustomPaint(
            painter: _GaugePainter(progress: progress, accent: accent),
            child: Center(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    '$pct%',
                    style: BwTheme.mono.copyWith(
                      fontSize: size * 0.21,
                      fontWeight: FontWeight.w800,
                      color: BwColors.ink,
                    ),
                  ),
                  Text(
                    label,
                    style: TextStyle(
                      fontSize: size * 0.11,
                      color: BwColors.inkMuted,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }
}

class _GaugePainter extends CustomPainter {
  final double progress;
  final Color accent;

  _GaugePainter({required this.progress, required this.accent});

  @override
  void paint(Canvas canvas, Size size) {
    final stroke = size.width * 0.095;
    final center = Offset(size.width / 2, size.height / 2);
    final radius = (size.width - stroke) / 2;
    final rect = Rect.fromCircle(center: center, radius: radius);

    const startAngle = math.pi * 0.78;
    const sweepMax = math.pi * 1.44;

    final trackPaint = Paint()
      ..color = BwColors.border
      ..style = PaintingStyle.stroke
      ..strokeWidth = stroke
      ..strokeCap = StrokeCap.round;
    canvas.drawArc(rect, startAngle, sweepMax, false, trackPaint);

    if (progress > 0.005) {
      final activePaint = Paint()
        ..shader = SweepGradient(
          startAngle: startAngle,
          endAngle: startAngle + sweepMax,
          colors: [BwColors.indigo, accent, BwColors.emerald],
        ).createShader(rect)
        ..style = PaintingStyle.stroke
        ..strokeWidth = stroke
        ..strokeCap = StrokeCap.round;
      canvas.drawArc(rect, startAngle, sweepMax * progress, false, activePaint);
    }
  }

  @override
  bool shouldRepaint(covariant _GaugePainter oldDelegate) =>
      oldDelegate.progress != progress || oldDelegate.accent != accent;
}

/// Animated 5-stage triage progression indicator matching backend workflow states.
class AnimatedStagePipeline extends StatelessWidget {
  static const List<String> stages = [
    'Submitted',
    'Triaged',
    'In Progress',
    'Verification',
    'Resolved',
  ];

  final String currentStage;

  const AnimatedStagePipeline({super.key, required this.currentStage});

  @override
  Widget build(BuildContext context) {
    final idx = stages.indexWhere(
      (s) => s.toLowerCase() == currentStage.toLowerCase(),
    );
    final activeIdx = idx < 0 ? 0 : idx;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: List.generate(stages.length, (i) {
            final done = i <= activeIdx;
            final isCurrent = i == activeIdx;
            final color = isCurrent
                ? BwColors.cyan
                : (done ? BwColors.emerald : BwColors.border);

            return Expanded(
              child: Row(
                children: [
                  AnimatedContainer(
                    duration: const Duration(milliseconds: 300),
                    width: isCurrent ? 14 : 10,
                    height: isCurrent ? 14 : 10,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: done ? color : BwColors.surfaceElevated,
                      border: Border.all(color: color, width: 2),
                      boxShadow: isCurrent
                          ? [
                              BoxShadow(
                                color: BwColors.cyan.withValues(alpha: 0.55),
                                blurRadius: 8,
                              )
                            ]
                          : null,
                    ),
                  ),
                  if (i < stages.length - 1)
                    Expanded(
                      child: AnimatedContainer(
                        duration: const Duration(milliseconds: 350),
                        height: 3,
                        margin: const EdgeInsets.symmetric(horizontal: 4),
                        decoration: BoxDecoration(
                          borderRadius: BorderRadius.circular(2),
                          color: i < activeIdx
                              ? BwColors.emerald
                              : BwColors.border,
                        ),
                      ),
                    ),
                ],
              ),
            );
          }),
        ),
        const SizedBox(height: 8),
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: List.generate(stages.length, (i) {
            final active = i == activeIdx;
            return Flexible(
              child: Text(
                stages[i],
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  fontSize: 10,
                  fontWeight: active ? FontWeight.w700 : FontWeight.w500,
                  color: active ? BwColors.cyan : BwColors.inkMuted,
                ),
              ),
            );
          }),
        ),
      ],
    );
  }
}

/// Engineered state banner for offline fallback cache, empty states, or 403 RBAC blocks.
class SystemStateCard extends StatelessWidget {
  final IconData icon;
  final Color accent;
  final String title;
  final String subtitle;
  final String? actionLabel;
  final VoidCallback? onAction;

  const SystemStateCard({
    super.key,
    required this.icon,
    required this.accent,
    required this.title,
    required this.subtitle,
    this.actionLabel,
    this.onAction,
  });

  @override
  Widget build(BuildContext context) {
    return GlowSurfaceCard(
      accent: accent,
      highlighted: true,
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: accent.withValues(alpha: 0.14),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: accent.withValues(alpha: 0.35)),
            ),
            child: Icon(icon, color: accent, size: 20),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: TextStyle(
                    fontWeight: FontWeight.w700,
                    fontSize: 13,
                    color: accent,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  subtitle,
                  style: const TextStyle(
                    fontSize: 12,
                    color: BwColors.inkMuted,
                    height: 1.4,
                  ),
                ),
                if (actionLabel != null && onAction != null) ...[
                  const SizedBox(height: 10),
                  OutlinedButton(
                    onPressed: onAction,
                    style: OutlinedButton.styleFrom(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 12,
                        vertical: 6,
                      ),
                      minimumSize: Size.zero,
                    ),
                    child: Text(actionLabel!, style: const TextStyle(fontSize: 12)),
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class StatusPill extends StatelessWidget {
  final String label;
  final Color color;
  final bool monospace;

  const StatusPill({
    super.key,
    required this.label,
    required this.color,
    this.monospace = false,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.14),
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: color.withValues(alpha: 0.42)),
      ),
      child: Text(
        label,
        style: (monospace ? BwTheme.mono : const TextStyle()).copyWith(
          color: color,
          fontSize: 11,
          fontWeight: FontWeight.w700,
        ),
      ),
    );
  }
}
