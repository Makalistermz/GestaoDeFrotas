import { Controller } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { VeiculosService } from './veiculos.service';

@Controller('veiculos')
export class VeiculosController {
    constructor(private readonly veiculosService: VeiculosService) {}
}
