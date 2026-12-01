import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { UserRole } from '../../user/entities/user-role.enum';

/** Bentuk `request.user` hasil JwtAuthGuard (sama dengan yang dibaca RolesGuard). */
export interface AuthUser {
  id: number;
  username: string;
  role: UserRole;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser =>
    ctx.switchToHttp().getRequest<{ user: AuthUser }>().user,
);
