import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import type { JwtPayload } from '../auth/authGuard';
import { PublicProfile, User } from '../interfaces/UsersRepository';
import { UsersRepository } from '../repositories/usersRepository';
import { CodesService } from './codesService';
import { MailService } from './mailService';

/** Hash usado só para igualar o tempo de resposta quando o e-mail não existe. */
const DUMMY_HASH = bcrypt.hashSync('vozes-do-verbo-dummy-password', 10);

const adminEmails = () =>
  (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

@Injectable()
export class UsersService implements OnModuleInit {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    private usersRepository: UsersRepository,
    private jwtService: JwtService,
    private codesService: CodesService,
    private mailService: MailService,
  ) {}

  /** Promove a administrador quem estiver em ADMIN_EMAILS. */
  async onModuleInit() {
    try {
      const { count } = await this.usersRepository.promoteAdmins(adminEmails());
      if (count > 0) this.logger.log(`${count} usuário(s) promovido(s) a admin.`);
    } catch (e) {
      this.logger.warn(`Não foi possível sincronizar ADMIN_EMAILS: ${e}`);
    }
  }

  private async issueToken(user: {
    id: number;
    email: string;
    nome: string;
    role: 'USER' | 'ADMIN';
  }) {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      name: user.nome,
      role: user.role,
    };
    return { access_token: await this.jwtService.signAsync(payload) };
  }

  private async safeSend(task: Promise<unknown>, what: string) {
    try {
      await task;
      return true;
    } catch (e) {
      this.logger.error(`Falha ao enviar ${what}: ${e}`);
      return false;
    }
  }

  /* ------------------------------ Cadastro ------------------------------ */

  public async createUser(user: User) {
    const existing = await this.usersRepository.findOne(user.email);
    if (existing?.emailVerified) {
      throw new ConflictException('Este e-mail já está cadastrado. Faça login.');
    }

    const data = {
      ...user,
      senha: await bcrypt.hash(user.senha, 10),
      role: adminEmails().includes(user.email)
        ? ('ADMIN' as const)
        : ('USER' as const),
      emailVerified: false,
    };

    // Cadastro antigo nunca confirmado: atualiza os dados e reenvia o código.
    const created = existing
      ? await this.usersRepository.updateUnverified(existing.id, data)
      : await this.usersRepository.createUser(data);

    let emailSent = false;
    try {
      const code = await this.codesService.issue(created.id, 'EMAIL_VERIFICATION');
      emailSent = await this.safeSend(
        this.mailService.sendVerificationCode(created.email, created.nome, code),
        'código de confirmação',
      );
    } catch {
      // Cooldown: um código recente ainda é válido.
      emailSent = true;
    }

    return {
      success: true,
      requiresEmailVerification: true,
      email: created.email,
      emailSent,
    };
  }

  /* -------------------------------- Login ------------------------------- */

  async login(email: string, pass: string) {
    const user = await this.usersRepository.findOne(email);
    const validPassword = await bcrypt.compare(pass, user?.password ?? DUMMY_HASH);

    if (!user || !validPassword) {
      throw new UnauthorizedException('E-mail ou senha incorretos.');
    }

    if (!user.emailVerified) {
      throw new ForbiddenException({
        statusCode: 403,
        code: 'EMAIL_NOT_VERIFIED',
        email: user.email,
        message: 'Confirme seu e-mail para entrar.',
      });
    }

    return this.issueToken(user);
  }

  /* -------------------------- Confirmação de e-mail ---------------------- */

  async verifyEmail(email: string, code: string) {
    const user = await this.usersRepository.findOne(email);
    if (!user) {
      throw new BadRequestException('Código inválido ou expirado. Peça um novo código.');
    }
    if (user.emailVerified) {
      throw new BadRequestException({
        statusCode: 400,
        code: 'ALREADY_VERIFIED',
        message: 'Este e-mail já foi confirmado. Faça login.',
      });
    }

    await this.codesService.consume(user.id, 'EMAIL_VERIFICATION', code);
    await this.usersRepository.markEmailVerified(user.id);
    return this.issueToken(user);
  }

  async resendVerification(email: string) {
    const user = await this.usersRepository.findOne(email);
    if (user && !user.emailVerified) {
      const code = await this.codesService.issue(user.id, 'EMAIL_VERIFICATION');
      await this.safeSend(
        this.mailService.sendVerificationCode(user.email, user.nome, code),
        'código de confirmação',
      );
    }
    // Resposta igual exista ou não a conta (não revela quem está cadastrado).
    return { success: true };
  }

  /* ---------------------------- Esqueci a senha -------------------------- */

  async forgotPassword(email: string) {
    const user = await this.usersRepository.findOne(email);
    if (user) {
      const code = await this.codesService.issue(user.id, 'PASSWORD_RESET');
      await this.safeSend(
        this.mailService.sendPasswordResetCode(user.email, user.nome, code),
        'código de redefinição',
      );
    }
    return { success: true };
  }

  async resetPassword(email: string, code: string, password: string) {
    const user = await this.usersRepository.findOne(email);
    if (!user) {
      throw new BadRequestException('Código inválido ou expirado. Peça um novo código.');
    }
    await this.codesService.consume(user.id, 'PASSWORD_RESET', code);
    await this.usersRepository.updatePassword(user.id, await bcrypt.hash(password, 10));
    return { success: true };
  }

  /* -------------------------------- Perfil ------------------------------ */

  async getProfile(userId: number): Promise<PublicProfile> {
    const user = await this.usersRepository.findById(userId);
    if (!user) throw new NotFoundException('Usuário não encontrado.');
    return {
      id: user.id,
      name: user.nome,
      email: user.email,
      phone: user.telefone,
      role: user.role,
      emailVerified: user.emailVerified,
      createdAt: user.createdAt,
    };
  }

  public async findOne(email: string) {
    return this.usersRepository.findOne(email);
  }
}
