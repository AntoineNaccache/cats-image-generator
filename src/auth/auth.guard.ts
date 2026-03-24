
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../common/decorators/public.decorators';

let jwks: any;

async function getJWKS() {
  if (!jwks) {
    const { createRemoteJWKSet } = await import('jose');
    jwks = createRemoteJWKSet(
      new URL('https://wuvheuhypnxubtptnrcs.supabase.co/auth/v1/.well-known/jwks.json'),
    );
  }
  return jwks;
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const token = this.extractTokenFromHeader(request);
    if (!token) {
      throw new UnauthorizedException();
    }
    try {
      const { jwtVerify } = await import('jose');
      const JWKS = await getJWKS();
      const { payload } = await jwtVerify(token, JWKS);
      request['user'] = {
        sub: payload.sub,
        email: payload['email'],
        role: (payload['app_metadata'] as any)?.role ?? 'user',
      };
    } catch {
      throw new UnauthorizedException();
    }
    return true;
  }

  private extractTokenFromHeader(request: Request): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}
