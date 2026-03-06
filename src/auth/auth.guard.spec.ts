import { UnauthorizedException } from '@nestjs/common';
import { ExecutionContext } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from './auth.guard';

function createContext(headers: Record<string, string>, isPublic = false): ExecutionContext {
  const reflector = { getAllAndOverride: jest.fn().mockReturnValue(isPublic) } as any;
  const ctx = {
    getHandler: jest.fn(),
    getClass: jest.fn(),
    switchToHttp: () => ({ getRequest: () => ({ headers }) }),
    _reflector: reflector,
  } as any;
  return ctx;
}

describe('AuthGuard', () => {
  let guard: AuthGuard;
  let jwtService: jest.Mocked<JwtService>;
  let reflector: jest.Mocked<Reflector>;

  beforeEach(() => {
    jwtService = { verifyAsync: jest.fn() } as any;
    reflector = { getAllAndOverride: jest.fn() } as any;
    guard = new AuthGuard(jwtService, reflector);
  });

  it('should allow @Public() routes without any token', async () => {
    reflector.getAllAndOverride.mockReturnValue(true);
    const ctx: ExecutionContext = {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({ getRequest: () => ({ headers: {} }) }),
    } as any;
    expect(await guard.canActivate(ctx)).toBe(true);
    expect(jwtService.verifyAsync).not.toHaveBeenCalled();
  });

  it('should throw 401 when no Authorization header is present', async () => {
    reflector.getAllAndOverride.mockReturnValue(false);
    const ctx: ExecutionContext = {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({ getRequest: () => ({ headers: {} }) }),
    } as any;
    await expect(guard.canActivate(ctx)).rejects.toThrow(UnauthorizedException);
  });

  it('should throw 401 when Authorization scheme is not Bearer', async () => {
    reflector.getAllAndOverride.mockReturnValue(false);
    const ctx: ExecutionContext = {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({
        getRequest: () => ({ headers: { authorization: 'Basic sometoken' } }),
      }),
    } as any;
    await expect(guard.canActivate(ctx)).rejects.toThrow(UnauthorizedException);
  });

  it('should throw 401 when JWT verification fails', async () => {
    reflector.getAllAndOverride.mockReturnValue(false);
    jwtService.verifyAsync.mockRejectedValue(new Error('invalid signature'));
    const ctx: ExecutionContext = {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({
        getRequest: () => ({ headers: { authorization: 'Bearer bad-token' } }),
      }),
    } as any;
    await expect(guard.canActivate(ctx)).rejects.toThrow(UnauthorizedException);
  });

  it('should allow access and attach the JWT payload to request.user', async () => {
    reflector.getAllAndOverride.mockReturnValue(false);
    const payload = { sub: 'user-id', username: 'alice', role: 'user' };
    jwtService.verifyAsync.mockResolvedValue(payload);
    const req: any = { headers: { authorization: 'Bearer valid-token' } };
    const ctx: ExecutionContext = {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({ getRequest: () => req }),
    } as any;
    expect(await guard.canActivate(ctx)).toBe(true);
    expect(req.user).toEqual(payload);
  });
});
