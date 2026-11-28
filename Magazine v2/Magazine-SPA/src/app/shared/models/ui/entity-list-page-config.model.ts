import { ComponentType } from '@angular/cdk/portal';

export interface EntityListPageConfig {
  managePermission: string;
  modal: ComponentType<unknown>;
  added: string;
  updated: string;
  removed: string;
  loadError: string;
}
