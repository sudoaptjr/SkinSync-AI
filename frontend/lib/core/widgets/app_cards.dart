import 'package:flutter/material.dart';
import 'package:skinsync_ai/app/theme/app_semantic_colors.dart';
import 'package:skinsync_ai/app/theme/app_spacing.dart';

enum AppAlertVariant { info, success, warning, danger }

class AppSectionCard extends StatelessWidget {
  const AppSectionCard({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(AppSpacing.lg),
    this.onTap,
    this.backgroundColor,
    this.borderColor,
  });

  final Widget child;
  final EdgeInsetsGeometry padding;
  final VoidCallback? onTap;
  final Color? backgroundColor;
  final Color? borderColor;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final radius = BorderRadius.circular(AppRadius.md);

    final content = Padding(
      padding: padding,
      child: child,
    );

    return Material(
      color: backgroundColor ?? colorScheme.surface,
      shape: RoundedRectangleBorder(
        borderRadius: radius,
        side: BorderSide(color: borderColor ?? colorScheme.outline),
      ),
      clipBehavior: Clip.antiAlias,
      child: onTap != null
          ? InkWell(onTap: onTap, borderRadius: radius, child: content)
          : content,
    );
  }
}

class AppStatusBadge extends StatelessWidget {
  const AppStatusBadge({
    super.key,
    required this.label,
    this.variant = AppAlertVariant.info,
    this.icon,
  });

  final String label;
  final AppAlertVariant variant;
  final IconData? icon;

  @override
  Widget build(BuildContext context) {
    final semantic = context.semanticColors;
    final (bg, fg) = switch (variant) {
      AppAlertVariant.info => (semantic.infoSoft, semantic.onInfoSoft),
      AppAlertVariant.success => (semantic.successSoft, semantic.onSuccessSoft),
      AppAlertVariant.warning => (semantic.warningSoft, semantic.onWarningSoft),
      AppAlertVariant.danger => (semantic.dangerSoft, semantic.onDangerSoft),
    };

    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: AppSpacing.md,
        vertical: AppSpacing.xs,
      ),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(AppRadius.full),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[
            Icon(icon, size: 14, color: fg),
            const SizedBox(width: AppSpacing.xs),
          ],
          Flexible(
            child: Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: Theme.of(context).textTheme.labelSmall?.copyWith(color: fg),
            ),
          ),
        ],
      ),
    );
  }
}

class AppAlertBanner extends StatelessWidget {
  const AppAlertBanner({
    super.key,
    required this.title,
    required this.message,
    this.variant = AppAlertVariant.info,
    this.icon,
    this.actionLabel,
    this.onAction,
  });

  final String title;
  final String message;
  final AppAlertVariant variant;
  final IconData? icon;
  final String? actionLabel;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) {
    final semantic = context.semanticColors;
    final textTheme = Theme.of(context).textTheme;

    final (bg, fg, accent, defaultIcon) = switch (variant) {
      AppAlertVariant.info => (
          semantic.infoSoft,
          semantic.onInfoSoft,
          semantic.info,
          Icons.info_outline_rounded,
        ),
      AppAlertVariant.success => (
          semantic.successSoft,
          semantic.onSuccessSoft,
          semantic.success,
          Icons.check_circle_outline_rounded,
        ),
      AppAlertVariant.warning => (
          semantic.warningSoft,
          semantic.onWarningSoft,
          semantic.warning,
          Icons.warning_amber_rounded,
        ),
      AppAlertVariant.danger => (
          semantic.dangerSoft,
          semantic.onDangerSoft,
          semantic.danger,
          Icons.error_outline_rounded,
        ),
    };

    return Container(
      padding: const EdgeInsets.all(AppSpacing.lg),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(AppRadius.md),
        border: Border.all(color: accent.withValues(alpha: 0.35)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon ?? defaultIcon, size: 22, color: accent),
          const SizedBox(width: AppSpacing.md),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: textTheme.titleSmall?.copyWith(color: fg),
                ),
                const SizedBox(height: AppSpacing.xs),
                Text(
                  message,
                  style: textTheme.bodySmall?.copyWith(color: fg),
                ),
                if (actionLabel != null && onAction != null) ...[
                  const SizedBox(height: AppSpacing.sm),
                  TextButton(
                    onPressed: onAction,
                    style: TextButton.styleFrom(
                      foregroundColor: accent,
                      padding: EdgeInsets.zero,
                      minimumSize: const Size(48, 36),
                      tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                    ),
                    child: Text(
                      actionLabel!,
                      style: textTheme.titleSmall?.copyWith(
                        color: accent,
                        decoration: TextDecoration.underline,
                      ),
                    ),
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