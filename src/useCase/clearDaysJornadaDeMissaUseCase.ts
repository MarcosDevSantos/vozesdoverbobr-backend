import { Injectable } from '@nestjs/common';
import { JornadaDeMissasService } from '../services/JornadaDeMIssasService';
import { UsersService } from '../services/usersService';
import { User } from '../interfaces/UsersRepository';

@Injectable()
export class clearDaysJornadaDeMissaUseCase {
  constructor(
    private readonly jornadaDeMissasService: JornadaDeMissasService,
  ) {}

  async execute(email: string) {
    return await this.jornadaDeMissasService.clearDays(email);
  }
}
