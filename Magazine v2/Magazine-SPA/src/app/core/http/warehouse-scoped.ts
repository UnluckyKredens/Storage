import { HttpContext, HttpContextToken } from '@angular/common/http';

export const WAREHOUSE_SCOPED = new HttpContextToken<boolean>(() => false);

export function warehouseScoped(): { context: HttpContext } {
  return { context: new HttpContext().set(WAREHOUSE_SCOPED, true) };
}
