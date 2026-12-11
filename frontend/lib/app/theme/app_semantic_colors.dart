import 'package:flutter/material.dart';
import 'package:skinsync_ai/app/theme/app_colors.dart';

@immutable
class AppSemanticColors extends ThemeExtension<AppSemanticColors> {
  const AppSemanticColors({
    required this.primaryStrong,
    required this.primarySoft,
    required this.onPrimarySoft,
    required this.surfaceRaised,
    required this.surfaceMuted,
    required this.textTertiary,
    required this.borderStrong,
    required this.success,
    required this.successSoft,
    required this.onSuccessSoft,
    required this.warning,
    required this.warningSoft,
    required this.onWarningSoft,
    required this.danger,
    required this.dangerSoft,
    required this.onDangerSoft,
    required this.info,
    required this.infoSoft,
    required this.onInfoSoft,
    required this.overlaySlotA,
    required this.overlaySlotB,
    required this.overlaySlotC,
    required this.overlaySlotD,
  });

  final Color primaryStrong;
  final Color primarySoft;
  final Color onPrimarySoft;
  final Color surfaceRaised;
  final Color surfaceMuted;
  final Color textTertiary;
  final Color borderStrong;
  final Color success;
  final Color successSoft;
  final Color onSuccessSoft;
  final Color warning;
  final Color warningSoft;
  final Color onWarningSoft;
  final Color danger;
  final Color dangerSoft;
  final Color onDangerSoft;
  final Color info;
  final Color infoSoft;
  final Color onInfoSoft;
  final Color overlaySlotA;
  final Color overlaySlotB;
  final Color overlaySlotC;
  final Color overlaySlotD;

  static const AppSemanticColors light = AppSemanticColors(
    primaryStrong: AppColors.lightPrimaryStrong,
    primarySoft: AppColors.lightPrimarySoft,
    onPrimarySoft: AppColors.lightOnPrimarySoft,
    surfaceRaised: AppColors.lightSurfaceRaised,
    surfaceMuted: AppColors.lightSurfaceMuted,
    textTertiary: AppColors.lightTextTertiary,
    borderStrong: AppColors.lightBorderStrong,
    success: AppColors.lightSuccess,
    successSoft: AppColors.lightSuccessSoft,
    onSuccessSoft: AppColors.lightOnSuccessSoft,
    warning: AppColors.lightWarning,
    warningSoft: AppColors.lightWarningSoft,
    onWarningSoft: AppColors.lightOnWarningSoft,
    danger: AppColors.lightDanger,
    dangerSoft: AppColors.lightDangerSoft,
    onDangerSoft: AppColors.lightOnDangerSoft,
    info: AppColors.lightInfo,
    infoSoft: AppColors.lightInfoSoft,
    onInfoSoft: AppColors.lightOnInfoSoft,
    overlaySlotA: AppColors.overlaySlotA,
    overlaySlotB: AppColors.overlaySlotB,
    overlaySlotC: AppColors.overlaySlotC,
    overlaySlotD: AppColors.overlaySlotD,
  );

  static const AppSemanticColors dark = AppSemanticColors(
    primaryStrong: AppColors.darkPrimaryStrong,
    primarySoft: AppColors.darkPrimarySoft,
    onPrimarySoft: AppColors.darkOnPrimarySoft,
    surfaceRaised: AppColors.darkSurfaceRaised,
    surfaceMuted: AppColors.darkSurfaceMuted,
    textTertiary: AppColors.darkTextTertiary,
    borderStrong: AppColors.darkBorderStrong,
    success: AppColors.darkSuccess,
    successSoft: AppColors.darkSuccessSoft,
    onSuccessSoft: AppColors.darkOnSuccessSoft,
    warning: AppColors.darkWarning,
    warningSoft: AppColors.darkWarningSoft,
    onWarningSoft: AppColors.darkOnWarningSoft,
    danger: AppColors.darkDanger,
    dangerSoft: AppColors.darkDangerSoft,
    onDangerSoft: AppColors.darkOnDangerSoft,
    info: AppColors.darkInfo,
    infoSoft: AppColors.darkInfoSoft,
    onInfoSoft: AppColors.darkOnInfoSoft,
    overlaySlotA: AppColors.overlaySlotA,
    overlaySlotB: AppColors.overlaySlotB,
    overlaySlotC: AppColors.overlaySlotC,
    overlaySlotD: AppColors.overlaySlotD,
  );

