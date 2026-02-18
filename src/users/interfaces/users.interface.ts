
import { UserRole } from '../../roles/user-role.enum';

export interface User {
  id: string;
  username: string;
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  isActive: boolean;
  role: UserRole;
  failedLoginAttempts: number;
  lockedUntil: Date | null | undefined;
  createdAt: Date;
  updatedAt: Date;
}

