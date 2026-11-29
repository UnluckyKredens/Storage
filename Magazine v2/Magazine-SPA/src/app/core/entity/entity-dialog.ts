import { EntityDialogData } from '../../shared/models/ui/entity-dialog-data.model';
import { EntityDialogTitles } from '../../shared/models/ui/entity-dialog-titles.model';

export function dialogTitle<T>(data: EntityDialogData<T>, titles: EntityDialogTitles): string {
  if (data.mode === 'details') return titles.details;
  if (data.mode === 'delete') return titles.delete;
  return data.row ? titles.edit : titles.add;
}

export function displayValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Tak' : 'Nie';
  if (Array.isArray(value)) return value.join(', ') || '—';
  return String(value);
}
