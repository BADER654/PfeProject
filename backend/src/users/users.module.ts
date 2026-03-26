import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { User } from './entities/user.entity';
import { JwtModule } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MailModule } from 'src/mail/mail.module';
import { NotificationModule } from 'src/notification/notification.module';
import { AuthGuard } from './guards/auth.guard'; // ✅ Import du AuthGuard
import { ActiveUserGuard } from './guards/active-user.guard'; // ✅ Import du ActiveUserGuard

@Module({
  imports: [
    MailModule,
    TypeOrmModule.forFeature([User]), // ✅ Nécessaire pour les repositories dans les guards
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: 'testestseste', // 👈 Le secret est lu ici
        signOptions: { expiresIn: '1h' },
      }),
      inject: [ConfigService],
    }),
    NotificationModule,
  ],
  providers: [
    UsersService, 
    AuthService,
    AuthGuard,        // ✅ Ajout du guard dans les providers
    ActiveUserGuard,  // ✅ Ajout du guard dans les providers
  ],
  controllers: [UsersController],
  exports: [
    UsersService, 
    AuthService, 
    JwtModule,
    AuthGuard,        // ✅ Export du guard pour qu'il soit utilisable ailleurs
    ActiveUserGuard,  // ✅ Export du guard pour qu'il soit utilisable ailleurs
  ],
})
export class UsersModule {}