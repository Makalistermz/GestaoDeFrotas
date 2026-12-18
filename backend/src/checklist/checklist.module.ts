import { Module } from '@nestjs/common';
import { ChecklistController } from './checklist.controller';
import { ChecklistService } from './checklist.service';
import { PrismaService } from '../prisma/prisma.service';
import { VeiculosService } from '../veiculos/veiculos.service';
import { ScheduleModule } from '@nestjs/schedule';

@Module({
  controllers: [ChecklistController],
  providers: [ChecklistService, PrismaService, VeiculosService],
  imports: [ScheduleModule.forRoot()],
  exports: [ChecklistService],
})
export class ChecklistModule {}
