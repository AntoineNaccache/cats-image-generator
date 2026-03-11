import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';

// Hashed with cost=1 to keep tests fast
const PASSWORD = 'correct-password';
const HASHED_PASSWORD = bcrypt.hashSync(PASSWORD, 1);

const mockUser = {
  id: 'user-1',
  username: 'alice',
  password: HASHED_PASSWORD,
  role: 'user',
  failed_login_attempts: 0,
  locked_until: null,
};

describe('AuthService', () => {
  let service: AuthService;
  let usersService: jest.Mocked<UsersService>;
  let jwtService: jest.Mocked<JwtService>;

  beforeEach(async () => {
    process.env.JWT_SECRET = 'test-secret';

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: UsersService,
          useValue: {
            findOne: jest.fn(),
            isAccountLocked: jest.fn().mockResolvedValue(false),
            resetFailedLoginAttempts: jest.fn().mockResolvedValue(undefined),
            incrementFailedLoginAttempts: jest.fn().mockResolvedValue(undefined),
          },
        },
        {
          provide: JwtService,
          useValue: {
            signAsync: jest.fn().mockResolvedValue('mock-jwt-token'),
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    usersService = module.get(UsersService);
    jwtService = module.get(JwtService);
  });

  describe('signIn', () => {
    it('should throw 401 when the user does not exist', async () => {
      usersService.findOne.mockResolvedValue(undefined);
      await expect(service.signIn('unknown', 'pass')).rejects.toThrow(UnauthorizedException);
    });

    it('should throw 401 when the account is locked', async () => {
      usersService.findOne.mockResolvedValue(mockUser as any);
      usersService.isAccountLocked.mockResolvedValue(true);
      await expect(service.signIn('alice', PASSWORD)).rejects.toThrow(UnauthorizedException);
    });

    it('should throw 401 and increment failed attempts when password is wrong', async () => {
      usersService.findOne.mockResolvedValue(mockUser as any);
      await expect(service.signIn('alice', 'wrong-password')).rejects.toThrow(UnauthorizedException);
      expect(usersService.incrementFailedLoginAttempts).toHaveBeenCalledWith(mockUser.id);
    });

    it('should return a JWT and reset failed attempts on successful login', async () => {
      usersService.findOne.mockResolvedValue(mockUser as any);
      const result = await service.signIn('alice', PASSWORD);
      expect(result).toEqual({ JsonWebToken: 'mock-jwt-token' });
      expect(usersService.resetFailedLoginAttempts).toHaveBeenCalledWith(mockUser.id);
      expect(jwtService.signAsync).toHaveBeenCalledWith({
        sub: mockUser.id,
        username: mockUser.username,
        role: mockUser.role,
      });
    });
  });
});
