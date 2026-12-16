import 'dart:math' as math;

/// Returns a capped exponential retry delay for the given 1-based failure count.
/// `jitterFactor` should usually be randomized between 0.8 and 1.2 by the caller.
Duration exponentialRetryDelay(
  int failureCount, {
  Duration baseDelay = const Duration(seconds: 1),
  Duration maxDelay = const Duration(minutes: 2),
  double jitterFactor = 1,
}) {
  if (failureCount < 1) return Duration.zero;

  final exponent = math.min(failureCount - 1, 16);
  final uncappedMs = baseDelay.inMilliseconds * (1 << exponent);
  final cappedMs = math.min(uncappedMs, maxDelay.inMilliseconds);
  final safeJitter = jitterFactor.clamp(0.8, 1.2);
  final jitteredMs = (cappedMs * safeJitter).round();
  return Duration(milliseconds: math.min(jitteredMs, maxDelay.inMilliseconds));
}
