import { Injectable } from '@nestjs/common';
import { UsersService } from '../services/usersService';

@Injectable()
export class loginUserUseCase {
  constructor(private readonly usersService: UsersService) {}

  async execute(email: string, password: string) {
    return await this.usersService.login(email, password);
  }
}
