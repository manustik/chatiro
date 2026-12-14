import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';

@Injectable()
export class InternalApiGuard implements CanActivate {
  constructor(private config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const secret = request.headers['x-internal-secret'];
    const expected = this.config.get<string>('INTERNAL_API_SECRET');

    if (!expected) {
      // Fail closed in production. A missing secret must never leave the
      // internal chat API open to the network.
      if (process.env.NODE_ENV === 'production') {
        throw new UnauthorizedException(
          'INTERNAL_API_SECRET is required in production',
        );
      }
      return true; // Dev convenience only.
    }

    if (secret !== expected) {
      throw new UnauthorizedException('Invalid internal API secret');
    }

    return true;
  }
}
