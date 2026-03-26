import { UnauthorizedException } from '@nestjs/common';
import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from './auth.guard';

jest.mock('jose', () => ({
  jwtVerify: jest.fn(),
  createRemoteJWKSet: jest.fn().mockReturnValue('mock-jwks'),
}));

describe('AuthGuard', () => {
  let guard: AuthGuard;
  let reflector: jest.Mocked<Reflector>;
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const jose = jest.requireMock('jose') as { jwtVerify: jest.Mock; createRemoteJWKSet: jest.Mock };

  beforeEach(() => {
    reflector = { getAllAndOverride: jest.fn() } as any;
    guard = new AuthGuard(reflector);
    jose.jwtVerify.mockReset();
  });

  it('should allow @Public() routes without any token', async () => {
    reflector.getAllAndOverride.mockReturnValue(true);
    const ctx: ExecutionContext = {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({ getRequest: () => ({ headers: {} }) }),
    } as any;
    expect(await guard.canActivate(ctx)).toBe(true);
    expect(jose.jwtVerify).not.toHaveBeenCalled();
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
    jose.jwtVerify.mockRejectedValue(new Error('invalid signature'));
    const ctx: ExecutionContext = {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({
        getRequest: () => ({ headers: { authorization: 'Bearer bad-token' } }),
      }),
    } as any;
    await expect(guard.canActivate(ctx)).rejects.toThrow(UnauthorizedException);
  });

  it('should allow access and attach decoded user to request.user', async () => {
    reflector.getAllAndOverride.mockReturnValue(false);
    const josePayload = {
      sub: 'user-id',
      email: 'alice@example.com',
      app_metadata: { role: 'user' },
    };
    jose.jwtVerify.mockResolvedValue({ payload: josePayload });
    const req: any = { headers: { authorization: 'Bearer valid-token' } };
    const ctx: ExecutionContext = {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({ getRequest: () => req }),
    } as any;
    expect(await guard.canActivate(ctx)).toBe(true);
    expect(req.user).toEqual({ sub: 'user-id', email: 'alice@example.com', role: 'user' });
  });
});
