import { ForbiddenException } from '@nestjs/common';
import { ExecutionContext } from '@nestjs/common';
import { AdminGuard } from './admin.guard';
import { UserRole } from './user-role.enum';

function createContext(user?: any): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as any;
}

describe('AdminGuard', () => {
  let guard: AdminGuard;

  beforeEach(() => {
    guard = new AdminGuard();
  });

  it('should throw 403 when no user is on the request', () => {
    expect(() => guard.canActivate(createContext(undefined))).toThrow(ForbiddenException);
  });

  it('should throw 403 when user has USER role', () => {
    expect(() => guard.canActivate(createContext({ role: UserRole.USER }))).toThrow(
      ForbiddenException,
    );
  });

  it('should allow access when user has ADMIN role', () => {
    expect(guard.canActivate(createContext({ role: UserRole.ADMIN }))).toBe(true);
  });
});
