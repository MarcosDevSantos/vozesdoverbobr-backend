import { Injectable } from '@nestjs/common';
import { JornadaDeMissasService } from '../services/JornadaDeMIssasService';

@Injectable()
export class clearDaysJornadaDeMissaUseCase {
  constructor(
    private readonly jornadaDeMissasService: JornadaDeMissasService,
  ) {}

  async execute(userEmail: string) {
    return await this.jornadaDeMissasService.clearDays(userEmail);
  }
}
