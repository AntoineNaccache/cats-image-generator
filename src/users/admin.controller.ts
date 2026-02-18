import { Controller, Get, Patch, Param, Body, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthGuard } from '../auth/auth.guard';
import { AdminGuard } from '../roles/admin.guard';
import { UsersService } from './users.service';
import { UserRole } from '../roles/user-role.enum';
import { User } from './interfaces/users.interface';

@Controller('admin')
@UseGuards(AuthGuard, AdminGuard)
@Throttle({ short: { limit: 30, ttl: 60000 } })
export class AdminController {
  constructor(private usersService: UsersService) {}

  @Get('users')
  async getAllUsers(): Promise<Omit<User, 'password'>[]> {
    return this.usersService.getAllUsers();
  }

  @Patch('users/:id/role')
  async updateUserRole(
    @Param('id') userId: string,
    @Body() body: { role: UserRole },
  ): Promise<Omit<User, 'password'>> {
    const updatedUser = await this.usersService.updateUserRole(userId, body.role);
    const { password, ...userWithoutPassword } = updatedUser;
    return userWithoutPassword as Omit<User, 'password'>;
  }
}
