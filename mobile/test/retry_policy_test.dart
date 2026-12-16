import 'package:flutter_test/flutter_test.dart';
import 'package:team_rasad/core/network/retry_policy.dart';

void main() {
  group('exponentialRetryDelay', () {
    test('doubles after each failure and respects the cap', () {
      expect(exponentialRetryDelay(1), const Duration(seconds: 1));
      expect(exponentialRetryDelay(2), const Duration(seconds: 2));
      expect(exponentialRetryDelay(3), const Duration(seconds: 4));
      expect(exponentialRetryDelay(9), const Duration(minutes: 2));
    });

    test('applies bounded jitter without exceeding maximum', () {
      expect(
        exponentialRetryDelay(2, jitterFactor: 0.8),
        const Duration(milliseconds: 1600),
      );
      expect(
        exponentialRetryDelay(2, jitterFactor: 1.2),
        const Duration(milliseconds: 2400),
      );
      expect(
        exponentialRetryDelay(20, jitterFactor: 1.2),
        const Duration(minutes: 2),
      );
    });

    test('non-positive attempt has no delay', () {
      expect(exponentialRetryDelay(0), Duration.zero);
      expect(exponentialRetryDelay(-1), Duration.zero);
    });
  });
}
