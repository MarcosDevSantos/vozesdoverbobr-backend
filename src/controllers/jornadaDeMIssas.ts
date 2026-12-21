import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard, type JwtPayload } from '../auth/authGuard';
import { CurrentUser } from '../auth/currentUser';
import { ImpawnJornadaDeMissasUseCase } from '../useCase/impawnJornadaDeMissasUseCase';
import { findDaysJornadaDeMissaUseCase } from '../useCase/findDaysJornadaDeMissaUseCase';
import { clearDaysJornadaDeMissaUseCase } from '../useCase/clearDaysJornadaDeMissaUseCase';
import { QuantityPersonsByDateJornadaDeMissasUseCase } from '../useCase/quantityPersonsByDateJornadaDeMIssasUseCase';
import { parseDays } from '../utils/dates';

/**
 * Datas sempre no formato "AAAA-MM-DD".
 * Os endpoints "/me" usam o usuário do token — ninguém consegue ler ou
 * alterar os compromissos de outra pessoa.
 */
@Controller('/jornadaDeMissas')
export class JornadaDeMissasController {
  constructor(
    private readonly impawnJornadaDeMissasUseCase: ImpawnJornadaDeMissasUseCase,
    private readonly findDaysJornadaDeMissasUseCase: findDaysJornadaDeMissaUseCase,
    private readonly clearDaysJornadaDeMissasUseCase: clearDaysJornadaDeMissaUseCase,
    private readonly quantityPersonsByDateJornadaDeMissasUseCase: QuantityPersonsByDateJornadaDeMissasUseCase,
  ) {}

  /** Dias marcados pelo usuário logado. */
  @UseGuards(AuthGuard)
  @Get('/me')
  findMyDays(@CurrentUser() user: JwtPayload) {
    return this.findDaysJornadaDeMissasUseCase.execute(user.email);
  }

  /** Substitui todos os dias do usuário logado. Body: { dates: string[] } */
  @UseGuards(AuthGuard)
  @Put('/me')
  @HttpCode(HttpStatus.OK)
  setMyDays(
    @CurrentUser() user: JwtPayload,
    @Body() body: { dates?: unknown },
  ) {
    return this.impawnJornadaDeMissasUseCase.execute(
      user.email,
      parseDays(body?.dates),
    );
  }

  @UseGuards(AuthGuard)
  @Delete('/me')
  @HttpCode(HttpStatus.OK)
  clearMyDays(@CurrentUser() user: JwtPayload) {
    return this.clearDaysJornadaDeMissasUseCase.execute(user.email);
  }

  /** Público: quantas pessoas em cada dia. Body: { dates: string[] } */
  @Post('/quantity-persons')
  @HttpCode(HttpStatus.OK)
  quantityPersons(@Body() body: { dates?: unknown }) {
    return this.quantityPersonsByDateJornadaDeMissasUseCase.execute(
      parseDays(body?.dates, 62),
    );
  }
}
