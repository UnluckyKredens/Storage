import { inject } from '@angular/core';
import { NotificationService } from '../services/notification.service';

/** Base for dialogs that show an inline `error`: every non-empty message is also shown in a snackbar. */
export abstract class NotifyingError {
  private readonly errorNotification = inject(NotificationService);
  private errorMessage = '';

  get error(): string {
    return this.errorMessage;
  }

  set error(message: string) {
    this.errorMessage = message;
    if (message) this.errorNotification.error(message);
  }
}
