import 'package:material_ui/material_ui.dart';
import '../theme/app_theme.dart';

/// Geometric wire-join brand mark with animated signal pulse at the junction node.
class WireJoinMark extends StatefulWidget {
  final double size;
  final bool animate;
  final String heroTag;

  const WireJoinMark({
    super.key,
    this.size = 44,
    this.animate = true,
    this.heroTag = 'bw-wire-mark',
  });

  @override
  State<WireJoinMark> createState() => _WireJoinMarkState();
}

class _WireJoinMarkState extends State<WireJoinMark>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 2200),
    );
    if (widget.animate) {
      _controller.repeat(reverse: true);
    }
  }

  @override
  void didUpdateWidget(covariant WireJoinMark oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.animate && !_controller.isAnimating) {
      _controller.repeat(reverse: true);
    } else if (!widget.animate && _controller.isAnimating) {
      _controller.stop();
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final child = AnimatedBuilder(
      animation: _controller,
      builder: (context, _) {
        return CustomPaint(
          size: Size.square(widget.size),
          painter: _WireJoinPainter(
            pulse: widget.animate ? _controller.value : 0.4,
          ),
        );
      },
    );

    if (widget.heroTag.isEmpty) return child;
    return Hero(tag: widget.heroTag, child: child);
  }
}

class _WireJoinPainter extends CustomPainter {
  final double pulse;

  _WireJoinPainter({required this.pulse});

  @override
  void paint(Canvas canvas, Size size) {
    final s = size.width;
    final rect = Offset.zero & size;
    final rrect = RRect.fromRectAndRadius(rect, Radius.circular(s * 0.24));

    final bgPaint = Paint()
      ..shader = const LinearGradient(
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
        colors: [Color(0xFF151E30), Color(0xFF0C121D)],
      ).createShader(rect);
    canvas.drawRRect(rrect, bgPaint);

    final borderPaint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = s * 0.032
      ..shader = const LinearGradient(
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
        colors: [BwColors.cyan, BwColors.indigo],
      ).createShader(rect);
    canvas.drawRRect(rrect.deflate(s * 0.02), borderPaint);

    final wirePaint = Paint()
      ..color = BwColors.ink
      ..style = PaintingStyle.stroke
      ..strokeWidth = s * 0.075
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;

    // Upper-left routed wire trace
    final upperWire = Path()
      ..moveTo(s * 0.22, s * 0.52)
      ..lineTo(s * 0.22, s * 0.26)
      ..lineTo(s * 0.46, s * 0.26)
      ..lineTo(s * 0.50, s * 0.50);
    canvas.drawPath(upperWire, wirePaint);

    // Lower-right routed wire trace
    final lowerWire = Path()
      ..moveTo(s * 0.78, s * 0.48)
      ..lineTo(s * 0.78, s * 0.74)
      ..lineTo(s * 0.54, s * 0.74)
      ..lineTo(s * 0.50, s * 0.50);
    canvas.drawPath(lowerWire, wirePaint..color = BwColors.cyan);

    final center = Offset(s * 0.5, s * 0.5);

    // Subtle pulse halo around junction node
    final haloPaint = Paint()
      ..color = BwColors.amber.withValues(alpha: 0.16 + 0.22 * pulse);
    canvas.drawCircle(center, s * (0.13 + 0.05 * pulse), haloPaint);

    // Center amber wire-join node
    final nodePaint = Paint()..color = BwColors.amber;
    canvas.drawCircle(center, s * 0.095, nodePaint);
  }

  @override
  bool shouldRepaint(covariant _WireJoinPainter oldDelegate) =>
      oldDelegate.pulse != pulse;
}
