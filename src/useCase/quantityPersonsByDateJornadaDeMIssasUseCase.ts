import { Injectable } from '@nestjs/common';
import { JornadaDeMissasService } from '../services/JornadaDeMIssasService';

@Injectable()
export class QuantityPersonsByDateJornadaDeMissasUseCase {
  constructor(
    private readonly jornadaDeMissasService: JornadaDeMissasService,
  ) {}

  async execute(dates: Date[]) {
    return await this.jornadaDeMissasService.quantityPersonsByDay(dates);
  }
}
