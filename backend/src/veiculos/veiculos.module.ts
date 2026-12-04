import { Module } from '@nestjs/common';
import { VeiculosController } from './veiculos.controller';
import { VeiculosService } from './veiculos.service';
import { PrismaService } from '../prisma/prisma.service';

@Module({
  controllers: [VeiculosController],
  providers: [VeiculosService, PrismaService],
  exports: [VeiculosService],
})
export class VeiculosModule {}
