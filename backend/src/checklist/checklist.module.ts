import { Module } from '@nestjs/common';
import { ChecklistController } from './checklist.controller';
import { ChecklistService } from './checklist.service';
import { PrismaService } from '../prisma/prisma.service';
import { VeiculosService } from '../veiculos/veiculos.service';

@Module({
  controllers: [ChecklistController],
  providers: [ChecklistService, PrismaService, VeiculosService],
  exports: [ChecklistService],
})
export class ChecklistModule {}
