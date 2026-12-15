import 'dart:convert';
import 'dart:io';
import 'dart:math';

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:http_parser/http_parser.dart';
import 'package:path_provider/path_provider.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../auth/data/auth_repository.dart';

class ChatConversation {
  const ChatConversation({
    required this.key,
    required this.kind,
    required this.title,
    required this.memberUserIds,
    required this.memberNames,
    this.channelId,
    this.channelName,
    this.updatedAt,
  });

  final String key;
  final String kind;
  final String? title;
  final List<int> memberUserIds;
  final List<String> memberNames;
  final int? channelId;
  final String? channelName;
  final String? updatedAt;

  factory ChatConversation.fromJson(Map<String, dynamic> json) =>
      ChatConversation(
        key: json['key'] as String,
        kind: json['kind'] as String,
        title: json['title'] as String?,
        memberUserIds: (json['member_user_ids'] as List<dynamic>)
            .map((value) => value as int)
            .toList(),
        memberNames: (json['member_names'] as List<dynamic>)
            .map((value) => value as String)
            .toList(),
        channelId: json['channel_id'] as int?,
        channelName: json['channel_name'] as String?,
        updatedAt: json['updated_at'] as String?,
      );

  String labelFor(int userId) {
    if (title != null && title!.trim().isNotEmpty) return title!;
    if (kind == 'channel') return channelName ?? 'کانال';
    final others = <String>[];
    for (var index = 0; index < memberNames.length; index++) {
      if (memberUserIds[index] != userId) others.add(memberNames[index]);
    }
    return others.join('، ');
  }
}

class ChatContact {
  const ChatContact({
    required this.id,
    required this.displayName,
    required this.role,
  });
  final int id;
  final String displayName;
  final String role;

  factory ChatContact.fromJson(Map<String, dynamic> json) => ChatContact(
    id: json['id'] as int,
    displayName: json['display_name'] as String,
    role: json['role'] as String,
  );
}

class ChatMessage {
  const ChatMessage({
    required this.id,
    required this.senderUserId,
    required this.senderDisplayName,
    required this.clientMessageId,
    required this.kind,
    required this.createdAt,
    this.body,
    this.voiceSizeBytes,
    this.voiceDurationSeconds,
    this.voiceAvailable = false,
    this.expiresAt,
    this.deliveredCount = 0,
    this.readCount = 0,
    this.deliveryState = 'sent',
    this.localVoicePath,
  });

  final int id;
  final int senderUserId;
  final String senderDisplayName;
  final String clientMessageId;
  final String kind;
  final String? body;
  final int? voiceSizeBytes;
  final int? voiceDurationSeconds;
  final bool voiceAvailable;
  final String createdAt;
  final String? expiresAt;
  final int deliveredCount;
  final int readCount;
  final String deliveryState;
  final String? localVoicePath;

  factory ChatMessage.fromJson(Map<String, dynamic> json) => ChatMessage(
    id: json['id'] as int,
    senderUserId: json['sender_user_id'] as int,
    senderDisplayName: json['sender_display_name'] as String,
    clientMessageId: json['client_message_id'] as String,
    kind: json['kind'] as String,
    body: json['body'] as String?,
    voiceSizeBytes: json['voice_size_bytes'] as int?,
    voiceDurationSeconds: json['voice_duration_seconds'] as int?,
    voiceAvailable: json['voice_available'] as bool? ?? false,
    createdAt: json['created_at'] as String,
    expiresAt: json['expires_at'] as String?,
    deliveredCount: json['delivered_count'] as int? ?? 0,
    readCount: json['read_count'] as int? ?? 0,
  );
}

class QueuedChatItem {
  const QueuedChatItem({
    required this.conversationKey,
    required this.clientMessageId,
    required this.kind,
    required this.createdAt,
    this.body,
    this.voicePath,
    this.durationSeconds,
  });

  final String conversationKey;
  final String clientMessageId;
  final String kind;
  final String createdAt;
  final String? body;
  final String? voicePath;
  final int? durationSeconds;

  Map<String, Object?> toJson() => {
    'conversation_key': conversationKey,
    'client_message_id': clientMessageId,
    'kind': kind,
    'created_at': createdAt,
    'body': body,
    'voice_path': voicePath,
    'duration_seconds': durationSeconds,
  };

  factory QueuedChatItem.fromJson(Map<String, dynamic> json) => QueuedChatItem(
    conversationKey: json['conversation_key'] as String,
    clientMessageId: json['client_message_id'] as String,
    kind: json['kind'] as String,
    createdAt: json['created_at'] as String,
    body: json['body'] as String?,
    voicePath: json['voice_path'] as String?,
    durationSeconds: json['duration_seconds'] as int?,
  );

  ChatMessage asQueuedMessage(int currentUserId) => ChatMessage(
    id: -clientMessageId.hashCode.abs(),
    senderUserId: currentUserId,
    senderDisplayName: 'شما',
    clientMessageId: clientMessageId,
    kind: kind,
    body: body,
    voiceDurationSeconds: durationSeconds,
    voiceAvailable: voicePath != null,
    localVoicePath: voicePath,
    createdAt: createdAt,
    deliveryState: 'queued',
  );
}