  @override
  AppSemanticColors copyWith({
    Color? primaryStrong,
    Color? primarySoft,
    Color? onPrimarySoft,
    Color? surfaceRaised,
    Color? surfaceMuted,
    Color? textTertiary,
    Color? borderStrong,
    Color? success,
    Color? successSoft,
    Color? onSuccessSoft,
    Color? warning,
    Color? warningSoft,
    Color? onWarningSoft,
    Color? danger,
    Color? dangerSoft,
    Color? onDangerSoft,
    Color? info,
    Color? infoSoft,
    Color? onInfoSoft,
    Color? overlaySlotA,
    Color? overlaySlotB,
    Color? overlaySlotC,
    Color? overlaySlotD,
  }) {
    return AppSemanticColors(
      primaryStrong: primaryStrong ?? this.primaryStrong,
      primarySoft: primarySoft ?? this.primarySoft,
      onPrimarySoft: onPrimarySoft ?? this.onPrimarySoft,
      surfaceRaised: surfaceRaised ?? this.surfaceRaised,
      surfaceMuted: surfaceMuted ?? this.surfaceMuted,
      textTertiary: textTertiary ?? this.textTertiary,
      borderStrong: borderStrong ?? this.borderStrong,
      success: success ?? this.success,
      successSoft: successSoft ?? this.successSoft,
      onSuccessSoft: onSuccessSoft ?? this.onSuccessSoft,
      warning: warning ?? this.warning,
      warningSoft: warningSoft ?? this.warningSoft,
      onWarningSoft: onWarningSoft ?? this.onWarningSoft,
      danger: danger ?? this.danger,
      dangerSoft: dangerSoft ?? this.dangerSoft,
      onDangerSoft: onDangerSoft ?? this.onDangerSoft,
      info: info ?? this.info,
      infoSoft: infoSoft ?? this.infoSoft,
      onInfoSoft: onInfoSoft ?? this.onInfoSoft,
      overlaySlotA: overlaySlotA ?? this.overlaySlotA,
      overlaySlotB: overlaySlotB ?? this.overlaySlotB,
      overlaySlotC: overlaySlotC ?? this.overlaySlotC,
      overlaySlotD: overlaySlotD ?? this.overlaySlotD,
    );
  }

  @override
  AppSemanticColors lerp(covariant ThemeExtension<AppSemanticColors>? other, double t) {
    if (other is! AppSemanticColors) return this;
    return AppSemanticColors(
      primaryStrong: Color.lerp(primaryStrong, other.primaryStrong, t)!,
      primarySoft: Color.lerp(primarySoft, other.primarySoft, t)!,
      onPrimarySoft: Color.lerp(onPrimarySoft, other.onPrimarySoft, t)!,
      surfaceRaised: Color.lerp(surfaceRaised, other.surfaceRaised, t)!,
      surfaceMuted: Color.lerp(surfaceMuted, other.surfaceMuted, t)!,
      textTertiary: Color.lerp(textTertiary, other.textTertiary, t)!,
      borderStrong: Color.lerp(borderStrong, other.borderStrong, t)!,
      success: Color.lerp(success, other.success, t)!,
      successSoft: Color.lerp(successSoft, other.successSoft, t)!,
      onSuccessSoft: Color.lerp(onSuccessSoft, other.onSuccessSoft, t)!,
      warning: Color.lerp(warning, other.warning, t)!,
      warningSoft: Color.lerp(warningSoft, other.warningSoft, t)!,
      onWarningSoft: Color.lerp(onWarningSoft, other.onWarningSoft, t)!,
      danger: Color.lerp(danger, other.danger, t)!,
      dangerSoft: Color.lerp(dangerSoft, other.dangerSoft, t)!,
      onDangerSoft: Color.lerp(onDangerSoft, other.onDangerSoft, t)!,
      info: Color.lerp(info, other.info, t)!,
      infoSoft: Color.lerp(infoSoft, other.infoSoft, t)!,
      onInfoSoft: Color.lerp(onInfoSoft, other.onInfoSoft, t)!,
      overlaySlotA: Color.lerp(overlaySlotA, other.overlaySlotA, t)!,
      overlaySlotB: Color.lerp(overlaySlotB, other.overlaySlotB, t)!,
      overlaySlotC: Color.lerp(overlaySlotC, other.overlaySlotC, t)!,
      overlaySlotD: Color.lerp(overlaySlotD, other.overlaySlotD, t)!,
    );
  }
}

extension AppThemeX on BuildContext {
  AppSemanticColors get semanticColors =>
      Theme.of(this).extension<AppSemanticColors>() ?? AppSemanticColors.light;
}
