import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { NotificationService } from '../../../shared/services/notification.service';
import { AccountService } from '../services/account.service';

export const UnauthorizedInterceptor: HttpInterceptorFn = (request, next) => {
  const router = inject(Router);
  const account = inject(AccountService);
  const notification = inject(NotificationService);

  return next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && !request.url.endsWith('/Auth/login')) {
        const returnUrl = router.url.startsWith('/main') ? router.url : '/main/dashboard';
        account.logout();
        notification.error('Sesja wygasła. Zaloguj się ponownie.');
        void router.navigate(['/auth'], { queryParams: { returnUrl } });
      }
      return throwError(() => error);
    }),
  );
};
