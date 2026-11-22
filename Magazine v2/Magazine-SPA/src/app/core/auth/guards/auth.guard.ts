import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { NotificationService } from '../../../shared/services/notification.service';
import { AccountService } from '../services/account.service';
import { hasValidToken } from '../token';

export const authGuard: CanActivateFn = (_route, state) => {
  const router = inject(Router);
  const account = inject(AccountService);
  const notification = inject(NotificationService);
  const token = localStorage.getItem('token');

  if (hasValidToken(token)) {
    return true;
  }

  account.logout();
  if (token) notification.error('Sesja wygasła. Zaloguj się ponownie.');
  return router.createUrlTree(['/auth'], {
    queryParams: { returnUrl: state.url },
  });
};
