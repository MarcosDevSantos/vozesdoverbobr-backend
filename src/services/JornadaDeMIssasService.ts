import { Injectable } from '@nestjs/common';
import { JornadaDeMissasRepository } from '../repositories/jornadaDeMissasRepository';

@Injectable()
export class JornadaDeMissasService {
  constructor(private jornadaDeMissasRepository: JornadaDeMissasRepository) {}

  public setDays(userEmail: string, dates: Date[]) {
    return this.jornadaDeMissasRepository.setDays(userEmail, dates);
  }

  public findDays(userEmail: string) {
    return this.jornadaDeMissasRepository.findDays(userEmail);
  }

  public clearDays(userEmail: string) {
    return this.jornadaDeMissasRepository.clearDays(userEmail);
  }

  public quantityPersonsByDay(dates: Date[]) {
    return this.jornadaDeMissasRepository.quantityPersonsByDay(dates);
  }

  public countFrom(date: Date) {
    return this.jornadaDeMissasRepository.countFrom(date);
  }
}
