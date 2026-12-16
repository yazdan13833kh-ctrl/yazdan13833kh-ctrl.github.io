import 'package:flutter_test/flutter_test.dart';
import 'package:team_rasad/features/radio/data/device_repository.dart';

void main() {
  test(
    'device import preview report parses row errors and team identifiers',
    () {
      final report = DeviceImportReport.fromPreviewJson({
        'total_rows': 2,
        'valid_rows': 1,
        'error_rows': 1,
        'rows': [
          {
            'source_row': 2,
            'device_code': 'RADIO-01',
            'display_name': 'Radio One',
            'model_name': 'RADIO-SIM',
            'team_id': 7,
            'errors': [],
            'device_id': null,
          },
          {
            'source_row': 3,
            'device_code': 'RADIO-01',
            'display_name': 'Duplicate',
            'model_name': 'RADIO-SIM',
            'team_id': null,
            'errors': ['شناسه تکراری است.'],
            'device_id': null,
          },
        ],
      });

      expect(report.totalRows, 2);
      expect(report.validRows, 1);
      expect(report.errorRows, 1);
      expect(report.rows.first.sourceRow, 2);
      expect(report.rows.first.teamId, 7);
      expect(report.rows.last.errors, ['شناسه تکراری است.']);
      expect(report.rows.first.toImportJson()['device_code'], 'RADIO-01');
    },
  );
}
