
// This file is kept for reference of the User database schema
// For database operations, the User interface (users.interface.ts) is used with Supabase JS client

export class User {
  id: string;
  username: string;
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  isActive: boolean;
  role: string;
  createdAt: Date;
  updatedAt: Date;
}
