import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { createHash, randomInt, timingSafeEqual } from 'node:crypto';
import { PrismaService } from './prismaService';

export type CodeType = 'EMAIL_VERIFICATION' | 'PASSWORD_RESET';

const CODE_TTL_MS = 15 * 60 * 1000; // 15 minutos
const RESEND_COOLDOWN_MS = 60 * 1000; // 1 minuto entre envios
const MAX_ATTEMPTS = 5;

const hash = (code: string) =>
  createHash('sha256')
    .update(`${code}:${process.env.JWT_SECRET ?? ''}`)
    .digest('hex');

/**
 * Códigos de 6 dígitos de uso único. Guardamos só o hash, com validade de
 * 15 minutos e no máximo 5 tentativas.
 */
@Injectable()
export class CodesService {
  constructor(private readonly prisma: PrismaService) {}

  /** Cria um novo código (invalida os anteriores do mesmo tipo). */
  async issue(userId: number, type: CodeType): Promise<string> {
    const last = await this.prisma.verificationCode.findFirst({
      where: { userId, type },
      orderBy: { createdAt: 'desc' },
    });
    if (last && Date.now() - last.createdAt.getTime() < RESEND_COOLDOWN_MS) {
      throw new HttpException(
        'Aguarde um minuto antes de pedir um novo código.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    await this.prisma.$transaction([
      this.prisma.verificationCode.deleteMany({ where: { userId, type } }),
      this.prisma.verificationCode.create({
        data: {
          userId,
          type,
          codeHash: hash(code),
          expiresAt: new Date(Date.now() + CODE_TTL_MS),
        },
      }),
    ]);
    return code;
  }

  /** Confere o código; em caso de sucesso ele é consumido. */
  async consume(userId: number, type: CodeType, code: string): Promise<void> {
    const record = await this.prisma.verificationCode.findFirst({
      where: { userId, type },
      orderBy: { createdAt: 'desc' },
    });

    const invalid = () =>
      new BadRequestException('Código inválido ou expirado. Peça um novo código.');

    if (!record || record.expiresAt.getTime() < Date.now()) throw invalid();
    if (record.attempts >= MAX_ATTEMPTS) {
      throw new BadRequestException(
        'Muitas tentativas. Peça um novo código.',
      );
    }

    const expected = Buffer.from(record.codeHash, 'hex');
    const received = Buffer.from(hash(code), 'hex');
    const ok =
      expected.length === received.length && timingSafeEqual(expected, received);

    if (!ok) {
      await this.prisma.verificationCode.update({
        where: { id: record.id },
        data: { attempts: { increment: 1 } },
      });
      throw invalid();
    }

    await this.prisma.verificationCode.deleteMany({ where: { userId, type } });
  }
}
