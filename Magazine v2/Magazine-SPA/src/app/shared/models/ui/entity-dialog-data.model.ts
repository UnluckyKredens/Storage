export interface EntityDialogData<T> {
  mode: 'details' | 'form' | 'delete';
  row: T | null;
}
