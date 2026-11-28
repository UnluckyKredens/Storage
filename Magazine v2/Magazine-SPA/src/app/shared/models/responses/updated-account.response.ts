import { AccountUser } from '../entities/account-user.model';

export interface UpdatedAccount {
  token: string;
  user: AccountUser;
}
