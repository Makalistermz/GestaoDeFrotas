import { Module } from '@nestjs/common';
import { MotoristaController } from './motorista.controller';
import { MotoristaService } from './motorista.service';
import { PrismaModule } from '../prisma/prisma.module';
import { VeiculosModule } from '../veiculos/veiculos.module';

@Module({
  imports: [PrismaModule, VeiculosModule],
  controllers: [MotoristaController],
  providers: [MotoristaService],
  exports: [MotoristaService],
})
export class MotoristaModule {}
