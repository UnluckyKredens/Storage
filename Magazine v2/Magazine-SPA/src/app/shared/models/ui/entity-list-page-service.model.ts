import { Observable } from 'rxjs';

export interface EntityListPageService<T> {
  getAll(): Observable<T[]>;
  getById(id: string): Observable<T>;
  delete(id: string): Observable<void>;
}
