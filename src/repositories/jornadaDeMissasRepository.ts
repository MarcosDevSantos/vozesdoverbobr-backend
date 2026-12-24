import { Injectable } from '@nestjs/common';

import { JornadaDeMissasRepositoryInterface } from '../interfaces/JornadaDeMIssasRepository';
import { PrismaService } from '../services/prismaService';
import { formatDay } from '../utils/dates';

@Injectable()
export class JornadaDeMissasRepository implements JornadaDeMissasRepositoryInterface {
  constructor(private readonly prismaService: PrismaService) {}

  /** Jornada do usuário (cria se ainda não existir — contas antigas). */
  private async getOrCreateJornada(userEmail: string) {
    const existing = await this.prismaService.jornadaDeMissas.findFirst({
      where: { userEmail },
      select: { id: true },
    });
    if (existing) return existing;

    const user = await this.prismaService.user.findUnique({
      where: { email: userEmail },
      select: { nome: true },
    });
    return this.prismaService.jornadaDeMissas.create({
      data: { userEmail, name: user?.nome ?? userEmail },
      select: { id: true },
    });
  }

  /** Troca, de forma atômica, todos os dias do usuário pelos informados. */
  public async setDays(userEmail: string, dates: Date[]) {
    const jornada = await this.getOrCreateJornada(userEmail);

    await this.prismaService.$transaction([
      this.prismaService.missaDate.deleteMany({
        where: { jornadaId: jornada.id },
      }),
      this.prismaService.missaDate.createMany({
        data: dates.map((date) => ({ date, jornadaId: jornada.id })),
        skipDuplicates: true,
      }),
    ]);

    return dates.map(formatDay).sort();
  }

  public async clearDays(userEmail: string) {
    const jornada = await this.prismaService.jornadaDeMissas.findFirst({
      where: { userEmail },
      select: { id: true },
    });
    if (!jornada) return { success: false };

    await this.prismaService.missaDate.deleteMany({
      where: { jornadaId: jornada.id },
    });
    return { success: true };
  }

  /** Quantas pessoas se comprometeram em cada dia (uma única consulta). */
  public async quantityPersonsByDay(
    dates: Date[],
  ): Promise<{ date: string; quantity: number }[]> {
    if (dates.length === 0) return [];

    const groups = await this.prismaService.missaDate.groupBy({
      by: ['date'],
      where: { date: { in: dates } },
      _count: { _all: true },
    });

    const counts = new Map(
      groups.map((g: any) => [formatDay(g.date), g._count._all] as const),
    );

    const result = dates.map((date) => {
      const day = formatDay(date);
      return { date: day, quantity: counts.get(day) ?? 0 };
    });
    return result as { date: string; quantity: number }[];
  }

  public async findDays(userEmail: string) {
    const days = await this.prismaService.missaDate.findMany({
      where: { jornada: { userEmail } },
      select: { date: true },
      orderBy: { date: 'asc' },
    });
    return days.map((d: any) => formatDay(d.date));
  }

  /** Total de compromissos a partir de uma data (painel admin). */
  public async countFrom(date: Date) {
    return this.prismaService.missaDate.count({
      where: { date: { gte: date } },
    });
  }
}
