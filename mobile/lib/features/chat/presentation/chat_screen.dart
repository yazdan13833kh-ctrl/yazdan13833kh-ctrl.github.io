import 'dart:async';
import 'dart:io';
import 'dart:math';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:just_audio/just_audio.dart';
import 'package:material_ui/material_ui.dart';
import 'package:path_provider/path_provider.dart';
import 'package:record/record.dart';

import '../../../core/network/retry_policy.dart';
import '../../../core/theme/tactical_theme.dart';
import '../../auth/data/auth_repository.dart';
import '../data/chat_repository.dart';

class ChatScreen extends ConsumerStatefulWidget {
  const ChatScreen({required this.currentUser, super.key});
  final AuthUser currentUser;

  @override
  ConsumerState<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends ConsumerState<ChatScreen> {
  bool _loading = true;
  String? _error;
  List<ChatConversation> _conversations = const [];

  ChatRepository get _repository =>
      ref.read(chatRepositoryProvider(widget.currentUser.id));

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final rows = await _repository.conversations();
      if (!mounted) return;
      setState(() {
        _conversations = rows;
        _loading = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _error = 'گفت‌وگوها دریافت نشدند. اتصال یا نشانی سرور را بررسی کنید.';
      });
    }
  }

  Future<void> _newDirect() async {
    try {
      final contacts = await _repository.contacts();
      if (!mounted) return;
      if (contacts.isEmpty) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('مخاطب هم‌تیمی فعالی پیدا نشد.')),
        );
        return;
      }
      final selected = await showModalBottomSheet<ChatContact>(
        context: context,
        showDragHandle: true,
        builder: (context) => SafeArea(
          child: ListView(
            shrinkWrap: true,
            children: [
              const ListTile(
                title: Text('گفت‌وگوی تازه'),
                subtitle: Text('فقط مخاطبان مجاز سازمان نمایش داده می‌شوند.'),
              ),
              for (final contact in contacts)
                ListTile(
                  leading: const CircleAvatar(
                    child: Icon(Icons.person_outline),
                  ),
                  title: Text(contact.displayName),
                  subtitle: Text(_roleLabel(contact.role)),
                  onTap: () => Navigator.pop(context, contact),
                ),
            ],
          ),
        ),
      );
      if (selected == null || !mounted) return;
      final conversation = await _repository.createDirect(selected.id);
      if (!mounted) return;
      await _openConversation(conversation);
      await _load();
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('ساخت گفت‌وگو انجام نشد؛ دوباره تلاش کنید.'),
        ),
      );
    }
  }

  Future<void> _newGroup() async {
    try {
      final contacts = await _repository.contacts();
      if (!mounted) return;
      if (contacts.length < 2) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('برای ساخت گروه، دست‌کم دو مخاطب هم‌تیمی لازم است.'),
          ),
        );
        return;
      }
      final selectedIds = <int>{};
      final titleController = TextEditingController();
      final selection = await showModalBottomSheet<MapEntry<List<int>, String>>(
        context: context,
        isScrollControlled: true,
        showDragHandle: true,
        builder: (context) => StatefulBuilder(
          builder: (context, setSheetState) => SafeArea(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
              child: ConstrainedBox(
                constraints: BoxConstraints(
                  maxHeight: MediaQuery.sizeOf(context).height * 0.78,
                ),
                child: Column(
                  children: [
                    const ListTile(
                      title: Text('ساخت گروه'),
                      subtitle: Text('حداقل دو هم‌تیمی را انتخاب کنید.'),
                    ),
                    TextField(
                      controller: titleController,
                      textDirection: TextDirection.rtl,
                      decoration: const InputDecoration(labelText: 'نام گروه'),
                    ),
                    const SizedBox(height: 8),
                    Expanded(
                      child: ListView(
                        children: [
                          for (final contact in contacts)
                            CheckboxListTile(
                              value: selectedIds.contains(contact.id),
                              title: Text(contact.displayName),
                              onChanged: (checked) => setSheetState(() {
                                if (checked == true) {
                                  selectedIds.add(contact.id);
                                } else {
                                  selectedIds.remove(contact.id);
                                }
                              }),
                            ),
                        ],
                      ),
                    ),
                    FilledButton.icon(
                      onPressed: selectedIds.length < 2
                          ? null
                          : () => Navigator.pop(
                              context,
                              MapEntry(
                                selectedIds.toList(),
                                titleController.text.trim(),
                              ),
                            ),
                      icon: const Icon(Icons.group_add_outlined),
                      label: const Text('ایجاد گروه'),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      );
      titleController.dispose();
      if (selection == null || !mounted) return;
      final conversation = await _repository.createGroup(
        selection.key,
        selection.value,
      );
      if (!mounted) return;
      await _openConversation(conversation);
      await _load();
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('ساخت گروه انجام نشد؛ عضویت هم‌تیمی‌ها را بررسی کنید.'),
        ),
      );
    }
  }

  Future<void> _openConversation(ChatConversation conversation) async {
    await Navigator.of(context).push<void>(
      MaterialPageRoute<void>(
        builder: (_) => ChatThreadScreen(
          conversation: conversation,
          currentUser: widget.currentUser,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: const Text('گفت‌وگوها'),
      actions: [
        IconButton(
          tooltip: 'گروه تازه',
          onPressed: _newGroup,
          icon: const Icon(Icons.group_add_outlined),
        ),
        IconButton(
          tooltip: 'به‌روزرسانی',
          onPressed: _load,
          icon: const Icon(Icons.refresh_rounded),
        ),
      ],
    ),
    floatingActionButton: FloatingActionButton.extended(
      onPressed: _newDirect,
      icon: const Icon(Icons.add_comment_outlined),
      label: const Text('گفت‌وگوی تازه'),
    ),
    body: _loading
        ? const Center(child: CircularProgressIndicator())
        : _error != null
        ? _ChatError(message: _error!, onRetry: _load)
        : RefreshIndicator(
            onRefresh: _load,
            child: _conversations.isEmpty
                ? ListView(
                    children: const [
                      SizedBox(height: 100),
                      Icon(Icons.forum_outlined, size: 46),
                      SizedBox(height: 12),
                      Center(
                        child: Text(
                          'گفت‌وگویی نیست؛ از دکمهٔ پایین شروع کنید.',
                        ),
                      ),
                    ],
                  )
                : ListView.separated(
                    padding: const EdgeInsets.fromLTRB(16, 12, 16, 100),
                    itemCount: _conversations.length,
                    separatorBuilder: (_, _) => const SizedBox(height: 8),
                    itemBuilder: (context, index) {
                      final conversation = _conversations[index];
                      return Card(
                        child: ListTile(
                          leading: CircleAvatar(
                            backgroundColor: TacticalColors.raised,
                            child: Icon(
                              conversation.kind == 'channel'
                                  ? Icons.campaign_outlined
                                  : conversation.kind == 'group'
                                  ? Icons.groups_outlined
                                  : Icons.person_outline_rounded,
                              color: TacticalColors.orange,
                            ),
                          ),
                          title: Text(
                            conversation.labelFor(widget.currentUser.id),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                          subtitle: Text(
                            conversation.kind == 'channel'
                                ? 'کانال · ${conversation.memberUserIds.length} عضو'
                                : conversation.kind == 'group'
                                ? 'گروه · ${conversation.memberUserIds.length} عضو'
                                : 'گفت‌وگوی خصوصی',
                          ),
                          trailing: const Icon(Icons.chevron_left_rounded),
                          onTap: () => _openConversation(conversation),
                        ),
                      );
                    },
                  ),
          ),
  );
}

class ChatThreadScreen extends ConsumerStatefulWidget {
  const ChatThreadScreen({
    required this.conversation,
    required this.currentUser,
    super.key,
  });

  final ChatConversation conversation;
  final AuthUser currentUser;

  @override
  ConsumerState<ChatThreadScreen> createState() => _ChatThreadScreenState();
}

class _ChatThreadScreenState extends ConsumerState<ChatThreadScreen>
    with WidgetsBindingObserver {
  final _text = TextEditingController();
  final _recorder = AudioRecorder();
  final _player = AudioPlayer();
  final _scroll = ScrollController();
  StreamSubscription<PlayerState>? _playerStateSubscription;
  String? _downloadedPlaybackPath;
  Timer? _pollTimer;
  Timer? _recordTimer;
  int _refreshFailures = 0;
  bool _refreshing = false;
  bool _isForeground = true;
  DateTime? _recordStartedAt;
  bool _loading = true;
  bool _sending = false;
  bool _recording = false;
  bool _hasVoiceConsent = false;
  String? _error;
  String? _pendingVoicePath;
  int _recordSeconds = 0;
  List<ChatMessage> _messages = const [];
  final Set<int> _readMessageIds = {};

  ChatRepository get _repository =>
      ref.read(chatRepositoryProvider(widget.currentUser.id));

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _playerStateSubscription = _player.playerStateStream.listen((state) {
      if (state.processingState == ProcessingState.completed) {
        _deleteDownloadedPlayback();
      }
    });
    unawaited(_refresh());
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      _isForeground = true;
      unawaited(_refresh());
    } else if (state == AppLifecycleState.paused ||
        state == AppLifecycleState.inactive ||
        state == AppLifecycleState.detached) {
      _isForeground = false;
      _pollTimer?.cancel();
      _pollTimer = null;
    }
  }

  void _scheduleNextRefresh(Duration delay) {
    _pollTimer?.cancel();
    if (!_isForeground || !mounted) return;
    _pollTimer = Timer(delay, () => unawaited(_refresh()));
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _pollTimer?.cancel();
    _recordTimer?.cancel();
    _playerStateSubscription?.cancel();
    unawaited(_deleteDownloadedPlayback());
    _text.dispose();
    _scroll.dispose();
    _recorder.dispose();
    _player.dispose();
    super.dispose();
  }

  Future<void> _refresh() async {
    if (!mounted || !_isForeground || _refreshing) return;
    _pollTimer?.cancel();
    _refreshing = true;
    try {
      await _repository.syncOutbox(widget.conversation.key);
      final serverMessages = await _repository.messages(
        widget.conversation.key,
      );
      final queued = await _repository.queuedFor(widget.conversation.key);
      final serverIds = serverMessages
          .map((message) => message.clientMessageId)
          .toSet();
      final pending = queued
          .where((item) => !serverIds.contains(item.clientMessageId))
          .map((item) => item.asQueuedMessage(widget.currentUser.id));
      if (!mounted) return;
      setState(() {
        _messages = [...serverMessages, ...pending].toList()
          ..sort((a, b) => a.createdAt.compareTo(b.createdAt));
        _loading = false;
        _error = null;
      });
      for (final message in serverMessages) {
        if (message.senderUserId != widget.currentUser.id &&
            _readMessageIds.add(message.id)) {
          await _repository.markRead(message.id);
        }
      }
      _refreshFailures = 0;
      _scheduleNextRefresh(const Duration(seconds: 6));
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _error = 'اتصال برقرار نیست؛ پیام‌های صف‌شده روی گوشی می‌مانند.';
      });
      _refreshFailures++;
      final jitter = 0.8 + Random().nextDouble() * 0.4;
      _scheduleNextRefresh(
        exponentialRetryDelay(_refreshFailures, jitterFactor: jitter),
      );
    } finally {
      _refreshing = false;
    }
  }

  Future<void> _sendText() async {
    final body = _text.text.trim();
    if (body.isEmpty || _sending) return;
    setState(() => _sending = true);
    _text.clear();
    try {
      final message = await _repository.sendText(widget.conversation.key, body);
      if (!mounted) return;
      setState(() => _messages = [..._messages, message]);
      _refresh();
    } catch (_) {
      _text.text = body;
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('پیام فرستاده نشد؛ متن در کادر باقی ماند.'),
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  Future<void> _recordAction() async {
    if (_pendingVoicePath != null) return;
    if (_recording) {
      await _stopRecording();
      return;
    }
    if (!_hasVoiceConsent) {
      final agreed = await showDialog<bool>(
        context: context,
        builder: (context) => AlertDialog(
          title: const Text('پیش از ضبط پیام صوتی'),
          content: const Text(
            'ضبط فقط پس از فشردن دکمه آغاز می‌شود. پیش از ارسال می‌توانید گوش کنید یا حذف کنید. سیاست نگهداری فایل ارسالی ۳۰ روز است؛ حذف خودکار واقعی به فعال‌بودن زمان‌بند سرور نیاز دارد. ضبط در پس‌زمینه انجام نمی‌شود.',
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context, false),
              child: const Text('انصراف'),
            ),
            FilledButton(
              onPressed: () => Navigator.pop(context, true),
              child: const Text('متوجه شدم'),
            ),
          ],
        ),
      );
      if (agreed != true || !mounted) return;
      _hasVoiceConsent = true;
    }
    try {
      if (!await _recorder.hasPermission()) {
        throw StateError('اجازهٔ میکروفن داده نشده است.');
      }
      final directory = await getApplicationSupportDirectory();
      final path =
          '${directory.path}/voice-${DateTime.now().microsecondsSinceEpoch}.m4a';
      await _recorder.start(
        const RecordConfig(
          encoder: AudioEncoder.aacLc,
          bitRate: 64000,
          sampleRate: 22050,
        ),
        path: path,
      );
      _recordStartedAt = DateTime.now();
      if (mounted) {
        setState(() {
          _recording = true;
          _recordSeconds = 0;
        });
      }
      _recordTimer = Timer.periodic(const Duration(seconds: 1), (_) {
        final started = _recordStartedAt;
        if (started == null || !mounted) return;
        final seconds = DateTime.now().difference(started).inSeconds;
        setState(() => _recordSeconds = seconds);
        if (seconds >= 60) _stopRecording();
      });
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text('ضبط شروع نشد: $error')));
      }
    }
  }

  Future<void> _stopRecording() async {
    _recordTimer?.cancel();
    final started = _recordStartedAt;
    final path = await _recorder.stop();
    if (!mounted) return;
    setState(() {
      _recording = false;
      _recordStartedAt = null;
      if (path != null && File(path).existsSync()) _pendingVoicePath = path;
      if (started != null) {
        _recordSeconds = DateTime.now()
            .difference(started)
            .inSeconds
            .clamp(1, 60)
            .toInt();
      }
    });
  }

  Future<void> _previewVoice() async {
    final path = _pendingVoicePath;
    if (path == null || !File(path).existsSync()) return;
    await _player.setFilePath(path);
    await _player.play();
  }

  Future<void> _discardVoice() async {
    final path = _pendingVoicePath;
    if (path != null) {
      try {
        await File(path).delete();
      } on FileSystemException {
        // Nothing remains to discard.
      }
    }
    if (mounted) setState(() => _pendingVoicePath = null);
  }

  Future<void> _sendVoice() async {
    final path = _pendingVoicePath;
    if (path == null || _sending) return;
    setState(() => _sending = true);
    try {
      final message = await _repository.sendVoice(
        widget.conversation.key,
        path,
        _recordSeconds.clamp(1, 60).toInt(),
      );
      if (!mounted) return;
      setState(() {
        _pendingVoicePath = null;
        _messages = [..._messages, message];
      });
      _refresh();
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('ارسال نشد؛ فایل صوتی در گوشی نگه داشته شد.'),
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  Future<void> _playMessage(ChatMessage message) async {
    try {
      String path;
      if (message.localVoicePath != null) {
        path = message.localVoicePath!;
      } else {
        await _deleteDownloadedPlayback();
        path = await _repository.downloadVoice(message.id);
        _downloadedPlaybackPath = path;
      }
      await _player.setFilePath(path);
      await _player.play();
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('فایل صوتی در دسترس نیست یا منقضی شده است.'),
          ),
        );
      }
    }
  }

  Future<void> _deleteDownloadedPlayback() async {
    final path = _downloadedPlaybackPath;
    _downloadedPlaybackPath = null;
    if (path == null) return;
    try {
      await File(path).delete();
    } on FileSystemException {
      // Temporary playback file already removed by the operating system.
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: Text(widget.conversation.labelFor(widget.currentUser.id)),
      actions: [
        IconButton(
          tooltip: 'همگام‌سازی دوباره',
          onPressed: _refresh,
          icon: const Icon(Icons.sync_rounded),
        ),
      ],
    ),
    body: Column(
      children: [
        if (_error != null)
          MaterialBanner(
            content: Text(_error!),
            actions: [
              TextButton(onPressed: _refresh, child: const Text('تلاش دوباره')),
            ],
          ),
        Expanded(
          child: _loading
              ? const Center(child: CircularProgressIndicator())
              : _messages.isEmpty
              ? const Center(child: Text('هنوز پیامی در این گفت‌وگو نیست.'))
              : ListView.builder(
                  controller: _scroll,
                  padding: const EdgeInsets.all(14),
                  itemCount: _messages.length,
                  itemBuilder: (context, index) =>
                      _messageBubble(_messages[index]),
                ),
        ),
        if (_recording)
          Padding(
            padding: const EdgeInsetsDirectional.fromSTEB(16, 0, 16, 8),
            child: Text('در حال ضبط · $_recordSeconds از ۶۰ ثانیه'),
          ),
        if (_pendingVoicePath != null)
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 0, 12, 8),
            child: Card(
              child: Row(
                children: [
                  IconButton(
                    onPressed: _previewVoice,
                    icon: const Icon(Icons.play_arrow_rounded),
                  ),
                  Expanded(
                    child: Text('پیش‌نمایش پیام صوتی · $_recordSeconds ثانیه'),
                  ),
                  IconButton(
                    onPressed: _discardVoice,
                    icon: const Icon(Icons.delete_outline),
                  ),
                  IconButton(
                    onPressed: _sending ? null : _sendVoice,
                    icon: const Icon(Icons.send_rounded),
                  ),
                ],
              ),
            ),
          ),
        SafeArea(
          top: false,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(12, 6, 12, 10),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                IconButton.filled(
                  tooltip: _recording ? 'پایان ضبط' : 'ضبط پیام صوتی',
                  onPressed: _recordAction,
                  icon: Icon(
                    _recording ? Icons.stop_rounded : Icons.mic_none_rounded,
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: TextField(
                    controller: _text,
                    minLines: 1,
                    maxLines: 4,
                    textDirection: TextDirection.rtl,
                    decoration: const InputDecoration(
                      hintText: 'پیام بنویسید…',
                      isDense: true,
                    ),
                    onSubmitted: (_) => _sendText(),
                  ),
                ),
                const SizedBox(width: 6),
                IconButton.filled(
                  tooltip: 'ارسال پیام',
                  onPressed: _sending ? null : _sendText,
                  icon: _sending
                      ? const SizedBox(
                          width: 18,
                          height: 18,
                          child: CircularProgressIndicator(strokeWidth: 2),
                        )
                      : const Icon(Icons.send_rounded),
                ),
              ],
            ),
          ),
        ),
      ],
    ),
  );

  Widget _messageBubble(ChatMessage message) {
    final own = message.senderUserId == widget.currentUser.id;
    final alignment = own
        ? AlignmentDirectional.centerEnd
        : AlignmentDirectional.centerStart;
    final background = own ? TacticalColors.raised : TacticalColors.card;
    return Align(
      alignment: alignment,
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 340),
        child: Card(
          color: background,
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (!own)
                  Text(
                    message.senderDisplayName,
                    style: const TextStyle(
                      color: TacticalColors.orange,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                if (message.kind == 'text') Text(message.body ?? ''),
                if (message.kind == 'voice')
                  Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      IconButton(
                        onPressed:
                            message.voiceAvailable ||
                                message.localVoicePath != null
                            ? () => _playMessage(message)
                            : null,
                        icon: Icon(
                          message.voiceAvailable ||
                                  message.localVoicePath != null
                              ? Icons.play_circle_outline_rounded
                              : Icons.volume_off_outlined,
                        ),
                      ),
                      Text(
                        message.voiceAvailable || message.localVoicePath != null
                            ? 'پیام صوتی · ${message.voiceDurationSeconds ?? 0} ثانیه'
                            : 'پیام صوتی منقضی‌شده',
                      ),
                    ],
                  ),
                const SizedBox(height: 4),
                Text(
                  _messageMeta(message, own),
                  style: const TextStyle(
                    fontSize: 11,
                    color: TacticalColors.secondaryText,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  String _messageMeta(ChatMessage message, bool own) {
    if (message.deliveryState == 'queued') return 'در صف ارسال';
    final time = _timeLabel(message.createdAt);
    if (!own) return time;
    final state = message.readCount > 0
        ? 'خوانده شد'
        : message.deliveredCount > 0
        ? 'تحویل شد'
        : 'ارسال شد';
    return time.isEmpty ? state : '$state · $time';
  }

  String _timeLabel(String value) {
    final parsed = DateTime.tryParse(value)?.toLocal();
    if (parsed == null) return '';
    return '${parsed.hour.toString().padLeft(2, '0')}:${parsed.minute.toString().padLeft(2, '0')}';
  }
}

class _ChatError extends StatelessWidget {
  const _ChatError({required this.message, required this.onRetry});
  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) => ListView(
    children: [
      const SizedBox(height: 90),
      const Icon(Icons.cloud_off_outlined, size: 42),
      const SizedBox(height: 16),
      Center(child: Text(message, textAlign: TextAlign.center)),
      const SizedBox(height: 18),
      Padding(
        padding: const EdgeInsets.symmetric(horizontal: 48),
        child: OutlinedButton(
          onPressed: onRetry,
          child: const Text('تلاش دوباره'),
        ),
      ),
    ],
  );
}

String _roleLabel(String role) => switch (role) {
  'owner' => 'مالک سازمان',
  'admin' => 'مدیر سازمان',
  'team_lead' => 'سرپرست تیم',
  'viewer' => 'ناظر',
  _ => 'اپراتور',
};
