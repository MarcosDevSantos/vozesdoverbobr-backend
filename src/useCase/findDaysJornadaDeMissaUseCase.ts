import { Injectable } from '@nestjs/common';
import { JornadaDeMissasService } from '../services/JornadaDeMIssasService';

@Injectable()
export class findDaysJornadaDeMissaUseCase {
  constructor(
    private readonly jornadaDeMissasService: JornadaDeMissasService,
  ) {}

  async execute(userEmail: string) {
    return await this.jornadaDeMissasService.findDays(userEmail);
  }
}
