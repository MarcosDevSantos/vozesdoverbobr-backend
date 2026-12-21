import { Injectable } from '@nestjs/common';
import { JornadaDeMissasService } from '../services/JornadaDeMIssasService';

/** Registra o compromisso: substitui os dias do usuário pelos informados. */
@Injectable()
export class ImpawnJornadaDeMissasUseCase {
  constructor(
    private readonly jornadaDeMissasService: JornadaDeMissasService,
  ) {}

  async execute(userEmail: string, dates: Date[]) {
    const saved = await this.jornadaDeMissasService.setDays(userEmail, dates);
    return { success: true, dates: saved };
  }
}
