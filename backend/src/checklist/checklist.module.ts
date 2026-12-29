import { Module } from '@nestjs/common';
import { ChecklistController } from './checklist.controller';
import { ChecklistService } from './checklist.service';
import { PrismaModule } from '../prisma/prisma.module';
import { VeiculosModule } from '../veiculos/veiculos.module';

@Module({
  imports: [PrismaModule, VeiculosModule],
  controllers: [ChecklistController],
  providers: [ChecklistService],
  exports: [ChecklistService],
})
export class ChecklistModule {}
