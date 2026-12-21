import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { PrismaService } from '../services/prismaService';
import type { AuthenticatedRequest } from './authGuard';

/**
 * Libera apenas administradores. Use sempre depois do AuthGuard:
 *   @UseGuards(AuthGuard, AdminGuard)
 * O papel é conferido no banco (e não só no token), então rebaixar um
 * administrador tem efeito imediato.
 */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const userId = request.user?.sub;
    if (!userId) throw new ForbiddenException('Acesso restrito.');

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });

    if (user?.role !== 'ADMIN') {
      throw new ForbiddenException('Acesso restrito a administradores.');
    }
    return true;
  }
}
