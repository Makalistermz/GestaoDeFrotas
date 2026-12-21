import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { ConfigModule } from '@nestjs/config';
import { EmailModule } from './email/email.module';
import { AlterarSenhaModule } from './alterar-senha/alterar-senha.module';
import { VeiculosModule } from './veiculos/veiculos.module';
import { MotoristaModule } from './motorista/motorista.module';
import { ChecklistModule } from './checklist/checklist.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),
    ScheduleModule.forRoot(),
    PrismaModule, 
    AuthModule, 
    UsersModule,
    EmailModule, 
    AlterarSenhaModule, VeiculosModule, MotoristaModule, ChecklistModule
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
