import { Module } from '@nestjs/common';
import { MotoristaController } from './motorista.controller';
import { MotoristaService } from './motorista.service';
import { PrismaService } from '../prisma/prisma.service';
import { VeiculosService } from '../veiculos/veiculos.service';

@Module({
  controllers: [MotoristaController],
  providers: [
    MotoristaService, 
    PrismaService, 
    VeiculosService
  ],
  exports: [MotoristaService]
})
export class MotoristaModule {}
