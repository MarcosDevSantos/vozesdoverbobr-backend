import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard, type JwtPayload } from '../auth/authGuard';
import { CurrentUser } from '../auth/currentUser';
import { UsersService } from '../services/usersService';
import { createUserUseCase } from '../useCase/createUserUseCase';
import { loginUserUseCase } from '../useCase/loginUserUseCase';
import {
  requireCode,
  requireEmail,
  requirePassword,
  requireString,
} from '../utils/validation';

type Body = Record<string, unknown>;

@Controller('/users')
export class UsersController {
  constructor(
    private readonly createUserUseCase: createUserUseCase,
    private readonly loginUserUseCase: loginUserUseCase,
    private readonly usersService: UsersService,
  ) {}

  /** Cadastro. Envia um código de confirmação para o e-mail. */
  @Post('/createUser')
  @HttpCode(HttpStatus.CREATED)
  create(@Body() body: Body) {
    const telefone = typeof body?.telefone === 'string' ? body.telefone.trim() : '';
    if (telefone && telefone.replace(/\D/g, '').length < 10) {
      throw new BadRequestException('Informe o telefone com DDD.');
    }
    return this.createUserUseCase.execute({
      nome: requireString(body, 'nome', 'O nome', { min: 3, max: 120 }),
      email: requireEmail(body),
      senha: requirePassword(body, 'senha'),
      telefone: telefone.slice(0, 30),
    });
  }

  @Post('/login')
  @HttpCode(HttpStatus.OK)
  signIn(@Body() body: Body) {
    const password = typeof body?.password === 'string' ? body.password : '';
    return this.loginUserUseCase.execute(requireEmail(body), password);
  }

  /** Confirma o e-mail com o código e já devolve o token de acesso. */
  @Post('/verify-email')
  @HttpCode(HttpStatus.OK)
  verifyEmail(@Body() body: Body) {
    return this.usersService.verifyEmail(requireEmail(body), requireCode(body));
  }

  @Post('/resend-verification')
  @HttpCode(HttpStatus.OK)
  resendVerification(@Body() body: Body) {
    return this.usersService.resendVerification(requireEmail(body));
  }

  /** Envia um código para redefinir a senha. */
  @Post('/forgot-password')
  @HttpCode(HttpStatus.OK)
  forgotPassword(@Body() body: Body) {
    return this.usersService.forgotPassword(requireEmail(body));
  }

  @Post('/reset-password')
  @HttpCode(HttpStatus.OK)
  resetPassword(@Body() body: Body) {
    return this.usersService.resetPassword(
      requireEmail(body),
      requireCode(body),
      requirePassword(body),
    );
  }

  @UseGuards(AuthGuard)
  @Get('/profile')
  getProfile(@CurrentUser() user: JwtPayload) {
    return this.usersService.getProfile(user.sub);
  }
}
