import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

import 'package:team_rasad/features/auth/data/auth_repository.dart';
import 'package:team_rasad/features/chat/data/chat_repository.dart';
import 'package:team_rasad/features/chat/presentation/chat_screen.dart';

class FakeChatRepository implements ChatRepository {
  @override
  Future<List<ChatConversation>> conversations() async => const [
    ChatConversation(
      key: 'channel-2',
      kind: 'channel',
      title: null,
      memberUserIds: [7, 11],
      memberNames: ['اپراتور', 'مالک'],
      channelId: 2,
      channelName: 'کانال عملیات',
    ),
  ];

  @override
  Future<List<ChatContact>> contacts() async => const [];

  @override
  Future<ChatConversation> createDirect(int contactId) async =>
      throw UnimplementedError();

  @override
  Future<ChatConversation> createGroup(
    List<int> contactIds,
    String title,
  ) async => throw UnimplementedError();

  @override
  Future<List<ChatMessage>> messages(String key, {int afterId = 0}) async =>
      const [];

  @override
  Future<List<QueuedChatItem>> queuedFor(String key) async => const [];

  @override
  Future<ChatMessage> sendText(String key, String body) async =>
      throw UnimplementedError();

  @override
  Future<ChatMessage> sendVoice(
    String key,
    String path,
    int durationSeconds,
  ) async => throw UnimplementedError();

  @override
  Future<void> syncOutbox(String key) async {}

  @override
  Future<void> markRead(int messageId) async {}

  @override
  Future<String> downloadVoice(int messageId) async =>
      throw UnimplementedError();
}

void main() {
  testWidgets(
    'chat inbox displays only conversations returned by the scoped API',
    (tester) async {
      final repository = FakeChatRepository();
      await tester.pumpWidget(
        ProviderScope(
          overrides: [chatRepositoryProvider(11).overrideWithValue(repository)],
          child: const MaterialApp(
            home: ChatScreen(
              currentUser: AuthUser(
                id: 11,
                displayName: 'مالک',
                role: 'owner',
                tenantId: 1,
              ),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('گفت‌وگوها'), findsOneWidget);
      expect(find.text('کانال عملیات'), findsOneWidget);
      expect(find.text('کانال · 2 عضو'), findsOneWidget);
    },
  );
}
