# Team Rasad Mobile

Flutter app for Android/iOS. Current slice: Persian RTL login, secure token storage, refresh-on-session-restore and single-flight request-time Dio refresh/401 retry, logout, authenticated shell, tactical dark theme, Owner/Admin management of users, teams, zones, and channels, and Team Lead management of assigned team membership. Edit forms, channel membership UI, live API integration, and native builds remain outstanding.

## Local setup

- Flutter stable 3.50.3 / Dart 3.14.3 was used for the current validation.
- `flutter pub get`
- Run the API with a local environment; then pass its base URL ending in `/api/v1/`:
  - Android emulator: `flutter run --dart-define=API_BASE_URL=http://10.0.2.2:8000/api/v1/`
  - iOS simulator: `flutter run --dart-define=API_BASE_URL=http://127.0.0.1:8000/api/v1/`
  - Physical device: use the reachable LAN address or a trusted HTTPS development URL.
- Debug Android permits cleartext only through `src/debug/AndroidManifest.xml`; release configuration remains HTTPS-only. Never use HTTP for production.
- `flutter analyze` and `flutter test` are the current local checks.

The current Android/iOS application identifier (`com.example.team_rasad`) is a temporary development value. Choose the organization's final reverse-domain identifier before store release; changing it after publishing affects app identity and upgrade continuity.

No radio hardware, chat, location, PTT, or voice calling is implemented in this slice. Server API integration tests and widget tests are separate; no Android SDK or Apple toolchain was available here for native package builds.
