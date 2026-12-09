import { Module } from '@nestjs/common';
import { MotoristaController } from './motorista.controller';
import { MotoristaService } from './motorista.service';
import { PrismaService } from '../prisma/prisma.service';

@Module({
  controllers: [MotoristaController],
  providers: [MotoristaService, PrismaService],
  exports: [MotoristaService]
})
export class MotoristaModule {}
