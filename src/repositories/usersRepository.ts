import { Injectable } from '@nestjs/common';

import { PrismaService } from '../services/prismaService';
import {
  NewUser,
  UsersRepositoryInterface,
} from '../interfaces/UsersRepository';

@Injectable()
export class UsersRepository implements UsersRepositoryInterface {
  constructor(private readonly prismaService: PrismaService) {}

  /** Cria o usuário e a jornada dele na mesma transação. */
  public async createUser(user: NewUser) {
    return this.prismaService.user.create({
      data: {
        nome: user.nome,
        email: user.email,
        telefone: user.telefone,
        password: user.senha,
        role: user.role,
        emailVerified: user.emailVerified,
        jornadas: { create: { name: user.nome } },
      },
      select: { id: true, nome: true, email: true },
    });
  }

  /** Atualiza os dados de um cadastro ainda não confirmado. */
  public async updateUnverified(id: number, user: NewUser) {
    return this.prismaService.user.update({
      where: { id },
      data: {
        nome: user.nome,
        telefone: user.telefone,
        password: user.senha,
        role: user.role,
      },
      select: { id: true, nome: true, email: true },
    });
  }

  public async findOne(email: string) {
    return this.prismaService.user.findUnique({ where: { email } });
  }

  public async findById(id: number) {
    return this.prismaService.user.findUnique({ where: { id } });
  }

  public async markEmailVerified(id: number) {
    return this.prismaService.user.update({
      where: { id },
      data: { emailVerified: true },
    });
  }

  public async updatePassword(id: number, passwordHash: string) {
    return this.prismaService.user.update({
      where: { id },
      data: { password: passwordHash, emailVerified: true },
    });
  }

  public async promoteAdmins(emails: string[]) {
    if (emails.length === 0) return { count: 0 };
    return this.prismaService.user.updateMany({
      where: { email: { in: emails }, role: 'USER' },
      data: { role: 'ADMIN' },
    });
  }
}