abstract interface class ChatRepository {
  Future<List<ChatConversation>> conversations();
  Future<List<ChatContact>> contacts();
  Future<ChatConversation> createDirect(int contactId);
  Future<ChatConversation> createGroup(List<int> contactIds, String title);
  Future<List<ChatMessage>> messages(String key, {int afterId = 0});
  Future<List<QueuedChatItem>> queuedFor(String key);
  Future<ChatMessage> sendText(String key, String body);
  Future<ChatMessage> sendVoice(String key, String path, int durationSeconds);
  Future<void> syncOutbox(String key);
  Future<void> markRead(int messageId);
  Future<String> downloadVoice(int messageId);
}

class DioChatRepository implements ChatRepository {
  DioChatRepository(this._dio, this._userId);
  final Dio _dio;
  final int _userId;
  String get _outboxKey => 'chat_outbox_v1_user_$_userId';
  String get _conversationCacheKey => 'chat_conversations_v1_user_$_userId';
  String _messageCacheKey(String conversationKey) =>
      'chat_messages_v1_user_${_userId}_$conversationKey';

  @override
  Future<List<ChatConversation>> conversations() async {
    try {
      final response = await _dio.get<List<dynamic>>('chat/conversations');
      final rows = response.data ?? const [];
      final preferences = await SharedPreferences.getInstance();
      await preferences.setStringList(
        _conversationCacheKey,
        rows.map((json) => jsonEncode(json)).toList(),
      );
      return rows
          .map(
            (json) => ChatConversation.fromJson(json as Map<String, dynamic>),
          )
          .toList();
    } on DioException catch (error) {
      if (!_isNetworkFailure(error)) rethrow;
      final preferences = await SharedPreferences.getInstance();
      final cached =
          preferences.getStringList(_conversationCacheKey) ?? const [];
      return cached
          .map(
            (json) => ChatConversation.fromJson(
              jsonDecode(json) as Map<String, dynamic>,
            ),
          )
          .toList();
    }
  }

  @override
  Future<List<ChatContact>> contacts() async {
    final response = await _dio.get<List<dynamic>>('chat/contacts');
    return (response.data ?? const [])
        .map((json) => ChatContact.fromJson(json as Map<String, dynamic>))
        .toList();
  }

  @override
  Future<ChatConversation> createDirect(int contactId) async {
    final response = await _dio.post<Map<String, dynamic>>(
      'chat/conversations',
      data: {
        'kind': 'direct',
        'member_user_ids': [contactId],
      },
    );
    return ChatConversation.fromJson(response.data!);
  }

  @override
  Future<ChatConversation> createGroup(
    List<int> contactIds,
    String title,
  ) async {
    final response = await _dio.post<Map<String, dynamic>>(
      'chat/conversations',
      data: {
        'kind': 'group',
        'member_user_ids': contactIds,
        'title': title.trim(),
      },
    );
    return ChatConversation.fromJson(response.data!);
  }

  @override
  Future<List<ChatMessage>> messages(String key, {int afterId = 0}) async {
    try {
      final response = await _dio.get<List<dynamic>>(
        'chat/conversations/$key/messages',
        queryParameters: {'after_id': afterId, 'limit': 200},
      );
      final rows = response.data ?? const [];
      final preferences = await SharedPreferences.getInstance();
      await preferences.setStringList(
        _messageCacheKey(key),
        rows.map((json) => jsonEncode(json)).toList(),
      );
      return rows
          .map((json) => ChatMessage.fromJson(json as Map<String, dynamic>))
          .toList();
    } on DioException catch (error) {
      if (!_isNetworkFailure(error)) rethrow;
      final preferences = await SharedPreferences.getInstance();
      final cached =
          preferences.getStringList(_messageCacheKey(key)) ?? const [];
      return cached
          .map(
            (json) =>
                ChatMessage.fromJson(jsonDecode(json) as Map<String, dynamic>),
          )
          .toList();
    }
  }

  @override
  Future<List<QueuedChatItem>> queuedFor(String key) async =>
      (await _readOutbox())
          .where((item) => item.conversationKey == key)
          .toList();

  @override
  Future<ChatMessage> sendText(String key, String body) async {
    final item = QueuedChatItem(
      conversationKey: key,
      clientMessageId: _newId(),
      kind: 'text',
      body: body.trim(),
      createdAt: DateTime.now().toUtc().toIso8601String(),
    );
    try {
      return await _sendText(item);
    } on DioException catch (error) {
      if (!_isNetworkFailure(error)) rethrow;
      await _appendOutbox(item);
      return item.asQueuedMessage(_userId);
    }
  }

  @override
  Future<ChatMessage> sendVoice(
    String key,
    String path,
    int durationSeconds,
  ) async {
    final item = QueuedChatItem(
      conversationKey: key,
      clientMessageId: _newId(),
      kind: 'voice',
      voicePath: path,
      durationSeconds: durationSeconds,
      createdAt: DateTime.now().toUtc().toIso8601String(),
    );
    try {
      return await _sendVoice(item);
    } on DioException catch (error) {
      if (!_isNetworkFailure(error)) rethrow;
      await _appendOutbox(item);
      return item.asQueuedMessage(_userId);
    }
  }

