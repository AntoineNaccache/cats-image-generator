
import { UserRole } from '../../roles/user-role.enum';

export interface User {
  id: string;
  username: string;
  email: string;
  password: string;
  first_name?: string;
  last_name?: string;
  is_active: boolean;
  role: UserRole;
  failed_login_attempts: number;
  locked_until: Date | null | undefined;
  created_at: Date;
  updated_at: Date;
}

