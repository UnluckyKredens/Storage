import { ComponentType } from '@angular/cdk/portal';
import { MatDialog } from '@angular/material/dialog';
import { NotificationService } from '../../services/notification.service';
import { EntityListMessages } from './entity-list-messages.model';
import { EntityListService } from './entity-list-service.model';

export interface EntityListOptions<T> {
  service: EntityListService<T>;
  modal: ComponentType<unknown>;
  dialog: MatDialog;
  notification: NotificationService;
  messages: EntityListMessages;
}