  @override
  Future<void> syncOutbox(String key) async {
    final items = await queuedFor(key);
    for (final item in items) {
      try {
        if (item.kind == 'text') {
          await _sendText(item);
        } else if (item.voicePath != null &&
            File(item.voicePath!).existsSync()) {
          await _sendVoice(item);
        }
        await _removeOutbox(item.clientMessageId);
      } on DioException catch (error) {
        if (_isNetworkFailure(error)) return;
        rethrow;
      }
    }
  }

  @override
  Future<void> markRead(int messageId) async {
    await _dio.post<void>('chat/messages/$messageId/read');
  }

  @override
  Future<String> downloadVoice(int messageId) async {
    final response = await _dio.get<List<int>>(
      'chat/messages/$messageId/voice',
      options: Options(responseType: ResponseType.bytes),
    );
    final directory = await getTemporaryDirectory();
    final path =
        '${directory.path}/received-voice-$messageId-${DateTime.now().microsecondsSinceEpoch}.m4a';
    await File(path).writeAsBytes(response.data ?? const <int>[]);
    return path;
  }

  Future<ChatMessage> _sendText(QueuedChatItem item) async {
    final response = await _dio.post<Map<String, dynamic>>(
      'chat/conversations/${item.conversationKey}/messages',
      data: {'client_message_id': item.clientMessageId, 'body': item.body},
    );
    await _removeOutbox(item.clientMessageId);
    return ChatMessage.fromJson(response.data!);
  }

  Future<ChatMessage> _sendVoice(QueuedChatItem item) async {
    final path = item.voicePath;
    if (path == null || !File(path).existsSync()) {
      throw const FileSystemException('پروندهٔ پیام صوتی در گوشی پیدا نشد');
    }
    final form = FormData.fromMap({
      'client_message_id': item.clientMessageId,
      'duration_seconds': item.durationSeconds,
      'upload': await MultipartFile.fromFile(
        path,
        filename: 'voice.m4a',
        contentType: MediaType('audio', 'mp4'),
      ),
    });
    final response = await _dio.post<Map<String, dynamic>>(
      'chat/conversations/${item.conversationKey}/voice',
      data: form,
    );
    await _removeOutbox(item.clientMessageId);
    try {
      await File(path).delete();
    } on FileSystemException {
      // The local recording can already be gone after an earlier retry.
    }
    return ChatMessage.fromJson(response.data!);
  }

  Future<List<QueuedChatItem>> _readOutbox() async {
    final preferences = await SharedPreferences.getInstance();
    final records = preferences.getStringList(_outboxKey) ?? const <String>[];
    final items = records
        .map(
          (raw) =>
              QueuedChatItem.fromJson(jsonDecode(raw) as Map<String, dynamic>),
        )
        .toList();
    final kept = <QueuedChatItem>[];
    final now = DateTime.now().toUtc();
    for (final item in items) {
      final created = DateTime.tryParse(item.createdAt)?.toUtc();
      final expiredVoice =
          item.kind == 'voice' &&
          created != null &&
          now.difference(created) >= const Duration(days: 30);
      if (expiredVoice) {
        if (item.voicePath != null) {
          try {
            await File(item.voicePath!).delete();
          } on FileSystemException {
            // The expired local recording is already absent.
          }
        }
      } else {
        kept.add(item);
      }
    }
    if (kept.length != items.length) {
      await preferences.setStringList(
        _outboxKey,
        kept.map((item) => jsonEncode(item.toJson())).toList(),
      );
    }
    return kept;
  }

  Future<void> _writeOutbox(List<QueuedChatItem> items) async {
    final preferences = await SharedPreferences.getInstance();
    await preferences.setStringList(
      _outboxKey,
      items.map((item) => jsonEncode(item.toJson())).toList(),
    );
  }

  Future<void> _appendOutbox(QueuedChatItem item) async {
    final items = await _readOutbox();
    items.add(item);
    await _writeOutbox(items);
  }

  Future<void> _removeOutbox(String id) async {
    final items = await _readOutbox();
    items.removeWhere((item) => item.clientMessageId == id);
    await _writeOutbox(items);
  }

  String _newId() {
    final random = Random.secure();
    final bytes = List<int>.generate(16, (_) => random.nextInt(256));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    final hex = bytes
        .map((byte) => byte.toRadixString(16).padLeft(2, '0'))
        .join();
    return '${hex.substring(0, 8)}-${hex.substring(8, 12)}-${hex.substring(12, 16)}-${hex.substring(16, 20)}-${hex.substring(20)}';
  }

  bool _isNetworkFailure(DioException error) =>
      error.response == null &&
      {
        DioExceptionType.connectionTimeout,
        DioExceptionType.sendTimeout,
        DioExceptionType.receiveTimeout,
        DioExceptionType.connectionError,
      }.contains(error.type);
}

final chatRepositoryProvider = Provider.family<ChatRepository, int>((
  ref,
  userId,
) {
  return DioChatRepository(ref.watch(authenticatedDioProvider).dio, userId);
});
