import { Injectable } from '@nestjs/common';
import { JornadaDeMissasService } from '../services/JornadaDeMIssasService';

@Injectable()
export class ImpawnJornadaDeMissasUseCase {
  constructor(
    private readonly jornadaDeMissasService: JornadaDeMissasService,
  ) {}

  async execute(userEmail: string, date: Date[]) {
    return await this.jornadaDeMissasService.impawn(userEmail, date);
  }
}
