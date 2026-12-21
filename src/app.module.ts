import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';

import { AdminGuard } from './auth/adminGuard';
import { AuthGuard } from './auth/authGuard';
import { getJwtSecret, JWT_EXPIRES_IN } from './constants/jwtConstant';
import { AdminController } from './controllers/admin';
import { GalleryController } from './controllers/gallery';
import { JornadaDeMissasController } from './controllers/jornadaDeMIssas';
import { PublicationsController } from './controllers/publications';
import { UsersController } from './controllers/users';
import { JornadaDeMissasRepository } from './repositories/jornadaDeMissasRepository';
import { UsersRepository } from './repositories/usersRepository';
import { CodesService } from './services/codesService';
import { GalleryService } from './services/galleryService';
import { JornadaDeMissasService } from './services/JornadaDeMIssasService';
import { MailService } from './services/mailService';
import { PrismaService } from './services/prismaService';
import { PublicationsService } from './services/publicationsService';
import { StorageService } from './services/storageService';
import { UsersService } from './services/usersService';
import { clearDaysJornadaDeMissaUseCase } from './useCase/clearDaysJornadaDeMissaUseCase';
import { createUserUseCase } from './useCase/createUserUseCase';
import { findDaysJornadaDeMissaUseCase } from './useCase/findDaysJornadaDeMissaUseCase';
import { ImpawnJornadaDeMissasUseCase } from './useCase/impawnJornadaDeMissasUseCase';
import { loginUserUseCase } from './useCase/loginUserUseCase';
import { QuantityPersonsByDateJornadaDeMissasUseCase } from './useCase/quantityPersonsByDateJornadaDeMIssasUseCase';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    JwtModule.registerAsync({
      global: true,
      useFactory: () => ({
        secret: getJwtSecret(),
        signOptions: { expiresIn: JWT_EXPIRES_IN },
      }),
    }),
  ],
  controllers: [
    JornadaDeMissasController,
    UsersController,
    PublicationsController,
    GalleryController,
    AdminController,
  ],
  providers: [
    PrismaService,
    MailService,
    StorageService,
    CodesService,
    // Jornada de Missas
    JornadaDeMissasRepository,
    JornadaDeMissasService,
    ImpawnJornadaDeMissasUseCase,
    findDaysJornadaDeMissaUseCase,
    clearDaysJornadaDeMissaUseCase,
    QuantityPersonsByDateJornadaDeMissasUseCase,
    // Usuários
    UsersRepository,
    UsersService,
    createUserUseCase,
    loginUserUseCase,
    // Conteúdo
    PublicationsService,
    GalleryService,
    // Guards
    AuthGuard,
    AdminGuard,
  ],
})
export class AppModule {}
