import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcrypt-ts';
import { User } from './interfaces/users.interface';
import { UserRole } from '../roles/user-role.enum';
import { SupabaseService } from '../supabase/supabase.service';

@Injectable()
export class UsersService {
  constructor(private supabaseService: SupabaseService) {}

  async findOne(username: string): Promise<User | undefined> {
    const { data, error } = await this.supabaseService
      .getClient()
      .from('users')
      .select('*')
      .eq('username', username)
      .single();

    if (error || !data) {
      return undefined;
    }

    return data as User;
  }

  async findByEmail(email: string): Promise<User | undefined> {
    const { data, error } = await this.supabaseService
      .getClient()
      .from('users')
      .select('*')
      .eq('email', email)
      .single();

    if (error || !data) {
      return undefined;
    }

    return data as User;
  }

  async findById(id: string): Promise<User | undefined> {
    const { data, error } = await this.supabaseService
      .getClient()
      .from('users')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !data) {
      return undefined;
    }

    return data as User;
  }

  async createUser(
    username: string,
    email: string,
    plainPassword: string,
    firstName?: string,
    lastName?: string,
  ): Promise<Omit<User, 'password'>> {
    const hash = await bcrypt.hash(plainPassword, 10);

    // Only insert the fields that exist in the table
    const { data, error } = await this.supabaseService
      .getClient()
      .from('users')
      .insert({
        username,
        email,
        password: hash,
        role: UserRole.USER, // Default role for new users
      })
      .select()
      .single();

    if (error) {
      if (error.message.includes('duplicate') || error.message.includes('unique')) {
        throw new ConflictException('Username or email already exists');
      }
      throw new ConflictException(`Failed to create user: ${error.message}`);
    }

    if (!data) {
      throw new ConflictException('Failed to create user');
    }

    // Return user without password
    const { password, ...userWithoutPassword } = data;
    return userWithoutPassword as Omit<User, 'password'>;
  }

  async updateUser(id: string, updateData: Partial<User>): Promise<User> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (updateData.password) {
      updateData.password = await bcrypt.hash(updateData.password, 10);
    }

    const { data, error } = await this.supabaseService
      .getClient()
      .from('users')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error || !data) {
      throw new NotFoundException('User not found');
    }

    return data as User;
  }

  async deleteUser(id: string): Promise<void> {
    const { error } = await this.supabaseService
      .getClient()
      .from('users')
      .delete()
      .eq('id', id);

    if (error) {
      throw new NotFoundException('User not found');
    }
  }

  async updateUserRole(userId: string, newRole: UserRole): Promise<User> {
    const user = await this.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const { data, error } = await this.supabaseService
      .getClient()
      .from('users')
      .update({ role: newRole })
      .eq('id', userId)
      .select()
      .single();

    if (error || !data) {
      throw new NotFoundException('Failed to update user role');
    }

    return data as User;
  }

  async getAllUsers(): Promise<Omit<User, 'password'>[]> {
    const { data, error } = await this.supabaseService
      .getClient()
      .from('users')
      .select('*');

    if (error) {
      throw new Error(`Failed to fetch users: ${error.message}`);
    }

    if (!data) {
      return [];
    }

    // Remove password from all users
    return data.map((user: any) => {
      const { password, ...userWithoutPassword } = user;
      return userWithoutPassword;
    });
  }

  async isAccountLocked(user: User): Promise<boolean> {
    if (!user.locked_until) return false;

    const lockUntilTime = new Date(user.locked_until).getTime();
    const nowTime = new Date().getTime();

    // If lockout period has expired, unlock the account
    if (nowTime > lockUntilTime) {
      await this.updateUser(user.id, {
        failed_login_attempts: 0,
        locked_until: null,
      });
      return false;
    }

    return true;
  }

  async incrementFailedLoginAttempts(userId: string): Promise<void> {
    const user = await this.findById(userId);
    if (!user) throw new NotFoundException('User not found');

    const newFailedAttempts = (user.failed_login_attempts || 0) + 1;
    const MAX_ATTEMPTS = 5;
    const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes

    let updateData: Partial<User> = {
      failed_login_attempts: newFailedAttempts,
    };

    // Lock account after max attempts
    if (newFailedAttempts >= MAX_ATTEMPTS) {
      const lockUntil = new Date(Date.now() + LOCKOUT_DURATION_MS);
      updateData.locked_until = lockUntil;
    }

    await this.updateUser(userId, updateData);
  }

  async resetFailedLoginAttempts(userId: string): Promise<void> {
    await this.updateUser(userId, {
      failed_login_attempts: 0,
      locked_until: null,
    });
  }
}

