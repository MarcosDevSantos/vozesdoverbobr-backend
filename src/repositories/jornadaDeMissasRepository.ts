import { Injectable } from '@nestjs/common';

import { JornadaDeMissasRepositoryInterface } from '../interfaces/JornadaDeMIssasRepository';
import { PrismaService } from '../services/prismaService';

@Injectable()
export class JornadaDeMissasRepository implements JornadaDeMissasRepositoryInterface {
  constructor(private readonly prismaService: PrismaService) {}

  public async impawn(userEmail: string, date: Date[]) {
    try {
      const jornadaId = await this.prismaService.jornadaDeMissas.findFirst({
        where: {
          userEmail: userEmail,
        },
      });

      if (!jornadaId?.id) {
        return { success: false };
      }

      await this.prismaService.missaDate.createMany({
        data: date.map((date) => ({
          date,
          jornadaId: jornadaId.id,
        })) as any,
        skipDuplicates: true,
      });

      return {
        success: true,
      };
    } catch (e: any) {
      console.error(e);
      throw new Error(e);
    }
  }

  public async clearDays(email: string) {
    try {
      const result = await this.prismaService.jornadaDeMissas.findFirst({
        where: {
          userEmail: email,
        },
      });

      if (!result?.id) {
        return {
          success: false,
        };
      }

      await this.prismaService.missaDate.deleteMany({
        where: {
          jornadaId: result?.id,
        },
      });

      return {
        success: true,
      };
    } catch (e: any) {
      throw new Error(e);
    }
  }

  public async quantityPersonsByDay(dates: Date[]) {
    try {
      const result = await Promise.all(
        dates.map(async (date) => {
          const quantity = await this.prismaService.missaDate.count({
            where: {
              date,
            },
          });

          return {
            date,
            quantity,
          };
        }),
      );

      return result;
    } catch (e: any) {
      throw new Error(e);
    }
  }

  public async findDays(email: string) {
    try {
      const result = await this.prismaService.jornadaDeMissas.findFirst({
        where: {
          userEmail: email,
        },
      });

      if (!result?.id) {
        return [];
      }

      const daysResult = await this.prismaService.missaDate.findMany({
        where: {
          jornadaId: result?.id,
        },
      });

      return daysResult.map((day) => {
        return day.date;
      });
    } catch (e: any) {
      throw new Error(e);
    }
  }
}
