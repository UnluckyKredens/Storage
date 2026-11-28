export interface ViewState {
  status: 'idle' | 'loading' | 'saving' | 'error' | 'success';
  message: string;
}
