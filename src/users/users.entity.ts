
// This file is kept for reference of the User database schema
// For database operations, the User interface (users.interface.ts) is used with Supabase JS client

export class User {
  id: string;
  username: string;
  email: string;
  password: string;
  first_name?: string;
  last_name?: string;
  is_active: boolean;
  role: string;
  failed_login_attempts: number;
  locked_until: Date | null | undefined;
  created_at: Date;
  updated_at: Date;
}
