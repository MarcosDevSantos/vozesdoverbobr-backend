import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import { ImpawnJornadaDeMissasUseCase } from '../useCase/impawnJornadaDeMissasUseCase';
import { findDaysJornadaDeMissaUseCase } from '../useCase/findDaysJornadaDeMissaUseCase';
import { clearDaysJornadaDeMissaUseCase } from '../useCase/clearDaysJornadaDeMissaUseCase';
import { QuantityPersonsByDateJornadaDeMissasUseCase } from '../useCase/quantityPersonsByDateJornadaDeMIssasUseCase';

@Controller('/jornadaDeMissas')
export class JornadaDeMissasController {
  constructor(
    private readonly impawnJornadaDeMissasUseCase: ImpawnJornadaDeMissasUseCase,
    private readonly findDaysJornadaDeMissasUseCase: findDaysJornadaDeMissaUseCase,
    private readonly clearDaysJornadaDeMissasUseCase: clearDaysJornadaDeMissaUseCase,
    private readonly quantityPersonsByDateJornadaDeMissasUseCase: QuantityPersonsByDateJornadaDeMissasUseCase,
  ) {}

  @Post('/impawn')
  @HttpCode(HttpStatus.OK)
  impawn(@Body() body: { email: string; date: Date[] }) {
    return this.impawnJornadaDeMissasUseCase.execute(body.email, body.date);
  }

  @Get('/find-days/:email')
  @HttpCode(HttpStatus.OK)
  findDays(@Param('email') email: string) {
    return this.findDaysJornadaDeMissasUseCase.execute(email);
  }

  @Post('/clear-days/:email')
  @HttpCode(HttpStatus.OK)
  clearDays(@Param('email') email: string) {
    return this.clearDaysJornadaDeMissasUseCase.execute(email);
  }

  @Post('/quantity-persons')
  @HttpCode(HttpStatus.OK)
  quantityPersons(@Body() body: { dates: Date[] }) {
    return this.quantityPersonsByDateJornadaDeMissasUseCase.execute(body.dates);
  }
}
