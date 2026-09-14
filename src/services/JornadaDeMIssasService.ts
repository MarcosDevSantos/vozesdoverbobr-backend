import { Injectable } from '@nestjs/common';
import { JornadaDeMissasRepository } from '../repositories/jornadaDeMissasRepository';

@Injectable()
export class JornadaDeMissasService {
  constructor(private jornadaDeMissasRepository: JornadaDeMissasRepository) {}

  public impawn(userEmail: string, date: Date[]) {
    return this.jornadaDeMissasRepository.impawn(userEmail, date);
  }

  public findDays(email: string) {
    return this.jornadaDeMissasRepository.findDays(email);
  }

  public clearDays(email: string) {
    return this.jornadaDeMissasRepository.clearDays(email);
  }

  public quantityPersonsByDay(dates: Date[]) {
    return this.jornadaDeMissasRepository.quantityPersonsByDay(dates);
  }
}
