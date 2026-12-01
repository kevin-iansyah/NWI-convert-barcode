import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { UserRole } from '../../user/entities/user-role.enum';

interface RequestWithUser extends Request {
  user?: {
    id: number;
    username: string;
    role: UserRole;
  };
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // 1. Ambil list role yang diizinkan dari decorator @Roles()
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    // Jika tidak dipasang decorator @Roles, gerbang terbuka untuk semua user ter-autentikasi
    if (!requiredRoles) {
      return true;
    }

    // 2. Ambil data user dari request Express
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const user = request.user;

    if (!user || !user.role) {
      throw new ForbiddenException('Anda tidak memiliki akses untuk menu ini');
    }

    // 3. Cek kesesuaian tingkat jabatan
    const hasRole = requiredRoles.includes(user.role);
    if (!hasRole) {
      throw new ForbiddenException(
        'Tingkat jabatan Anda tidak diizinkan mengakses data ini',
      );
    }

    return true;
  }
}
