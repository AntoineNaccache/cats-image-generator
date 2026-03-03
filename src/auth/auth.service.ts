
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { jwtpayload } from './interfaces/jwt-payload.interface';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt-ts';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  async signIn(username: string, pass: string): Promise<jwtpayload> {
    const user = await this.usersService.findOne(username);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Check if account is locked
    const isLocked = await this.usersService.isAccountLocked(user);
    if (isLocked) {
      throw new UnauthorizedException('Account is locked due to too many failed login attempts. Try again in 15 minutes.');
    }

    const isPasswordValid = await bcrypt.compare(pass, user.password);
    if (!isPasswordValid) {
      // Increment failed attempts on wrong password
      await this.usersService.incrementFailedLoginAttempts(user.id);
      throw new UnauthorizedException('Invalid credentials');
    }

    // Reset failed attempts on successful login
    await this.usersService.resetFailedLoginAttempts(user.id);

    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET is not defined');
    }

    const payload = { sub: user.id, username: user.username, role: user.role };
    return {
      JsonWebToken: await this.jwtService.signAsync(payload),
    };
  }

  async signUp(
    username: string,
    email: string,
    password: string,
    firstName?: string,
    lastName?: string,
  ): Promise<jwtpayload> {
    const newUser = await this.usersService.createUser(
      username,
      email,
      password,
      firstName,
      lastName,
    );

    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET is not defined');
    }

    const payload = { sub: newUser.id, username: newUser.username, role: newUser.role };
    return {
      JsonWebToken: await this.jwtService.signAsync(payload),
    };
  }
}
