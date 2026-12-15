import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../data/auth_repository.dart';

class AuthViewState {
  const AuthViewState({
    this.user,
    this.isLoading = false,
    this.isRestoring = false,
    this.errorMessage,
  });

  final AuthUser? user;
  final bool isLoading;
  final bool isRestoring;
  final String? errorMessage;

  AuthViewState copyWith({
    AuthUser? user,
    bool? isLoading,
    bool? isRestoring,
    String? errorMessage,
    bool clearUser = false,
    bool clearError = false,
  }) {
    return AuthViewState(
      user: clearUser ? null : user ?? this.user,
      isLoading: isLoading ?? this.isLoading,
      isRestoring: isRestoring ?? this.isRestoring,
      errorMessage: clearError ? null : errorMessage ?? this.errorMessage,
    );
  }
}

class AuthController extends Notifier<AuthViewState> {
  @override
  AuthViewState build() => const AuthViewState();

  Future<void> restoreSession() async {
    state = state.copyWith(isRestoring: true, clearError: true);
    try {
      final user = await ref.read(authRepositoryProvider).restoreSession();
      state = AuthViewState(user: user);
    } catch (_) {
      state = const AuthViewState();
    }
  }

  Future<void> login({
    required String organizationCode,
    required String login,
    required String password,
  }) async {
    if (state.isLoading) return;
    state = state.copyWith(isLoading: true, clearError: true);
    try {
      final user = await ref
          .read(authRepositoryProvider)
          .login(
            organizationCode: organizationCode,
            login: login,
            password: password,
          );
      state = AuthViewState(user: user);
    } on AuthFailure catch (error) {
      state = AuthViewState(errorMessage: error.message);
    } on StateError catch (error) {
      state = AuthViewState(errorMessage: error.message);
    } catch (_) {
      state = const AuthViewState(
        errorMessage: 'خطای غیرمنتظره رخ داد. دوباره تلاش کنید.',
      );
    }
  }

  Future<void> logout() async {
    await ref.read(authRepositoryProvider).logout();
    state = const AuthViewState();
  }
}

final authControllerProvider = NotifierProvider<AuthController, AuthViewState>(
  AuthController.new,
);
