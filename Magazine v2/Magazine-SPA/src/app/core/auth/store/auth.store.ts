import { signalStore, withState, withMethods, patchState } from '@ngrx/signals';
import { AuthService } from '../services/auth.service';
import { inject } from '@angular/core';
import { NotificationService } from '../../../shared/services/notification.service';

export const authStore = signalStore(
  { providedIn: 'root' },
  withState({ isLoading: false }),

  withMethods(
    (state, authService = inject(AuthService), notification = inject(NotificationService)) => ({
      authUser: (login: string, password: string, success: () => void) => {
        if (state.isLoading()) return;
        patchState(state, { isLoading: true });
        authService.login(login, password).subscribe({
          next: (response) => {
            patchState(state, { isLoading: false });
            localStorage.setItem('token', response.token);
            success();
          },
          error: (error) => {
            const errorMessage =
              error.status === 0
                ? 'Brak połączenia z serwerem. Spróbuj ponownie później.'
                : (error.error?.message ?? 'Nie udało się zalogować.');
            patchState(state, { isLoading: false });
            notification.error(errorMessage);
          },
        });
      },
    }),
  ),
);
